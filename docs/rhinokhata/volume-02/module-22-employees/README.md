# Module 22: Employees (HR Master)

> **Volume 2:** Complete SRS  
> **Module:** 22 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 01 (Auth), Module 02 (Multi-tenancy)

---

## 1. Description & Purpose

The Employee module serves as the core HR master data repository. It manages employee records, organizational hierarchy (departments, designations), document management, and the full employee lifecycle from onboarding to exit.

## 2. Functional Requirements

### 2.1 Employee Master

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-EMP-001 | Employee creation: personal info, contact, address, emergency contact | P0 |
| RK-REQ-EMP-002 | Employee code (auto-generated via series) | P0 |
| RK-REQ-EMP-003 | Employment details: department, designation, grade, reporting manager | P0 |
| RK-REQ-EMP-004 | Employment type: Permanent, Contract, Probation, Intern, Trainee | P0 |
| RK-REQ-EMP-005 | Employment status: Active, Resigned, Terminated, Suspended, On Leave | P0 |
| RK-REQ-EMP-006 | Joining date, confirmation date, exit date | P0 |
| RK-REQ-EMP-007 | Work location, shift assignment | P1 |

### 2.2 Organization Structure

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-EMP-010 | Department management: name, code, head, parent department | P0 |
| RK-REQ-EMP-011 | Designation management: title, grade, department | P0 |
| RK-REQ-EMP-012 | Organizational chart: visual hierarchy | P1 |
| RK-REQ-EMP-013 | Cost center linkage per department | P1 |

### 2.3 Documents

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-EMP-020 | Document upload: CV, certificates, ID proof, contract | P0 |
| RK-REQ-EMP-021 | Document expiry tracking (visa, passport, license) | P1 |
| RK-REQ-EMP-022 | Document categories per employee | P1 |

### 2.4 Employee Lifecycle

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-EMP-030 | Onboarding checklist: document collection, IT setup, induction | P1 |
| RK-REQ-EMP-031 | Probation review tracking | P1 |
| RK-REQ-EMP-032 | Transfer/promotion: department, designation change with history | P1 |
| RK-REQ-EMP-033 | Separation management: resignation, exit interview, clearance | P1 |

### 2.5 Self-Service

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-EMP-040 | Employee self-service portal: profile view/edit, documents | P0 |
| RK-REQ-EMP-041 | Manager self-service: team view, leave approval, timesheet review | P1 |
| RK-REQ-EMP-042 | HR admin: full employee management | P0 |

### 2.6 Reporting

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-EMP-050 | Employee directory with filters (department, designation, location) | P0 |
| RK-REQ-EMP-051 | Employee count by department | P0 |
| RK-REQ-EMP-052 | Headcount report: active, resigned, new joiners | P1 |
| RK-REQ-EMP-053 | Employee turnover report | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-EMP-001 | Employee code unique per workspace |
| RK-BR-EMP-002 | Resigned/terminated employees cannot be assigned tasks |
| RK-BR-EMP-003 | Department head cannot be same as reporting manager for approval chain |
| RK-BR-EMP-004 | Exit process clears pending approvals, asset returns, and IT access |
| RK-BR-EMP-005 | Employee document access controlled by role (HR, manager, self) |

## 4. Data Requirements

### Employee Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| employeeCode | string |
| firstName | string |
| lastName | string |
| email | string |
| phone | string |
| address | Address |
| emergencyContact | EmergencyContact |
| departmentId | string |
| designationId | string |
| grade | string |
| reportingManagerId | string |
| employmentType | enum |
| status | enum |
| joiningDate | datetime |
| confirmationDate | datetime |
| exitDate | datetime |
| workLocation | string |
| shiftId | string |
| userId | string (link to auth user) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Employee Directory | /employees |
| Employee Profile | /employees/:id |
| Departments | /employees/departments |
| Designations | /employees/designations |
| Org Chart | /employees/org-chart |
| Onboarding | /employees/onboarding |
| Transfers | /employees/transfers |
| Separations | /employees/separations |
| Documents | /employees/documents |
| Employee Reports | /employees/reports |

## 6. Reports

| Report | Description |
|--------|-------------|
| Employee Directory | All active employees with details |
| Headcount by Department | Count per department |
| Headcount Trend | Joiners vs leavers over time |
| Turnover Rate | Voluntary/involuntary turnover % |
| Probation Due | Employees due for confirmation |
| Document Expiry | Expiring documents alert |
| Organization Chart | Visual hierarchy |


## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Auth | Employee user account and role |
| Payroll | Pay structure assignment, salary processing |
| Leave & Attendance | Leave balance, attendance tracking |
| Recruitment | Applicant to employee conversion |
| Projects | Team assignment, resource allocation |
| Helpdesk | Ticket assignment to employee |

---

## Related Documentation
- **API**: [HR & Employee Management APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module HR & Employee Management](./README.md) (this document)

---

---

## Related Documentation
- **API**: [HR & Employee Management APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module HR & Employee Management](./README.md) (this document)

---

*End of Module 22: Employees*
