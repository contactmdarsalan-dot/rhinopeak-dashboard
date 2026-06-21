from __future__ import annotations

import json
import os
import secrets
import time
import uuid
import logging
from collections import defaultdict
from typing import Any
from urllib.parse import quote, unquote

from django.conf import settings
from django.http import HttpRequest, HttpResponse, HttpResponseRedirect, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.domain.validation import (
    AccountCreateRequest,
    AccountUpdateRequest,
    JournalEntryCreateRequest,
    KhaltiVerifyRequest,
    GoogleLoginRequest,
    LoginRequest,
    LogoutRequest,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    PaymentInitiateRequest,
    RefreshRequest,
    RegisterRequest,
    validate_request,
)

logger = logging.getLogger(__name__)

_request_counts: dict[tuple[str, str, str], int] = defaultdict(int)
_request_duration_sum: dict[tuple[str, str, str], float] = defaultdict(float)
_request_duration_count: dict[tuple[str, str, str], int] = defaultdict(int)
_metrics_started_at = time.time()

# ---------------------------------------------------------------------------
# Correlation ID for distributed tracing
# ---------------------------------------------------------------------------

def get_correlation_id(request: HttpRequest) -> str:
    """Get or generate a correlation ID for request tracing."""
    return request.headers.get("X-Correlation-ID") or request.headers.get("X-Request-ID") or str(uuid.uuid4())


def set_correlation_id(response: HttpResponse, correlation_id: str) -> HttpResponse:
    """Set correlation ID in response headers."""
    response["X-Correlation-ID"] = correlation_id
    return response


def get_trace_context(request: HttpRequest) -> dict[str, str]:
    """Create or continue a W3C trace context for log correlation."""
    traceparent = request.headers.get("traceparent", "")
    parts = traceparent.split("-")
    if (
        len(parts) == 4
        and parts[0] == "00"
        and len(parts[1]) == 32
        and len(parts[2]) == 16
        and len(parts[3]) == 2
    ):
        return {
            "trace_id": parts[1],
            "parent_span_id": parts[2],
            "span_id": secrets.token_hex(8),
            "sampled": parts[3],
        }
    return {
        "trace_id": secrets.token_hex(16),
        "parent_span_id": "",
        "span_id": secrets.token_hex(8),
        "sampled": "01",
    }


def set_trace_headers(response: HttpResponse, trace: dict[str, str]) -> HttpResponse:
    response["X-Trace-ID"] = trace["trace_id"]
    response["traceparent"] = f"00-{trace['trace_id']}-{trace['span_id']}-{trace['sampled']}"
    response["X-API-Version"] = str(getattr(settings, "API_VERSION", "v1"))
    return response


def _record_http_metric(method: str, route: str, status: int, duration_seconds: float) -> None:
    if not getattr(settings, "ENABLE_METRICS", True):
        return
    route_label = "/" + route.strip("/") if route.strip("/") else "/"
    if len(route_label) > 140:
        route_label = route_label[:137] + "..."
    key = (method.upper(), route_label, str(status))
    _request_counts[key] += 1
    _request_duration_sum[key] += duration_seconds
    _request_duration_count[key] += 1


def _metric_label(value: str) -> str:
    return value.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")


# ---------------------------------------------------------------------------
# Redis-backed rate limiter with in-memory fallback
# ---------------------------------------------------------------------------
_rate_limit_store: dict[str, list[float]] = defaultdict(list)
_redis_client = None
_CACHE_PREFIX = "rhinopeak:cache"


def _get_redis_client():
    """Lazily connect to Redis; falls back to in-memory store on failure."""
    global _redis_client
    if _redis_client is None:
        import os
        try:
            import redis
            if getattr(settings, 'REDIS_ENABLED', True):
                redis_url = os.environ.get("RHINOPEAK_REDIS_URL", "redis://localhost:6379/0")
                _redis_client = redis.from_url(redis_url, socket_connect_timeout=2)
                _redis_client.ping()
        except Exception:
            _redis_client = None
    return _redis_client


