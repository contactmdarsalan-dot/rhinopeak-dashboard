"""Integration tests for Projects & Tasks plugin."""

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


_models = _load_plugin_module("plugins/projects/models.py")
Project = _models.Project
Task = _models.Task
Milestone = _models.Milestone
Timesheet = _models.Timesheet
ProjectMember = _models.ProjectMember
TaskComment = _models.TaskComment


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Project ──────────────────────────────────────────────

class TestProject:
    def test_create(self):
        p = Project.create(
            name="Website Redesign", code="WR-2025",
            description="Redesign company website",
            priority="high", start_date="2025-06-01", end_date="2025-09-30",
            budget=500000, estimated_hours=2000,
            workspace_id="ws_1",
        )
        assert p.name == "Website Redesign"
        assert p.code == "WR-2025"
        assert p.status == "planning"
        assert p.budget == 500000

    def test_find_by_status(self):
        Project.create(name="A", status="planning", workspace_id="ws_1")
        Project.create(name="B", status="in_progress", workspace_id="ws_1")
        result = Project.find(workspace_id="ws_1", status="planning")
        assert result["total"] == 1

    def test_search(self):
        Project.create(name="Website Redesign", workspace_id="ws_1")
        result = Project.find(workspace_id="ws_1", search="Website")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Project.create(name="A", workspace_id="ws_1")
        Project.create(name="B", workspace_id="ws_2")
        assert Project.find(workspace_id="ws_1")["total"] == 1

    def test_progress_update(self):
        p = Project.create(name="A", workspace_id="ws_1")
        p.progress_percent = 75
        p.status = "in_progress"
        p.save()
        found = Project.find_by_id(p._id)
        assert found.progress_percent == 75
        assert found.status == "in_progress"

    def test_tags(self):
        p = Project.create(name="A", tags=["web", "frontend"], workspace_id="ws_1")
        assert "web" in p.tags
        assert len(p.tags) == 2


# ── Milestone ────────────────────────────────────────────

class TestMilestone:
    def test_create(self):
        m = Milestone.create(
            project_id="p1", project_name="Website Redesign",
            name="Design Phase Complete", due_date="2025-07-15",
            order=1, is_critical=True, workspace_id="ws_1",
        )
        assert m.name == "Design Phase Complete"
        assert m.is_critical
        assert m.status == "pending"

    def test_complete(self):
        m = Milestone.create(project_id="p1", name="M1", workspace_id="ws_1")
        m.status = "completed"
        m.completed_date = "2025-07-15"
        m.save()
        found = Milestone.find_by_id(m._id)
        assert found.status == "completed"
        assert found.completed_date == "2025-07-15"


# ── Project Member ───────────────────────────────────────

class TestProjectMember:
    def test_create(self):
        pm = ProjectMember.create(
            project_id="p1", user_id="u1", user_name="Alice",
            role="lead", hourly_rate=1500, allocation_percent=100,
            workspace_id="ws_1",
        )
        assert pm.user_name == "Alice"
        assert pm.role == "lead"
        assert pm.hourly_rate == 1500

    def test_find_by_project(self):
        ProjectMember.create(project_id="p1", user_id="u1", workspace_id="ws_1")
        ProjectMember.create(project_id="p1", user_id="u2", workspace_id="ws_1")
        result = ProjectMember.find(project_id="p1", workspace_id="ws_1")
        assert result["total"] == 2


# ── Task ─────────────────────────────────────────────────

