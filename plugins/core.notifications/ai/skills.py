"""
core.notifications — AI Skills
===============================
"""


def list_unread_notifications(params: dict, user_context: dict) -> dict:
    """AI skill: List unread notifications for the current user."""
    user_id = user_context.get("user_id")
    workspace_id = user_context.get("workspace_id")
    if not user_id:
        return {"success": False, "message": "User ID not available.", "data": []}
    try:
        from ..models import Notification
        result = Notification.find(
            recipient_user_id=user_id,
            status="pending",
            workspace_id=workspace_id,
            limit=50,
        )
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No unread notifications.", "data": []}
        lines = [f"You have {len(items)} unread notification(s):"]
        for n in items[:20]:
            lines.append(f"  \u2022 [{n.category}] {n.title} \u2014 {n.created_at[:19]}")
        return {"success": True, "message": "\n".join(lines), "data": [n.to_dict() for n in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed to list notifications: {e}", "data": []}


def list_notification_stats(params: dict, user_context: dict) -> dict:
    """AI skill: Show notification delivery stats for the workspace."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available.", "data": []}
    try:
        from ..models import Notification
        total = Notification.find(workspace_id=workspace_id, limit=1).get("total", 0)
        pending = Notification.find(workspace_id=workspace_id, status="pending", limit=1).get("total", 0)
        sent = Notification.find(workspace_id=workspace_id, status="sent", limit=1).get("total", 0)
        failed = Notification.find(workspace_id=workspace_id, status="failed", limit=1).get("total", 0)
        return {
            "success": True,
            "message": f"Notification stats: {total} total, {pending} pending, {sent} sent, {failed} failed.",
            "data": {"total": total, "pending": pending, "sent": sent, "failed": failed},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed to get stats: {e}"}


skills = {
    "list_unread_notifications": {
        "handler": list_unread_notifications,
        "description": "Lists unread notifications for the current user",
    },
    "list_notification_stats": {
        "handler": list_notification_stats,
        "description": "Shows notification delivery statistics for the workspace",
    },
}