def _check_rate_limit(key: str, max_attempts: int, window_seconds: int) -> None:
    """Raise AppError 429 if key exceeds max_attempts within window_seconds.

    Uses Redis (via RHINOPEAK_REDIS_URL) when available; falls back to the
    in-memory dict if Redis is unreachable so the app stays functional in dev.
    """
    import time as _time

    redis = _get_redis_client()
    now = _time.time()

    if redis:
        # Redis: atomic pipeline with window expiry
        pipe = redis.pipeline()
        pipe.zremrangebyscore(key, 0, now - window_seconds)
        pipe.zcard(key)
        pipe.zadd(key, {str(now): now})
        pipe.expire(key, window_seconds)
        results = pipe.execute()
        current_count = int(results[1] or 0)
        if current_count >= max_attempts:
            logger.warning(f"Rate limit exceeded for key: {key}", extra={"key": key, "max_attempts": max_attempts})
            raise AppError(429, "Too many attempts. Please try again later.")
        return

    # In-memory fallback for local dev without Redis
    window_start = now - window_seconds
    _rate_limit_store[key] = [t for t in _rate_limit_store[key] if t > window_start]
    if len(_rate_limit_store[key]) >= max_attempts:
        logger.warning(f"Rate limit exceeded (in-memory) for key: {key}", extra={"key": key, "max_attempts": max_attempts})
        raise AppError(429, "Too many attempts. Please try again later.")
    _rate_limit_store[key].append(now)


def _cache_key(workspace_id: str, name: str, *parts: str) -> str:
    safe_parts = [str(part).replace(":", "_") for part in (workspace_id, name, *parts)]
    return f"{_CACHE_PREFIX}:" + ":".join(safe_parts)


def _cached_json(key: str, loader, ttl_seconds: int | None = None) -> Any:
    redis = _get_redis_client()
    if not redis:
        return loader()
    try:
        cached = redis.get(key)
        if cached:
            if isinstance(cached, bytes):
                cached = cached.decode("utf-8")
            return json.loads(cached)
    except Exception as error:
        logger.debug("Redis cache read skipped.", extra={"cache_key": key, "error_type": type(error).__name__})

    value = loader()
    try:
        ttl = ttl_seconds or getattr(settings, "REDIS_CACHE_TTL_SECONDS", 300)
        redis.setex(key, ttl, json.dumps(value, default=str))
    except Exception as error:
        logger.debug("Redis cache write skipped.", extra={"cache_key": key, "error_type": type(error).__name__})
    return value


def _invalidate_workspace_cache(workspace_id: str) -> None:
    redis = _get_redis_client()
    if not redis or not workspace_id:
        return
    pattern = _cache_key(workspace_id, "*")
    try:
        keys = list(redis.scan_iter(match=pattern, count=100))
        if keys:
            redis.delete(*keys)
    except Exception as error:
        logger.debug("Redis cache invalidation skipped.", extra={"workspace_id": workspace_id, "error_type": type(error).__name__})


def _invalidate_cache_after_mutation(request: HttpRequest, route: str) -> None:
    if request.method.upper() not in {"POST", "PATCH", "DELETE"}:
        return
    if route.startswith(("auth/", "platform/", "payments/esewa/callback")):
        return
    try:
        user = authenticate_access_token(bearer_token(request, required=False))
    except Exception:
        return
    _invalidate_workspace_cache(str(user.get("workspaceId", "")))
from apps.rhinopeak.services.mongo_service import (
    authenticate_access_token,
    authenticate_platform_token,
    check_workspace_billing_automation,
    complete_payment_session,
    is_platform_feature_enabled_for_workspace,
)

from .routes import (
    populate_table,
    collect_routes,
    dispatch_segments,
)
from .routes import health as _health_routes
from .routes import auth as _auth_routes
from .routes import platform as _platform_routes
from .routes import workspace as _workspace_routes
from .routes import mobile as _mobile_routes

_all_routes = collect_routes(
    _health_routes,
    _auth_routes,
    _platform_routes,
    _workspace_routes,
    _mobile_routes,
)
populate_table(_all_routes)


