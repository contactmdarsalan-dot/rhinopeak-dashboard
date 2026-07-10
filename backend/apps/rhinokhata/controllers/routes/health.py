from __future__ import annotations

import logging
from typing import Any

from django.http import HttpRequest

from . import get

logger = logging.getLogger(__name__)


@get(["health"])
def health_index(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    from django.conf import settings
    from apps.rhinokhata.data.mongo import ping_mongo

    result: dict[str, Any] = {"status": "alive", "database": "mongodb", "ok": True, "databaseName": settings.MONGO_DB_NAME}
    try:
        ping_mongo()
        result["database"] = "ok"
    except Exception as exc:
        logger.error("MongoDB health check failed", exc_info=exc)
        result["ok"] = False
        result["database"] = "error"
    try:
        _ping_redis()
        result["cache"] = "ok"
    except Exception as exc:
        logger.error("Redis health check failed", exc_info=exc)
        result["cache"] = "error"
        result["ok"] = False
    return result


@get(["health", "live"])
def health_live(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return {"status": "alive"}


@get(["health", "ready"])
def health_ready(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return _check_services("ready")


@get(["health", "startup"])
def health_startup(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return _check_services("ready")


@get(["health", "details"])
def health_details(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import mongo_db

    db = mongo_db()
    counts = {}
    for name in db.list_collection_names():
        try:
            counts[name] = db[name].estimated_document_count()
        except Exception:
            counts[name] = -1
    return {"counts": counts, "databaseName": db.name}


def _check_services(status_label: str) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import ping_mongo

    result: dict[str, Any] = {"status": status_label, "database": "ok", "cache": "ok"}
    try:
        ping_mongo()
    except Exception as exc:
        logger.error("MongoDB readiness check failed", exc_info=exc)
        result["status"] = "not_ready"
        result["database"] = "error"
    try:
        _ping_redis()
    except Exception as exc:
        logger.error("Redis readiness check failed", exc_info=exc)
        result["status"] = "not_ready"
        result["cache"] = "error"
    return result


def _ping_redis() -> None:
    from django.conf import settings
    from redis import Redis

    if not settings.REDIS_ENABLED:
        return
    client = Redis.from_url(settings.REDIS_URL, socket_connect_timeout=2, socket_timeout=2)
    client.ping()
    client.close()
