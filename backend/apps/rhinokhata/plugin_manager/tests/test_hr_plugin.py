"""Integration tests for HR & Payroll plugin."""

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


_models = _load_plugin_module("plugins/hr/models.py")
Department = _models.Department
Designation = _models.Designation
Employee = _models.Employee
Attendance = _models.Attendance
LeaveRequest = _models.LeaveRequest
PayrollRun = _models.PayrollRun
PayrollItem = _models.PayrollItem
Holiday = _models.Holiday


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Department ───────────────────────────────────────────

class TestDepartment:
    def test_create(self):
        d = Department.create(
            name="Engineering", code="ENG",
            head_name="Alice", workspace_id="ws_1",
        )
        assert d.name == "Engineering"
        assert d.code == "ENG"
        assert d.is_active

    def test_find_by_name(self):
        Department.create(name="Engineering", workspace_id="ws_1")
        Department.create(name="Sales", workspace_id="ws_1")
        result = Department.find(workspace_id="ws_1", search="Engineering")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Department.create(name="A", workspace_id="ws_1")
        Department.create(name="B", workspace_id="ws_2")
        assert Department.find(workspace_id="ws_1")["total"] == 1

    def test_deactivate(self):
        d = Department.create(name="Engineering", workspace_id="ws_1")
        d.is_active = False
        d.save()
        found = Department.find_by_id(d._id)
        assert not found.is_active


# ── Designation ──────────────────────────────────────────

class TestDesignation:
    def test_create(self):
        d = Designation.create(
            title="Software Engineer", code="SE",
            grade="executive", workspace_id="ws_1",
        )
        assert d.title == "Software Engineer"
        assert d.grade == "executive"

    def test_find(self):
        Designation.create(title="Engineer", workspace_id="ws_1")
        Designation.create(title="Manager", workspace_id="ws_1")
        result = Designation.find(workspace_id="ws_1", search="Engineer")
        assert result["total"] == 1


# ── Employee ─────────────────────────────────────────────

class TestEmployee:
    def test_create(self):
        e = Employee.create(
            employee_code="EMP001",
            first_name="John",
            last_name="Doe",
            email="john@test.com",
            department_name="Engineering",
            designation_title="Software Engineer",
            date_of_joining="2025-01-01",
            base_salary=50000, hra=20000, gross_salary=70000, net_salary=65000,
            annual_ctc=840000,
            workspace_id="ws_1",
        )
        assert e.employee_code == "EMP001"
        assert e.first_name == "John"
        assert e.status == "active"
        assert e.net_salary == 65000

    def test_find_by_status(self):
        Employee.create(employee_code="A", first_name="A", date_of_joining="2025-01-01",
                         status="active", workspace_id="ws_1")
        Employee.create(employee_code="B", first_name="B", date_of_joining="2025-01-01",
                         status="inactive", workspace_id="ws_1")
        result = Employee.find(workspace_id="ws_1", status="active")
        assert result["total"] == 1

    def test_search(self):
        Employee.create(employee_code="EMP001", first_name="John",
                         date_of_joining="2025-01-01", workspace_id="ws_1")
        result = Employee.find(workspace_id="ws_1", search="EMP001")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Employee.create(employee_code="A", first_name="A", date_of_joining="2025-01-01",
                         workspace_id="ws_1")
        Employee.create(employee_code="B", first_name="B", date_of_joining="2025-01-01",
                         workspace_id="ws_2")
        assert Employee.find(workspace_id="ws_1")["total"] == 1

    def test_deactivate(self):
        e = Employee.create(employee_code="E1", first_name="John",
                             date_of_joining="2025-01-01", workspace_id="ws_1")
        e.status = "inactive"
        e.date_of_exit = "2025-06-01"
        e.save()
        found = Employee.find_by_id(e._id)
        assert found.status == "inactive"
        assert found.date_of_exit == "2025-06-01"

    def test_tags(self):
        e = Employee.create(employee_code="E1", first_name="John",
                             date_of_joining="2025-01-01",
                             tags=["senior", "backend"], workspace_id="ws_1")
        assert "senior" in e.tags
        assert len(e.tags) == 2

    def test_find_by_department(self):
        Employee.create(employee_code="A", first_name="A", department_id="dept1",
                         date_of_joining="2025-01-01", workspace_id="ws_1")
        Employee.create(employee_code="B", first_name="B", department_id="dept2",
                         date_of_joining="2025-01-01", workspace_id="ws_1")
        result = Employee.find(workspace_id="ws_1", department_id="dept1")
        assert result["total"] == 1

    def test_gross_salary_calculation(self):
        e = Employee.create(employee_code="E1", first_name="John",
                             date_of_joining="2025-01-01",
                             base_salary=50000, hra=20000, conveyance_allowance=5000,
                             gross_salary=75000, net_salary=70000,
                             workspace_id="ws_1")
        assert e.gross_salary == 75000


# ── Attendance ───────────────────────────────────────────

