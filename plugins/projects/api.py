"""
Projects & Tasks — REST API
=============================
Projects, tasks, milestones, task comments, timesheets, and project members.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import Milestone, Project, ProjectMember, Task, TaskComment, Timesheet


# ═══════════════════════════════════════════════════════════
# Projects
# ═══════════════════════════════════════════════════════════

@api.get("/projects", permission="projects.project.view")
def list_projects(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if search:
        kwargs["search"] = search
    result = Project.find(**kwargs)
    return response.ok(
        [p.to_dict() for p in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/projects/{project_id}", permission="projects.project.view")
def get_project(request, project_id):
    proj = Project.find_by_id(project_id)
    if not proj:
        return response.not_found("Project not found")
    tasks = Task.find(project_id=project_id, limit=9999).get("items", [])
    milestones = Milestone.find(project_id=project_id, limit=9999).get("items", [])
    members = ProjectMember.find(project_id=project_id, limit=9999).get("items", [])
    data = proj.to_dict()
    data["tasks"] = [t.to_dict() for t in tasks]
    data["milestones"] = [m.to_dict() for m in milestones]
    data["members"] = [m.to_dict() for m in members]
    return response.ok(data)


@api.post("/projects", permission="projects.project.create")
def create_project(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    proj = Project.create(
        name=data.get("name", ""),
        code=data.get("code", ""),
        description=data.get("description", ""),
        priority=data.get("priority", "medium"),
        category=data.get("category", ""),
        start_date=data.get("start_date", ""),
        end_date=data.get("end_date", ""),
        budget=data.get("budget", 0),
        estimated_hours=data.get("estimated_hours", 0),
        project_manager_id=data.get("project_manager_id", ""),
        project_manager_name=data.get("project_manager_name", ""),
        client_name=data.get("client_name", ""),
        client_contact=data.get("client_contact", ""),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("projects.project.created", {
        "project_id": proj._id, "name": proj.name,
        "workspace_id": ws,
    })
    return response.created(proj.to_dict())


@api.put("/projects/{project_id}", permission="projects.project.edit")
def update_project(request, project_id):
    data = json.loads(request.body)
    proj = Project.find_by_id(project_id)
    if not proj:
        return response.not_found("Project not found")

    for key in ("name", "code", "description", "status", "priority", "category",
                 "start_date", "end_date", "actual_start_date", "actual_end_date",
                 "budget", "actual_cost", "estimated_hours", "actual_hours",
                 "progress_percent", "project_manager_id", "project_manager_name",
                 "client_name", "client_contact", "notes", "tags"):
        if key in data:
            setattr(proj, key, data[key])
    proj.save()

    if proj.status == "completed":
        event.publish("projects.project.completed", {
            "project_id": project_id, "workspace_id": proj.workspace_id,
        })
    return response.ok(proj.to_dict())


# ═══════════════════════════════════════════════════════════
# Milestones
# ═══════════════════════════════════════════════════════════

@api.get("/projects/{project_id}/milestones", permission="projects.milestone.view")
def list_milestones(request, project_id):
    result = Milestone.find(project_id=project_id, limit=9999)
    return response.ok([m.to_dict() for m in result.get("items", [])])


@api.post("/projects/{project_id}/milestones", permission="projects.milestone.create")
def create_milestone(request, project_id):
    data = json.loads(request.body)
    ms = Milestone.create(
        project_id=project_id,
        project_name=data.get("project_name", ""),
        name=data.get("name", ""),
        description=data.get("description", ""),
        due_date=data.get("due_date", ""),
        order=data.get("order", 0),
        is_critical=data.get("is_critical", False),
        workspace_id=data.get("workspace_id", ""),
        created_by=data.get("created_by", ""),
    )
    return response.created(ms.to_dict())


@api.post("/projects/{project_id}/milestones/{ms_id}/complete", permission="projects.milestone.edit")
def complete_milestone(request, project_id, ms_id):
    data = json.loads(request.body)
    ms = Milestone.find_by_id(ms_id)
    if not ms:
        return response.not_found("Milestone not found")
    ms.status = "completed"
    ms.completed_date = data.get("completed_date", "")
    ms.save()
    event.publish("projects.milestone.reached", {
        "milestone_id": ms_id, "project_id": project_id,
        "workspace_id": ms.workspace_id,
    })
    return response.ok(ms.to_dict())


# ═══════════════════════════════════════════════════════════
# Project Members
# ═══════════════════════════════════════════════════════════

@api.get("/projects/{project_id}/members", permission="projects.project.view")
def list_project_members(request, project_id):
    result = ProjectMember.find(project_id=project_id, limit=9999)
    return response.ok([m.to_dict() for m in result.get("items", [])])


@api.post("/projects/{project_id}/members", permission="projects.project.edit")
def add_project_member(request, project_id):
    data = json.loads(request.body)
    member = ProjectMember.create(
        project_id=project_id,
        user_id=data.get("user_id", ""),
        user_name=data.get("user_name", ""),
        role=data.get("role", "member"),
        hourly_rate=data.get("hourly_rate", 0),
        allocation_percent=data.get("allocation_percent", 100),
        joined_at=data.get("joined_at", ""),
        workspace_id=data.get("workspace_id", ""),
    )
    return response.created(member.to_dict())


@api.delete("/projects/{project_id}/members/{member_id}", permission="projects.project.edit")
def remove_project_member(request, project_id, member_id):
    member = ProjectMember.find_by_id(member_id)
    if not member:
        return response.not_found("Member not found")
    member.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Tasks
# ═══════════════════════════════════════════════════════════

@api.get("/projects/tasks", permission="projects.task.view")
def list_tasks(request):
    workspace_id = request.GET.get("workspace_id", "")
    project_id = request.GET.get("project_id")
    status = request.GET.get("status")
    assigned_to = request.GET.get("assigned_to_id")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if project_id:
        kwargs["project_id"] = project_id
    if status:
        kwargs["status"] = status
    if assigned_to:
        kwargs["assigned_to_id"] = assigned_to
    if search:
        kwargs["search"] = search
    result = Task.find(**kwargs)
    return response.ok(
        [t.to_dict() for t in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/projects/tasks/{task_id}", permission="projects.task.view")
def get_task(request, task_id):
    task = Task.find_by_id(task_id)
    if not task:
        return response.not_found("Task not found")
    comments = TaskComment.find(task_id=task_id, limit=9999).get("items", [])
    data = task.to_dict()
    data["comments"] = [c.to_dict() for c in comments]
    return response.ok(data)


@api.post("/projects/tasks", permission="projects.task.create")
def create_task(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    project_id = data.get("project_id", "")

    task = Task.create(
        task_code=data.get("task_code", ""),
        project_id=project_id,
        project_name=data.get("project_name", ""),
        milestone_id=data.get("milestone_id", ""),
        parent_task_id=data.get("parent_task_id", ""),
        title=data.get("title", ""),
        description=data.get("description", ""),
        priority=data.get("priority", "medium"),
        category=data.get("category", ""),
        assigned_to_id=data.get("assigned_to_id", ""),
        assigned_to_name=data.get("assigned_to_name", ""),
        estimated_hours=data.get("estimated_hours", 0),
        start_date=data.get("start_date", ""),
        due_date=data.get("due_date", ""),
        order=data.get("order", 0),
        is_billable=data.get("is_billable", True),
        billable_rate=data.get("billable_rate", 0),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("projects.task.created", {
        "task_id": task._id, "project_id": project_id,
        "title": task.title, "workspace_id": ws,
    })
    return response.created(task.to_dict())


@api.put("/projects/tasks/{task_id}", permission="projects.task.edit")
def update_task(request, task_id):
    data = json.loads(request.body)
    task = Task.find_by_id(task_id)
    if not task:
        return response.not_found("Task not found")

    for key in ("title", "description", "status", "priority", "category",
                 "assigned_to_id", "assigned_to_name", "estimated_hours",
                 "logged_hours", "start_date", "due_date", "completed_date",
                 "order", "is_billable", "billable_rate", "notes", "tags",
                 "milestone_id", "parent_task_id"):
        if key in data:
            setattr(task, key, data[key])
    task.save()

    if task.status == "completed" and data.get("completed_date"):
        event.publish("projects.task.completed", {
            "task_id": task_id, "project_id": task.project_id,
            "workspace_id": task.workspace_id,
        })

    event.publish("projects.task.updated", {
        "task_id": task_id, "project_id": task.project_id,
        "status": task.status, "workspace_id": task.workspace_id,
    })
    return response.ok(task.to_dict())


# ═══════════════════════════════════════════════════════════
# Task Comments
# ═══════════════════════════════════════════════════════════

@api.get("/projects/tasks/{task_id}/comments", permission="projects.comment.view")
def list_task_comments(request, task_id):
    result = TaskComment.find(task_id=task_id, limit=9999)
    return response.ok([c.to_dict() for c in result.get("items", [])])


@api.post("/projects/tasks/{task_id}/comments", permission="projects.comment.create")
def create_task_comment(request, task_id):
    data = json.loads(request.body)
    task = Task.find_by_id(task_id)
    if not task:
        return response.not_found("Task not found")
    comment = TaskComment.create(
        task_id=task_id,
        project_id=task.project_id,
        author_id=data.get("author_id", ""),
        author_name=data.get("author_name", ""),
        body=data.get("body", ""),
        is_internal=data.get("is_internal", False),
        workspace_id=data.get("workspace_id", ""),
    )
    return response.created(comment.to_dict())


# ═══════════════════════════════════════════════════════════
# Timesheets
# ═══════════════════════════════════════════════════════════

@api.get("/projects/timesheets", permission="projects.timesheet.view")
def list_timesheets(request):
    workspace_id = request.GET.get("workspace_id", "")
    user_id = request.GET.get("user_id")
    project_id = request.GET.get("project_id")
    task_id = request.GET.get("task_id")
    date = request.GET.get("date")
    status = request.GET.get("status")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if user_id:
        kwargs["user_id"] = user_id
    if project_id:
        kwargs["project_id"] = project_id
    if task_id:
        kwargs["task_id"] = task_id
    if date:
        kwargs["date"] = date
    if status:
        kwargs["status"] = status
    result = Timesheet.find(**kwargs)
    return response.ok(
        [t.to_dict() for t in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/projects/timesheets", permission="projects.timesheet.log")
def log_timesheet(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    task_id = data.get("task_id", "")
    hours = data.get("hours", 0)
    rate = data.get("billable_rate", 0)

    ts = Timesheet.create(
        task_id=task_id,
        task_title=data.get("task_title", ""),
        task_code=data.get("task_code", ""),
        project_id=data.get("project_id", ""),
        project_name=data.get("project_name", ""),
        user_id=data.get("user_id", ""),
        user_name=data.get("user_name", ""),
        date=data.get("date", ""),
        hours=hours,
        description=data.get("description", ""),
        is_billable=data.get("is_billable", True),
        billable_amount=hours * rate if rate > 0 else 0,
        overtime=data.get("overtime", False),
        workspace_id=ws,
    )

    # Update task logged hours
    if task_id:
        task = Task.find_by_id(task_id)
        if task:
            task.logged_hours = (task.logged_hours or 0) + hours
            task.save()

    event.publish("projects.timesheet.logged", {
        "timesheet_id": ts._id, "task_id": task_id,
        "hours": hours, "user_id": data.get("user_id"),
        "workspace_id": ws,
    })
    return response.created(ts.to_dict())


@api.post("/projects/timesheets/{ts_id}/approve", permission="projects.timesheet.edit")
def approve_timesheet(request, ts_id):
    data = json.loads(request.body)
    ts = Timesheet.find_by_id(ts_id)
    if not ts:
        return response.not_found("Timesheet not found")
    ts.status = "approved"
    ts.approved_by = data.get("approved_by", "")
    ts.approved_at = data.get("approved_at", "")
    ts.save()
    return response.ok(ts.to_dict())


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/projects/summary", permission="projects.project.view")
def projects_summary(request):
    workspace_id = request.GET.get("workspace_id", "")

    active_projects = Project.find(
        workspace_id=workspace_id, status="in_progress", limit=1).get("total", 0)
    planning = Project.find(
        workspace_id=workspace_id, status="planning", limit=1).get("total", 0)
    completed = Project.find(
        workspace_id=workspace_id, status="completed", limit=1).get("total", 0)
    todo_tasks = Task.find(
        workspace_id=workspace_id, status="todo", limit=1).get("total", 0)
    in_progress_tasks = Task.find(
        workspace_id=workspace_id, status="in_progress", limit=1).get("total", 0)

    timesheets = Timesheet.find(workspace_id=workspace_id, limit=9999).get("items", [])
    total_hours = sum(t.hours or 0 for t in timesheets)

    return response.ok({
        "active_projects": active_projects,
        "planning_projects": planning,
        "completed_projects": completed,
        "todo_tasks": todo_tasks,
        "in_progress_tasks": in_progress_tasks,
        "total_logged_hours": total_hours,
    })