@csrf_exempt
def api_entry(request: HttpRequest, route: str = "") -> HttpResponse:
    """Main API entry point with correlation ID tracking and security hardening."""
    correlation_id = get_correlation_id(request)
    trace = get_trace_context(request)
    started_at = time.perf_counter()

    if request.method == "OPTIONS":
        response = HttpResponse(status=204)
        response = with_cors(set_trace_headers(set_correlation_id(response, correlation_id), trace), request)
        _record_http_metric(request.method, route, response.status_code, time.perf_counter() - started_at)
        return response

    try:
        logger.info(
            f"API Request: {request.method} /{route}",
            extra={
                "correlation_id": correlation_id,
                "trace_id": trace["trace_id"],
                "span_id": trace["span_id"],
                "method": request.method,
                "path": f"/{route}",
                "client_ip": request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR")),
            }
        )

        segments = [s for s in route.strip("/").split("/") if s]
        configured_version = str(getattr(settings, "API_VERSION", "v1")).strip("/")
        if segments and configured_version and segments[0] == configured_version:
            segments = segments[1:]
        method = request.method.upper()
        body = read_json(request) if method in {"POST", "PATCH", "DELETE"} else {}

        # General rate limiting — applies to all non-auth routes
        if method in {"POST", "PATCH", "DELETE"} and not route.startswith(("auth/", "payments/esewa/callback")):
            client_ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "unknown"))
            _check_rate_limit(
                f"general:{client_ip}",
                max_attempts=getattr(settings, "RATE_LIMIT_GENERAL_MAX", 120),
                window_seconds=getattr(settings, "RATE_LIMIT_GENERAL_WINDOW", 60),
            )

        # Special case: eSewa callback (unauthenticated, returns redirect)
        if method == "GET" and len(segments) == 3 and segments[:2] == ["payments", "esewa"] and segments[2] == "callback":
            from apps.rhinopeak.services.payment_service import verify_esewa_payment
            oid = request.GET.get("oid", "")
            amt = request.GET.get("amt", "")
            refId = request.GET.get("refId", "")
            plan = request.GET.get("plan", "")
            result = verify_esewa_payment(oid, amt, refId)
            frontend_url = os.environ.get("RHINOPEAK_FRONTEND_URL", "http://localhost:3000")
            if result.get("success"):
                try:
                    complete_payment_session(oid, "eSewa", str(result.get("transaction_code", refId)))
                except Exception as payment_error:
                    response = HttpResponseRedirect(
                        f"{frontend_url}/billing?payment=error&reason={quote(str(payment_error))}"
                    )
                    response = with_cors(response, request)
                    response = set_correlation_id(response, correlation_id)
                    response = set_trace_headers(response, trace)
                    _record_http_metric(method, route, 302, time.perf_counter() - started_at)
                    return response
                response = HttpResponseRedirect(f"{frontend_url}/billing?payment=success&gateway=esewa")
                response = with_cors(response, request)
                response = set_correlation_id(response, correlation_id)
                response = set_trace_headers(response, trace)
                _record_http_metric(method, route, 302, time.perf_counter() - started_at)
                return response
            response = HttpResponseRedirect(
                f"{frontend_url}/billing?payment=failed&reason={quote(str(result.get('error', 'verification_failed')))}"
            )
            response = with_cors(response, request)
            response = set_correlation_id(response, correlation_id)
            response = set_trace_headers(response, trace)
            _record_http_metric(method, route, 302, time.perf_counter() - started_at)
            return response

        # Platform routes: authenticate and dispatch
        if segments[:1] == ["platform"] and method != "GET":
            if segments[1:3] in [["auth", "state"], ["auth", "setup-owner"], ["auth", "login"]]:
                pass  # No auth needed for these
            else:
                platform_admin = None
                # Will be handled inside route handlers via platform_admin kwarg
        if segments[:1] == ["platform"]:
            segs = segments[1:] if segments[0] == "platform" else segments
            # Platform routes that skip auth
            if segs == ["auth", "state"] or segs == ["auth", "setup-owner"] or segs == ["auth", "login"] or segs == ["auth", "logout"]:
                result = dispatch_segments(request, body, None, None, segments)
            else:
                platform_admin = authenticate_platform_token(bearer_token(request, required=True))
                result = dispatch_segments(request, body, None, platform_admin, segments)
        else:
            # Authenticated user routes
            token = bearer_token(request, required=True)
            user = authenticate_access_token(token)

            # Gate mobile endpoints behind pf-mobile-api check
            if segments[:1] == ["mobile"]:
                if not is_platform_feature_enabled_for_workspace("pf-mobile-api", user["workspaceId"]):
                    raise AppError(403, "Mobile API access is disabled.")

            # Check billing automation if active
            if is_platform_feature_enabled_for_workspace("pf-billing-automation", user["workspaceId"]):
                check_workspace_billing_automation(user["workspaceId"])
                from apps.rhinopeak.data.mongo import collection
                workspace = collection("workspaces").find_one({"id": user["workspaceId"]})
                status = workspace.get("status", "Trial") if workspace else "Trial"
                if status in {"Expired", "Suspended"}:
                    is_billing_route = (
                        (method == "PATCH" and segments == ["billing", "plan"]) or
                        (method == "POST" and segments == ["payments", "initiate"]) or
                        (method == "POST" and segments == ["payments", "esewa", "verify"]) or
                        (method == "POST" and segments == ["payments", "khalti", "verify"])
                    )
                    if method in {"POST", "PATCH", "DELETE"} and not is_billing_route:
                        raise AppError(402, f"Your workspace status is {status}. Payment required.")

            # Try dispatch with full segments
            try:
                result = dispatch_segments(request, body, user, None, segments)
            except AppError as e:
                if e.status == 404 and segments[:1] == ["mobile"]:
                    # Mobile prefix — strip it and re-dispatch to normal workspace routes
                    result = dispatch_segments(request, body, user, None, segments[1:])
                else:
                    raise

        if isinstance(result, HttpResponse):
            response = with_cors(result, request)
            response = set_correlation_id(response, correlation_id)
            response = set_trace_headers(response, trace)
            _record_http_metric(method, route, response.status_code, time.perf_counter() - started_at)
            return response

        _invalidate_cache_after_mutation(request, route)
        response = with_cors(JsonResponse(result, safe=isinstance(result, dict)), request)
        response = set_correlation_id(response, correlation_id)
        response = set_trace_headers(response, trace)
        _record_http_metric(method, route, response.status_code, time.perf_counter() - started_at)
        return response

    except AppError as error:
        logger.warning(
            f"AppError in API: {error.message}",
            extra={"correlation_id": correlation_id, "trace_id": trace["trace_id"], "status": error.status}
        )
        response = with_cors(
            set_trace_headers(
                set_correlation_id(JsonResponse({"error": error.message}, status=error.status), correlation_id),
                trace,
            ),
            request,
        )
        _record_http_metric(method if 'method' in dir() else "UNK", route, response.status_code, time.perf_counter() - started_at)
        return response
    except json.JSONDecodeError:
        response = with_cors(
            set_trace_headers(
                set_correlation_id(JsonResponse({"error": "Invalid JSON body."}, status=400), correlation_id),
                trace,
            ),
            request,
        )
        _record_http_metric(method if 'method' in dir() else "UNK", route, response.status_code, time.perf_counter() - started_at)
        return response
    except Exception as error:
        logger.exception(
            f"Unhandled error in API request",
            extra={"correlation_id": correlation_id, "trace_id": trace["trace_id"], "error_type": type(error).__name__}
        )
        response = with_cors(
            set_trace_headers(
                set_correlation_id(JsonResponse({"error": "An unexpected error occurred."}, status=500), correlation_id),
                trace,
            ),
            request,
        )
        _record_http_metric(method if 'method' in dir() else "UNK", route, response.status_code, time.perf_counter() - started_at)
        return response


