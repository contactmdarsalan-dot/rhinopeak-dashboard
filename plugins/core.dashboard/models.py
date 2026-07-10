"""
core.dashboard — Data Models
==============================
WidgetDefinition:  A dashboard widget definition
DashboardLayout:   User's dashboard layout configuration
DashboardKPI:      KPI calculation cache
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


class WidgetDefinition(Model):
    """A dashboard widget definition."""

    __collection__ = "dashboard_widgets"
    __search_fields__ = ["title", "widget_type"]

    title: str = Field(str, required=True)
    widget_type: str = Field(str, default="kpi")  # kpi, chart, table, feed, metric, custom
    data_source: str = Field(str, default="")
    config: dict = Field(dict, default={})
    size: str = Field(str, default="medium")  # small, medium, large, full
    refresh_interval: int = Field(int, default=60)
    is_system_widget: bool = Field(bool, default=False)
    is_active: bool = Field(bool, default=True)
    permission_required: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class DashboardLayout(Model):
    """User's dashboard layout — which widgets and their positions."""

    __collection__ = "dashboard_layouts"

    user_id: str = Field(str, required=True)
    layout: list = Field(list, default=[])  # [{"widget_id": ..., "x": 0, "y": 0, "w": 2, "h": 1}, ...]
    is_default: bool = Field(bool, default=False)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class DashboardKPI(Model):
    """Cached KPI value for quick dashboard loading."""

    __collection__ = "dashboard_kpis"

    key: str = Field(str, required=True)
    label: str = Field(str, default="")
    value: float = Field(float, default=0.0)
    previous_value: float = Field(float, default=0.0)
    change_pct: float = Field(float, default=0.0)
    unit: str = Field(str, default="")
    icon: str = Field(str, default="")
    trend: str = Field(str, default="stable")  # up, down, stable
    data_source: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    cached_at: str = Field(str, auto_now_add=True)
