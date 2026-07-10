"""
Plugin management API routes.

Provides REST endpoints for the frontend to manage plugin lifecycle.
"""

from __future__ import annotations

from typing import Any

from . import get, post, delete, patch
from apps.rhinokhata.data.mongo import collection as mongo_collection
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.plugin_manager.exceptions import PluginError
from apps.rhinokhata.plugin_manager.manager import CORE_PLUGINS, manager
from apps.rhinokhata.plugin_manager.models import PluginStatus
from apps.rhinokhata.plugin_manager.registry import registry
from apps.rhinokhata.services.normalization_service import iso_now


def _db():
    return mongo_collection("workspace_plugins")


def _get_workspace_id(user):
    return user["workspaceId"]


def _serialize_plugin(p) -> dict:
    """Serialize a PluginInfo to a dict for API response."""
    return {
        "id": p.id,
        "name": p.name,
        "version": p.version,
        "status": p.status.value,
        "category": p.manifest.category if p.manifest else None,
        "author": p.manifest.author if p.manifest else None,
        "description": p.manifest.description if p.manifest else None,
        "license": p.manifest.license if p.manifest else None,
        "dependencies": p.dependencies,
        "dependents": p.dependents,
        "isCore": p.id in CORE_PLUGINS,
        "installedAt": p.installed_at.isoformat() if p.installed_at else None,
        "enabledAt": p.enabled_at.isoformat() if p.enabled_at else None,
        "error": p.error,
        "permissions": p.manifest.permissions if p.manifest else [],
        "menuCount": len(p.manifest.menu) if p.manifest else 0,
        "widgetCount": len(p.manifest.dashboardWidgets) if p.manifest else 0,
        "reportCount": len(p.manifest.reports) if p.manifest else 0,
    }


@get(["plugin", "list"])
def plugin_list(request, body, user, **params):
    """List all plugins with their status."""
    manager.discover()
    all_plugins = registry.list_all()
    return {
        "plugins": [_serialize_plugin(p) for p in sorted(all_plugins, key=lambda x: x.id)],
        "total": len(all_plugins),
        "coreCount": len([p for p in all_plugins if p.id in CORE_PLUGINS]),
        "enabledCount": len([p for p in all_plugins if p.status == PluginStatus.ENABLED]),
        "disabledCount": len([p for p in all_plugins if p.status == PluginStatus.DISABLED]),
        "errorCount": len([p for p in all_plugins if p.status == PluginStatus.ERROR]),
    }


@get(["plugin", "info", ":plugin_id"])
def plugin_info(request, body, user, plugin_id, **params):
    """Get detailed info for a specific plugin."""
    manager.discover()
    try:
        p = registry.get(plugin_id)
        return {"plugin": _serialize_plugin(p)}
    except PluginError as e:
        raise AppError(404, str(e))


@post(["plugin", "install", ":plugin_id"])
def plugin_install(request, body, user, plugin_id, **params):
    """Install a discovered plugin."""
    manager.discover()
    try:
        p = manager.install(plugin_id)
        return {"plugin": _serialize_plugin(p), "message": f"Installed {p.id} v{p.version}"}
    except PluginError as e:
        raise AppError(400, str(e))


@post(["plugin", "enable", ":plugin_id"])
def plugin_enable(request, body, user, plugin_id, **params):
    """Enable an installed/disabled plugin."""
    manager.discover()
    try:
        p = manager.enable(plugin_id)
        return {"plugin": _serialize_plugin(p), "message": f"Enabled {p.id}"}
    except PluginError as e:
        raise AppError(400, str(e))


@post(["plugin", "disable", ":plugin_id"])
def plugin_disable(request, body, user, plugin_id, **params):
    """Disable an enabled plugin."""
    manager.discover()
    try:
        p = manager.disable(plugin_id)
        return {"plugin": _serialize_plugin(p), "message": f"Disabled {p.id}"}
    except PluginError as e:
        raise AppError(400, str(e))


@delete(["plugin", "uninstall", ":plugin_id"])
def plugin_uninstall(request, body, user, plugin_id, **params):
    """Uninstall a plugin."""
    manager.discover()
    try:
        manager.uninstall(plugin_id)
        return {"message": f"Uninstalled {plugin_id}"}
    except PluginError as e:
        raise AppError(400, str(e))


@get(["plugin", "routes"])
def plugin_routes(request, body, user, **params):
    """List all registered plugin routes."""
    return {"routes": registry.get_routes()}


@get(["plugin", "permissions"])
def plugin_permissions(request, body, user, **params):
    """List all registered plugin permissions."""
    perms = registry.get_all_permissions()
    return {"permissions": sorted(perms), "total": len(perms)}


@get(["plugin", "menu"])
def plugin_menu(request, body, user, **params):
    """Get the full plugin menu tree."""
    return {"menu": registry.get_menu_tree()}


@get(["plugin", "widgets"])
def plugin_widgets(request, body, user, **params):
    """List all registered dashboard widgets."""
    return {"widgets": registry.get_widgets()}


@get(["plugin", "reports"])
def plugin_reports(request, body, user, **params):
    """List all registered reports."""
    return {"reports": registry.get_reports()}