class TestTask:
    def test_create(self):
        t = Task.create(
            task_code="TASK-001", project_id="p1", project_name="Website Redesign",
            title="Design homepage layout", priority="high",
            estimated_hours=40, due_date="2025-07-01",
            workspace_id="ws_1",
        )
        assert t.task_code == "TASK-001"
        assert t.title == "Design homepage layout"
        assert t.status == "todo"

    def test_find_by_status(self):
        Task.create(project_id="p1", title="A", status="todo", workspace_id="ws_1")
        Task.create(project_id="p1", title="B", status="in_progress", workspace_id="ws_1")
        result = Task.find(workspace_id="ws_1", status="todo")
        assert result["total"] == 1

    def test_find_by_project(self):
        Task.create(project_id="p1", title="A", workspace_id="ws_1")
        Task.create(project_id="p2", title="B", workspace_id="ws_1")
        result = Task.find(workspace_id="ws_1", project_id="p1")
        assert result["total"] == 1

    def test_find_by_assigned(self):
        Task.create(project_id="p1", title="A", assigned_to_id="u1", workspace_id="ws_1")
        Task.create(project_id="p1", title="B", assigned_to_id="u2", workspace_id="ws_1")
        result = Task.find(workspace_id="ws_1", assigned_to_id="u1")
        assert result["total"] == 1

    def test_search(self):
        Task.create(project_id="p1", title="Design homepage", workspace_id="ws_1")
        result = Task.find(workspace_id="ws_1", search="homepage")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Task.create(project_id="p1", title="A", workspace_id="ws_1")
        Task.create(project_id="p1", title="B", workspace_id="ws_2")
        assert Task.find(workspace_id="ws_1")["total"] == 1

    def test_complete(self):
        t = Task.create(project_id="p1", title="A", workspace_id="ws_1")
        t.status = "completed"
        t.completed_date = "2025-07-01"
        t.save()
        found = Task.find_by_id(t._id)
        assert found.status == "completed"

    def test_sub_task(self):
        t = Task.create(project_id="p1", title="Parent", workspace_id="ws_1")
        sub = Task.create(project_id="p1", title="Child", parent_task_id=t._id,
                           workspace_id="ws_1")
        assert sub.parent_task_id == t._id


# ── Task Comment ─────────────────────────────────────────

class TestTaskComment:
    def test_create(self):
        c = TaskComment.create(
            task_id="t1", project_id="p1",
            author_name="Alice", body="Looks good to me!",
            workspace_id="ws_1",
        )
        assert c.body == "Looks good to me!"
        assert not c.is_internal

    def test_internal_note(self):
        c = TaskComment.create(
            task_id="t1", author_name="Bob",
            body="Client hasn't paid yet", is_internal=True,
            workspace_id="ws_1",
        )
        assert c.is_internal


# ── Timesheet ────────────────────────────────────────────

class TestTimesheet:
    def test_log_hours(self):
        ts = Timesheet.create(
            task_id="t1", task_title="Design homepage",
            project_id="p1", project_name="Website Redesign",
            user_id="u1", user_name="Alice",
            date="2025-06-15", hours=8,
            description="Worked on wireframes",
            workspace_id="ws_1",
        )
        assert ts.hours == 8
        assert ts.status == "draft"
        assert ts.is_billable

    def test_find_by_user(self):
        Timesheet.create(task_id="t1", user_id="u1", date="2025-06-15",
                          hours=8, workspace_id="ws_1")
        Timesheet.create(task_id="t2", user_id="u2", date="2025-06-15",
                          hours=6, workspace_id="ws_1")
        result = Timesheet.find(workspace_id="ws_1", user_id="u1")
        assert result["total"] == 1

    def test_find_by_task(self):
        Timesheet.create(task_id="t1", user_id="u1", date="2025-06-15",
                          hours=8, workspace_id="ws_1")
        Timesheet.create(task_id="t2", user_id="u1", date="2025-06-15",
                          hours=6, workspace_id="ws_1")
        result = Timesheet.find(workspace_id="ws_1", task_id="t1")
        assert result["total"] == 1

    def test_approve(self):
        ts = Timesheet.create(task_id="t1", user_id="u1", date="2025-06-15",
                               hours=8, workspace_id="ws_1")
        ts.status = "approved"
        ts.approved_by = "Manager"
        ts.save()
        found = Timesheet.find_by_id(ts._id)
        assert found.status == "approved"

    def test_billable_amount(self):
        ts = Timesheet.create(task_id="t1", user_id="u1", date="2025-06-15",
                               hours=10, is_billable=True, billable_amount=15000,
                               workspace_id="ws_1")
        assert ts.billable_amount == 15000

    def test_workspace_isolation(self):
        Timesheet.create(task_id="t1", user_id="u1", date="2025-06-15",
                          hours=8, workspace_id="ws_1")
        Timesheet.create(task_id="t2", user_id="u2", date="2025-06-15",
                          hours=8, workspace_id="ws_2")
        assert Timesheet.find(workspace_id="ws_1")["total"] == 1
