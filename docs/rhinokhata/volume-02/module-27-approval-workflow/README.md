# Module 27: Approval Workflow

> **Volume 2:** Complete SRS  
> **Module:** 27 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 01 (Auth)

---

## 1. Description & Purpose

The Approval Workflow module provides a configurable multi-step approval engine that can be attached to any business object (PO, SO, expense, leave, requisition, etc.). Supports sequential and parallel approvals, conditional routing, delegation, and deadline escalation.

## 2. Functional Requirements

### 2.1 Workflow Definition

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AWF-001 | Workflow creation: name, model (target document type), active/inactive | P0 |
| RK-REQ-AWF-002 | Multi-step approval: unlimited sequential steps | P0 |
| RK-REQ-AWF-003 | Parallel approval: all approvers or any approver | P1 |
| RK-REQ-AWF-004 | Conditional routing: skip step based on field values (e.g., amount > threshold) | P1 |
| RK-REQ-AWF-005 | Workflow versioning: edit without affecting in-progress approvals | P2 |

### 2.2 Approval Steps

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AWF-010 | Step: name, approver(s) or role(s), type (sequential/parallel) | P0 |
| RK-REQ-AWF-011 | Approver options: specific user, role, manager, department head | P0 |
| RK-REQ-AWF-012 | Step deadline (approve within N hours/days) | P1 |
| RK-REQ-AWF-013 | Escalation: auto-assign to next-level if deadline breached | P1 |

### 2.3 Approval Actions

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AWF-020 | Approve (move to next step or complete) | P0 |
| RK-REQ-AWF-021 | Reject (return to requester with reason) | P0 |
| RK-REQ-AWF-022 | Send Back (return to previous step) | P1 |
| RK-REQ-AWF-023 | Request More Info (pause, notify requester) | P1 |
| RK-REQ-AWF-024 | Delegate (pass to another approver) | P1 |

### 2.4 Notifications

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AWF-030 | Approver notified when approval is pending | P0 |
| RK-REQ-AWF-031 | Requester notified on approval/rejection | P0 |
| RK-REQ-AWF-032 | Escalation notification to next-level approver | P1 |
| RK-REQ-AWF-033 | Reminder notification for pending approvals | P1 |

### 2.5 Dashboard

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AWF-040 | My Pending Approvals: list of items awaiting my action | P0 |
| RK-REQ-AWF-041 | My Requests: status of items I submitted | P0 |
| RK-REQ-AWF-042 | Approval history per document | P0 |

### 2.6 Audit

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AWF-050 | Full audit log: who did what, when, comment | P0 |
| RK-REQ-AWF-051 | Approval timeline per document | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-AWF-001 | Document cannot be edited while in approval workflow |
| RK-BR-AWF-002 | Rejection returns document to Draft status |
| RK-BR-AWF-003 | Only one active approval instance per document |
| RK-BR-AWF-004 | Approver cannot approve own request |
| RK-BR-AWF-005 | Workflow step configures if approval can be skipped for low-value items |
| RK-BR-AWF-006 | Escalated step moves to next configured approver |

## 4. Data Requirements

### WorkflowDefinition Entity

| Field | Type |
|-------|------|
| id | string |
| name | string |
| targetModel | string (e.g., "PurchaseOrder") |
| isActive | boolean |
| version | int |
| steps | WorkflowStep[] |

### WorkflowStep Entity

| Field | Type |
|-------|------|
| id | string |
| workflowId | string |
| stepOrder | int |
| name | string |
| type | enum (sequential, parallel, conditional) |
| approverType | enum (user, role, manager, departmentHead) |
| approverIds | string[] |
| deadlineHours | int (null) |
| escalationUserId | string (null) |
| condition | JSON (null) |

### WorkflowInstance Entity

| Field | Type |
|-------|------|
| id | string |
| workflowId | string |
| documentId | string |
| documentType | string |
| status | enum (pending, approved, rejected, cancelled) |
| currentStep | int |
| submittedBy | string |
| submittedAt | datetime |
| completedAt | datetime |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| My Approvals | /approvals |
| My Requests | /approvals/my-requests |
| Approval Detail | /approvals/:id |
| Workflow Designer | /approvals/workflow-designer |
| Workflow List | /approvals/workflows |
| Workflow Settings | /approvals/settings |
| Approval Reports | /approvals/reports |

### Approval Dashboard UI

```
┌──────────────────────────────────────────────────────────────┐
│  MY PENDING APPROVALS                    Total: 5            │
├──────────────────────────────────────────────────────────────┤
│  Type        Document    By        Amount     Days Pending   │
│  ─────────────────────────────────────────────────────────  │
│  PO          PO-2026005  Ram        ₹85,000    2             │
│  Leave       LVE-0032    Sita       3 days     1             │
│  Expense     EXP-0018    Hari       ₹12,500    0             │
│  Requisition REQ-0012    Gita       ₹1,50,000  5 (OVERDUE)  │
│  Offer       OFR-0007    Nita       ₹60,000    0             │
├──────────────────────────────────────────────────────────────┤
│  [Approve Selected]  [Reject Selected]  [Bulk Action]        │
└──────────────────────────────────────────────────────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Approval Volume | Approvals by type and period |
| Approval Time | Average approval time per workflow |
| Pending Approvals | All pending items with aging |
| Approval Compliance | % approved within SLA |
| Approver Performance | Approvals per user |
| Rejection Analysis | Rejection reasons and rates |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| All modules | Approval workflow attachable to any document |
| Notifications | Pending approval, approval decision, escalation alerts |
| Audit | Full approval audit trail |
| Reports | Approval KPIs across modules |

---

## Related Documentation
- **API**: [Approval Workflow APIs](../../volume-05/10-approval-workflow-apis.md)
- **SRS**: [Module Approval Workflow](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Approval Workflow APIs](../../volume-05/10-approval-workflow-apis.md)
- **SRS**: [Module Approval Workflow](./README.md) (this document)

---

*End of Module 27: Approval Workflow*
