"""
Marketplace API routes.

Provides REST endpoints for browsing, publishing, and installing
plugins from the Rhino Marketplace.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from django.http import FileResponse

from apps.rhinokhata.controllers.routes import get, post, delete, patch
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.plugin_manager.marketplace import (
    MarketplaceError,
    PackageNotFoundError,
    VersionConflictError,
    store as marketplace_store,
)
from apps.rhinokhata.plugin_manager.manager import manager
from apps.rhinokhata.services.blueprint_service import (
    get_all_plugins_from_blueprints,
    list_plugins_for_industry,
)


@get(["marketplace", "search"])
def marketplace_search(request, body, user, **params):
    """Search the marketplace for plugins."""
    query = request.GET.get("q")
    category = request.GET.get("category")
    industry = request.GET.get("industry")
    license_type = request.GET.get("license")
    limit = int(request.GET.get("limit", "20"))

    all_plugins = get_all_plugins_from_blueprints()

    results = all_plugins
    if query:
        ql = query.lower()
        results = [p for p in results if ql in p["name"].lower() or ql in p["description"].lower()]
    if industry:
        results = [p for p in results if industry in p.get("compatibleIndustries", [])]
    if category:
        results = [p for p in results if p.get("category") == category]

    return {"plugins": results[:limit], "total": len(results)}


@get(["marketplace", "list"])
def marketplace_list(request, body, user, **params):
    """List all plugins on the marketplace (by industry)."""
    industry = request.GET.get("industry")
    if industry:
        plugins = list_plugins_for_industry(industry)
    else:
        plugins = get_all_plugins_from_blueprints()
    return {"plugins": plugins, "total": len(plugins)}


@get(["marketplace", "categories"])
def marketplace_categories(request, body, user, **params):
    """List all available categories."""
    plugins = get_all_plugins_from_blueprints()
    cats = sorted(set(p.get("category", "General") for p in plugins))
    return {"categories": cats}


@get(["marketplace", "plugin", ":plugin_id"])
def marketplace_plugin_detail(request, body, user, plugin_id, **params):
    """Get detailed info for a marketplace plugin (all versions)."""
    if plugin_id not in marketplace_store._index:
        raise AppError(404, f"Plugin '{plugin_id}' not found in marketplace")

    plugin = marketplace_store._index[plugin_id]
    versions = sorted(
        plugin.get("versions", {}).values(),
        key=lambda v: v.get("publishedAt", ""),
        reverse=True,
    )
    return {
        "plugin": {
            "id": plugin["id"],
            "title": plugin["title"],
            "description": plugin["description"],
            "author": plugin["author"],
            "category": plugin["category"],
            "license": plugin["license"],
            "price": plugin["price"],
            "createdAt": plugin["createdAt"],
            "latestVersion": plugin.get("version"),
            "versions": versions,
        }
    }


@post(["marketplace", "install", ":plugin_id"])
def marketplace_install(request, body, user, plugin_id, **params):
    """Install a plugin from the marketplace."""
    version = body.get("version")

    pkg_info = marketplace_store.get_package(plugin_id, version)
    if not pkg_info:
        raise AppError(404, f"Package '{plugin_id}' v{version or 'latest'} not found")

    pkg_path = marketplace_store.get_package_path(plugin_id, version)
    if not pkg_path:
        raise AppError(404, f"Package file for '{plugin_id}' not found")

    try:
        marketplace_dir = Path("marketplace") / plugin_id
        marketplace_dir.mkdir(parents=True, exist_ok=True)

        import zipfile
        import shutil
        with zipfile.ZipFile(pkg_path, "r") as zf:
            zf.extractall(marketplace_dir)

        manager.discover()
        p = manager.install(plugin_id)

        marketplace_store.record_download(plugin_id, version or p.version)

        return {
            "message": f"Installed {plugin_id} v{p.version}",
            "plugin": {"id": p.id, "name": p.name, "version": p.version},
        }
    except Exception as e:
        raise AppError(400, str(e))


@post(["marketplace", "publish"])
def marketplace_publish(request, body, user, **params):
    """Publish a plugin package to the marketplace."""
    plugin_id = body.get("pluginId")
    package_path = body.get("packagePath")

    if not plugin_id:
        raise AppError(400, "pluginId is required")

    pkg = Path(package_path) if package_path else Path("plugins") / plugin_id
    if not pkg.exists():
        raise AppError(400, f"Package path '{pkg}' does not exist")

    try:
        entry = marketplace_store.publish(
            plugin_id=plugin_id,
            package_path=pkg,
            author_id=user.get("id") if user else None,
        )
        return {"message": f"Published {plugin_id} v{entry['version']}", "package": entry}
    except (MarketplaceError, VersionConflictError) as e:
        raise AppError(400, str(e))


@delete(["marketplace", "plugin", ":plugin_id", ":version"])
def marketplace_deprecate(request, body, user, plugin_id, version, **params):
    """Deprecate a specific version of a plugin."""
    reason = body.get("reason", "No reason provided")
    try:
        marketplace_store.deprecate_version(plugin_id, version, reason)
        return {"message": f"Deprecated {plugin_id} v{version}"}
    except PackageNotFoundError as e:
        raise AppError(404, str(e))


@get(["marketplace", "plugin", ":plugin_id", "download"])
def marketplace_download(request, body, user, plugin_id, version=None, **params):
    """Get download URL/info for a plugin."""
    pkg_info = marketplace_store.get_package(plugin_id, version)
    if not pkg_info:
        raise AppError(404, f"Package '{plugin_id}' not found")
    return {
        "downloadUrl": f"/api/marketplace/plugin/{plugin_id}/{pkg_info['version']}/package.zip",
        "version": pkg_info["version"],
        "checksum": None,
    }


@get(["marketplace", "plugin", ":plugin_id", ":version", "package.zip"])
def marketplace_download_package(request, body, user, plugin_id, version, **params):
    """Serve the actual plugin package zip file."""
    pkg_path = marketplace_store.get_package_path(plugin_id, version)
    if not pkg_path:
        raise AppError(404, f"Package '{plugin_id}' v{version} not found")
    return FileResponse(
        open(pkg_path, "rb"),
        as_attachment=True,
        filename=f"{plugin_id}-v{version}.zip",
    )