def _validated_payload(schema_class: Any, body: dict[str, Any]) -> dict[str, Any]:
    return validate_request(schema_class, body).model_dump(exclude_none=True)


def _query_int(request: HttpRequest, name: str, default: int, minimum: int | None = None, maximum: int | None = None) -> int:
    raw = request.GET.get(name)
    if raw in {None, ""}:
        return default
    try:
        value = int(str(raw))
    except (TypeError, ValueError):
        raise AppError(400, f"{name} must be an integer.")
    if minimum is not None and value < minimum:
        raise AppError(400, f"{name} must be at least {minimum}.")
    if maximum is not None and value > maximum:
        raise AppError(400, f"{name} must be at most {maximum}.")
    return value


def _metrics_response() -> HttpResponse:
    if not getattr(settings, "ENABLE_METRICS", True):
        raise AppError(404, "Metrics are disabled.")

    lines = [
        "# HELP rhinopeak_http_requests_total Total API requests.",
        "# TYPE rhinopeak_http_requests_total counter",
    ]
    for (method, route, status), value in sorted(_request_counts.items()):
        lines.append(
            'rhinopeak_http_requests_total{method="%s",route="%s",status="%s"} %d'
            % (_metric_label(method), _metric_label(route), _metric_label(status), value)
        )

    lines.extend([
        "# HELP rhinopeak_http_request_duration_seconds_sum Total API request duration.",
        "# TYPE rhinopeak_http_request_duration_seconds_sum counter",
    ])
    for (method, route, status), value in sorted(_request_duration_sum.items()):
        lines.append(
            'rhinopeak_http_request_duration_seconds_sum{method="%s",route="%s",status="%s"} %.6f'
            % (_metric_label(method), _metric_label(route), _metric_label(status), value)
        )

    lines.extend([
        "# HELP rhinopeak_http_request_duration_seconds_count Count of timed API requests.",
        "# TYPE rhinopeak_http_request_duration_seconds_count counter",
    ])
    for (method, route, status), value in sorted(_request_duration_count.items()):
        lines.append(
            'rhinopeak_http_request_duration_seconds_count{method="%s",route="%s",status="%s"} %d'
            % (_metric_label(method), _metric_label(route), _metric_label(status), value)
        )

    uptime = max(0, time.time() - _metrics_started_at)
    lines.extend([
        "# HELP rhinopeak_process_uptime_seconds API process uptime in seconds.",
        "# TYPE rhinopeak_process_uptime_seconds gauge",
        f"rhinopeak_process_uptime_seconds {uptime:.0f}",
        "# HELP rhinopeak_build_info Static application metadata.",
        "# TYPE rhinopeak_build_info gauge",
        'rhinopeak_build_info{api_version="%s",environment="%s"} 1'
        % (
            _metric_label(str(getattr(settings, "API_VERSION", "v1"))),
            _metric_label(str(getattr(settings, "ENVIRONMENT", "development"))),
        ),
    ])
    return HttpResponse("\n".join(lines) + "\n", content_type="text/plain; version=0.0.4; charset=utf-8")


