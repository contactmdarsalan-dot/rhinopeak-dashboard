# Module 28: Helpdesk & Support

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M28 |
| **Status** | Draft v1.0 |
| **Priority** | P3 — Low |
| **Dependencies** | [Module 5 — CRM], [Module 24 — HR] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Helpdesk module manages customer support tickets, internal support, and SLA tracking. Provides a ticketing system with assignment, prioritization, and resolution workflows.

---

## 2. Functional Requirements

### FR-01: Ticket Creation
| Field | Type | Description |
|---|---|---|
| ticketNumber | String | Auto-generated |
| customerId | ObjectId | (if customer-facing) |
| contactName | String | |
| contactEmail | String | |
| subject | String | |
| description | String | |
| priority | "low" | "normal" | "high" | "urgent" |
| category | String | "billing" | "technical" | "feature_request" | "bug" | "other" |
| source | "email" | "portal" | "phone" | "chat" |
| status | "new" | "assigned" | "in_progress" | "waiting_customer" | "resolved" | "closed" |

### FR-02: Ticket Assignment
- Auto-assign based on category and agent workload
- Manual reassignment
- Group assignment (e.g., "Billing Team")

### FR-03: SLA Management
| Priority | First Response | Resolution | Escalation |
|---|---|---|---|
| Urgent | 30 min | 4 hours | 2 hours |
| High | 1 hour | 8 hours | 4 hours |
| Normal | 4 hours | 24 hours | 12 hours |
| Low | 8 hours | 72 hours | 24 hours |

### FR-04: Ticket Communication
- Internal notes (visible to agents only)
- Public replies (sent to customer email)
- Email threading
- Attachment support

### FR-05: Knowledge Base
- Internal knowledge base for agents
- Public knowledge base (optional)
- Article linking to tickets
- Search across articles

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Ticket is auto-escalated if SLA first response time is breached. |
| BR-02 | Waiting customer status pauses SLA timer. |
| BR-03 | Urgent tickets require acknowledgment within 30 minutes or auto-escalate to manager. |

---

## 4. Data Model

### `support_tickets` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `ticketNumber` | String (unique) |
| `customerId` | ObjectId |
| `subject` | String |
| `description` | String |
| `priority` | String |
| `category` | String |
| `status` | String |
| `assignedTo` | ObjectId |
| `slaFirstResponse` | DateTime |
| `slaResolution` | DateTime |
| `conversation` | Array (messages) |
| `resolution` | String |
| `satisfactionScore` | Number (1–5) |

---

*End of Module 28 — Helpdesk & Support*
