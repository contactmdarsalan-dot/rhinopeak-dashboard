"""Integration tests for core.dashboard plugin."""

import importlib.util
import sys
from pathlib import Path

import pytest

from apps.rhinokhata.plugin_manager.sdk import (
    InMemoryStorageBackend,
    set_storage_backend,
    reset_storage_backend,
)
from apps.rhinokhata.plugin_manager.event_bus import reset_event_bus
from apps.rhinokhata.plugin_manager.cron import reset_scheduler
from apps.rhinokhata.plugin_manager.registry import registry


def _load_plugin_module(module_path: str):
    safe_name = module_path.replace("/", ".").replace("\\", ".").replace(".py", "")
    full_path = Path(__file__).resolve().parents[5] / module_path
    spec = importlib.util.spec_from_file_location(safe_name, str(full_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load module: {module_path}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = mod
    spec.loader.exec_module(mod)
    return mod


_models = _load_plugin_module("plugins/core.dashboard/models.py")
WidgetDefinition = _models.WidgetDefinition
DashboardLayout = _models.DashboardLayout
DashboardKPI = _models.DashboardKPI


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


class TestWidgetDefinition:
    def test_create(self):
        w = WidgetDefinition.create(
            title="Revenue KPI", widget_type="kpi",
            config={"target": 1000000}, size="small",
            workspace_id="ws_1",
        )
        assert w.title == "Revenue KPI"
        assert w.widget_type == "kpi"
        assert w.size == "small"

    def test_system_widget(self):
        w = WidgetDefinition.create(
            title="System", widget_type="kpi",
            is_system_widget=True, workspace_id="ws_1",
        )
        assert w.is_system_widget

    def test_search(self):
        WidgetDefinition.create(title="Revenue Chart", workspace_id="ws_1")
        result = WidgetDefinition.find(workspace_id="ws_1", search="Revenue")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        WidgetDefinition.create(title="W1", workspace_id="ws_1")
        WidgetDefinition.create(title="W2", workspace_id="ws_2")
        assert WidgetDefinition.find(workspace_id="ws_1")["total"] == 1


class TestDashboardLayout:
    def test_create(self):
        l = DashboardLayout.create(
            user_id="u1",
            layout=[{"widget_id": "w1", "x": 0, "y": 0, "w": 4, "h": 2}],
            workspace_id="ws_1",
        )
        assert l.user_id == "u1"
        assert len(l.layout) == 1

    def test_per_user(self):
        DashboardLayout.create(user_id="u1", workspace_id="ws_1")
        DashboardLayout.create(user_id="u2", workspace_id="ws_1")
        assert DashboardLayout.find(workspace_id="ws_1")["total"] == 2

    def test_find_by_user(self):
        DashboardLayout.create(user_id="u1", workspace_id="ws_1")
        result = DashboardLayout.find(workspace_id="ws_1", user_id="u1")
        assert result["total"] == 1


class TestDashboardKPI:
    def test_create(self):
        k = DashboardKPI.create(
            key="total_revenue", label="Total Revenue",
            value=100000.0, unit="INR",
            workspace_id="ws_1",
        )
        assert k.key == "total_revenue"
        assert k.value == 100000.0

    def test_trend_calculation(self):
        k = DashboardKPI.create(
            key="sales", label="Sales",
            value=50000.0, previous_value=40000.0,
            change_pct=25.0, trend="up",
            workspace_id="ws_1",
        )
        assert k.change_pct == 25.0
        assert k.trend == "up"

    def test_workspace_isolation(self):
        DashboardKPI.create(key="rev", value=100.0, workspace_id="ws_1")
        DashboardKPI.create(key="rev", value=200.0, workspace_id="ws_2")
        assert DashboardKPI.find(workspace_id="ws_1")["total"] == 1
