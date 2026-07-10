# Module 26: Helpdesk

> **Volume 2:** Complete SRS  
> **Module:** 26 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 05 (CRM), Module 22 (Employees)

---

## 1. Description & Purpose

The Helpdesk module provides customer and internal support ticketing with ticket lifecycle management, SLA tracking, knowledge base, and support analytics. Supports multi-channel ticket creation (email, portal, phone, chat).

## 2. Functional Requirements

### 2.1 Ticket Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-HLP-001 | Ticket creation: subject, description, customer, priority, category | P0 |
| RK-REQ-HLP-002 | Ticket channels: email, portal, phone, chat, social media | P0 |
| RK-REQ-HLP-003 | Ticket status: New, Open, In Progress, Waiting on Customer, Resolved, Closed | P0 |
| RK-REQ-HLP-004 | Auto-ticket from incoming email (fetch mail → create ticket) | P1 |
| RK-REQ-HLP-005 | Ticket assignment (manual or round-robin) | P0 |
| RK-REQ-HLP-006 | Ticket escalation (based on priority/SLA breach) | P1 |

### 2.2 Ticket Resolution

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-HLP-010 | Internal notes and public replies | P0 |
| RK-REQ-HLP-011 | Ticket timeline: all interactions with timestamps | P0 |
| RK-REQ-HLP-012 | File attachment on tickets | P0 |
| RK-REQ-HLP-013 | Solution/article linking | P1 |
| RK-REQ-HLP-014 | Ticket merge (duplicate tickets) | P2 |

### 2.3 SLA Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-HLP-020 | SLA policy: first response time, resolution time, per priority | P1 |
| RK-REQ-HLP-021 | SLA timer: pause when waiting on customer | P1 |
| RK-REQ-HLP-022 | SLA breach notification | P1 |
| RK-REQ-HLP-023 | SLA compliance report | P1 |

### 2.4 Knowledge Base

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-HLP-030 | Article: title, category, content, tags | P1 |
| RK-REQ-HLP-031 | Article status: Draft, Published, Archived | P1 |
| RK-REQ-HLP-032 | Customer portal knowledge base | P2 |
| RK-REQ-HLP-033 | Article feedback (helpful/not helpful) | P2 |

### 2.5 Customer Portal

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-HLP-040 | Customer self-service portal | P1 |
| RK-REQ-HLP-041 | Create and track own tickets | P1 |
| RK-REQ-HLP-042 | Knowledge base browsing | P1 |

### 2.6 Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-HLP-050 | Ticket volume by status, priority, category | P0 |
| RK-REQ-HLP-051 | First response time average | P1 |
| RK-REQ-HLP-052 | Resolution time (MTTR) | P1 |
| RK-REQ-HLP-053 | Agent performance: tickets resolved, satisfaction | P1 |
| RK-REQ-HLP-054 | Customer satisfaction (CSAT) survey | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-HLP-001 | Ticket auto-assigned based on category and agent availability |
| RK-BR-HLP-002 | SLA timer runs only during business hours |
| RK-BR-HLP-003 | Escalated ticket goes to manager after SLA breach |
| RK-BR-HLP-004 | Resolved ticket auto-closes after N days (configurable) |
| RK-BR-HLP-005 | Reopened ticket resumes from previous state |
| RK-BR-HLP-006 | Email ticket responds with auto-acknowledgment |

## 4. Data Requirements

### Ticket Entity

| Field | Type |
|-------|------|
| id | string |
| ticketNo | string |
| subject | string |
| description | string |
| customerId | string |
| customerEmail | string |
| channel | enum |
| category | string |
| priority | enum (low, medium, high, critical) |
| status | enum |
| assignedTo | string (null) |
| slaPolicyId | string |
| slaDueAt | datetime |
| firstResponseAt | datetime |
| resolvedAt | datetime |
| closedAt | datetime |
| satisfaction | int (1-5, null) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Helpdesk Dashboard | /helpdesk |
| Ticket List | /helpdesk/tickets |
| Ticket Detail | /helpdesk/tickets/:id |
| Create Ticket | /helpdesk/tickets/new |
| Knowledge Base | /helpdesk/knowledge-base |
| SLA Policies | /helpdesk/sla |
| Agent Performance | /helpdesk/agents |
| Helpdesk Reports | /helpdesk/reports |
| Settings | /helpdesk/settings |

## 6. Reports

| Report | Description |
|--------|-------------|
| Ticket Summary | Volume by status, priority, category |
| SLA Compliance | % within SLA vs breached |
| MTTR | Mean time to resolution |
| Agent Performance | Tickets resolved per agent |
| CSAT | Customer satisfaction score |
| Category Analysis | Tickets by category/type |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| CRM | Customer lookup, ticket linked to customer |
| Employees | Agent assignment |
| Email | Inbound → ticket, ticket → outbound email |
| Projects | Bug/feature ticket → task |
| Notifications | Ticket assignment, SLA breach alerts |

---

## Related Documentation
- **API**: [Helpdesk & Support APIs](../../volume-05/11-projects-helpdesk-apis.md)
- **UI**: [Screen Designs](../../volume-06/11-helpdesk-projects-ui.md)
- **SRS**: [Module Helpdesk & Support](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Helpdesk & Support APIs](../../volume-05/11-projects-helpdesk-apis.md)
- **UI**: [Screen Designs](../../volume-06/11-helpdesk-projects-ui.md)
- **SRS**: [Module Helpdesk & Support](./README.md) (this document)

---

*End of Module 26: Helpdesk*
