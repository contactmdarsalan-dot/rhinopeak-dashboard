"""
Blueprint Engine — loads YAML industry blueprints, validates them,
and installs them (creates roles, settings, modules, dashboard, etc.)
"""
from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Any
from collections import OrderedDict

import yaml

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.security import make_id
from apps.rhinokhata.services.normalization_service import iso_now, slugify, require_text

logger = logging.getLogger(__name__)

# ── Paths ────────────────────────────────────────────────────────────────────

BLUEPRINTS_DIR = Path(__file__).resolve().parent.parent.parent.parent / "blueprints"
INDUSTRIES_DIR = BLUEPRINTS_DIR / "industries"
SCHEMA_PATH = BLUEPRINTS_DIR / "schemas" / "blueprint-schema.json"
COA_DIR = BLUEPRINTS_DIR / "coa"

# ── In-memory cache ──────────────────────────────────────────────────────────

_blueprint_cache: dict[str, dict[str, Any]] | None = None
_schema_cache: dict[str, Any] | None = None


# ── Schema loading ───────────────────────────────────────────────────────────

def _load_schema() -> dict[str, Any]:
    global _schema_cache
    if _schema_cache is not None:
        return _schema_cache
    try:
        import jsonschema
    except ImportError:
        logger.warning("jsonschema not installed — skipping blueprint validation")
        _schema_cache = {}
        return _schema_cache
    if not SCHEMA_PATH.exists():
        logger.warning("Blueprint schema not found at %s", SCHEMA_PATH)
        _schema_cache = {}
        return _schema_cache
    with open(SCHEMA_PATH, encoding="utf-8") as f:
        _schema_cache = json.load(f)
    return _schema_cache


def validate_blueprint(blueprint: dict[str, Any]) -> list[str]:
    """Validate a blueprint dict against the JSON schema. Returns list of errors."""
    schema = _load_schema()
    if not schema:
        return []
    try:
        import jsonschema
        validator = jsonschema.Draft7Validator(schema)
        errors = sorted(validator.iter_errors(blueprint), key=lambda e: e.path)
        return [f"{'.'.join(str(p) for p in e.path)}: {e.message}" for e in errors]
    except ImportError:
        return []
    except Exception as exc:
        return [f"Validation error: {exc}"]


# ── Blueprint loading ────────────────────────────────────────────────────────

def load_all_blueprints() -> dict[str, dict[str, Any]]:
    """Load all blueprints from YAML files into a slug→dict cache."""
    global _blueprint_cache
    if _blueprint_cache is not None:
        return _blueprint_cache

    blueprints: dict[str, dict[str, Any]] = OrderedDict()
    if not INDUSTRIES_DIR.exists():
        logger.warning("Blueprints directory not found at %s", INDUSTRIES_DIR)
        _blueprint_cache = blueprints
        return blueprints

    for yaml_file in sorted(INDUSTRIES_DIR.glob("*.yaml")):
        try:
            with open(yaml_file, encoding="utf-8") as f:
                docs = list(yaml.safe_load_all(f))
        except Exception as exc:
            logger.error("Failed to parse %s: %s", yaml_file.name, exc)
            continue

        for doc in docs:
            if doc is None:
                continue
            slug = doc.get("slug")
            if not slug:
                logger.warning("Blueprint in %s missing 'slug' — skipping", yaml_file.name)
                continue
            if slug in blueprints:
                logger.warning("Duplicate slug '%s' in %s — overwriting", slug, yaml_file.name)
            errors = validate_blueprint(doc)
            if errors:
                logger.warning("Blueprint '%s' (%s) has validation errors: %s", slug, yaml_file.name, errors)
            doc["_source_file"] = yaml_file.name
            blueprints[slug] = doc

    logger.info("Loaded %d industry blueprints", len(blueprints))
    _blueprint_cache = blueprints
    return blueprints


def reload_blueprints() -> dict[str, dict[str, Any]]:
    """Force reload blueprints from disk (dev/hot-reload helper)."""
    global _blueprint_cache
    _blueprint_cache = None
    return load_all_blueprints()


def get_blueprint(slug: str) -> dict[str, Any] | None:
    """Get a single blueprint by slug."""
    return load_all_blueprints().get(slug)


def list_blueprints() -> list[dict[str, Any]]:
    """List all blueprints with summary info (no full detail)."""
    result = []
    for slug, bp in load_all_blueprints().items():
        result.append({
            "slug": slug,
            "industry": bp.get("industry", slug),
            "description": bp.get("description", ""),
            "icon": bp.get("icon", "Building2"),
            "color": bp.get("color", "#6B7280"),
            "features": bp.get("features", []),
            "coreModuleCount": len(bp.get("core_modules", [])),
            "pluginCount": len(bp.get("recommended_plugins", [])),
            "roleCount": len(bp.get("roles", [])),
        })
    return result


