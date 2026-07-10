"""
Projects & Tasks — AI Skills
===============================
"""


def show_my_active_projects(params: dict, user_context: dict) -> dict:
    """AI skill: Show active projects for the user."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Project
        result = Project.find(workspace_id=workspace_id, status="in_progress", limit=500)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No active projects.", "data": []}
        lines = [f"Found {len(items)} active project(s):"]
        for p in items:
            lines.append(
                f"  \u2022 {p.name} ({p.code or 'N/A'}) \u2014 {p.progress_percent}% complete [{p.priority}]"
            )
        return {"success": True, "message": "\n".join(lines), "data": [p.to_dict() for p in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_my_pending_tasks(params: dict, user_context: dict) -> dict:
    """AI skill: Show pending tasks assigned to the user."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Task
        pending_statuses = ["todo", "in_progress"]
        all_tasks = Task.find(workspace_id=workspace_id, limit=500).get("items", [])
        pending = [t for t in all_tasks if t.status in pending_statuses]

        if not pending:
            return {"success": True, "message": "No pending tasks.", "data": []}
        lines = [f"Found {len(pending)} pending task(s):"]
        for t in pending[:10]:
            lines.append(
                f"  \u2022 {t.task_code or '(no code)'} \u2014 {t.title}: "
                f"{t.estimated_hours}h est. [{t.status}]"
            )
        return {"success": True, "message": "\n".join(lines), "data": [t.to_dict() for t in pending]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def log_time(params: dict, user_context: dict) -> dict:
    """AI skill: Log timesheet entry for a task."""
    workspace_id = user_context.get("workspace_id")
    hours = params.get("hours", 0)
    task_id = params.get("task_id", "")
    if not workspace_id or not task_id or not hours:
        return {"success": False, "message": "Task ID and hours are required."}
    try:
        from ..models import Task, Timesheet
        task = Task.find_by_id(task_id)
        if not task:
            return {"success": False, "message": "Task not found."}

        user_id = user_context.get("user_id", "")
        user_name = user_context.get("user_name", "")

        ts = Timesheet.create(
            task_id=task_id,
            task_title=task.title,
            task_code=task.task_code,
            project_id=task.project_id,
            project_name=task.project_name,
            user_id=user_id,
            user_name=user_name,
            date=params.get("date", ""),
            hours=float(hours),
            description=params.get("description", "Logged via AI"),
            workspace_id=workspace_id,
        )

        task.logged_hours = (task.logged_hours or 0) + float(hours)
        task.save()

        return {
            "success": True,
            "message": f"Logged {hours}h on task '{task.title}'.",
            "data": ts.to_dict(),
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_my_active_projects": {
        "handler": show_my_active_projects,
        "description": "Returns list of active projects for the user",
    },
    "show_my_pending_tasks": {
        "handler": show_my_pending_tasks,
        "description": "Returns list of pending tasks assigned to the user",
    },
    "log_time": {
        "handler": log_time,
        "description": "Log timesheet entry for a specific task",
    },
}
