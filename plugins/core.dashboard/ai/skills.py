"""
core.dashboard — AI Skills
============================
"""


def show_dashboard(params: dict, user_context: dict) -> dict:
    """AI skill: Show the user's dashboard with widget data."""
    workspace_id = user_context.get("workspace_id")
    user_id = user_context.get("user_id")
    if not workspace_id or not user_id:
        return {"success": False, "message": "User/workspace context not available."}
    try:
        from ..models import DashboardKPI, DashboardLayout, WidgetDefinition

        widgets = WidgetDefinition.find(workspace_id=workspace_id, is_active=True, limit=50)
        kpis = DashboardKPI.find(workspace_id=workspace_id, limit=20)
        layout = DashboardLayout.find(workspace_id=workspace_id, user_id=user_id, limit=1)

        widget_list = widgets.get("items", [])
        kpi_list = kpis.get("items", [])

        if not widget_list and not kpi_list:
            return {"success": True, "message": "Your dashboard is empty. Add widgets to get started.", "data": {}}

        lines = [f"Dashboard ({len(widget_list)} widgets, {len(kpi_list)} KPIs):"]
        for k in kpi_list[:10]:
            arrow = "▲" if k.trend == "up" else ("▼" if k.trend == "down" else "→")
            lines.append(f"  \u2022 {k.label}: {k.value:.1f}{k.unit} {arrow} ({k.change_pct:+.1f}%)")

        return {
            "success": True,
            "message": "\n".join(lines),
            "data": {
                "widgets": [w.to_dict() for w in widget_list],
                "kpis": [k.to_dict() for k in kpi_list],
            },
        }
    except Exception as e:
        return {"success": False, "message": f"Failed to load dashboard: {e}"}


def get_key_metrics(params: dict, user_context: dict) -> dict:
    """AI skill: Show key business metrics."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import DashboardKPI
        kpis = DashboardKPI.find(workspace_id=workspace_id, limit=20)
        items = kpis.get("items", [])
        if not items:
            return {"success": True, "message": "No metrics configured yet.", "data": []}

        lines = [f"Key metrics ({len(items)}):"]
        for k in items:
            arrow = "▲" if k.trend == "up" else ("▼" if k.trend == "down" else "→")
            lines.append(f"  \u2022 {k.label}: {k.value:.1f}{k.unit} {arrow} ({k.change_pct:+.1f}%)")
        return {"success": True, "message": "\n".join(lines), "data": [k.to_dict() for k in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_dashboard": {
        "handler": show_dashboard,
        "description": "Returns the user's default dashboard layout with widget data",
    },
    "get_key_metrics": {
        "handler": get_key_metrics,
        "description": "Shows key business metrics from all active dashboard widgets",
    },
}
