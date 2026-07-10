"""
core.audit — Data Models
==========================
AuditLog:       Individual audit event entry
RetentionPolicy: Data retention configuration per workspace
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


class AuditLog(Model):
    """Single audit event entry."""

    __collection__ = "audit_logs"
    __search_fields__ = ["action", "actor_name", "entity_type", "entity_id"]

    action: str = Field(str, required=True)  # created, updated, deleted, logged_in, etc.
    actor_id: str = Field(str, default="")
    actor_name: str = Field(str, default="")
    actor_email: str = Field(str, default="")
    entity_type: str = Field(str, default="")  # sale, purchase, user, settings, etc.
    entity_id: str = Field(str, default="")
    description: str = Field(str, default="")
    details: dict = Field(dict, default={})
    ip_address: str = Field(str, default="")
    user_agent: str = Field(str, default="")
    severity: str = Field(str, default="info")  # info, warning, error, critical
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)


class AuditRetentionPolicy(Model):
    """Data retention configuration per workspace."""

    __collection__ = "audit_retention_policies"

    retention_days: int = Field(int, default=365)
    auto_purge_enabled: bool = Field(bool, default=True)
    archive_after_days: int = Field(int, default=90)
    excluded_entity_types: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
