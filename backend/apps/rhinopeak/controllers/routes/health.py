from __future__ import annotations

from typing import Any

from django.http import HttpRequest

from . import get


@get(["health"])
def health_index(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    from django.conf import settings
    from apps.rhinopeak.data.mongo import ping_mongo

    try:
        ping_mongo()
        return {"status": "alive", "database": "mongodb", "ok": True, "databaseName": settings.MONGO_DB_NAME}
    except Exception as exc:
        return {"status": "error", "database": "error", "ok": False, "detail": str(exc)}


@get(["health", "live"])
def health_live(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return {"status": "alive"}


@get(["health", "ready"])
def health_ready(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return _check_database("ready")


@get(["health", "startup"])
def health_startup(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return _check_database("ready")


@get(["health", "details"])
def health_details(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.data.mongo import mongo_db

    db = mongo_db()
    counts = {}
    for name in db.list_collection_names():
        try:
            counts[name] = db[name].estimated_document_count()
        except Exception:
            counts[name] = -1
    return {"counts": counts, "databaseName": db.name}


def _check_database(status_label: str) -> dict[str, Any]:
    from apps.rhinopeak.data.mongo import ping_mongo

    try:
        ping_mongo()
        return {"status": status_label, "database": "ok"}
    except Exception as exc:
        return {"status": "not_ready", "database": "error", "detail": str(exc)}
