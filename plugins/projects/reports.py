"""
Projects & Tasks — Report Generators
=======================================
"""


def project_status_report(workspace_id: str, **params) -> dict:
    """Generate project status report."""
    from .models import Milestone, Project, Task

    projects = Project.find(workspace_id=workspace_id, limit=9999).get("items", [])
    all_tasks = Task.find(workspace_id=workspace_id, limit=9999).get("items", [])
    all_milestones = Milestone.find(workspace_id=workspace_id, limit=9999).get("items", [])

    project_details = []
    for p in projects:
        ptasks = [t for t in all_tasks if t.project_id == p._id]
        total = len(ptasks)
        completed_tasks = len([t for t in ptasks if t.status == "completed"])
        pmilestones = [m for m in all_milestones if m.project_id == p._id]
        completed_ms = len([m for m in pmilestones if m.status == "completed"])

        project_details.append({
            "project_id": p._id, "name": p.name, "code": p.code,
            "status": p.status, "priority": p.priority,
            "progress": p.progress_percent,
            "total_tasks": total, "completed_tasks": completed_tasks,
            "total_milestones": len(pmilestones),
            "completed_milestones": completed_ms,
            "budget": p.budget, "actual_cost": p.actual_cost,
        })

    return {
        "title": "Project Status Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_projects": len(projects),
            "in_progress": len([p for p in projects if p.status == "in_progress"]),
            "completed": len([p for p in projects if p.status == "completed"]),
        },
        "projects": sorted(project_details, key=lambda x: -x["progress"]),
    }


def task_completion_report(workspace_id: str, **params) -> dict:
    """Generate task completion report."""
    from .models import Project, Task

    tasks = Task.find(workspace_id=workspace_id, limit=9999).get("items", [])
    projects = Project.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_status = {}
    for t in tasks:
        s = t.status or "unknown"
        by_status.setdefault(s, {"count": 0, "estimated_hours": 0, "logged_hours": 0})
        by_status[s]["count"] += 1
        by_status[s]["estimated_hours"] += t.estimated_hours or 0
        by_status[s]["logged_hours"] += t.logged_hours or 0

    by_project = {}
    for t in tasks:
        pid = t.project_id or "unassigned"
        by_project.setdefault(pid, {
            "project_name": t.project_name or "Unassigned",
            "total": 0, "completed": 0, "in_progress": 0, "todo": 0,
        })
        by_project[pid]["total"] += 1
        if t.status in by_project[pid]:
            by_project[pid][t.status] += 1

    return {
        "title": "Task Completion Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_tasks": len(tasks),
            "completed": len([t for t in tasks if t.status == "completed"]),
            "in_progress": len([t for t in tasks if t.status == "in_progress"]),
            "todo": len([t for t in tasks if t.status == "todo"]),
        },
        "by_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_status.items(), key=lambda x: -x[1]["count"])
        ],
        "by_project": list(by_project.values()),
    }


def timesheet_summary_report(workspace_id: str, **params) -> dict:
    """Generate timesheet summary report."""
    from .models import Project, Timesheet

    timesheets = Timesheet.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_user = {}
    by_project = {}
    total_hours = 0
    total_billable = 0

    for t in timesheets:
        total_hours += t.hours or 0
        if t.is_billable:
            total_billable += t.hours or 0

        uid = t.user_name or t.user_id
        by_user.setdefault(uid, {"user": uid, "hours": 0, "billable": 0, "entries": 0})
        by_user[uid]["hours"] += t.hours or 0
        by_user[uid]["entries"] += 1
        if t.is_billable:
            by_user[uid]["billable"] += t.hours or 0

        pid = t.project_name or t.project_id
        by_project.setdefault(pid, {"project": pid, "hours": 0, "entries": 0})
        by_project[pid]["hours"] += t.hours or 0
        by_project[pid]["entries"] += 1

    return {
        "title": "Timesheet Summary Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_entries": len(timesheets),
            "total_hours": total_hours,
            "total_billable_hours": total_billable,
        },
        "by_user": sorted(by_user.values(), key=lambda x: -x["hours"]),
        "by_project": sorted(by_project.values(), key=lambda x: -x["hours"]),
    }
