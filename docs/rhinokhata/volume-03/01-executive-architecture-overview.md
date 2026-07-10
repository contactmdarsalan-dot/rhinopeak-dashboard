# Chapter 01: Executive Architecture Overview

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 01 of 13  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Purpose

This chapter provides a high-level architectural overview of the RhinoKhata Enterprise ERP platform. It describes the system's overall structure, design principles, deployment topology, and the rationale behind key architectural decisions.

## 2. Architectural Principles

| Principle | Description |
|-----------|-------------|
| **Microservices First** | Domain boundaries drive service decomposition; each service owns its data |
| **Offline-Capable** | All critical operations work offline and sync when connected |
| **API-First** | Every feature exposed via REST API; UI consumes same API as external integrations |
| **Multi-tenant by Design** | Data isolation per workspace at the database query level |
| **Event-Driven** | Asynchronous communication via event bus for cross-service workflows |
| **Observable by Default** | Every service emits metrics, traces, and structured logs |
| **Secure by Default** | Zero-trust architecture; every request authenticated and authorized |

## 3. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │  Next.js App  │  │  Flutter App │  │  Third-Party / Browser    │  │
│  │  (Web SPA)    │  │  (Mobile)    │  │  (API Consumers)          │  │
│  └──────┬───────┘  └──────┬───────┘  └────────────┬─────────────┘  │
│         │                 │                        │                 │
│         └─────────────────┼────────────────────────┘                 │
│                           │ HTTPS (TLS 1.3)                         │
├───────────────────────────┼─────────────────────────────────────────┤
│                    API GATEWAY LAYER                                 │
│  ┌────────────────────────┼──────────────────────────────────────┐  │
│  │              API Gateway (Traefik / Nginx + Kong)               │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │  │
│  │  │ Auth     │ │ Rate     │ │ Route    │ │ Request          │  │  │
│  │  │ Middleware│ │ Limiter  │ │ Dispatcher│ │ Validation       │  │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │  │
│  └─────────────────────────────────────────────────────────────────┘  │
│                           │                                            │
├───────────────────────────┼─────────────────────────────────────────┤
│                   MICROSERVICES LAYER                                 │
│                                                                       │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │   Auth       │ │  Workspace   │ │   CRM        │ │   Sales      ││
│  │   Service    │ │  Service     │ │   Service    │ │   Service    ││
│  │   (Django)   │ │  (Django)    │ │   (Django)   │ │   (Django)   ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │   Inventory  │ │   Mfg        │ │   Accounting │ │   Payroll    ││
│  │   Service    │ │   Service    │ │   Service    │ │   Service    ││
│  │   (Django)   │ │   (Django)   │ │   (Django)   │ │   (Django)   ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │   Reporting  │ │   Notif      │ │   File       │ │   Integ.     ││
│  │   Service    │ │   Service    │ │   Service    │ │   Service    ││
│  │   (FastAPI)  │ │   (Node.js)  │ │   (Django)   │ │   (Django)   ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│                                                                       │
├───────────────────────────┼─────────────────────────────────────────┤
│                    DATA & INFRASTRUCTURE LAYER                        │
│                                                                       │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │  MongoDB      │ │  PostgreSQL  │ │   Redis      │ │   RabbitMQ   ││
│  │  (Primary DB) │ │  (Reports)   │ │   (Cache)    │ │   (Event Bus)││
│  │  6 shards     │ │  Read replica│ │    Cluster   │ │   Cluster    ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────────────┐ │
│  │  S3/MinIO    │ │  Elastic     │ │  Prometheus + Grafana         │ │
│  │  (File Store)│ │  Search      │ │  (Monitoring)                 │ │
│  └──────────────┘ └──────────────┘ └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## 4. Service Inventory