def read_json(request: HttpRequest) -> dict[str, Any]:
    if not request.body:
        return {}
    payload = json.loads(request.body.decode("utf-8"))
    if not isinstance(payload, dict):
        raise AppError(400, "JSON body must be an object.")
    return payload


def bearer_token(request: HttpRequest, required: bool) -> str | None:
    header = request.headers.get("Authorization", "")
    if header.lower().startswith("bearer "):
        return header.split(" ", 1)[1].strip()
    if required:
        raise AppError(401, "Missing bearer token.")
    return None


def with_cors(response: HttpResponse, request: HttpRequest) -> HttpResponse:
    """Add CORS + security headers with hardening.

    Sets Content-Security-Policy, Strict-Transport-Security,
    X-Content-Type-Options, X-Frame-Options, Referrer-Policy,
    and Permissions-Policy alongside CORS.
    """
    origin = request.headers.get("Origin")
    if origin in settings.CORS_ORIGINS:
        response["Access-Control-Allow-Origin"] = origin
        response["Vary"] = "Origin"
        response["Access-Control-Allow-Credentials"] = "true"
    elif settings.DEBUG and not settings.PRODUCTION:
        if origin and ("localhost" in origin or "127.0.0.1" in origin):
            response["Access-Control-Allow-Origin"] = origin
            response["Vary"] = "Origin"
    response["Access-Control-Allow-Methods"] = "GET,POST,PATCH,DELETE,OPTIONS"
    response["Access-Control-Allow-Headers"] = "Content-Type,Authorization,X-Request-ID,X-Correlation-ID"
    response["Access-Control-Expose-Headers"] = "X-Request-ID,X-Correlation-ID,X-Trace-ID,traceparent,X-API-Version"
    response["Access-Control-Max-Age"] = "86400"

    response["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: blob:; "
        "font-src 'self' data:; "
        "connect-src 'self'; "
        "frame-ancestors 'none'; "
        "form-action 'self'; "
        "base-uri 'self'; "
        "object-src 'none'"
    )
    response["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
    response["X-Content-Type-Options"] = "nosniff"
    response["X-Frame-Options"] = "DENY"
    response["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response
