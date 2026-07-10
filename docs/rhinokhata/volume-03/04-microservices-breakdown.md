# Chapter 04: Microservices Breakdown

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 04 of 13  
> **Est. Pages:** 60  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Overview

This chapter provides a detailed breakdown of each microservice in the RhinoKhata platform: its responsibilities, API surface, data ownership, dependencies, and deployment profile.

## 2. Service Responsibility Matrix

| Service | Owns Data | CRUD | Events Emitted | Events Consumed |
|---------|-----------|------|---------------|-----------------|
| Auth | Users, Roles, Sessions, MFA | Full | `user.created`, `user.logged_in` | `workspace.member_added` |
| Workspace | Workspaces, Members, Subscriptions | Full | `workspace.created`, `member.joined` | — |
| CRM | Customers, Leads, Opportunities, Activities | Full | `customer.created`, `lead.converted` | `order.created` |
| Sales | Orders, Quotes, Invoices, Price Lists | Full | `order.created`, `invoice.posted` | `customer.created` |
| POS | Sessions, Registers, Offline Orders | Full | `pos.order.created` | `product.updated` |
| Purchase | POs, RFQs, Suppliers, GRNs | Full | `po.approved`, `grn.created` | `mrp.proposal.accepted` |
| Inventory | Products, Stock, Batches, Transfers | Full | `stock.moved`, `stock.below_rol` | `grn.created`, `wo.completed` |
| WMS | Bins, Zones, Putaway, Picks | Full | `bin.filled`, `pick.completed` | `grn.created`, `order.confirmed` |
| Mfg | BOMs, Work Orders, Routings, OEE | Full | `wo.created`, `wo.completed` | `sales.order.confirmed` |
| Costing | Cost Cards, Variances, Job Costs | Full | `standard_cost.updated` | `po.invoiced`, `wo.completed` |
| MRP | MRP Runs, Proposals, Safety Stock | Full | `mrp.completed`, `proposal.generated` | `sales.order.confirmed` |
| QMS | QC Checks, NCs, CAPAs, COAs | Full | `qc.failed`, `capa.created` | `grn.created`, `wo.completed` |
| Accounting | Journal Entries, Accounts, Periods, FS | Full | `journal.posted`, `period.closed` | `invoice.posted`, `payment.received` |
| Banking | Bank Accounts, Cheques, Reconciliations | Full | `payment.received`, `cheque.bounced` | `invoice.posted` |
| Payroll | Payslips, Pay Structures, Tax | Full | `payroll.posted` | `attendance.processed` |
| Fixed Assets | Assets, Depreciation, Disposals | Full | `asset.disposed` | `purchase.invoice.posted` |
| Budget | Budgets, Variances | Full | `budget.exceeded` | `journal.posted` |
| HR | Employees, Departments, Designations | Full | `employee.joined`, `employee.exited` | `recruitment.offer.accepted` |
| Leave | Attendance, Leave, Shifts, Holidays | Full | `attendance.recorded`, `leave.approved` | `employee.joined` |
| Recruitment | Requisitions, Candidates, Offers | Full | `offer.accepted` | — |
| Projects | Projects, Tasks, Timesheets | Full | `task.completed` | `ticket.converted` |
| Helpdesk | Tickets, SLA, KB Articles | Full | `ticket.created`, `ticket.resolved` | `customer.created` |
| Workflow | Workflow Defs, Instances, Approvals | Full | `approval.completed` | All document status change events |
| Marketing | Campaigns, Segments, Templates | Full | `campaign.sent` | `lead.created` |
| Notification | Notifications, Preferences | Read | — | All events (fan-out) |
| File | File Metadata, Storage | Full | `file.uploaded` | — |
| Integration | API Keys, Webhooks, Connectors | Full | — | All events (webhook dispatch) |
| Reporting | Dashboards, Schedules, Report Defs | Full | — | — |

## 3. Detailed Service Specifications

### 3.1 Auth Service

**Responsibility:** Identity management, authentication, session handling, RBAC.

**API Endpoints:**
```
POST   /api/v1/auth/register          — User registration
POST   /api/v1/auth/login              — Login (returns JWT pair)
POST   /api/v1/auth/refresh            — Refresh access token
POST   /api/v1/auth/logout             — Invalidate session
POST   /api/v1/auth/mfa/setup          — Enable MFA
POST   /api/v1/auth/mfa/verify         — Verify MFA code
POST   /api/v1/auth/password/reset     — Request password reset
POST   /api/v1/auth/password/change    — Change password (authed)
GET    /api/v1/auth/sessions           — List active sessions
DELETE /api/v1/auth/sessions/:id       — Revoke session
GET    /api/v1/auth/roles              — List roles
POST   /api/v1/auth/roles              — Create role
GET    /api/v1/auth/permissions        — List permissions
```

**Data Collections:** `users`, `roles`, `permissions`, `sessions`, `mfa_devices`

**Auth Flow (JWT):**
```
Login → Validate credentials → Issue access_token (15 min) + refresh_token (7 days)
    │
    ├── access_token: Contains user_id, workspace_id, role, permissions
    ├── Signed with RS256 (private key)
    │
    ▼
Every API request:
    ├── API Gateway validates JWT signature (public key)
    ├── Extracts workspace_id → passes to service via header
    └── Service checks permissions from token claims
```

### 3.2 Workspace Service

**Responsibility:** Workspace lifecycle, member management, subscription, settings.

