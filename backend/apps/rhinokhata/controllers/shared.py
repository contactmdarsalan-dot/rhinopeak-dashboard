from __future__ import annotations

import json
import time as _time
import logging
import os
from collections import defaultdict
from typing import Any

from django.conf import settings
from django.http import HttpRequest

from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.validation import validate_request

logger = logging.getLogger(__name__)

_rate_limit_store: dict[str, list[float]] = defaultdict(list)
_redis_client = None
_CACHE_PREFIX = "rhinokhata:cache"


def _get_redis_client():
    """Lazily connect to Redis; falls back to in-memory store on failure."""
    global _redis_client
    if _redis_client is None:
        try:
            import redis
            if getattr(settings, 'REDIS_ENABLED', True):
                redis_url = os.environ.get("RHINOKHATA_REDIS_URL", "redis://localhost:6379/0")
                _redis_client = redis.from_url(redis_url, socket_connect_timeout=2)
                _redis_client.ping()
        except Exception:
            _redis_client = None
    return _redis_client


def check_rate_limit(key: str, max_attempts: int, window_seconds: int) -> None:
    """Raise AppError 429 if key exceeds max_attempts within window_seconds."""
    redis = _get_redis_client()
    now = _time.time()

    if redis:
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

    window_start = now - window_seconds
    _rate_limit_store[key] = [t for t in _rate_limit_store[key] if t > window_start]
    if len(_rate_limit_store[key]) >= max_attempts:
        logger.warning(f"Rate limit exceeded (in-memory) for key: {key}", extra={"key": key, "max_attempts": max_attempts})
        raise AppError(429, "Too many attempts. Please try again later.")
    _rate_limit_store[key].append(now)


def validated_payload(schema_class: Any, body: dict[str, Any]) -> dict[str, Any]:
    return validate_request(schema_class, body).model_dump(exclude_none=True)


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


def bearer_token(request: HttpRequest, required: bool) -> str | None:
    """Extract access token from Authorization header only (legacy path)."""
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[len("Bearer "):]
    if required:
        raise AppError(401, "Authorization header with Bearer token is required.")
    return None


def bearer_or_cookie_token(request: HttpRequest, required: bool = True) -> str | None:
    """Extract access token from Authorization header or HttpOnly cookie.

    Checks the ``Authorization: Bearer <token>`` header first, then falls
    back to the ``rp_access_token`` cookie set by the backend on login.
    This enables a gradual migration from header-only to cookie-based auth.
    """
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[len("Bearer "):]
    from apps.rhinokhata.controllers.cookie_auth import ACCESS_TOKEN_COOKIE
    token = request.COOKIES.get(ACCESS_TOKEN_COOKIE)
    if token:
        return token
    if required:
        raise AppError(401, "Authorization header with Bearer token or login cookie is required.")
    return None
