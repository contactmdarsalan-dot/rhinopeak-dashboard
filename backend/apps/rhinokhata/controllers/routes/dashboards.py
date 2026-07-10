"""
Dashboard Builder API routes — save, load, and manage dashboard layouts.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from . import get, post, delete
from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.security import make_id
from apps.rhinokhata.services.normalization_service import iso_now


def _get_workspace_id(user):
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")
    return workspace_id


@get(["dashboard", "layouts"])
def dashboard_layouts_list(request, body, user, **params):
    """List all saved dashboard layouts for the workspace."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = _get_workspace_id(user)

    layouts = list(collection("dashboard_layouts").find(
        {"workspaceId": workspace_id},
        {"_id": 0},
    ).sort("updatedAt", -1))
    return {"layouts": layouts, "total": len(layouts)}


@get(["dashboard", "layouts", ":layout_id"])
def dashboard_layout_get(request, body, user, layout_id, **params):
    """Get a specific dashboard layout by ID."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = _get_workspace_id(user)

    layout = collection("dashboard_layouts").find_one(
        {"workspaceId": workspace_id, "id": layout_id},
        {"_id": 0},
    )
    if not layout:
        raise AppError(404, "Dashboard layout not found.")
    return {"layout": layout}


@post(["dashboard", "layouts"])
def dashboard_layout_save(request, body, user, **params):
    """Create or update a dashboard layout."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = _get_workspace_id(user)

    if not body:
        raise AppError(400, "Request body is required.")

    layout_id = body.get("id") or make_id()
    name = body.get("name", "Default Layout")
    role = body.get("role", "owner")
    widgets = body.get("widgets", [])
    is_default = body.get("isDefault", False)

    now = iso_now()

    layout = {
        "id": layout_id,
        "workspaceId": workspace_id,
        "name": name,
        "role": role,
        "widgets": widgets,
        "isDefault": is_default,
        "updatedAt": now,
    }

    collection("dashboard_layouts").update_one(
        {"workspaceId": workspace_id, "id": layout_id},
        {"$set": layout},
        upsert=True,
    )

    if is_default:
        # Clear other defaults for this role
        collection("dashboard_layouts").update_many(
            {"workspaceId": workspace_id, "role": role, "id": {"$ne": layout_id}},
            {"$set": {"isDefault": False}},
        )

    return {"layout": layout, "message": "Layout saved"}


@delete(["dashboard", "layouts", ":layout_id"])
def dashboard_layout_delete(request, body, user, layout_id, **params):
    """Delete a dashboard layout."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = _get_workspace_id(user)

    result = collection("dashboard_layouts").delete_one(
        {"workspaceId": workspace_id, "id": layout_id},
    )
    if result.deleted_count == 0:
        raise AppError(404, "Layout not found.")
    return {"message": "Layout deleted"}


@get(["dashboard", "widgets-registry"])
def dashboard_widgets_registry(request, body, user, **params):
    """List all available dashboard widgets from the plugin registry."""
    if not user:
        raise AppError(401, "Authentication required.")
    try:
        from apps.rhinokhata.plugin_manager.registry import registry
        widgets = registry.get_widgets()
        return {"widgets": widgets, "total": len(widgets)}
    except Exception as exc:
        return {"widgets": [], "total": 0, "error": str(exc)}


@post(["dashboard", "layouts", ":layout_id", "widgets"])
def dashboard_layout_add_widget(request, body, user, layout_id, **params):
    """Add a widget to an existing layout."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = _get_workspace_id(user)

    if not body:
        raise AppError(400, "Request body is required.")

    widget_id = body.get("widgetId")
    if not widget_id:
        raise AppError(400, "widgetId is required.")

    layout = collection("dashboard_layouts").find_one(
        {"workspaceId": workspace_id, "id": layout_id},
    )
    if not layout:
        raise AppError(404, "Layout not found.")

    widgets = layout.get("widgets", [])
    # Check for duplicate
    if any(w.get("widgetId") == widget_id for w in widgets):
        return {"layout": layout, "message": "Widget already in layout"}

    widgets.append({
        "widgetId": widget_id,
        "x": body.get("x", 0),
        "y": body.get("y", len(widgets)),
        "w": body.get("w", 2),
        "h": body.get("h", 2),
        "pinned": body.get("pinned", False),
        "hidden": body.get("hidden", False),
    })

    collection("dashboard_layouts").update_one(
        {"workspaceId": workspace_id, "id": layout_id},
        {"$set": {"widgets": widgets, "updatedAt": iso_now()}},
    )
    layout["widgets"] = widgets
    return {"layout": layout, "message": "Widget added"}
