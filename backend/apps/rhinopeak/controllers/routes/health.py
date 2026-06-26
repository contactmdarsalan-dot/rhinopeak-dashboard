from __future__ import annotations

from typing import Any

from django.http import HttpRequest

from . import get


@get(["health"])
def health_index(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return {"status": "alive", "database": "ok"}


@get(["health", "live"])
def health_live(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return {"status": "alive"}


@get(["health", "ready"])
def health_ready(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return _check_database("ready")


@get(["health", "startup"])
def health_startup(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return _check_database("ready")


def _check_database(status_label: str) -> dict[str, Any]:
    from apps.rhinopeak.data.mongo import ping_mongo

    try:
        ping_mongo()
        return {"status": status_label, "database": "ok"}
    except Exception as exc:
        return {"status": "not_ready", "database": "error", "detail": str(exc)}
