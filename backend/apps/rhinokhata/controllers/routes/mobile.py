from __future__ import annotations

from typing import Any

from django.http import HttpRequest

from apps.rhinokhata.controllers.shared import _cached_json, _cache_key
from apps.rhinokhata.services.mongo_service import (
    bootstrap_payload,
    get_dashboard_kpis,
    iso_now,
    list_records_since,
    push_sync_operation,
    register_device_token,
    workspace_for,
)
from . import get, post


@get(["mobile", "bootstrap"])
def mobile_bootstrap(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    raw = request.GET.get("include", "")
    include: set[str] | None = None
    if raw.strip():
        include = {key.strip() for key in raw.split(",") if key.strip()}
    key = _cache_key(user["workspaceId"], "bootstrap", user["id"]) + (f":{raw}" if include else "")
    return {
        "bootstrap": _cached_json(key, lambda: bootstrap_payload(user, include)),
        "mobile": {
            "apiVersion": "4.0-mongo",
            "offlineCache": True,
            "recommendedSyncSeconds": 30,
            "crudNamespace": "/api/mobile",
            "syncPush": "/api/mobile/sync/push",
            "syncPull": "/api/mobile/sync/pull",
        },
    }


@get(["mobile", "session"])
def mobile_session_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    workspace = workspace_for(user)
    return {
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
        },
        "workspace": {
            "id": workspace.get("id", ""),
            "name": workspace.get("name", ""),
            "plan": workspace.get("plan", "free"),
            "currency": workspace.get("currency", "NPR"),
        },
        "apiVersion": "4.1",
        "lastSyncAt": user.get("lastSyncAt", None),
    }


@post(["mobile", "push-token"])
def mobile_push_token(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return register_device_token(user, body)


@get(["mobile", "sync"])
def mobile_sync(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    since = request.GET.get("since", "")
    kinds = ["sales", "inventory", "customers", "expenses", "purchases"]
    result: dict[str, Any] = {}
    for kind in kinds:
        records = list_records_since(user["workspaceId"], kind, since)
        if records:
            result[kind] = records
    return {"delta": result, "syncedAt": iso_now()}


@post(["mobile", "sync", "push"])
def mobile_sync_push(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return push_sync_operation(user, body)


@get(["mobile", "sync", "pull"])
def mobile_sync_pull(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    raw = request.GET.get("include", "")
    include: set[str] | None = None
    if raw.strip():
        include = {key.strip() for key in raw.split(",") if key.strip()}
    return {"bootstrap": bootstrap_payload(user, include)}


@get(["mobile", "dashboard"])
def mobile_dashboard(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    key = _cache_key(user["workspaceId"], "dashboard-kpis")
    return {"kpis": _cached_json(key, lambda: get_dashboard_kpis(user["workspaceId"]), ttl_seconds=60)}
