"""Tests for core.reports plugin data models and API routes."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from apps.rhinokhata.plugin_manager.sdk import api
from plugins.core.reports.models import ReportDefinition, ReportExecution, ScheduledReport


class TestReportDefinitionModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_definition(self):
        r = ReportDefinition.create(
            name="Sales Summary", report_type="sales",
            config={"filters": {"date_range": "this_month"}},
            workspace_id="ws_1",
        )
        assert r._id is not None
        assert r.name == "Sales Summary"
        assert r.report_type == "sales"


class TestScheduledReportModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_scheduled(self):
        s = ScheduledReport.create(
            report_id="r1", cron_expression="0 8 * * 1",
            format="pdf", workspace_id="ws_1",
        )
        assert s._id is not None
        assert s.cron_expression == "0 8 * * 1"


class TestReportExecutionModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_execution(self):
        e = ReportExecution.create(
            report_id="r1", status="pending", workspace_id="ws_1",
        )
        assert e._id is not None
        e.status = "completed"
        e.save()
        assert ReportExecution.find_by_id(e._id).status == "completed"


class TestReportsAPIRoutes:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        from plugins.core.reports import api as reports_api  # noqa: F401

    def teardown_method(self):
        self.h.tearDown()

    def test_routes_registered(self):
        assert len(api.routes) > 0
        paths = {r["path"] for r in api.routes}
        assert "/reports" in paths or any("reports" in p for p in paths)

    def test_routes_have_handlers(self):
        for route in api.routes:
            assert route["handler"] is not None
