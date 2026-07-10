"""
HR & Payroll — Data Models
============================
Department:     Organizational departments
Designation:    Job titles / positions
Employee:       Employee master record
Attendance:     Daily attendance records
LeaveRequest:   Leave application and approval
PayrollRun:     Payroll processing cycle
PayrollItem:    Individual employee payroll within a run
Holiday:        Company holiday calendar
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Department ───────────────────────────────────────────

class Department(Model):
    """Organizational department."""

    __collection__ = "hr_departments"
    __search_fields__ = ["name", "code"]

    name: str = Field(str, required=True)
    code: str = Field(str, default="")
    head_employee_id: str = Field(str, default="")
    head_name: str = Field(str, default="")
    parent_department_id: str = Field(str, default="")
    description: str = Field(str, default="")
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Designation ──────────────────────────────────────────

class Designation(Model):
    """Job title / position within the organization."""

    __collection__ = "hr_designations"
    __search_fields__ = ["title", "code"]

    title: str = Field(str, required=True)
    code: str = Field(str, default="")
    grade: str = Field(str, default="")  # executive, manager, senior, etc.
    description: str = Field(str, default="")
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Employee ─────────────────────────────────────────────

class Employee(Model):
    """Employee master record.

    Tracks personal info, job details, compensation, and status.
    """

    __collection__ = "hr_employees"
    __search_fields__ = ["employee_code", "first_name", "last_name",
                         "email", "phone", "pan"]

    employee_code: str = Field(str, default="")
    first_name: str = Field(str, required=True)
    last_name: str = Field(str, default="")
    email: str = Field(str, default="")
    phone: str = Field(str, default="")
    alternate_phone: str = Field(str, default="")
    date_of_birth: str = Field(str, default="")
    gender: str = Field(str, default="")
    marital_status: str = Field(str, default="")
    nationality: str = Field(str, default="")
    pan: str = Field(str, default="")
    aadhaar: str = Field(str, default="")
    uan: str = Field(str, default="")  # Universal Account Number for PF
    esi_number: str = Field(str, default="")
    bank_name: str = Field(str, default="")
    bank_account_number: str = Field(str, default="")
    bank_ifsc: str = Field(str, default="")
    department_id: str = Field(str, default="")
    department_name: str = Field(str, default="")
    designation_id: str = Field(str, default="")
    designation_title: str = Field(str, default="")
    reporting_to_id: str = Field(str, default="")
    reporting_to_name: str = Field(str, default="")
    employment_type: str = Field(str, default="permanent")  # permanent, contract, intern, probation
    work_location: str = Field(str, default="")
    date_of_joining: str = Field(str, required=True)
    date_of_confirmation: str = Field(str, default="")
    date_of_exit: str = Field(str, default="")
    exit_reason: str = Field(str, default="")
    status: str = Field(str, default="active")  # active, inactive, terminated, resigned, suspended
    base_salary: float = Field(float, default=0.0)
    hra: float = Field(float, default=0.0)
    da: float = Field(float, default=0.0)  # dearness allowance
    conveyance_allowance: float = Field(float, default=0.0)
    medical_allowance: float = Field(float, default=0.0)
    special_allowance: float = Field(float, default=0.0)
    bonus: float = Field(float, default=0.0)
    pf_employer_contribution: float = Field(float, default=0.0)
    pf_employee_contribution: float = Field(float, default=0.0)
    esi_employer_contribution: float = Field(float, default=0.0)
    esi_employee_contribution: float = Field(float, default=0.0)
    professional_tax: float = Field(float, default=0.0)
    gross_salary: float = Field(float, default=0.0)
    net_salary: float = Field(float, default=0.0)
    annual_ctc: float = Field(float, default=0.0)
    leave_balance_annual: float = Field(float, default=0.0)
    leave_balance_sick: float = Field(float, default=0.0)
    leave_balance_casual: float = Field(float, default=0.0)
    leave_balance_other: float = Field(float, default=0.0)
    profile_image_url: str = Field(str, default="")
    address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    pincode: str = Field(str, default="")
    emergency_contact_name: str = Field(str, default="")
    emergency_contact_phone: str = Field(str, default="")
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Attendance ───────────────────────────────────────────

class Attendance(Model):
    """Daily attendance record for an employee."""

    __collection__ = "hr_attendance"
    __search_fields__ = ["employee_code", "employee_name"]

    employee_id: str = Field(str, required=True)
    employee_code: str = Field(str, default="")
    employee_name: str = Field(str, default="")
    date: str = Field(str, required=True)
    day_of_week: str = Field(str, default="")
    check_in: str = Field(str, default="")    # HH:MM format
    check_out: str = Field(str, default="")   # HH:MM format
    total_hours: float = Field(float, default=0.0)
    status: str = Field(str, default="present")  # present, absent, late, half_day, holiday, leave, weekend
    is_late: bool = Field(bool, default=False)
    is_overtime: bool = Field(bool, default=False)
    overtime_hours: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    marked_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Leave Request ────────────────────────────────────────

class LeaveRequest(Model):
    """Employee leave application and approval workflow.

    Status: pending → approved_by_manager → approved → rejected → cancelled
    """

    __collection__ = "hr_leave_requests"
    __search_fields__ = ["employee_name", "employee_code", "reason"]

    employee_id: str = Field(str, required=True)
    employee_code: str = Field(str, default="")
    employee_name: str = Field(str, default="")
    leave_type: str = Field(str, default="annual")  # annual, sick, casual, maternity, paternity, bereavement, other
    from_date: str = Field(str, required=True)
    to_date: str = Field(str, required=True)
    total_days: float = Field(float, default=0.0)
    reason: str = Field(str, default="")
    status: str = Field(str, default="pending")  # pending, approved_by_manager, approved, rejected, cancelled
    approver_id: str = Field(str, default="")
    approver_name: str = Field(str, default="")
    approved_at: str = Field(str, default="")
    rejection_reason: str = Field(str, default="")
    is_half_day: bool = Field(bool, default=False)
    contact_during_leave: str = Field(str, default="")
    handover_notes: str = Field(str, default="")
    attachment_url: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Payroll Run ──────────────────────────────────────────

class PayrollRun(Model):
    """Payroll processing run for a given period."""

    __collection__ = "hr_payroll_runs"
    __search_fields__ = ["period_name", "status"]

    period_name: str = Field(str, default="")  # e.g. "2025-04"
    period_start: str = Field(str, required=True)
    period_end: str = Field(str, required=True)
    pay_date: str = Field(str, default="")
    status: str = Field(str, default="draft")  # draft, processing, completed, cancelled
    total_employees: int = Field(int, default=0)
    total_gross_pay: float = Field(float, default=0.0)
    total_deductions: float = Field(float, default=0.0)
    total_net_pay: float = Field(float, default=0.0)
    total_pf_employer: float = Field(float, default=0.0)
    total_pf_employee: float = Field(float, default=0.0)
    total_esi_employer: float = Field(float, default=0.0)
    total_esi_employee: float = Field(float, default=0.0)
    total_professional_tax: float = Field(float, default=0.0)
    total_tax_deducted: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    processed_by: str = Field(str, default="")
    processed_at: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Payroll Item ─────────────────────────────────────────

class PayrollItem(Model):
    """Individual employee payroll within a pay run."""

    __collection__ = "hr_payroll_items"
    __search_fields__ = ["employee_name", "employee_code"]

    payroll_run_id: str = Field(str, required=True)
    employee_id: str = Field(str, required=True)
    employee_code: str = Field(str, default="")
    employee_name: str = Field(str, default="")
    department_name: str = Field(str, default="")
    designation_title: str = Field(str, default="")
    bank_account_number: str = Field(str, default="")
    bank_ifsc: str = Field(str, default="")
    days_present: int = Field(int, default=0)
    days_absent: int = Field(int, default=0)
    days_leave: int = Field(int, default=0)
    days_worked: float = Field(float, default=0.0)
    base_salary: float = Field(float, default=0.0)
    hra: float = Field(float, default=0.0)
    da: float = Field(float, default=0.0)
    conveyance_allowance: float = Field(float, default=0.0)
    medical_allowance: float = Field(float, default=0.0)
    special_allowance: float = Field(float, default=0.0)
    bonus: float = Field(float, default=0.0)
    overtime_pay: float = Field(float, default=0.0)
    gross_pay: float = Field(float, default=0.0)
    pf_employee: float = Field(float, default=0.0)
    pf_employer: float = Field(float, default=0.0)
    esi_employee: float = Field(float, default=0.0)
    esi_employer: float = Field(float, default=0.0)
    professional_tax: float = Field(float, default=0.0)
    income_tax: float = Field(float, default=0.0)
    other_deductions: float = Field(float, default=0.0)
    total_deductions: float = Field(float, default=0.0)
    net_pay: float = Field(float, default=0.0)
    payment_status: str = Field(str, default="pending")  # pending, paid, failed
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Holiday ──────────────────────────────────────────────

class Holiday(Model):
    """Company holiday calendar."""

    __collection__ = "hr_holidays"
    __search_fields__ = ["name", "date"]

    name: str = Field(str, required=True)
    date: str = Field(str, required=True)
    day_of_week: str = Field(str, default="")
    is_mandatory: bool = Field(bool, default=True)
    type: str = Field(str, default="national")  # national, regional, company, festival
    description: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
