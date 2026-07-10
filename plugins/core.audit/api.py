"""
core.audit — REST API
======================
Audit log viewer, change diff viewer, retention management.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, response
from .models import AuditLog, AuditRetentionPolicy


# ── Audit Log ────────────────────────────────────────────

@api.get("/audit/log", permission="core.audit.view")
def list_audit_logs(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    entity_type = request.GET.get("entity_type")
    action = request.GET.get("action")
    severity = request.GET.get("severity")
    search = request.GET.get("search", "")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if entity_type:
        kwargs["entity_type"] = entity_type
    if action:
        kwargs["action"] = action
    if severity:
        kwargs["severity"] = severity
    if search:
        kwargs["search"] = search

    result = AuditLog.find(**kwargs)
    return response.ok(
        [log.to_dict() for log in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/audit/log/{log_id}", permission="core.audit.view")
def get_audit_log(request, log_id):
    log = AuditLog.find_by_id(log_id)
    if not log:
        return response.not_found("Audit log entry not found")
    return response.ok(log.to_dict())


@api.get("/audit/entity/{entity_type}/{entity_id}", permission="core.audit.view")
def get_entity_audit_trail(request, entity_type, entity_id):
    """Get all audit entries for a specific entity."""
    workspace_id = request.GET.get("workspace_id", "")
    result = AuditLog.find(
        workspace_id=workspace_id,
        entity_type=entity_type,
        entity_id=entity_id,
        limit=100,
    )
    return response.ok([log.to_dict() for log in result.get("items", [])])


# ── Retention Policy ────────────────────────────────────

@api.get("/audit/retention", permission="core.audit.retention.manage")
def get_retention_policy(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = AuditRetentionPolicy.find(workspace_id=workspace_id, limit=1)
    items = result.get("items", [])
    if items:
        return response.ok(items[0].to_dict())
    # Return default
    return response.ok({
        "retention_days": 365,
        "auto_purge_enabled": True,
        "archive_after_days": 90,
        "excluded_entity_types": [],
        "workspace_id": workspace_id,
    })


@api.put("/audit/retention", permission="core.audit.retention.manage")
def update_retention_policy(request):
    data = json.loads(request.body)
    workspace_id = data.get("workspace_id", "")
    result = AuditRetentionPolicy.find(workspace_id=workspace_id, limit=1)
    items = result.get("items", [])

    if items:
        policy = items[0]
        for key in ("retention_days", "auto_purge_enabled", "archive_after_days", "excluded_entity_types"):
            if key in data:
                setattr(policy, key, data[key])
        policy.save()
    else:
        policy = AuditRetentionPolicy.create(**data)

    return response.ok(policy.to_dict())


# ── Utility endpoint to log actions ──────────────────────

@api.post("/audit/log", permission="core.audit.view")
def log_audit_action(request):
    """Create an audit log entry programmatically."""
    data = json.loads(request.body)
    log = AuditLog.create(**data)
    return response.created(log.to_dict())