def get_blueprint_summary(slug: str) -> dict[str, Any] | None:
    """Get a human-readable summary of what a blueprint will install."""
    bp = get_blueprint(slug)
    if not bp:
        return None
    return {
        "slug": bp["slug"],
        "industry": bp["industry"],
        "description": bp["description"],
        "icon": bp["icon"],
        "color": bp["color"],
        "coreModules": bp.get("core_modules", []),
        "roles": [{"name": r["name"], "description": r["description"]} for r in bp.get("roles", [])],
        "workflows": [{"key": w["key"], "name": w["name"]} for w in bp.get("workflows", [])],
        "inventoryCategories": bp.get("inventory_categories", []),
        "recommendedPlugins": bp.get("recommended_plugins", []),
        "reports": bp.get("reports", []),
        "dashboardWidgets": [w["title"] for w in bp.get("default_dashboard", {}).get("widgets", [])],
        "features": bp.get("features", []),
    }


def get_recommended_plugins(slug: str) -> list[dict[str, Any]]:
    """Get recommended plugins sorted by priority for a given industry."""
    bp = get_blueprint(slug)
    if not bp:
        return []
    plugins = bp.get("recommended_plugins", [])
    return sorted(plugins, key=lambda p: p.get("priority", 99))


def load_coa_template(template_name: str) -> list[dict[str, Any]] | None:
    """Load a chart-of-accounts template by name."""
    coa_path = COA_DIR / f"{template_name}.yaml"
    if not coa_path.exists():
        return None
    try:
        with open(coa_path, encoding="utf-8") as f:
            data = yaml.safe_load(f)
        return data.get("accounts", [])
    except Exception as exc:
        logger.error("Failed to load COA template %s: %s", template_name, exc)
        return None


# ── Blueprint installation ───────────────────────────────────────────────────

def install_blueprint(
    workspace_id: str,
    blueprint_slug: str,
    *,
    created_by: str = "system",
) -> dict[str, Any]:
    """
    Install a blueprint into an existing workspace.

    This is the core orchestration function that:
    1. Updates workspace category
    2. Creates industry-specific roles
    3. Updates workspace settings with blueprint defaults
    4. Seeds inventory categories
    5. Installs chart of accounts
    6. Configures dashboard widgets
    7. Seeds default reports
    8. Creates audit trail

    Returns a summary of everything that was installed.
    """
    bp = get_blueprint(blueprint_slug)
    if not bp:
        raise AppError(404, f"Blueprint '{blueprint_slug}' not found")

    now = iso_now()
    created = {"roles": 0, "inventoryCategories": 0, "coa": 0, "reports": 0}
    errors: list[str] = []

    # ── 1. Update workspace ──────────────────────────────────────────
    try:
        ws_col = collection("workspaces")
        ws_col.update_one(
            {"id": workspace_id},
            {"$set": {
                "category": bp["industry"],
                "industrySlug": blueprint_slug,
                "updatedAt": now,
            }},
        )
    except Exception as exc:
        errors.append(f"Failed to update workspace: {exc}")

    # ── 2. Create industry roles ─────────────────────────────────────
    for role_def in bp.get("roles", []):
        try:
            _create_blueprint_role(workspace_id, role_def, now)
            created["roles"] += 1
        except Exception as exc:
            errors.append(f"Failed to create role '{role_def.get('name')}': {exc}")

    # ── 3. Update settings with blueprint defaults ───────────────────
    try:
        _apply_settings_defaults(workspace_id, bp.get("default_settings", {}), blueprint_slug, now)
    except Exception as exc:
        errors.append(f"Failed to apply settings: {exc}")

    # ── 4. Seed inventory categories ────────────────────────────────
    for cat in bp.get("inventory_categories", []):
        try:
            collection("records").insert_one({
                "workspaceId": workspace_id,
                "kind": "inventory_categories",
                "id": make_id("icat"),
                "payload": {"name": cat},
                "createdAt": now,
                "updatedAt": now,
            })
            created["inventoryCategories"] += 1
        except Exception as exc:
            errors.append(f"Failed to create category '{cat}': {exc}")

    # ── 5. Install chart of accounts ─────────────────────────────────
    coa_config = bp.get("chart_of_accounts", {})
    template_name = coa_config.get("template")
    accounts = coa_config.get("accounts", [])
    if not accounts and template_name:
        accounts = load_coa_template(template_name) or []
    if not accounts and template_name:
        accounts = load_coa_template("nepal-standard") or []
    for acct in accounts:
        try:
            collection("records").insert_one({
                "workspaceId": workspace_id,
                "kind": "journal_entries",  # Re-use existing accounting schema
                "id": make_id("coa"),
                "payload": {
                    "type": "chart_of_accounts",
                    "code": acct.get("code"),
                    "name": acct.get("name"),
                    "accountType": acct.get("type"),
                    "group": acct.get("group"),
                    "active": True,
                    "system": False,
                },
                "createdAt": now,
                "updatedAt": now,
            })
            created["coa"] += 1
        except Exception as exc:
            errors.append(f"Failed to create account '{acct.get('name')}': {exc}")

    # ── 6. Store dashboard widget config ─────────────────────────────
    try:
        widgets = bp.get("default_dashboard", {}).get("widgets", [])
        collection("settings").update_one(
            {"workspaceId": workspace_id},
            {"$set": {
                "dashboardWidgets": [
                    {"component": w["component"], "title": w["title"], "size": w.get("size", "medium")}
                    for w in widgets
                ],
            }},
        )
    except Exception as exc:
        errors.append(f"Failed to configure dashboard: {exc}")

    # ── 7. Store recommended plugins reference ───────────────────────
    try:
        rec_plugins = bp.get("recommended_plugins", [])
        collection("settings").update_one(
            {"workspaceId": workspace_id},
            {"$set": {
                "recommendedPlugins": [p["slug"] for p in sorted(rec_plugins, key=lambda p: p.get("priority", 99))],
            }},
        )
    except Exception as exc:
        errors.append(f"Failed to store recommended plugins: {exc}")

    # ── 8. Audit trail ──────────────────────────────────────────────
    try:
        _create_audit(workspace_id, created_by, "Installed blueprint",
                       "System", f"Installed '{bp['industry']}' blueprint with {created['roles']} roles, {created['coa']} accounts")
    except Exception:
        pass

    return {
        "blueprint": blueprint_slug,
        "industry": bp["industry"],
        "created": created,
        "errors": errors,
        "installedAt": now,
    }


