# Module 25: Projects

> **Volume 2:** Complete SRS  
> **Module:** 25 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 22 (Employees)

---

## 1. Description & Purpose

The Projects module enables project planning, task management, resource allocation, timesheets, and project profitability tracking. Supports milestone-based and agile project structures with Gantt chart visualization and budget controls.

## 2. Functional Requirements

### 2.1 Project Master

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRJ-001 | Project creation: name, code, type (internal, billable, fixed-price, T&M) | P0 |
| RK-REQ-PRJ-002 | Project status: Planning, Active, On Hold, Completed, Cancelled | P0 |
| RK-REQ-PRJ-003 | Project manager, team members, client (if external) | P0 |
| RK-REQ-PRJ-004 | Project timeline: start date, end date, milestones | P0 |
| RK-REQ-PRJ-005 | Project budget (hours and/or cost) | P1 |

### 2.2 Task Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRJ-010 | Task: title, description, assignee, due date, priority | P0 |
| RK-REQ-PRJ-011 | Task status: To Do, In Progress, Review, Done | P0 |
| RK-REQ-PRJ-012 | Task dependencies (blocked by / blocks) | P1 |
| RK-REQ-PRJ-013 | Task checklist / sub-tasks | P1 |
| RK-REQ-PRJ-014 | Task attachment and comments | P0 |

### 2.3 Timesheets

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRJ-020 | Timesheet entry: employee, project, task, date, hours, description | P0 |
| RK-REQ-PRJ-021 | Weekly timesheet submission and approval | P0 |
| RK-REQ-PRJ-022 | Billable vs non-billable hour tracking | P0 |
| RK-REQ-PRJ-023 | Timesheet validation against project budget | P1 |
| RK-REQ-PRJ-024 | Timesheet reminder for pending submissions | P1 |

### 2.4 Project Profitability

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRJ-030 | Billable hours × billing rate = revenue | P1 |
| RK-REQ-PRJ-031 | Actual hours × cost rate = cost | P1 |
| RK-REQ-PRJ-032 | Project margin: revenue - cost | P1 |
| RK-REQ-PRJ-033 | Budget vs actual (hours and cost) | P1 |
| RK-REQ-PRJ-034 | Expense allocation to project | P2 |

### 2.5 Gantt & Visualization

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRJ-040 | Gantt chart view with drag-and-drop scheduling | P1 |
| RK-REQ-PRJ-041 | Milestone tracking | P1 |
| RK-REQ-PRJ-042 | Resource utilization view | P2 |

### 2.6 Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRJ-050 | Project status report (summary, tasks, timeline) | P0 |
| RK-REQ-PRJ-051 | Timesheet summary by project/employee | P0 |
| RK-REQ-PRJ-052 | Project profitability report | P1 |
| RK-REQ-PRJ-053 | Resource allocation report | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-PRJ-001 | Project manager assigns tasks; assignee updates status |
| RK-BR-PRJ-002 | Timesheet hours cannot exceed 24 per day per employee |
| RK-BR-PRJ-003 | Billable project requires client and billing rate |
| RK-BR-PRJ-004 | Budget exceeded triggers warning to project manager |
| RK-BR-PRJ-005 | Completed task with hours auto-logged to timesheet |
| RK-BR-PRJ-006 | Resource allocation can flag over-allocation |

## 4. Data Requirements

### Project Entity

| Field | Type |
|-------|------|
| id | string |
| name | string |
| code | string |
| type | enum (internal, billable, fixedPrice, tm) |
| status | enum |
| managerId | string |
| clientId | string (optional) |
| startDate | datetime |
| endDate | datetime |
| budgetHours | decimal |
| budgetCost | decimal |
| billingRate | decimal |

### Task Entity

| Field | Type |
|-------|------|
| id | string |
| projectId | string |
| parentTaskId | string (null) |
| title | string |
| description | string |
| assigneeId | string |
| status | enum |
| priority | enum (low, medium, high, critical) |
| dueDate | datetime |
| estimatedHours | decimal |

### TimesheetEntry Entity

| Field | Type |
|-------|------|
| id | string |
| employeeId | string |
| projectId | string |
| taskId | string |
| date | datetime |
| hours | decimal |
| description | string |
| isBillable | boolean |
| status | enum (draft, submitted, approved) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Project Dashboard | /projects |
| Project List | /projects |
| Project Detail | /projects/:id |
| Project Gantt | /projects/:id/gantt |
| Task Board (Kanban) | /projects/:id/tasks |
| My Tasks | /projects/my-tasks |
| Timesheets | /projects/timesheets |
| Timesheet Approval | /projects/timesheets/approvals |
| Project Reports | /projects/reports |
| Resource View | /projects/resources |

## 6. Reports

| Report | Description |
|--------|-------------|
| Project Status | Summary, tasks completed, timeline % |
| Timesheet Summary | Hours by project, employee, period |
| Project Profitability | Revenue, cost, margin per project |
| Resource Utilization | Allocation % per employee |
| Budget vs Actual | Hours and cost comparison |
| Milestone Tracker | Milestone completion status |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Employees | Team assignment, resource pool |
| Payroll | Timesheet hours for cost calculation |
| Accounting | Billable hours invoice generation |
| CRM | Client project tracking |
| Helpdesk | Ticket-to-task conversion |
| Costing | Project cost accumulation |

---

## Related Documentation
- **API**: [Projects APIs](../../volume-05/11-projects-helpdesk-apis.md)
- **UI**: [Screen Designs](../../volume-06/11-helpdesk-projects-ui.md)
- **SRS**: [Module Projects](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Projects APIs](../../volume-05/11-projects-helpdesk-apis.md)
- **UI**: [Screen Designs](../../volume-06/11-helpdesk-projects-ui.md)
- **SRS**: [Module Projects](./README.md) (this document)

---

*End of Module 25: Projects*