@get(["plugin", "ai-skills"])
def plugin_ai_skills(request, body, user, **params):
    """List all registered AI skills."""
    return {"aiSkills": registry.get_ai_skills()}


@post(["plugin", "discover"])
def plugin_discover(request, body, user, **params):
    """Force re-discovery of all plugins."""
    manager.discover()
    return {"message": "Discovery complete", "total": len(registry.list_all())}


@get(["plugin", "available"])
def plugin_available(request, body, user, **params):
    """List all available plugins from the plugin_definitions collection, optionally filtered by industry."""
    definitions = mongo_collection("plugin_definitions")
    industry = request.GET.get("industry")
    query: dict[str, Any] = {}
    if industry:
        query["$or"] = [
            {"compatibleIndustries": industry},
            {"compatibleIndustries": {"$exists": True, "$eq": []}},
        ]
    plugins = list(definitions.find(query, {"_id": 0}).sort("name", 1))
    return {"plugins": plugins, "total": len(plugins)}


@get(["plugin", "installed"])
def plugin_installed(request, body, user, **params):
    """List all installed plugins for the current workspace."""
    workspace_id = _get_workspace_id(user)
    installed = list(_db().find(
        {"workspaceId": workspace_id},
        {"_id": 0},
    ).sort("installedAt", -1))
    return {"plugins": installed, "total": len(installed)}


@post(["plugin", "workspace", "install", ":plugin_id"])
def plugin_workspace_install(request, body, user, plugin_id, **params):
    """Install a plugin from the plugin_definitions collection for the current workspace."""
    workspace_plugins = _db()
    workspace_id = _get_workspace_id(user)

    definition = mongo_collection("plugin_definitions").find_one({"slug": plugin_id})
    if not definition:
        raise AppError(404, f"Plugin '{plugin_id}' not found in registry")

    existing = workspace_plugins.find_one({"workspaceId": workspace_id, "pluginSlug": plugin_id})
    if existing:
        raise AppError(400, f"Plugin '{plugin_id}' is already installed")

    # Install through plugin manager lifecycle
    manager.discover()
    try:
        p = manager.install(plugin_id)
    except PluginError as e:
        raise AppError(400, f"Manager install failed: {e}")

    # Enable through plugin manager lifecycle (best-effort)
    try:
        manager.enable(plugin_id)
    except Exception:
        pass

    # Record workspace-level status
    now = iso_now()
    entry = {
        "workspaceId": workspace_id,
        "pluginSlug": plugin_id,
        "status": "enabled",
        "installedAt": now,
        "enabledAt": now,
        "config": {},
    }
    workspace_plugins.insert_one(entry)
    return {
        "plugin": {"pluginSlug": plugin_id, "status": "enabled", "installedAt": now},
        "message": f"Installed {definition.get('name', plugin_id)}",
    }


@post(["plugin", "workspace", "enable", ":plugin_id"])
def plugin_workspace_enable(request, body, user, plugin_id, **params):
    """Enable an installed plugin for the current workspace."""
    workspace_plugins = _db()
    workspace_id = _get_workspace_id(user)

    existing = workspace_plugins.find_one({"workspaceId": workspace_id, "pluginSlug": plugin_id})
    if not existing:
        raise AppError(404, f"Plugin '{plugin_id}' is not installed")
    if existing.get("status") == "enabled":
        return {"message": f"Plugin '{plugin_id}' is already enabled"}

    now = iso_now()
    workspace_plugins.update_one(
        {"workspaceId": workspace_id, "pluginSlug": plugin_id},
        {"$set": {"status": "enabled", "enabledAt": now}},
    )
    return {"plugin": {"pluginSlug": plugin_id, "status": "enabled"}, "message": f"Enabled {plugin_id}"}


@post(["plugin", "workspace", "disable", ":plugin_id"])
def plugin_workspace_disable(request, body, user, plugin_id, **params):
    """Disable an enabled plugin for the current workspace."""
    workspace_plugins = _db()
    workspace_id = _get_workspace_id(user)

    existing = workspace_plugins.find_one({"workspaceId": workspace_id, "pluginSlug": plugin_id})
    if not existing:
        raise AppError(404, f"Plugin '{plugin_id}' is not installed")
    if existing.get("status") != "enabled":
        return {"message": f"Plugin '{plugin_id}' is not enabled"}

    workspace_plugins.update_one(
        {"workspaceId": workspace_id, "pluginSlug": plugin_id},
        {"$set": {"status": "disabled"}},
    )
    return {"plugin": {"pluginSlug": plugin_id, "status": "disabled"}, "message": f"Disabled {plugin_id}"}


@delete(["plugin", "workspace", "remove", ":plugin_id"])
def plugin_workspace_remove(request, body, user, plugin_id, **params):
    """Remove (uninstall) a plugin from the current workspace."""
    workspace_plugins = _db()
    workspace_id = _get_workspace_id(user)

    existing = workspace_plugins.find_one_and_delete(
        {"workspaceId": workspace_id, "pluginSlug": plugin_id},
    )
    if not existing:
        raise AppError(404, f"Plugin '{plugin_id}' is not installed")
    return {"message": f"Removed {plugin_id}"}