def _create_blueprint_role(workspace_id: str, role_def: dict[str, Any], now: str) -> dict[str, Any]:
    """Create a single role from a blueprint definition."""
    permissions = role_def.get("permissions", [])
    if permissions == ["all"]:
        from apps.rhinokhata.domain.constants import ALL_PERMISSIONS
        permissions = ALL_PERMISSIONS

    role = {
        "id": f"{workspace_id}-role-{slugify(role_def['name'])}",
        "workspaceId": workspace_id,
        "name": role_def["name"],
        "slug": slugify(role_def["name"]),
        "description": role_def.get("description", ""),
        "systemRole": False,
        "permissions": permissions,
        "createdBy": "blueprint_installer",
        "createdAt": now,
        "updatedAt": now,
    }
    collection("roles").insert_one(role)
    return role


def _apply_settings_defaults(workspace_id: str, defaults: dict[str, Any], blueprint_slug: str, now: str) -> None:
    """Apply blueprint default settings to workspace settings."""
    update: dict[str, Any] = {"updatedAt": now}
    field_map = {
        "currency": "currency",
        "timezone": "timezone",
        "fiscal_year_start": "fiscalYearStart",
        "date_format": "dateFormat",
        "tax_rate": "taxRate",
        "invoice_prefix": "invoicePrefix",
    }
    for yaml_key, settings_key in field_map.items():
        if yaml_key in defaults:
            update[settings_key] = defaults[yaml_key]

    if update:
        collection("settings").update_one(
            {"workspaceId": workspace_id},
            {"$set": update},
        )


def _create_audit(workspace_id: str, user_name: str, action: str, module: str, detail: str) -> None:
    """Create a simple audit log entry (inline, no circular imports)."""
    try:
        collection("records").insert_one({
            "workspaceId": workspace_id,
            "kind": "audit_logs",
            "id": make_id("aud"),
            "payload": {
                "user": user_name,
                "action": action,
                "module": module,
                "detail": detail,
            },
            "createdAt": iso_now(),
            "updatedAt": iso_now(),
        })
    except Exception:
        pass


# ── Backward compatibility adapter ───────────────────────────────────────────

def list_plugins_for_industry(slug: str) -> list[dict[str, Any]]:
    """List plugins for a specific industry (blueprint-backed)."""
    return get_recommended_plugins(slug)


def get_all_plugins_from_blueprints() -> list[dict[str, Any]]:
    """Deduplicated list of all plugins across all blueprints, with compatible industries."""
    seen: dict[str, dict[str, Any]] = {}
    for slug, bp in load_all_blueprints().items():
        for plugin in bp.get("recommended_plugins", []):
            pslug = plugin["slug"]
            if pslug not in seen:
                seen[pslug] = {
                    "slug": pslug,
                    "name": plugin.get("name", pslug.replace("_", " ").title()),
                    "description": plugin.get("description", ""),
                    "price": plugin.get("price", 0),
                    "compatibleIndustries": [],
                }
            seen[pslug]["compatibleIndustries"].append(slug)
    return list(seen.values())


def get_industry_config_from_blueprint(slug: str) -> dict[str, Any] | None:
    """Adapt blueprint data to match the old industry_registry_service format."""
    bp = get_blueprint(slug)
    if not bp:
        return None

    features = []
    for f in bp.get("features", []):
        features.append({
            "id": slugify(f),
            "name": f,
            "description": f,
            "core": True,
        })

    plugins = []
    for p in bp.get("recommended_plugins", []):
        plugins.append({
            "slug": p["slug"],
            "name": p["slug"].replace("_", " ").title(),
            "description": "",
            "price": 0,
        })

    return {
        "name": bp["industry"],
        "description": bp.get("description", ""),
        "iconName": bp.get("icon", "Building2"),
        "color": bp.get("color", "#6B7280"),
        "features": features,
        "plugins": plugins,
    }
