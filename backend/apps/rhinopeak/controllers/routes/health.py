from __future__ import annotations

import time
from typing import Any

from django.conf import settings
from django.http import HttpRequest

from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.services.mongo_service import health_payload, iso_now, schema_audit

from . import get


@get(["health"])
def health_check(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return health_payload()


@get(["health", "live"])
def health_live(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    from datetime import datetime
    return {"status": "alive", "timestamp": datetime.now().isoformat()}


@get(["health", "ready"])
def health_ready(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return _health_check_readiness()


@get(["health", "details"])
def health_details(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.data.mongo import mongo_counts
    details = health_payload()
    try:
        details["counts"] = mongo_counts()
    except Exception as exc:
        details["countsError"] = type(exc).__name__
    details["environment"] = getattr(settings, "ENVIRONMENT", "development")
    details["metricsEnabled"] = getattr(settings, "ENABLE_METRICS", True)
    return details


@get(["metrics"])
def metrics(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.controllers.api import _metrics_response
    return _metrics_response()


@get(["version"])
def api_version(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return {
        "apiVersion": getattr(settings, "API_VERSION", "v1"),
        "versionHeader": getattr(settings, "API_VERSION_HEADER", "X-API-Version"),
        "environment": getattr(settings, "ENVIRONMENT", "development"),
    }


@get(["schema", "audit"])
def schema_audit_endpoint(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return schema_audit()


def _health_check_readiness() -> dict[str, Any]:
    from apps.rhinopeak.data.mongo import ping_mongo
    from apps.rhinopeak.controllers.shared import _get_redis_client
    checks: dict[str, Any] = {
        "database": "unknown",
        "redis": "disabled",
    }
    try:
        ping_mongo()
        checks["database"] = "ok"
    except Exception as exc:
        checks["database"] = "error"
        checks["databaseError"] = type(exc).__name__
    if getattr(settings, "REDIS_ENABLED", False):
        try:
            redis = _get_redis_client()
            if redis:
                redis.ping()
                checks["redis"] = "ok"
            else:
                checks["redis"] = "unavailable"
        except Exception as exc:
            checks["redis"] = "error"
            checks["redisError"] = type(exc).__name__
    ready = checks["database"] == "ok"
    if not ready:
        raise AppError(503, "Service is not ready.")
    return {"status": "ready", "checks": checks, "timestamp": iso_now()}
