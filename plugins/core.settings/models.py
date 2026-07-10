"""
core.settings — Data Models
=============================
WorkspaceSetting:   Key-value settings per workspace
FeatureFlag:        Feature flags per workspace
Localization:       Localization configuration
BrandingConfig:     Branding/theme configuration
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


class WorkspaceSetting(Model):
    """Key-value setting for a workspace."""

    __collection__ = "settings_workspace"
    __search_fields__ = ["key", "category"]

    key: str = Field(str, required=True)
    value: object = Field(default=None)
    category: str = Field(str, default="general")
    description: str = Field(str, default="")
    is_encrypted: bool = Field(bool, default=False)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class FeatureFlag(Model):
    """Feature flag for workspace-level gating."""

    __collection__ = "settings_feature_flags"
    __search_fields__ = ["key", "name"]

    key: str = Field(str, required=True)
    name: str = Field(str, default="")
    description: str = Field(str, default="")
    enabled: bool = Field(bool, default=False)
    enabled_for_roles: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class Localization(Model):
    """Localization configuration per workspace."""

    __collection__ = "settings_localization"

    locale: str = Field(str, default="en")  # en, ne (Nepali), hi (Hindi)
    date_format: str = Field(str, default="DD-MM-YYYY")
    time_format: str = Field(str, default="HH:mm")
    timezone: str = Field(str, default="Asia/Kolkata")
    currency: str = Field(str, default="INR")
    calendar_system: str = Field(str, default="gregorian")  # gregorian, nepali (B.S.)
    first_day_of_week: int = Field(int, default=1)  # 1=Monday
    decimal_separator: str = Field(str, default=".")
    thousands_separator: str = Field(str, default=",")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class BrandingConfig(Model):
    """Branding/theme configuration per workspace."""

    __collection__ = "settings_branding"

    company_name: str = Field(str, default="")
    logo_url: str = Field(str, default="")
    favicon_url: str = Field(str, default="")
    primary_color: str = Field(str, default="#2563eb")
    secondary_color: str = Field(str, default="#64748b")
    accent_color: str = Field(str, default="#f59e0b")
    custom_css: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
