"""
core.settings — REST API
==========================
Settings CRUD, feature flags, localization, branding.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import BrandingConfig, FeatureFlag, Localization, WorkspaceSetting


# ── Workspace Settings ───────────────────────────────────

@api.get("/settings", permission="core.settings.view")
def list_settings(request):
    workspace_id = request.GET.get("workspace_id", "")
    category = request.GET.get("category")
    kwargs = {"workspace_id": workspace_id, "limit": 100}
    if category:
        kwargs["category"] = category
    result = WorkspaceSetting.find(**kwargs)
    settings_dict = {s.key: s.to_dict() for s in result.get("items", [])}
    return response.ok(settings_dict)


@api.get("/settings/{key}", permission="core.settings.view")
def get_setting(request, key):
    workspace_id = request.GET.get("workspace_id", "")
    result = WorkspaceSetting.find(workspace_id=workspace_id, key=key, limit=1)
    items = result.get("items", [])
    if not items:
        return response.not_found(f"Setting '{key}' not found")
    return response.ok(items[0].to_dict())


@api.put("/settings/{key}", permission="core.settings.edit")
def update_setting(request, key):
    data = json.loads(request.body)
    workspace_id = data.get("workspace_id", "")
    value = data.get("value")
    result = WorkspaceSetting.find(workspace_id=workspace_id, key=key, limit=1)
    items = result.get("items", [])
    if items:
        s = items[0]
        s.value = value
        if "category" in data:
            s.category = data["category"]
        if "description" in data:
            s.description = data["description"]
        s.save()
    else:
        s = WorkspaceSetting.create(
            key=key, value=value,
            category=data.get("category", "general"),
            description=data.get("description", ""),
            workspace_id=workspace_id,
        )

    event.publish("core.settings.updated", {
        "key": key, "workspace_id": workspace_id,
        "settings": {key: value},
    })
    return response.ok(s.to_dict())


@api.delete("/settings/{key}", permission="core.settings.edit")
def delete_setting(request, key):
    workspace_id = request.GET.get("workspace_id", "")
    result = WorkspaceSetting.find(workspace_id=workspace_id, key=key, limit=1)
    items = result.get("items", [])
    if not items:
        return response.not_found(f"Setting '{key}' not found")
    items[0].delete()
    return response.ok({"deleted": key})


# ── Feature Flags ────────────────────────────────────────

@api.get("/settings/features", permission="core.settings.feature_flags.manage")
def list_feature_flags(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = FeatureFlag.find(workspace_id=workspace_id, limit=100)
    return response.ok([f.to_dict() for f in result.get("items", [])])


@api.post("/settings/features", permission="core.settings.feature_flags.manage")
def create_feature_flag(request):
    data = json.loads(request.body)
    flag = FeatureFlag.create(**data)
    return response.created(flag.to_dict())


@api.put("/settings/features/{flag_id}", permission="core.settings.feature_flags.manage")
def update_feature_flag(request, flag_id):
    data = json.loads(request.body)
    flag = FeatureFlag.find_by_id(flag_id)
    if not flag:
        return response.not_found("Feature flag not found")
    for key in ("enabled", "name", "description", "enabled_for_roles"):
        if key in data:
            setattr(flag, key, data[key])
    flag.save()

    event.publish("core.settings.feature_flag.changed", {
        "flag_id": flag_id,
        "key": flag.key,
        "enabled": flag.enabled,
        "workspace_id": flag.workspace_id,
    })
    return response.ok(flag.to_dict())


@api.delete("/settings/features/{flag_id}", permission="core.settings.feature_flags.manage")
def delete_feature_flag(request, flag_id):
    flag = FeatureFlag.find_by_id(flag_id)
    if not flag:
        return response.not_found("Feature flag not found")
    flag.delete()
    return response.ok({"deleted": flag_id})


# ── Localization ─────────────────────────────────────────

@api.get("/settings/localization", permission="core.settings.localization.manage")
def get_localization(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = Localization.find(workspace_id=workspace_id, limit=1)
    items = result.get("items", [])
    if items:
        return response.ok(items[0].to_dict())
    return response.ok({
        "locale": "en", "date_format": "DD-MM-YYYY", "time_format": "HH:mm",
        "timezone": "Asia/Kolkata", "currency": "INR",
        "calendar_system": "gregorian", "first_day_of_week": 1,
        "decimal_separator": ".", "thousands_separator": ",",
        "workspace_id": workspace_id,
    })


@api.put("/settings/localization", permission="core.settings.localization.manage")
def update_localization(request):
    data = json.loads(request.body)
    workspace_id = data.get("workspace_id", "")
    result = Localization.find(workspace_id=workspace_id, limit=1)
    items = result.get("items", [])
    if items:
        loc = items[0]
        for key in ("locale", "date_format", "time_format", "timezone", "currency",
                     "calendar_system", "first_day_of_week", "decimal_separator", "thousands_separator"):
            if key in data:
                setattr(loc, key, data[key])
        loc.save()
    else:
        loc = Localization.create(**data)
    return response.ok(loc.to_dict())


# ── Branding ─────────────────────────────────────────────

@api.get("/settings/branding", permission="core.settings.branding.manage")
def get_branding(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = BrandingConfig.find(workspace_id=workspace_id, limit=1)
    items = result.get("items", [])
    if items:
        return response.ok(items[0].to_dict())
    return response.ok({
        "company_name": "", "logo_url": "", "favicon_url": "",
        "primary_color": "#2563eb", "secondary_color": "#64748b",
        "accent_color": "#f59e0b", "custom_css": "",
        "workspace_id": workspace_id,
    })


@api.put("/settings/branding", permission="core.settings.branding.manage")
def update_branding(request):
    data = json.loads(request.body)
    workspace_id = data.get("workspace_id", "")
    result = BrandingConfig.find(workspace_id=workspace_id, limit=1)
    items = result.get("items", [])
    if items:
        brand = items[0]
        for key in ("company_name", "logo_url", "favicon_url", "primary_color",
                     "secondary_color", "accent_color", "custom_css"):
            if key in data:
                setattr(brand, key, data[key])
        brand.save()
    else:
        brand = BrandingConfig.create(**data)
    return response.ok(brand.to_dict())
