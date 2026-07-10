"""
HR & Payroll — AI Skills
==========================
"""


def show_employee_count(params: dict, user_context: dict) -> dict:
    """AI skill: Show total number of active employees."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Employee
        total = Employee.find(workspace_id=workspace_id, limit=1).get("total", 0)
        active = Employee.find(workspace_id=workspace_id, status="active",
                                limit=1).get("total", 0)
        return {
            "success": True,
            "message": f"Total employees: {total} (active: {active})",
            "data": {"total": total, "active": active},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_employee(params: dict, user_context: dict) -> dict:
    """AI skill: Find an employee by name or employee code."""
    workspace_id = user_context.get("workspace_id")
    query = params.get("name", "")
    if not query:
        return {"success": False, "message": "Employee name or code required.", "data": []}
    try:
        from ..models import Employee
        result = Employee.find(workspace_id=workspace_id, search=query, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No employee found for '{query}'.", "data": []}
        lines = [f"Found {len(items)} employee(s):"]
        for e in items:
            lines.append(
                f"  \u2022 {e.employee_code} \u2014 {e.first_name} {e.last_name}: "
                f"{e.department_name or 'N/A'} [{e.status}]"
            )
        return {"success": True, "message": "\n".join(lines), "data": [e.to_dict() for e in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_pending_leave(params: dict, user_context: dict) -> dict:
    """AI skill: Show pending leave requests needing approval."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import LeaveRequest
        result = LeaveRequest.find(workspace_id=workspace_id, status="pending", limit=500)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No pending leave requests.", "data": []}
        lines = [f"Found {len(items)} pending leave request(s):"]
        for lr in items[:10]:
            lines.append(
                f"  \u2022 {lr.employee_name}: {lr.leave_type} leave "
                f"({lr.from_date} to {lr.to_date}) \u2014 {lr.total_days} day(s)"
            )
        return {"success": True, "message": "\n".join(lines), "data": [l.to_dict() for l in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_todays_attendance(params: dict, user_context: dict) -> dict:
    """AI skill: Show today's attendance summary."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Attendance
        result = Attendance.find(workspace_id=workspace_id, limit=9999)
        items = result.get("items", [])

        present = sum(1 for a in items if a.status == "present")
        absent = sum(1 for a in items if a.status == "absent")
        late = sum(1 for a in items if a.status == "late")
        leave = sum(1 for a in items if a.status == "leave")

        return {
            "success": True,
            "message": f"Today: {present} present, {absent} absent, {late} late, {leave} on leave.",
            "data": {"present": present, "absent": absent, "late": late, "leave": leave},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_employee_count": {
        "handler": show_employee_count,
        "description": "Returns total number of active employees",
    },
    "find_employee": {
        "handler": find_employee,
        "description": "Search for an employee by name or employee code",
    },
    "show_pending_leave": {
        "handler": show_pending_leave,
        "description": "Returns pending leave requests that need approval",
    },
    "show_todays_attendance": {
        "handler": show_todays_attendance,
        "description": "Returns today's attendance summary",
    },
}
