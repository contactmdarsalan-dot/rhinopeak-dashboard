"""
core.dashboard — REST API
===========================
Widget CRUD, layout management, KPI retrieval.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import DashboardKPI, DashboardLayout, WidgetDefinition


# ── Widgets ──────────────────────────────────────────────

@api.get("/dashboard/widgets", permission="core.dashboard.view")
def list_widgets(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = WidgetDefinition.find(workspace_id=workspace_id, limit=100)
    return response.ok([w.to_dict() for w in result.get("items", [])])


@api.get("/dashboard/widgets/{widget_id}", permission="core.dashboard.view")
def get_widget(request, widget_id):
    w = WidgetDefinition.find_by_id(widget_id)
    if not w:
        return response.not_found("Widget not found")
    return response.ok(w.to_dict())


@api.post("/dashboard/widgets", permission="core.dashboard.widget.add")
def create_widget(request):
    data = json.loads(request.body)
    widget = WidgetDefinition.create(**data)
    return response.created(widget.to_dict())


@api.put("/dashboard/widgets/{widget_id}", permission="core.dashboard.edit")
def update_widget(request, widget_id):
    data = json.loads(request.body)
    widget = WidgetDefinition.find_by_id(widget_id)
    if not widget:
        return response.not_found("Widget not found")
    if widget.is_system_widget:
        return response.error("Cannot modify system widgets", code="SYSTEM_WIDGET")
    for key in ("title", "widget_type", "data_source", "config", "size",
                 "refresh_interval", "is_active"):
        if key in data:
            setattr(widget, key, data[key])
    widget.save()
    return response.ok(widget.to_dict())


@api.delete("/dashboard/widgets/{widget_id}", permission="core.dashboard.widget.remove")
def delete_widget(request, widget_id):
    widget = WidgetDefinition.find_by_id(widget_id)
    if not widget:
        return response.not_found("Widget not found")
    widget.delete()
    return response.ok({"deleted": widget_id})


# ── Layout ───────────────────────────────────────────────

@api.get("/dashboard/layout", permission="core.dashboard.view")
def get_layout(request):
    """Get the current user's dashboard layout."""
    workspace_id = request.GET.get("workspace_id", "")
    user_id = request.GET.get("user_id", "")
    if not user_id:
        return response.error("user_id is required", code="MISSING_PARAM")

    result = DashboardLayout.find(workspace_id=workspace_id, user_id=user_id, limit=1)
    items = result.get("items", [])
    if items:
        return response.ok(items[0].to_dict())

    # Return default layout with all active widgets
    widgets = WidgetDefinition.find(workspace_id=workspace_id, is_active=True, limit=100)
    widget_list = widgets.get("items", [])
    default_layout = {
        "user_id": user_id,
        "workspace_id": workspace_id,
        "layout": [
            {"widget_id": w._id, "x": i % 3 * 4, "y": i // 3 * 2, "w": 4, "h": 2}
            for i, w in enumerate(widget_list[:6])
        ],
        "is_default": True,
    }
    return response.ok(default_layout)


@api.put("/dashboard/layout", permission="core.dashboard.layout.save")
def save_layout(request):
    """Save the user's dashboard layout."""
    data = json.loads(request.body)
    workspace_id = data.get("workspace_id", "")
    user_id = data.get("user_id", "")

    result = DashboardLayout.find(workspace_id=workspace_id, user_id=user_id, limit=1)
    items = result.get("items", [])

    if items:
        layout = items[0]
        layout.layout = data.get("layout", layout.layout)
        layout.is_default = data.get("is_default", False)
        layout.save()
    else:
        layout = DashboardLayout.create(
            user_id=user_id,
            layout=data.get("layout", []),
            is_default=data.get("is_default", False),
            workspace_id=workspace_id,
        )

    return response.ok(layout.to_dict())


# ── KPIs ─────────────────────────────────────────────────

@api.get("/dashboard/kpis", permission="core.dashboard.view")
def list_kpis(request):
    """Get all KPIs for the dashboard."""
    workspace_id = request.GET.get("workspace_id", "")
    result = DashboardKPI.find(workspace_id=workspace_id, limit=50)
    return response.ok([k.to_dict() for k in result.get("items", [])])


@api.post("/dashboard/kpis", permission="core.dashboard.edit")
def create_or_update_kpi(request):
    """Create or update a KPI value."""
    data = json.loads(request.body)
    workspace_id = data.get("workspace_id", "")
    key = data.get("key", "")

    result = DashboardKPI.find(workspace_id=workspace_id, key=key, limit=1)
    items = result.get("items", [])

    if items:
        kpi = items[0]
        kpi.previous_value = kpi.value
        kpi.value = data.get("value", kpi.value)
        kpi.label = data.get("label", kpi.label)
        kpi.unit = data.get("unit", kpi.unit)
        kpi.icon = data.get("icon", kpi.icon)
        if kpi.previous_value and kpi.previous_value != 0:
            kpi.change_pct = ((kpi.value - kpi.previous_value) / abs(kpi.previous_value)) * 100
        kpi.trend = "up" if kpi.change_pct > 0 else ("down" if kpi.change_pct < 0 else "stable")
        kpi.save()
    else:
        kpi = DashboardKPI.create(**data)

    return response.ok(kpi.to_dict())


# ── Dashboard Data ───────────────────────────────────────

@api.get("/dashboard/data", permission="core.dashboard.view")
def get_dashboard_data(request):
    """Get complete dashboard data: widgets + layout + KPIs."""
    workspace_id = request.GET.get("workspace_id", "")
    user_id = request.GET.get("user_id", "")

    widgets = WidgetDefinition.find(workspace_id=workspace_id, is_active=True, limit=100)
    kpis = DashboardKPI.find(workspace_id=workspace_id, limit=50)

    layout_result = DashboardLayout.find(workspace_id=workspace_id, user_id=user_id, limit=1)
    layout_items = layout_result.get("items", [])
    layout = layout_items[0].to_dict() if layout_items else {
        "layout": [], "is_default": True, "user_id": user_id, "workspace_id": workspace_id,
    }

    return response.ok({
        "widgets": [w.to_dict() for w in widgets.get("items", [])],
        "kpis": [k.to_dict() for k in kpis.get("items", [])],
        "layout": layout,
    })
