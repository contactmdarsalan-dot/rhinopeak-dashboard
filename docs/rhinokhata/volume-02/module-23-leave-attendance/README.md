# Module 23: Leave & Attendance

> **Volume 2:** Complete SRS  
> **Module:** 23 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 22 (Employees), Module 19 (Payroll)

---

## 1. Description & Purpose

The Leave & Attendance module manages employee attendance (clock-in/out, biometric integration), leave requests, leave policies, holiday calendars, overtime calculation, and attendance reports. Supports multiple attendance methods and shift scheduling.

## 2. Functional Requirements

### 2.1 Attendance

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-LAT-001 | Clock-in / Clock-out via web, mobile, or biometric device | P0 |
| RK-REQ-LAT-002 | Manual attendance entry by HR (with reason) | P0 |
| RK-REQ-LAT-003 | Attendance status: Present, Absent, Late, Half-day, Holiday, Leave | P0 |
| RK-REQ-LAT-004 | Late arrival and early departure tracking (grace period configurable) | P0 |
| RK-REQ-LAT-005 | Overtime calculation: before shift, after shift, weekly off, holiday | P1 |
| RK-REQ-LAT-006 | Biometric device integration (via API/csv import) | P1 |
| RK-REQ-LAT-007 | Geo-fenced attendance (mobile GPS check) | P2 |

### 2.2 Shift Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-LAT-010 | Shift definition: name, start time, end time, grace period, late cutoff | P0 |
| RK-REQ-LAT-011 | Shift assignment to employee (fixed or rotating) | P0 |
| RK-REQ-LAT-012 | Weekly off pattern per shift/employee | P1 |
| RK-REQ-LAT-013 | Comp-off tracking: overtime hours converted to compensatory off | P2 |

### 2.3 Leave Policies

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-LAT-020 | Leave type: Annual, Sick, Casual, Maternity, Paternity, Bereavement, Comp-off | P0 |
| RK-REQ-LAT-021 | Leave policy per type: max days, carry-forward, pro-rata, gender-specific | P0 |
| RK-REQ-LAT-022 | Annual leave allocation at start of year or pro-rata for mid-year joiners | P0 |
| RK-REQ-LAT-023 | Leave accrual: monthly/quarterly earned leave | P1 |

### 2.4 Leave Requests

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-LAT-030 | Leave request: date(s), type, reason | P0 |
| RK-REQ-LAT-031 | Leave request status: Draft, Submitted, Approved, Rejected, Cancelled | P0 |
| RK-REQ-LAT-032 | Leave approval workflow (manager → HR for some types) | P0 |
| RK-REQ-LAT-033 | Leave balance check at submission | P0 |
| RK-REQ-LAT-034 | Team calendar view of leave | P1 |

### 2.5 Holidays

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-LAT-040 | Holiday calendar per fiscal year | P0 |
| RK-REQ-LAT-041 | Nepal public holidays pre-seeded per year | P1 |
| RK-REQ-LAT-042 | Company-specific optional holidays | P1 |

### 2.6 Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-LAT-050 | Attendance register: daily attendance per employee | P0 |
| RK-REQ-LAT-051 | Leave balance report per employee | P0 |
| RK-REQ-LAT-052 | Monthly attendance summary | P0 |
| RK-REQ-LAT-053 | Overtime report | P1 |
| RK-REQ-LAT-054 | Absenteeism analysis | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-LAT-001 | Employee cannot have overlapping leave requests |
| RK-BR-LAT-002 | Leave balance cannot go negative (unless negative balance policy active) |
| RK-BR-LAT-003 | Attendance without clock-out = auto clock-out at shift end |
| RK-BR-LAT-004 | OT calculated only if pre-approved or exceeding threshold hours |
| RK-BR-LAT-005 | Late beyond grace period = half-day deduction or leave adjustment |
| RK-BR-LAT-006 | Leave carry-forward capped by policy (max N days) |
| RK-BR-LAT-007 | Maternity leave: minimum 60 days per Nepal labor law |

## 4. Data Requirements

### Attendance Entity

| Field | Type |
|-------|------|
| id | string |
| employeeId | string |
| date | datetime |
| clockIn | datetime |
| clockOut | datetime |
| status | enum (present, absent, late, halfDay, holiday, leave) |
| lateMinutes | int |
| overtimeMinutes | int |
| source | enum (web, mobile, biometric, manual) |

### LeaveRequest Entity

| Field | Type |
|-------|------|
| id | string |
| employeeId | string |
| leaveTypeId | string |
| startDate | datetime |
| endDate | datetime |
| totalDays | decimal |
| reason | string |
| status | enum |
| approvedBy | string (null) |
| approvedAt | datetime (null) |

### LeaveBalance Entity

| Field | Type |
|-------|------|
| employeeId | string |
| leaveTypeId | string |
| fiscalYear | int |
| totalAllocated | decimal |
| used | decimal |
| pending | decimal (sum of pending requests) |
| available | decimal (computed) |
| carriedForward | decimal |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Attendance Dashboard | /attendance |
| Clock-In/Out | /attendance/clock |
| Attendance Register | /attendance/register |
| Shift Management | /attendance/shifts |
| Leave Policy | /attendance/leave-policies |
| Leave Request | /attendance/leave/request |
| My Leave | /attendance/leave/my |
| Leave Approvals | /attendance/leave/approvals |
| Team Calendar | /attendance/team-calendar |
| Holiday Calendar | /attendance/holidays |
| Attendance Reports | /attendance/reports |

## 6. Reports

| Report | Description |
|--------|-------------|
| Attendance Register | Daily in/out per employee |
| Monthly Summary | Present, absent, leave days per employee |
| Leave Balance | Allocated, used, available per leave type |
| Overtime Report | OT hours by employee and period |
| Late Report | Late arrivals by employee |
| Absenteeism | Absent days by department |
| Holiday Calendar | Yearly holiday list |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Employees | Employee master and department |
| Payroll | Leave deduction, OT inclusion in salary |
| HR Dashboard | Attendance KPIs |
| Mobile App | Mobile clock-in/out, leave request |
| Notifications | Leave approval/rejection alerts |

---

## Related Documentation
- **API**: [Leave & Attendance APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module Leave & Attendance](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Leave & Attendance APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module Leave & Attendance](./README.md) (this document)

---

*End of Module 23: Leave & Attendance*
