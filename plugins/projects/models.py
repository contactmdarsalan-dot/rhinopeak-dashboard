"""
Projects & Tasks — Data Models
=================================
Project:        Project master record
Task:           Individual task within a project
Timesheet:      Time log entry for a task
Milestone:      Project milestone / phase gate
ProjectMember:  Team member assignment to a project
TaskComment:    Comment / discussion on a task
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Project ──────────────────────────────────────────────

class Project(Model):
    """Project master record.

    Status workflow: planning → in_progress → on_hold → completed → cancelled
    """

    __collection__ = "projects"
    __search_fields__ = ["name", "code", "description"]

    name: str = Field(str, required=True)
    code: str = Field(str, default="")
    description: str = Field(str, default="")
    status: str = Field(str, default="planning")
    priority: str = Field(str, default="medium")  # low, medium, high, critical
    category: str = Field(str, default="")  # development, marketing, operations, etc.
    start_date: str = Field(str, default="")
    end_date: str = Field(str, default="")
    actual_start_date: str = Field(str, default="")
    actual_end_date: str = Field(str, default="")
    budget: float = Field(float, default=0.0)
    actual_cost: float = Field(float, default=0.0)
    estimated_hours: float = Field(float, default=0.0)
    actual_hours: float = Field(float, default=0.0)
    progress_percent: float = Field(float, default=0.0)
    project_manager_id: str = Field(str, default="")
    project_manager_name: str = Field(str, default="")
    client_name: str = Field(str, default="")
    client_contact: str = Field(str, default="")
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Milestone ────────────────────────────────────────────

class Milestone(Model):
    """Project milestone / phase gate marking a significant event."""

    __collection__ = "project_milestones"
    __search_fields__ = ["name"]

    project_id: str = Field(str, required=True)
    project_name: str = Field(str, default="")
    name: str = Field(str, required=True)
    description: str = Field(str, default="")
    due_date: str = Field(str, default="")
    completed_date: str = Field(str, default="")
    status: str = Field(str, default="pending")  # pending, in_progress, completed, missed
    order: int = Field(int, default=0)
    is_critical: bool = Field(bool, default=False)
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Project Member ───────────────────────────────────────

class ProjectMember(Model):
    """Team member assigned to a project."""

    __collection__ = "project_members"

    project_id: str = Field(str, required=True)
    user_id: str = Field(str, required=True)
    user_name: str = Field(str, default="")
    role: str = Field(str, default="member")  # manager, lead, member, reviewer
    hourly_rate: float = Field(float, default=0.0)
    allocation_percent: float = Field(float, default=100.0)
    joined_at: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)


# ── Task ─────────────────────────────────────────────────

class Task(Model):
    """Individual task within a project.

    Status: todo → in_progress → in_review → completed → cancelled
    """

    __collection__ = "project_tasks"
    __search_fields__ = ["title", "task_code", "description"]

    task_code: str = Field(str, default="")
    project_id: str = Field(str, required=True)
    project_name: str = Field(str, default="")
    milestone_id: str = Field(str, default="")
    parent_task_id: str = Field(str, default="")  # for sub-tasks
    title: str = Field(str, required=True)
    description: str = Field(str, default="")
    status: str = Field(str, default="todo")  # todo, in_progress, in_review, completed, cancelled
    priority: str = Field(str, default="medium")  # low, medium, high, critical
    category: str = Field(str, default="")  # bug, feature, improvement, documentation, etc.
    assigned_to_id: str = Field(str, default="")
    assigned_to_name: str = Field(str, default="")
    estimated_hours: float = Field(float, default=0.0)
    logged_hours: float = Field(float, default=0.0)
    start_date: str = Field(str, default="")
    due_date: str = Field(str, default="")
    completed_date: str = Field(str, default="")
    order: int = Field(int, default=0)
    is_billable: bool = Field(bool, default=True)
    billable_rate: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Task Comment ─────────────────────────────────────────

class TaskComment(Model):
    """Comment / discussion on a task."""

    __collection__ = "project_task_comments"

    task_id: str = Field(str, required=True)
    project_id: str = Field(str, default="")
    author_id: str = Field(str, default="")
    author_name: str = Field(str, default="")
    body: str = Field(str, required=True)
    is_internal: bool = Field(bool, default=False)  # internal note vs client-facing
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Timesheet ────────────────────────────────────────────

class Timesheet(Model):
    """Time logged against a task."""

    __collection__ = "project_timesheets"
    __search_fields__ = ["user_name", "task_title"]

    task_id: str = Field(str, required=True)
    task_title: str = Field(str, default="")
    task_code: str = Field(str, default="")
    project_id: str = Field(str, default="")
    project_name: str = Field(str, default="")
    user_id: str = Field(str, required=True)
    user_name: str = Field(str, default="")
    date: str = Field(str, required=True)
    hours: float = Field(float, required=True)
    description: str = Field(str, default="")
    is_billable: bool = Field(bool, default=True)
    billable_amount: float = Field(float, default=0.0)
    overtime: bool = Field(bool, default=False)
    status: str = Field(str, default="draft")  # draft, submitted, approved, rejected
    approved_by: str = Field(str, default="")
    approved_at: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
