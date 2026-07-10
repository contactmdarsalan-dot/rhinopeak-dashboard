"""Integration tests for core.reports plugin."""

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


_models = _load_plugin_module("plugins/core.reports/models.py")
ReportDefinition = _models.ReportDefinition
ScheduledReport = _models.ScheduledReport
ReportExport = _models.ReportExport


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


class TestReportDefinition:
    def test_create(self):
        r = ReportDefinition.create(
            name="Sales Summary", description="Monthly sales summary",
            category="sales", report_type="tabular",
            parameters=[{"key": "date_from", "type": "date"}],
            workspace_id="ws_1",
        )
        assert r.name == "Sales Summary"
        assert r.category == "sales"
        assert not r.is_system_report

    def test_system_report(self):
        r = ReportDefinition.create(
            name="System Report", is_system_report=True,
            workspace_id="ws_1",
        )
        assert r.is_system_report

    def test_search(self):
        ReportDefinition.create(name="Inventory Report", workspace_id="ws_1")
        result = ReportDefinition.find(workspace_id="ws_1", search="Inventory")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        ReportDefinition.create(name="R1", workspace_id="ws_1")
        ReportDefinition.create(name="R2", workspace_id="ws_2")
        assert ReportDefinition.find(workspace_id="ws_1")["total"] == 1


class TestScheduledReport:
    def test_create(self):
        s = ScheduledReport.create(
            report_id="r1", report_name="Weekly Summary",
            cron_expression="0 8 * * 1", format="pdf",
            recipients=["admin@test.com"],
            workspace_id="ws_1",
        )
        assert s.report_name == "Weekly Summary"
        assert s.cron_expression == "0 8 * * 1"
        assert s.is_active

    def test_deactivate(self):
        s = ScheduledReport.create(report_id="r1", workspace_id="ws_1")
        s.is_active = False
        s.save()
        found = ScheduledReport.find_by_id(s._id)
        assert not found.is_active


class TestReportExport:
    def test_create(self):
        e = ReportExport.create(
            report_id="r1", report_name="Sales Export",
            format="csv", status="completed",
            generated_by="Alice", workspace_id="ws_1",
        )
        assert e.format == "csv"
        assert e.status == "completed"

    def test_failed_export(self):
        e = ReportExport.create(
            report_id="r1", report_name="Failed Export",
            format="pdf", status="failed",
            error_message="Timeout", workspace_id="ws_1",
        )
        assert e.status == "failed"