**API Endpoints:**
```
POST   /api/v1/workspaces              — Create workspace
GET    /api/v1/workspaces/:id          — Get workspace details
PATCH  /api/v1/workspaces/:id          — Update workspace settings
DELETE /api/v1/workspaces/:id          — Delete workspace (soft)
POST   /api/v1/workspaces/:id/members — Add member
GET    /api/v1/workspaces/:id/members — List members
PATCH  /api/v1/workspaces/:id/members/:userId — Update role
DELETE /api/v1/workspaces/:id/members/:userId — Remove member
GET    /api/v1/workspaces/:id/subscription — Get subscription
POST   /api/v1/workspaces/:id/subscription/change — Change plan
```

### 3.3 Sales Service

**Responsibility:** Quotations, sales orders, invoices, credit notes, price lists.

**API Endpoints:**
```
GET    /api/v1/sales/orders            — List orders (filtered, paginated)
POST   /api/v1/sales/orders            — Create order
GET    /api/v1/sales/orders/:id        — Get order detail
PATCH  /api/v1/sales/orders/:id        — Update order
POST   /api/v1/sales/orders/:id/confirm — Confirm order
POST   /api/v1/sales/orders/:id/cancel  — Cancel order
POST   /api/v1/sales/orders/:id/invoice — Generate invoice from order
GET    /api/v1/sales/invoices          — List invoices
POST   /api/v1/sales/invoices/:id/post — Post invoice to accounting
POST   /api/v1/sales/credit-notes      — Create credit note
GET    /api/v1/sales/price-lists       — List price lists
POST   /api/v1/sales/price-lists       — Create price list
```

**Business Rules enforced in service:**
- Order total = sum(line_items.qty × unit_price × (1 - discount%)) + tax
- Inventory reserved on order confirmation
- Invoice requires at least one delivered line item
- Credit note quantity cannot exceed invoiced quantity

### 3.4 Inventory Service

**Responsibility:** Product master, stock levels, batch/lot tracking, stock movements, reorder alerts.

**API Endpoints:**
```
GET    /api/v1/inventory/products          — List products
POST   /api/v1/inventory/products          — Create product
GET    /api/v1/inventory/products/:id      — Product detail with stock
PATCH  /api/v1/inventory/products/:id      — Update product
GET    /api/v1/inventory/stock             — Stock levels (filter by warehouse, product)
POST   /api/v1/inventory/stock/adjust      — Stock adjustment (+/- with reason)
GET    /api/v1/inventory/movements         — Stock movement history
POST   /api/v1/inventory/transfers         — Create transfer between warehouses
POST   /api/v1/inventory/batches           — Create batch/lot
GET    /api/v1/inventory/reorder-alerts    — Products below reorder level
```

### 3.5 Accounting Service

**Responsibility:** Chart of accounts, journal entries, trial balance, financial statements, fiscal periods.

**API Endpoints:**
```
GET    /api/v1/accounting/accounts              — Chart of accounts
POST   /api/v1/accounting/accounts              — Create account
GET    /api/v1/accounting/journal                — Journal entries list
POST   /api/v1/accounting/journal                — Create journal entry
POST   /api/v1/accounting/journal/:id/lock       — Lock entry
POST   /api/v1/accounting/journal/:id/reverse    — Reverse entry
GET    /api/v1/accounting/trial-balance          — Trial balance
GET    /api/v1/accounting/profit-loss            — P&L statement
GET    /api/v1/accounting/balance-sheet          — Balance sheet
GET    /api/v1/accounting/cash-flow              — Cash flow statement
GET    /api/v1/accounting/aging                  — AR/AP aging
POST   /api/v1/accounting/periods/:id/close      — Close fiscal period
```

### 3.6 Remaining Services

Each remaining service follows the same pattern: domain-specific CRUD, business rule validation, event emission/consumption. Key highlights:

| Service | Notable API Operations |
|---------|----------------------|
| **Mfg** | BOM explosion, work order scheduling, OEE calculation, cost rollup |
| **MRP** | Run MRP (async), net requirements, proposal generation (buy/make) |
| **QMS** | QC check execution, COA generation, CAPA workflow |
| **Payroll** | Monthly payroll run (async), tax calculation, bank transfer file |
| **Banking** | Statement import, auto-match reconciliation, cheque lifecycle |
| **HR** | Org chart calculation, onboarding/exit workflows |
| **Projects** | Gantt timeline generation, resource utilization |
| **Helpdesk** | Ticket auto-assignment, SLA timer, escalation |
| **Workflow** | Dynamic workflow execution engine, step routing |
| **Marketing** | Bulk email sending, campaign analytics |
| **Notification** | Push notification to device, email template rendering, digest generation |
| **File** | Chunked upload, thumbnail generation, virus scan |
| **Integration** | Webhook delivery with retry, API key management |
| **Reporting** | Dynamic SQL/aggregation pipeline generation, export formatting |

## 4. Service Templates

Every service follows a standardized project structure:

```
services/{service-name}/
├── api/
│   ├── urls.py              — URL routing
│   ├── serializers.py       — DRF serializers
│   ├── views.py             — ViewSets
│   ├── permissions.py       — Custom permissions
│   ├── filters.py           — Filter backends
│   └── exceptions.py        — Custom exception handlers
├── models/
│   ├── __init__.py
│   └── *.py                 — One file per model
├── domain/
│   ├── events.py            — Event definitions (CloudEvents)
│   ├── rules.py             — Business rule functions
│   └── services.py          — Domain service layer
├── connectors/
│   ├── event_publisher.py   — RabbitMQ publisher
│   ├── event_consumer.py    — RabbitMQ consumer
│   └── cache.py             — Redis cache integration
├── tasks.py                 — Celery async tasks
├── tests/
│   ├── test_models.py
│   ├── test_api.py
│   ├── test_rules.py
│   └── test_events.py
├── apps.py                  — Django app config
├── signals.py               — Django signals (model lifecycle hooks)
└── urls.py                  — Root URL config
```

---

*End of Chapter 04: Microservices Breakdown*