| Service | Responsibility | Tech | Data Store |
|---------|---------------|------|------------|
| Auth Service | User registration, login, MFA, session, RBAC | Django + DRF | MongoDB |
| Workspace Service | Multi-tenancy, workspace CRUD, subscriptions | Django + DRF | MongoDB |
| CRM Service | Customer, lead, opportunity, activity | Django + DRF | MongoDB |
| Sales Service | Quotation, order, invoice, price list | Django + DRF | MongoDB |
| POS Service | POS session, register, offline sync | Django + DRF | MongoDB |
| Purchase Service | PO, RFQ, supplier, GRN | Django + DRF | MongoDB |
| Inventory Service | Stock, warehouse, transfer, batch | Django + DRF | MongoDB |
| WMS Service | Bin, zone, putaway, pick, pack | Django + DRF | MongoDB |
| Mfg Service | BOM, work order, routing, OEE | Django + DRF | MongoDB |
| Costing Service | Cost card, variance, job costing | Django + DRF | MongoDB |
| MRP Service | Net requirements, proposals, explosion | Django + DRF | MongoDB |
| QMS Service | QC check, NC, CAPA, COA | Django + DRF | MongoDB |
| Accounting Service | Journal, ledger, trial balance, financial stmts | Django + DRF | MongoDB |
| Banking Service | Reconciliation, cheque, payment | Django + DRF | MongoDB |
| Payroll Service | Salary, payslip, tax, SSF, EPF | Django + DRF | MongoDB |
| Fixed Assets Service | Asset, depreciation, disposal | Django + DRF | MongoDB |
| Budget Service | Budget, variance, forecast | Django + DRF | MongoDB |
| HR Service | Employee, dept, org chart | Django + DRF | MongoDB |
| Leave Service | Attendance, leave, shift | Django + DRF | MongoDB |
| Recruitment Service | Requisition, candidate, interview, offer | Django + DRF | MongoDB |
| Project Service | Project, task, timesheet, Gantt | Django + DRF | MongoDB |
| Helpdesk Service | Ticket, SLA, KB | Django + DRF | MongoDB |
| Workflow Service | Approval workflow, routing | Django + DRF | MongoDB |
| Marketing Service | Campaign, email, SMS, segment | Django + DRF | MongoDB |
| Notification Service | In-app, push, email, SMS, digest | Node.js | MongoDB |
| File Service | Upload, download, thumbnail, virus scan | Django + DRF | S3/MinIO |
| Integration Service | Webhook, API key, third-party connector | Django + DRF | MongoDB |
| Reporting Service | Report builder, dashboards, exports, BI views | FastAPI | PostgreSQL |

## 5. Architecture Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Monorepo vs Polyrepo | Monorepo with service directories | Shared models, easier cross-service refactoring |
| Sync vs Async | Hybrid: sync for reads, async for commands/events | Responsiveness + decoupling |
| Database per Service | Yes, each service owns its collections | True microservices isolation |
| Shared Library | `rhinokhata-common` package | DRY shared code (auth middleware, models, utils) |
| API Versioning | URL-based `/api/v1/` | Simple, explicit, easy to route |
| Event Format | CloudEvents specification | Standard, portable, well-adopted |
| Config Management | Environment variables + Vault | 12-factor app, secure secrets |

## 6. Request Flow Example

```
User clicks "Create Sales Order"
    │
    ▼
Next.js → API Gateway (auth + rate limit check)
    │
    ▼
Sales Service (validate, apply price list, reserve stock)
    │
    ├──→ MongoDB: Create order document
    ├──→ Event Bus: Emit "order.created" event
    │
    ▼
Inventory Service (consumes event → reserve stock)
Accounting Service (consumes event → draft journal)
Notification Service (consumes event → email to customer)
```

## 7. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| API Response Time (p95) | <200ms reads, <500ms writes |
| Availability | 99.9% uptime (excluding planned maintenance) |
| Concurrent Users | 500+ per workspace, 10,000+ platform-wide |
| Data Durability | Acknowledged writes to MongoDB majority |
| Backup RPO | 15 minutes |
| Recovery RTO | <1 hour for critical services |
| Max Offline Duration | 72 hours (mobile client) |

---

*End of Chapter 01: Executive Architecture Overview*
