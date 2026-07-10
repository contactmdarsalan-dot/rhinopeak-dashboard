"""Tests for core.dashboard plugin data models and API routes."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from apps.rhinokhata.plugin_manager.sdk import api
from plugins.core.dashboard.models import DashboardLayout, DashboardWidget, WidgetData


class TestDashboardLayoutModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_layout(self):
        l = DashboardLayout.create(
            name="Default", layout_config={"columns": 3},
            is_default=True, workspace_id="ws_1",
        )
        assert l._id is not None
        assert l.is_default is True


class TestDashboardWidgetModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_widget(self):
        w = DashboardWidget.create(
            widget_id="sales_today", title="Today's Sales",
            widget_type="kpi", size="small",
            config={"refresh_interval": 60}, workspace_id="ws_1",
        )
        assert w._id is not None
        assert w.widget_type == "kpi"


class TestDashboardsAPIRoutes:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        from plugins.core.dashboard import api as dash_api  # noqa: F401

    def teardown_method(self):
        self.h.tearDown()

    def test_routes_registered(self):
        assert len(api.routes) > 0
        for route in api.routes:
            assert route["handler"] is not None
