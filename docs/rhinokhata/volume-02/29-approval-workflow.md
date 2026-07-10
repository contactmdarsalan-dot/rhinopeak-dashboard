# Module 29: Approval Workflow

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M29 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | All modules that require approvals (Sales, Purchasing, HR, QMS) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Approval Workflow module provides configurable multi-step approval chains for any business document. Supports sequential and parallel approvals, conditional routing, and delegation.

---

## 2. Functional Requirements

### FR-01: Workflow Configuration
| Field | Type | Description |
|---|---|---|
| name | String | e.g., "Purchase Order Approval > NPR 50K" |
| documentType | String | "purchase_order" | "sales_invoice" | "leave" | "expense" |
| triggerCondition | Embedded | When this workflow activates |
| steps | Array | Approval steps |
| isActive | Boolean | |

### FR-02: Trigger Conditions
- **Amount threshold:** e.g., total > NPR 50,000
- **Field value:** e.g., department = "Manufacturing"
- **Customer/Supplier:** e.g., customer group = "VIP"
- **Always:** applies to all documents of this type

### FR-03: Approval Steps
| Field | Type | Description |
|---|---|---|
| stepNumber | Number | Order |
| approverType | Enum | "role" | "specific_user" | "manager" | "reporting_chain" |
| approverId | ObjectId | If specific user |
| approverRole | String | If role-based |
| type | Enum | "sequential" | "parallel" |
| escalationAfter | Number | Hours before escalation |

### FR-04: Approval Actions
- **Approve:** Move to next step or complete
- **Reject:** Document status = "rejected", workflow terminated
- **Request Changes:** Send back to requester with comments
- **Delegate:** Forward to another user
- **Add Approver:** Add extra approval step

### FR-05: Approval Notifications
- Requester notified on: approval, rejection, changes requested
- Approver notified: new approval request
- Escalation: reminder after configurable time

### FR-06: Approval Dashboard
- Pending approvals (for current user)
- Requested approvals (documents I submitted)
- Approval history per document

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Any approver in the chain can reject — rejection terminates the workflow. |
| BR-02 | If an approver is on leave, workflow auto-delegates to backup (if configured). |
| BR-03 | Parallel step requires ALL approvers to approve before moving forward. |
| BR-04 | Escalation: if not approved within threshold, auto-assign to next level manager. |

---

## 4. Data Model

### `approval_workflows` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `documentType` | String |
| `triggerCondition` | Embedded |
| `steps` | Array |
| `isActive` | Boolean |

### `approval_requests` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `workflowId` | ObjectId |
| `documentType` | String |
| `documentId` | ObjectId |
| `requesterId` | ObjectId |
| `currentStep` | Number |
| `status` | "pending" | "approved" | "rejected" | "changes_requested" | "escalated" |
| `history` | Array (action log) |
| `requestedAt` | DateTime |
| `completedAt` | DateTime |

---

*End of Module 29 — Approval Workflow*
