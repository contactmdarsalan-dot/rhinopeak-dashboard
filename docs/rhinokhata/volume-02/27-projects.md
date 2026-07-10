# Module 27: Projects

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M27 |
| **Status** | Draft v1.0 |
| **Priority** | P2 — Medium |
| **Dependencies** | [Module 5 — CRM], [Module 14 — Work Orders] (optional) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Projects module enables task management, project planning, time tracking, and project profitability analysis. Integrates with work orders for manufacturing projects and CRM for customer projects.

---

## 2. Functional Requirements

### FR-01: Project Setup
| Field | Type | Description |
|---|---|---|
| name | String | |
| customerId | ObjectId | Optional (customer project) |
| type | Enum | "internal" | "customer" | "manufacturing" |
| startDate | DateTime | |
| endDate | DateTime | |
| budget | Number | Budgeted cost |
| status | Enum | "planning" | "active" | "on_hold" | "completed" | "cancelled" |
| managerId | ObjectId | Project manager |

### FR-02: Task Management
| Field | Type | Description |
|---|---|---|
| title | String | |
| description | String | |
| projectId | ObjectId | |
| assigneeId | ObjectId | |
| priority | "low" | "normal" | "high" | "critical" |
| status | "todo" | "in_progress" | "review" | "done" |
| estimatedHours | Number | |
| actualHours | Number | |
| dueDate | DateTime | |
| dependsOn | ObjectId | Task dependency |

### FR-03: Time Tracking
- Log time against tasks (timer or manual entry)
- Billable vs non-billable hours
- Approval of timesheets

### FR-04: Gantt Chart
- Task timeline visualization
- Dependency links
- Critical path highlighting
- Resource allocation view

### FR-05: Project Profitability
- Budget vs actual cost
- Billable hours × billing rate
- Gross margin per project
- Invoiced vs pending

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Task dependency cycle detection — cannot create circular dependencies. |
| BR-02 | Time logged against a completed task requires re-opening to add more time. |
| BR-03 | Customer project tasks can be billed to the customer via Sales module. |

---

## 4. Data Model

### `projects` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `customerId` | ObjectId |
| `type` | String |
| `startDate` | DateTime |
| `endDate` | DateTime |
| `budget` | Number |
| `status` | String |
| `managerId` | ObjectId |

### `tasks` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `projectId` | ObjectId (indexed) |
| `title` | String |
| `assigneeId` | ObjectId |
| `priority` | String |
| `status` | String |
| `estimatedHours` | Number |
| `actualHours` | Number |
| `dueDate` | DateTime |
| `dependsOn` | ObjectId |

---

*End of Module 27 — Projects*
