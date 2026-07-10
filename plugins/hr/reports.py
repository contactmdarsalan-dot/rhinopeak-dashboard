"""
HR & Payroll — Report Generators
==================================
"""


def employee_headcount_report(workspace_id: str, **params) -> dict:
    """Generate employee headcount report grouped by department."""
    from .models import Employee
    result = Employee.find(workspace_id=workspace_id, limit=9999)
    employees = result.get("items", [])

    total = len(employees)
    active = len([e for e in employees if e.status == "active"])
    inactive = len([e for e in employees if e.status == "inactive"])

    by_department = {}
    for e in employees:
        dept = e.department_name or "Unassigned"
        by_department.setdefault(dept, {"count": 0, "active": 0})
        by_department[dept]["count"] += 1
        if e.status == "active":
            by_department[dept]["active"] += 1

    by_employment_type = {}
    for e in employees:
        etype = e.employment_type or "unknown"
        by_employment_type.setdefault(etype, {"count": 0})
        by_employment_type[etype]["count"] += 1

    return {
        "title": "Employee Headcount Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_employees": total,
            "active": active,
            "inactive": inactive,
        },
        "by_department": [
            {"department": d, **stats}
            for d, stats in sorted(by_department.items(), key=lambda x: -x[1]["count"])
        ],
        "by_employment_type": [
            {"type": t, **stats}
            for t, stats in sorted(by_employment_type.items(), key=lambda x: -x[1]["count"])
        ],
    }


def attendance_summary_report(workspace_id: str, **params) -> dict:
    """Generate attendance summary for a date range."""
    from .models import Attendance
    result = Attendance.find(workspace_id=workspace_id, limit=9999)
    records = result.get("items", [])

    by_status = {}
    for a in records:
        s = a.status or "unknown"
        by_status.setdefault(s, {"count": 0})
        by_status[s]["count"] += 1

    by_date = {}
    for a in records:
        d = a.date[:10] if a.date else "unknown"
        by_date.setdefault(d, {"present": 0, "absent": 0, "late": 0, "leave": 0})
        status = a.status
        if status in by_date[d]:
            by_date[d][status] += 1
        else:
            by_date[d][status] = 1

    return {
        "title": "Attendance Summary Report",
        "workspace_id": workspace_id,
        "total_records": len(records),
        "by_status": [{"status": s, **stats}
                       for s, stats in sorted(by_status.items(),
                       key=lambda x: -x[1]["count"])],
        "daily_summary": [
            {"date": d, **stats}
            for d, stats in sorted(by_date.items(), key=lambda x: x[0], reverse=True)[:30]
        ],
    }


def leave_balance_report(workspace_id: str, **params) -> dict:
    """Generate leave balance report for all employees."""
    from .models import Employee
    result = Employee.find(workspace_id=workspace_id, limit=9999)
    employees = [e for e in result.get("items", []) if e.status == "active"]

    return {
        "title": "Leave Balance Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_active": len(employees),
        },
        "employees": [
            {
                "employee_code": e.employee_code,
                "name": f"{e.first_name} {e.last_name}",
                "department": e.department_name,
                "annual_leave_balance": e.leave_balance_annual or 0,
                "sick_leave_balance": e.leave_balance_sick or 0,
                "casual_leave_balance": e.leave_balance_casual or 0,
                "other_leave_balance": e.leave_balance_other or 0,
            }
            for e in sorted(employees, key=lambda x: x.first_name)
        ],
    }


def payroll_summary_report(workspace_id: str, **params) -> dict:
    """Generate payroll summary report."""
    from .models import PayrollRun
    result = PayrollRun.find(workspace_id=workspace_id, limit=9999)
    runs = result.get("items", [])

    completed = [r for r in runs if r.status == "completed"]

    return {
        "title": "Payroll Summary Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_runs": len(runs),
            "completed_runs": len(completed),
        },
        "runs": [
            {
                "period_name": r.period_name,
                "pay_date": r.pay_date,
                "status": r.status,
                "total_employees": r.total_employees,
                "total_gross_pay": r.total_gross_pay,
                "total_deductions": r.total_deductions,
                "total_net_pay": r.total_net_pay,
            }
            for r in sorted(completed, key=lambda x: x.period_name, reverse=True)
        ],
    }
