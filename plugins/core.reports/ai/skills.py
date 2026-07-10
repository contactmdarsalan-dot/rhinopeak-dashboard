"""
core.reports — AI Skills
==========================
"""


def list_available_reports(params: dict, user_context: dict) -> dict:
    """AI skill: List all available reports for the workspace."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available.", "data": []}
    try:
        from ..models import ReportDefinition
        result = ReportDefinition.find(workspace_id=workspace_id, limit=100)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No reports available.", "data": []}
        lines = [f"Available reports ({len(items)}):"]
        for r in items:
            formats = ", ".join(r.allowed_formats).upper()
            lines.append(f"  \u2022 {r.name} [{r.category}] \u2014 {formats}")
        return {"success": True, "message": "\n".join(lines), "data": [r.to_dict() for r in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}", "data": []}


def list_scheduled_reports(params: dict, user_context: dict) -> dict:
    """AI skill: List all scheduled reports."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available.", "data": []}
    try:
        from ..models import ScheduledReport
        result = ScheduledReport.find(workspace_id=workspace_id, limit=50)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No scheduled reports.", "data": []}
        lines = [f"Scheduled reports ({len(items)}):"]
        for s in items:
            active = "active" if s.is_active else "inactive"
            lines.append(f"  \u2022 {s.report_name} \u2014 {s.cron_expression} [{active}]")
        return {"success": True, "message": "\n".join(lines), "data": [s.to_dict() for s in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}", "data": []}


skills = {
    "list_available_reports": {
        "handler": list_available_reports,
        "description": "Lists all available reports for the workspace with formats",
    },
    "list_scheduled_reports": {
        "handler": list_scheduled_reports,
        "description": "Lists all scheduled report configurations",
    },
}
