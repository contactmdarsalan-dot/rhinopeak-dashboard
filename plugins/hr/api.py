"""
HR & Payroll — REST API
=========================
Employees, departments, designations, attendance, leave management,
payroll processing, and holidays.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import (
    Attendance, Department, Designation, Employee,
    Holiday, LeaveRequest, PayrollItem, PayrollRun,
)


# ═══════════════════════════════════════════════════════════
# Departments
# ═══════════════════════════════════════════════════════════

@api.get("/hr/departments", permission="hr.department.view")
def list_departments(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = Department.find(workspace_id=workspace_id,
                              search=request.GET.get("search", ""),
                              page=int(request.GET.get("page", 1)),
                              limit=int(request.GET.get("limit", 50)))
    return response.ok(
        [d.to_dict() for d in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/hr/departments/{dept_id}", permission="hr.department.view")
def get_department(request, dept_id):
    dept = Department.find_by_id(dept_id)
    if not dept:
        return response.not_found("Department not found")
    return response.ok(dept.to_dict())


@api.post("/hr/departments", permission="hr.department.edit")
def create_department(request):
    data = json.loads(request.body)
    dept = Department.create(
        name=data.get("name", ""),
        code=data.get("code", ""),
        head_employee_id=data.get("head_employee_id", ""),
        head_name=data.get("head_name", ""),
        parent_department_id=data.get("parent_department_id", ""),
        description=data.get("description", ""),
        workspace_id=data.get("workspace_id", ""),
        created_by=data.get("created_by", ""),
    )
    return response.created(dept.to_dict())


@api.put("/hr/departments/{dept_id}", permission="hr.department.edit")
def update_department(request, dept_id):
    data = json.loads(request.body)
    dept = Department.find_by_id(dept_id)
    if not dept:
        return response.not_found("Department not found")
    for key in ("name", "code", "head_employee_id", "head_name",
                 "parent_department_id", "description", "is_active"):
        if key in data:
            setattr(dept, key, data[key])
    dept.save()
    return response.ok(dept.to_dict())


# ═══════════════════════════════════════════════════════════
# Designations
# ═══════════════════════════════════════════════════════════

@api.get("/hr/designations", permission="hr.designation.view")
def list_designations(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = Designation.find(workspace_id=workspace_id,
                               search=request.GET.get("search", ""),
                               page=int(request.GET.get("page", 1)),
                               limit=int(request.GET.get("limit", 50)))
    return response.ok(
        [d.to_dict() for d in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/hr/designations", permission="hr.designation.edit")
def create_designation(request):
    data = json.loads(request.body)
    desig = Designation.create(
        title=data.get("title", ""),
        code=data.get("code", ""),
        grade=data.get("grade", ""),
        description=data.get("description", ""),
        workspace_id=data.get("workspace_id", ""),
        created_by=data.get("created_by", ""),
    )
    return response.created(desig.to_dict())


# ═══════════════════════════════════════════════════════════
# Employees
# ═══════════════════════════════════════════════════════════

@api.get("/hr/employees", permission="hr.employee.view")
def list_employees(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    department_id = request.GET.get("department_id")
    employment_type = request.GET.get("employment_type")
    search = request.GET.get("search", "")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    if department_id:
        kwargs["department_id"] = department_id
    if employment_type:
        kwargs["employment_type"] = employment_type
    if search:
        kwargs["search"] = search

    result = Employee.find(**kwargs)
    return response.ok(
        [e.to_dict() for e in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/hr/employees/{employee_id}", permission="hr.employee.view")
def get_employee(request, employee_id):
    emp = Employee.find_by_id(employee_id)
    if not emp:
        return response.not_found("Employee not found")
    return response.ok(emp.to_dict())


@api.post("/hr/employees", permission="hr.employee.create")
def create_employee(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    # Auto-calculate gross and net from components
    base = data.get("base_salary", 0)
    hra = data.get("hra", 0)
    da = data.get("da", 0)
    conveyance = data.get("conveyance_allowance", 0)
    medical = data.get("medical_allowance", 0)
    special = data.get("special_allowance", 0)
    bonus = data.get("bonus", 0)
    gross = base + hra + da + conveyance + medical + special + bonus

    pf_emp = data.get("pf_employee_contribution", 0)
    esi_emp = data.get("esi_employee_contribution", 0)
    prof_tax = data.get("professional_tax", 0)
    deductions = pf_emp + esi_emp + prof_tax
    net = gross - deductions

    ctc = gross * 12 + (data.get("pf_employer_contribution", 0) * 12)

    emp = Employee.create(
        employee_code=data.get("employee_code", ""),
        first_name=data.get("first_name", ""),
        last_name=data.get("last_name", ""),
        email=data.get("email", ""),
        phone=data.get("phone", ""),
        alternate_phone=data.get("alternate_phone", ""),
        date_of_birth=data.get("date_of_birth", ""),
        gender=data.get("gender", ""),
        marital_status=data.get("marital_status", ""),
        nationality=data.get("nationality", ""),
        pan=data.get("pan", ""),
        aadhaar=data.get("aadhaar", ""),
        uan=data.get("uan", ""),
        esi_number=data.get("esi_number", ""),
        bank_name=data.get("bank_name", ""),
        bank_account_number=data.get("bank_account_number", ""),
        bank_ifsc=data.get("bank_ifsc", ""),
        department_id=data.get("department_id", ""),
        department_name=data.get("department_name", ""),
        designation_id=data.get("designation_id", ""),
        designation_title=data.get("designation_title", ""),
        reporting_to_id=data.get("reporting_to_id", ""),
        reporting_to_name=data.get("reporting_to_name", ""),
        employment_type=data.get("employment_type", "permanent"),
        work_location=data.get("work_location", ""),
        date_of_joining=data.get("date_of_joining", ""),
        date_of_confirmation=data.get("date_of_confirmation", ""),
        status="active",
        base_salary=base,
        hra=hra,
        da=da,
        conveyance_allowance=conveyance,
        medical_allowance=medical,
        special_allowance=special,
        bonus=bonus,
        pf_employer_contribution=data.get("pf_employer_contribution", 0),
        pf_employee_contribution=pf_emp,
        esi_employer_contribution=data.get("esi_employer_contribution", 0),
        esi_employee_contribution=esi_emp,
        professional_tax=prof_tax,
        gross_salary=gross,
        net_salary=net,
        annual_ctc=ctc,
        leave_balance_annual=data.get("leave_balance_annual", 0),
        leave_balance_sick=data.get("leave_balance_sick", 0),
        leave_balance_casual=data.get("leave_balance_casual", 0),
        leave_balance_other=data.get("leave_balance_other", 0),
        profile_image_url=data.get("profile_image_url", ""),
        address=data.get("address", ""),
        city=data.get("city", ""),
        state=data.get("state", ""),
        pincode=data.get("pincode", ""),
        emergency_contact_name=data.get("emergency_contact_name", ""),
        emergency_contact_phone=data.get("emergency_contact_phone", ""),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("hr.employee.created", {
        "employee_id": emp._id,
        "employee_code": emp.employee_code,
        "name": f"{emp.first_name} {emp.last_name}",
        "workspace_id": ws,
    })
    return response.created(emp.to_dict())


@api.put("/hr/employees/{employee_id}", permission="hr.employee.edit")
def update_employee(request, employee_id):
    data = json.loads(request.body)
    emp = Employee.find_by_id(employee_id)
    if not emp:
        return response.not_found("Employee not found")

    for key in ("first_name", "last_name", "email", "phone", "alternate_phone",
                 "date_of_birth", "gender", "marital_status", "nationality",
                 "pan", "aadhaar", "uan", "esi_number",
                 "bank_name", "bank_account_number", "bank_ifsc",
                 "department_id", "department_name", "designation_id",
                 "designation_title", "reporting_to_id", "reporting_to_name",
                 "employment_type", "work_location", "date_of_joining",
                 "date_of_confirmation", "date_of_exit", "exit_reason", "status",
                 "base_salary", "hra", "da", "conveyance_allowance",
                 "medical_allowance", "special_allowance", "bonus",
                 "pf_employer_contribution", "pf_employee_contribution",
                 "esi_employer_contribution", "esi_employee_contribution",
                 "professional_tax", "gross_salary", "net_salary", "annual_ctc",
                 "leave_balance_annual", "leave_balance_sick",
                 "leave_balance_casual", "leave_balance_other",
                 "profile_image_url", "address", "city", "state", "pincode",
                 "emergency_contact_name", "emergency_contact_phone",
                 "notes", "tags"):
        if key in data:
            setattr(emp, key, data[key])
    emp.save()

    event.publish("hr.employee.updated", {
        "employee_id": employee_id,
        "workspace_id": emp.workspace_id,
    })
    return response.ok(emp.to_dict())


@api.post("/hr/employees/{employee_id}/deactivate", permission="hr.employee.delete")
def deactivate_employee(request, employee_id):
    data = json.loads(request.body)
    emp = Employee.find_by_id(employee_id)
    if not emp:
        return response.not_found("Employee not found")
    emp.status = "inactive"
    emp.date_of_exit = data.get("date_of_exit", "")
    emp.exit_reason = data.get("exit_reason", "")
    emp.save()

    event.publish("hr.employee.deactivated", {
        "employee_id": employee_id,
        "workspace_id": emp.workspace_id,
    })
    return response.ok(emp.to_dict())


# ═══════════════════════════════════════════════════════════
# Attendance
# ═══════════════════════════════════════════════════════════

@api.get("/hr/attendance", permission="hr.attendance.view")
def list_attendance(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    employee_id = request.GET.get("employee_id")
    date = request.GET.get("date")
    status = request.GET.get("status")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if employee_id:
        kwargs["employee_id"] = employee_id
    if date:
        kwargs["date"] = date
    if status:
        kwargs["status"] = status

    result = Attendance.find(**kwargs)
    return response.ok(
        [a.to_dict() for a in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.post("/hr/attendance", permission="hr.attendance.mark")
def mark_attendance(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    check_in = data.get("check_in", "")
    check_out = data.get("check_out", "")

    # Calculate total hours
    total_hours = 0.0
    if check_in and check_out:
        try:
            hi, mi = map(int, check_in.split(":"))
            ho, mo = map(int, check_out.split(":"))
            total_hours = (ho * 60 + mo - hi * 60 - mi) / 60
        except (ValueError, TypeError):
            total_hours = 0.0

    is_late = data.get("is_late", False)
    status = data.get("status", "present")
    if is_late and status == "present":
        status = "late"

    att = Attendance.create(
        employee_id=data.get("employee_id", ""),
        employee_code=data.get("employee_code", ""),
        employee_name=data.get("employee_name", ""),
        date=data.get("date", ""),
        day_of_week=data.get("day_of_week", ""),
        check_in=check_in,
        check_out=check_out,
        total_hours=round(total_hours, 2),
        status=status,
        is_late=is_late,
        is_overtime=data.get("is_overtime", False),
        overtime_hours=data.get("overtime_hours", 0),
        notes=data.get("notes", ""),
        workspace_id=ws,
        marked_by=data.get("marked_by", ""),
    )

    event.publish("hr.attendance.marked", {
        "attendance_id": att._id,
        "employee_id": data.get("employee_id"),
        "date": data.get("date"),
        "status": status,
        "workspace_id": ws,
    })
    return response.created(att.to_dict())


# ═══════════════════════════════════════════════════════════
# Leave Requests
# ═══════════════════════════════════════════════════════════

@api.get("/hr/leave", permission="hr.leave.view")
def list_leave_requests(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    employee_id = request.GET.get("employee_id")
    status = request.GET.get("status")
    leave_type = request.GET.get("leave_type")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if employee_id:
        kwargs["employee_id"] = employee_id
    if status:
        kwargs["status"] = status
    if leave_type:
        kwargs["leave_type"] = leave_type

    result = LeaveRequest.find(**kwargs)
    return response.ok(
        [l.to_dict() for l in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.post("/hr/leave", permission="hr.leave.apply")
def apply_leave(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    from_date = data.get("from_date", "")
    to_date = data.get("to_date", "")
    total_days = data.get("total_days", 0)
    if not total_days and from_date and to_date:
        try:
            from datetime import datetime
            f = datetime.strptime(from_date, "%Y-%m-%d")
            t = datetime.strptime(to_date, "%Y-%m-%d")
            total_days = (t - f).days + 1
        except (ValueError, TypeError):
            total_days = 1

    lr = LeaveRequest.create(
        employee_id=data.get("employee_id", ""),
        employee_code=data.get("employee_code", ""),
        employee_name=data.get("employee_name", ""),
        leave_type=data.get("leave_type", "annual"),
        from_date=from_date,
        to_date=to_date,
        total_days=max(total_days, 1),
        reason=data.get("reason", ""),
        is_half_day=data.get("is_half_day", False),
        contact_during_leave=data.get("contact_during_leave", ""),
        handover_notes=data.get("handover_notes", ""),
        attachment_url=data.get("attachment_url", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("hr.leave.applied", {
        "leave_id": lr._id,
        "employee_id": data.get("employee_id"),
        "leave_type": data.get("leave_type"),
        "total_days": lr.total_days,
        "workspace_id": ws,
    })
    return response.created(lr.to_dict())


@api.post("/hr/leave/{leave_id}/approve", permission="hr.leave.approve")
def approve_leave(request, leave_id):
    data = json.loads(request.body)
    lr = LeaveRequest.find_by_id(leave_id)
    if not lr:
        return response.not_found("Leave request not found")

    lr.status = "approved"
    lr.approver_id = data.get("approver_id", "")
    lr.approver_name = data.get("approver_name", "")
    lr.approved_at = data.get("approved_at", "")
    lr.save()

    event.publish("hr.leave.approved", {
        "leave_id": leave_id,
        "employee_id": lr.employee_id,
        "workspace_id": lr.workspace_id,
    })
    return response.ok(lr.to_dict())


@api.post("/hr/leave/{leave_id}/reject", permission="hr.leave.approve")
def reject_leave(request, leave_id):
    data = json.loads(request.body)
    lr = LeaveRequest.find_by_id(leave_id)
    if not lr:
        return response.not_found("Leave request not found")

    lr.status = "rejected"
    lr.rejection_reason = data.get("rejection_reason", "")
    lr.approver_id = data.get("approver_id", "")
    lr.approver_name = data.get("approver_name", "")
    lr.save()

    event.publish("hr.leave.rejected", {
        "leave_id": leave_id,
        "employee_id": lr.employee_id,
        "workspace_id": lr.workspace_id,
    })
    return response.ok(lr.to_dict())


# ═══════════════════════════════════════════════════════════
# Payroll
# ═══════════════════════════════════════════════════════════

@api.get("/hr/payroll/runs", permission="hr.payroll.view")
def list_payroll_runs(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status

    result = PayrollRun.find(**kwargs)
    return response.ok(
        [r.to_dict() for r in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/hr/payroll/runs/{run_id}", permission="hr.payroll.view")
def get_payroll_run(request, run_id):
    run = PayrollRun.find_by_id(run_id)
    if not run:
        return response.not_found("Payroll run not found")
    items = PayrollItem.find(payroll_run_id=run_id, limit=9999).get("items", [])
    data = run.to_dict()
    data["items"] = [i.to_dict() for i in items]
    return response.ok(data)


@api.post("/hr/payroll/runs", permission="hr.payroll.process")
def create_payroll_run(request):
    """Create and process a new payroll run for the period."""
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    run = PayrollRun.create(
        period_name=data.get("period_name", ""),
        period_start=data.get("period_start", ""),
        period_end=data.get("period_end", ""),
        pay_date=data.get("pay_date", ""),
        status="draft",
        workspace_id=ws,
        processed_by=data.get("processed_by", ""),
    )
    return response.created(run.to_dict())


@api.post("/hr/payroll/runs/{run_id}/process", permission="hr.payroll.process")
def process_payroll_run(request, run_id):
    """Process payroll run: calculate salary for all active employees."""
    run = PayrollRun.find_by_id(run_id)
    if not run:
        return response.not_found("Payroll run not found")

    data = json.loads(request.body) if request.body else {}
    run.status = "processing"
    run.save()

    # Fetch active employees
    employees = Employee.find(
        workspace_id=run.workspace_id, status="active", limit=9999
    ).get("items", [])

    total_gross = total_deductions = total_net = 0.0
    total_pf_emp = total_pf_er = total_esi_emp = total_esi_er = 0.0
    total_pt = 0.0
    employee_count = 0

    for emp in employees:
        gross = emp.gross_salary or 0
        pf_emp = emp.pf_employee_contribution or 0
        pf_er = emp.pf_employer_contribution or 0
        esi_emp = emp.esi_employee_contribution or 0
        esi_er = emp.esi_employer_contribution or 0
        pt = emp.professional_tax or 0
        deductions = pf_emp + esi_emp + pt
        net = gross - deductions

        PayrollItem.create(
            payroll_run_id=run_id,
            employee_id=emp._id,
            employee_code=emp.employee_code,
            employee_name=f"{emp.first_name} {emp.last_name}",
            department_name=emp.department_name,
            designation_title=emp.designation_title,
            bank_account_number=emp.bank_account_number,
            bank_ifsc=emp.bank_ifsc,
            days_worked=26,
            base_salary=emp.base_salary or 0,
            hra=emp.hra or 0,
            da=emp.da or 0,
            conveyance_allowance=emp.conveyance_allowance or 0,
            medical_allowance=emp.medical_allowance or 0,
            special_allowance=emp.special_allowance or 0,
            bonus=emp.bonus or 0,
            gross_pay=gross,
            pf_employee=pf_emp,
            pf_employer=pf_er,
            esi_employee=esi_emp,
            esi_employer=esi_er,
            professional_tax=pt,
            total_deductions=deductions,
            net_pay=net,
            workspace_id=emp.workspace_id,
        )

        total_gross += gross
        total_deductions += deductions
        total_net += net
        total_pf_emp += pf_emp
        total_pf_er += pf_er
        total_esi_emp += esi_emp
        total_esi_er += esi_er
        total_pt += pt
        employee_count += 1

    # Update run totals
    run.total_employees = employee_count
    run.total_gross_pay = round(total_gross, 2)
    run.total_deductions = round(total_deductions, 2)
    run.total_net_pay = round(total_net, 2)
    run.total_pf_employer = round(total_pf_er, 2)
    run.total_pf_employee = round(total_pf_emp, 2)
    run.total_esi_employer = round(total_esi_er, 2)
    run.total_esi_employee = round(total_esi_emp, 2)
    run.total_professional_tax = round(total_pt, 2)
    run.status = "completed"
    run.processed_at = data.get("processed_at", "") if request.body else ""
    run.save()

    event.publish("hr.payroll.processed", {
        "run_id": run_id,
        "period_name": run.period_name,
        "total_employees": employee_count,
        "total_net_pay": run.total_net_pay,
        "workspace_id": run.workspace_id,
    })
    return response.ok(run.to_dict())


@api.get("/hr/payroll/items", permission="hr.payroll.view")
def list_payroll_items(request):
    workspace_id = request.GET.get("workspace_id", "")
    run_id = request.GET.get("payroll_run_id")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if run_id:
        kwargs["payroll_run_id"] = run_id

    result = PayrollItem.find(**kwargs)
    return response.ok(
        [i.to_dict() for i in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


# ═══════════════════════════════════════════════════════════
# Holidays
# ═══════════════════════════════════════════════════════════

@api.get("/hr/holidays", permission="hr.holiday.view")
def list_holidays(request):
    workspace_id = request.GET.get("workspace_id", "")
    year = request.GET.get("year")
    result = Holiday.find(workspace_id=workspace_id, limit=9999)
    items = result.get("items", [])

    if year:
        items = [h for h in items if h.date and h.date.startswith(year)]

    return response.ok(
        [h.to_dict() for h in items],
        meta={"total": len(items)},
    )


@api.post("/hr/holidays", permission="hr.holiday.edit")
def create_holiday(request):
    data = json.loads(request.body)
    h = Holiday.create(
        name=data.get("name", ""),
        date=data.get("date", ""),
        day_of_week=data.get("day_of_week", ""),
        is_mandatory=data.get("is_mandatory", True),
        type=data.get("type", "national"),
        description=data.get("description", ""),
        workspace_id=data.get("workspace_id", ""),
        created_by=data.get("created_by", ""),
    )
    return response.created(h.to_dict())


@api.delete("/hr/holidays/{holiday_id}", permission="hr.holiday.edit")
def delete_holiday(request, holiday_id):
    h = Holiday.find_by_id(holiday_id)
    if not h:
        return response.not_found("Holiday not found")
    h.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/hr/summary", permission="hr.employee.view")
def hr_summary(request):
    """Get HR dashboard summary."""
    workspace_id = request.GET.get("workspace_id", "")

    active = Employee.find(workspace_id=workspace_id, status="active", limit=1).get("total", 0)
    total_employees = Employee.find(workspace_id=workspace_id, limit=1).get("total", 0)
    departments = Department.find(workspace_id=workspace_id, limit=1).get("total", 0)
    pending_leave = LeaveRequest.find(
        workspace_id=workspace_id, status="pending", limit=1).get("total", 0)

    today_attendance = Attendance.find(
        workspace_id=workspace_id,
        date=request.GET.get("date", ""),
        limit=1,
    ).get("total", 0)

    return response.ok({
        "active_employees": active,
        "total_employees": total_employees,
        "departments": departments,
        "pending_leave_requests": pending_leave,
        "today_attendance": today_attendance,
    })