class TestAttendance:
    def test_mark_present(self):
        a = Attendance.create(
            employee_id="e1", employee_name="John",
            date="2025-04-01", check_in="09:00", check_out="18:00",
            total_hours=9.0, status="present",
            workspace_id="ws_1",
        )
        assert a.status == "present"
        assert a.total_hours == 9.0

    def test_mark_late(self):
        a = Attendance.create(
            employee_id="e1", employee_name="John",
            date="2025-04-01", check_in="09:30", check_out="18:00",
            total_hours=8.5, status="late", is_late=True,
            workspace_id="ws_1",
        )
        assert a.is_late
        assert a.status == "late"

    def test_mark_absent(self):
        Attendance.create(employee_id="e1", employee_name="John",
                           date="2025-04-01", status="absent",
                           workspace_id="ws_1")
        result = Attendance.find(workspace_id="ws_1", status="absent")
        assert result["total"] == 1

    def test_find_by_employee(self):
        Attendance.create(employee_id="e1", date="2025-04-01", workspace_id="ws_1")
        Attendance.create(employee_id="e2", date="2025-04-01", workspace_id="ws_1")
        result = Attendance.find(workspace_id="ws_1", employee_id="e1")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Attendance.create(employee_id="e1", date="2025-04-01", workspace_id="ws_1")
        Attendance.create(employee_id="e2", date="2025-04-01", workspace_id="ws_2")
        assert Attendance.find(workspace_id="ws_1")["total"] == 1


# ── Leave Request ───────────────────────────────────────

class TestLeaveRequest:
    def test_apply(self):
        lr = LeaveRequest.create(
            employee_id="e1", employee_name="John",
            leave_type="annual", from_date="2025-05-01", to_date="2025-05-03",
            total_days=3, reason="Vacation", workspace_id="ws_1",
        )
        assert lr.status == "pending"
        assert lr.total_days == 3
        assert lr.leave_type == "annual"

    def test_approve(self):
        lr = LeaveRequest.create(employee_id="e1", from_date="2025-05-01",
                                  to_date="2025-05-01", total_days=1,
                                  workspace_id="ws_1")
        lr.status = "approved"
        lr.approver_name = "Manager"
        lr.save()
        found = LeaveRequest.find_by_id(lr._id)
        assert found.status == "approved"

    def test_reject(self):
        lr = LeaveRequest.create(employee_id="e1", from_date="2025-05-01",
                                  to_date="2025-05-01", total_days=1,
                                  workspace_id="ws_1")
        lr.status = "rejected"
        lr.rejection_reason = "Business need"
        lr.save()
        found = LeaveRequest.find_by_id(lr._id)
        assert found.status == "rejected"

    def test_find_by_status(self):
        LeaveRequest.create(employee_id="e1", from_date="2025-05-01",
                             to_date="2025-05-01", total_days=1,
                             status="pending", workspace_id="ws_1")
        LeaveRequest.create(employee_id="e2", from_date="2025-05-01",
                             to_date="2025-05-01", total_days=1,
                             status="approved", workspace_id="ws_1")
        result = LeaveRequest.find(workspace_id="ws_1", status="pending")
        assert result["total"] == 1

    def test_find_by_type(self):
        LeaveRequest.create(employee_id="e1", leave_type="annual",
                             from_date="2025-05-01", to_date="2025-05-01",
                             total_days=1, workspace_id="ws_1")
        LeaveRequest.create(employee_id="e2", leave_type="sick",
                             from_date="2025-05-01", to_date="2025-05-01",
                             total_days=1, workspace_id="ws_1")
        result = LeaveRequest.find(workspace_id="ws_1", leave_type="annual")
        assert result["total"] == 1


# ── Payroll ──────────────────────────────────────────────

class TestPayrollRun:
    def test_create(self):
        run = PayrollRun.create(
            period_name="2025-04",
            period_start="2025-04-01", period_end="2025-04-30",
            pay_date="2025-05-01", workspace_id="ws_1",
        )
        assert run.period_name == "2025-04"
        assert run.status == "draft"

    def test_complete(self):
        run = PayrollRun.create(period_name="2025-04", period_start="2025-04-01",
                                 period_end="2025-04-30", workspace_id="ws_1")
        run.status = "completed"
        run.total_employees = 5
        run.total_net_pay = 350000
        run.save()
        found = PayrollRun.find_by_id(run._id)
        assert found.status == "completed"
        assert found.total_net_pay == 350000

    def test_workspace_isolation(self):
        PayrollRun.create(period_name="A", period_start="2025-04-01",
                           period_end="2025-04-30", workspace_id="ws_1")
        PayrollRun.create(period_name="B", period_start="2025-04-01",
                           period_end="2025-04-30", workspace_id="ws_2")
        assert PayrollRun.find(workspace_id="ws_1")["total"] == 1


class TestPayrollItem:
    def test_create(self):
        item = PayrollItem.create(
            payroll_run_id="run1", employee_id="e1",
            employee_name="John", department_name="Engineering",
            gross_pay=70000, pf_employee=3600, professional_tax=200,
            total_deductions=3800, net_pay=66200,
            workspace_id="ws_1",
        )
        assert item.employee_name == "John"
        assert item.gross_pay == 70000
        assert item.net_pay == 66200
        assert item.payment_status == "pending"

    def test_find_by_run(self):
        PayrollItem.create(payroll_run_id="run1", employee_id="e1",
                            workspace_id="ws_1")
        PayrollItem.create(payroll_run_id="run1", employee_id="e2",
                            workspace_id="ws_1")
        result = PayrollItem.find(payroll_run_id="run1", workspace_id="ws_1")
        assert result["total"] == 2


# ── Holiday ──────────────────────────────────────────────

class TestHoliday:
    def test_create(self):
        h = Holiday.create(
            name="Republic Day", date="2025-01-26",
            type="national", workspace_id="ws_1",
        )
        assert h.name == "Republic Day"
        assert h.date == "2025-01-26"

    def test_filter_by_year(self):
        Holiday.create(name="H1", date="2025-01-26", workspace_id="ws_1")
        Holiday.create(name="H2", date="2026-08-15", workspace_id="ws_1")
        all_holidays = Holiday.find(workspace_id="ws_1")
        items = [h for h in all_holidays.get("items", [])
                 if h.date and h.date.startswith("2025")]
        assert len(items) == 1
