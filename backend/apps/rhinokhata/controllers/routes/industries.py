from __future__ import annotations

from typing import Any

from . import get, post
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.services.blueprint_service import (
    get_blueprint,
    get_blueprint_summary,
    get_industry_config_from_blueprint,
    get_recommended_plugins,
    install_blueprint,
    list_blueprints,
)


# ── Legacy /api/industries (backward-compatible, now backed by blueprints) ────

@get(["industries"])
def industry_list(request, body, user, **params):
    """List all industries — sourced from blueprint YAML files."""
    bp_list = list_blueprints()
    return {"industries": bp_list, "total": len(bp_list), "source": "blueprints"}


@get(["industries", ":slug"])
def industry_detail(request, body, user, slug, **params):
    """Get full industry config from blueprints."""
    bp = get_industry_config_from_blueprint(slug)
    if not bp:
        raise AppError(404, f"Industry '{slug}' not found")
    plugins = get_recommended_plugins(slug)
    return {
        "industry": {
            "slug": slug,
            "name": bp["name"],
            "description": bp["description"],
            "iconName": bp["iconName"],
            "color": bp["color"],
            "coreFeatures": [f for f in bp["features"] if f.get("core")],
            "premiumFeatures": [f for f in bp["features"] if not f.get("core")],
            "availablePlugins": plugins,
            "source": "blueprint",
        }
    }


@get(["industries", ":slug", "plugins"])
def industry_plugins(request, body, user, slug, **params):
    """List recommended plugins for a specific industry."""
    plugins = get_recommended_plugins(slug)
    return {"plugins": plugins, "total": len(plugins), "source": "blueprint"}


@get(["industries", "features", "all"])
def industry_all_features(request, body, user, **params):
    """Get features matrix across all industries for comparison."""
    matrix = {}
    for ind in list_blueprints():
        matrix[ind["slug"]] = {
            "coreFeatures": ind.get("features", []),
            "premiumFeatures": [],
        }
    return {"matrix": matrix, "source": "blueprints"}


# ── New /api/blueprints endpoints ────────────────────────────────────────────

@get(["blueprints"])
def blueprint_list(request, body, user, **params):
    """List all available industry blueprints with summary info."""
    bp_list = list_blueprints()
    return {
        "blueprints": bp_list,
        "total": len(bp_list),
    }


@get(["blueprints", ":slug"])
def blueprint_detail(request, body, user, slug, **params):
    """Get full blueprint detail for an industry."""
    bp = get_blueprint(slug)
    if not bp:
        raise AppError(404, f"Blueprint '{slug}' not found")
    result = {k: v for k, v in bp.items() if not k.startswith("_")}
    return {"blueprint": result}


@get(["blueprints", ":slug", "summary"])
def blueprint_summary(request, body, user, slug, **params):
    """Get install summary for a blueprint (what will be created)."""
    summary = get_blueprint_summary(slug)
    if not summary:
        raise AppError(404, f"Blueprint '{slug}' not found")
    return {"summary": summary}


@get(["blueprints", ":slug", "plugins"])
def blueprint_plugins(request, body, user, slug, **params):
    """Get recommended plugins for an industry blueprint."""
    plugins = get_recommended_plugins(slug)
    return {"plugins": plugins, "total": len(plugins)}


# ── Blueprint installation ───────────────────────────────────────────────────

@post(["workspace", "install-blueprint"])
def workspace_install_blueprint(request, body, user, **params):
    """Install an industry blueprint into the current workspace.

    Body:
      { "blueprint_slug": "hotel" }

    Creates roles, sets defaults, installs COA, configures dashboard.
    """
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    blueprint_slug = (body or {}).get("blueprint_slug")
    if not blueprint_slug:
        raise AppError(400, "blueprint_slug is required.")

    bp = get_blueprint(blueprint_slug)
    if not bp:
        raise AppError(404, f"Blueprint '{blueprint_slug}' not found. Available: {[s for s in list_blueprints()]}")

    result = install_blueprint(
        workspace_id=workspace_id,
        blueprint_slug=blueprint_slug,
        created_by=user.get("name", "system"),
    )
    return {
        "success": len(result.get("errors", [])) == 0,
        "result": result,
    }
