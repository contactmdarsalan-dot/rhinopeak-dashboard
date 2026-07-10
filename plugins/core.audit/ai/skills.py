"""
core.audit — AI Skills
=======================
"""


def list_recent_activity(params: dict, user_context: dict) -> dict:
    """AI skill: List recent audit activity for the workspace."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available.", "data": []}
    try:
        from ..models import AuditLog
        limit = params.get("limit", 20)
        result = AuditLog.find(workspace_id=workspace_id, limit=limit)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No recent activity.", "data": []}
        lines = [f"Recent {len(items)} activity entries:"]
        for log in items:
            lines.append(f"  \u2022 [{log.severity}] {log.action} {log.entity_type} \u2014 {log.created_at[:19]}")
        return {"success": True, "message": "\n".join(lines), "data": [log.to_dict() for log in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed to list activity: {e}", "data": []}


def get_entity_history(params: dict, user_context: dict) -> dict:
    """AI skill: Get audit history for a specific entity."""
    workspace_id = user_context.get("workspace_id")
    entity_type = params.get("entity_type", "")
    entity_id = params.get("entity_id", "")
    if not entity_type or not entity_id:
        return {"success": False, "message": "entity_type and entity_id are required.", "data": []}
    try:
        from ..models import AuditLog
        result = AuditLog.find(
            workspace_id=workspace_id,
            entity_type=entity_type,
            entity_id=entity_id,
            limit=50,
        )
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No audit history for {entity_type}/{entity_id}.", "data": []}
        return {"success": True, "message": f"Found {len(items)} entries.", "data": [log.to_dict() for log in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}", "data": []}


skills = {
    "list_recent_activity": {
        "handler": list_recent_activity,
        "description": "Shows recent audit activity for the workspace",
    },
    "get_entity_history": {
        "handler": get_entity_history,
        "description": "Gets audit history for a specific entity (e.g., sale, purchase, user)",
    },
}
