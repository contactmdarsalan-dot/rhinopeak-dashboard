# Chapter 7: Scope & Phasing

> **Volume 1:** Product Vision & Business Analysis  
> **Chapter:** 7 of 8  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 7.1 Development History

### Phase 1: Foundation (2024–2025)

| Module | Deliverables | Status |
|--------|-------------|--------|
| Authentication | JWT auth, registration, login, password reset, Google OAuth, MFA | ✅ Complete |
| Multi-tenancy | Workspace isolation, org CRUD, plan management | ✅ Complete |
| RBAC | Custom roles, 60+ permission keys, team invite | ✅ Complete |
| Sales | CRUD, CSV import, search/filter, audit trail, payment tags | ✅ Complete |
| Customers | Profiles, segmentation, LTV, purchase history | ✅ Complete |
| Inventory | Catalog, stock movements, low-stock alerts, valuation | ✅ Complete |
| Analytics | Revenue trends, top products, category breakdown, heatmaps | ✅ Complete |
| Reports | PDF generation, template selection, CSV export, scheduling | ✅ Complete |
| Billing | Free/Pro plans, Stripe/eSewa/Khalti, usage limits | ✅ Complete |
| Dashboard | KPI cards, revenue chart, YTD revenue, AOV | ✅ Complete |

### Phase 2: Expansion (2025–2026)

| Module | Deliverables | Status |
|--------|-------------|--------|
| Purchasing | Purchase orders, GRN, GDN, supplier management | ✅ Complete |
| Accounting (Basic) | Journal entries, trial balance, P&L, balance sheet | ✅ Complete |
| Cash & Bank | Account management, money movements, contra transfers | ✅ Complete |
| Expenses | Categories, expense recording, receipt attachments | ✅ Complete |
| Parties | Unified customer/supplier/party, ledgers, credit management | ✅ Complete |
| POS | Point of Sale interface with inventory sync | ✅ Complete |
| Documents | Attachments, AI bill scanning, vendor matching | ✅ Complete |
| Reminders | WhatsApp/SMS payment reminders, templates | ✅ Complete |
| Platform Admin | Tenant management, MRR dashboard, support tickets | ✅ Complete |

### Phase 3: Depth (2025–2026)

| Module | Deliverables | Status |
|--------|-------------|--------|
| Manufacturing (MRP) | Work Centers, BOM, Routing, Work Orders, BMR, COA | ✅ Complete |
| WMS | Warehouse/Zone/Aisle/Bin hierarchy, smart allocation | ✅ Complete |
| Costing Engine | Marginal, absorption, variance, break-even, scrap, byproduct | ✅ Complete |
| QMS | QC Tickets, NCR, CAPA, Inspection Plans, dashboard | ✅ Complete |
| Accounting (Advanced) | Fund flow, ratios, ageing, comparative BS, cost centers, budgets, multi-dimension | ✅ Complete |
| Payroll | Salary structures, payroll runs, TDS, loan management | ✅ Complete |
| Banking | MT940 parsing, bank reconciliation, bank feeds | ✅ Complete |
| OEE/KPI | OEE metrics, downtime tracking, production BI | ✅ Complete |
| MRP Engine | Netting calculation, capacity planning, purchase requisition generation | ✅ Complete |
| e-Invoicing | IRD e-Invoice queue, dispatch, logs | ✅ Complete |
| Labor Tracking | Clock in/out, machine run logs, work order costing | ✅ Complete |
| IRD Compliance | Annex 5, Annex 6, TDS certificates, VAT return | ✅ Complete |
| ISO Compliance | QMS documentation, audit trails, compliance dashboard | ✅ Complete |
| Approval Workflow | Manufacturing document submit/approve/reject | ✅ Complete |
| IoT Dashboard | Sensor data ingestion, monitoring (basic) | ✅ Complete |

## 7.2 Phase 4: Breadth & AI (2026–2027)

> **Documentation vs implementation:** Phase 4 modules have **complete SRS specifications** in [Volume 2](../volume-02/README.md) (Modules 25–28). Status below reflects **engineering delivery** timelines, not documentation completeness.

### Module: Project Management

| Item | Detail |
|------|--------|
| **Priority** | High |
| **Est. effort** | 8–12 weeks |
| **Status** | 📅 Planned for Q3 2026 |
| **Dependencies** | None |

**Scope:**
- Project creation with templates
- Task management (create, assign, prioritize, track)
- Milestone tracking with Gantt chart
- Kanban board view
- Project budgets and cost tracking
- Timesheet integration (use existing labor tracking as foundation)
- Project profitability reporting

### Module: HR Expansion (Leave + Attendance)

| Item | Detail |
|------|--------|
| **Priority** | High |
| **Est. effort** | 6–10 weeks |
| **Status** | 📅 Planned for Q4 2026 |
| **Dependencies** | Existing Employee + Payroll modules |

**Scope:**
- Leave types (annual, sick, casual, public holiday)
- Leave allocation based on policy (earned, carried forward, encashed)
- Leave request and approval workflow
- Leave balance dashboard for employees
- Attendance tracking (clock in/out expansion)
- Attendance reports (daily, monthly, by employee)
- Integration with payroll for absence deductions

### Module: eCommerce (Basic Storefront)

| Item | Detail |
|------|--------|
| **Priority** | Medium |
| **Est. effort** | 10–14 weeks |
| **Status** | 📅 Planned for Q1 2027 |
| **Dependencies** | Inventory, Sales, Accounting |

**Scope:**
- Product catalog (public-facing) with categories
- Shopping cart and checkout
- eSewa/Khalti payment at checkout
- Order management (sync with Sales module)
- Customer account creation
- Basic CMS for store pages

### Module: Email Marketing

| Item | Detail |
|------|--------|
| **Priority** | Medium |
| **Est. effort** | 6–8 weeks |
| **Status** | 📅 Planned for Q4 2026 |
| **Dependencies** | Customer/CRM module |

**Scope:**
- Email campaign creation (drag-and-drop editor)
- Email templates
- Customer segment targeting (by segment, purchase history, location)
- Campaign analytics (open rate, click rate, conversion)
- Automated emails (birthday, anniversary, re-engagement)
- Integration with existing reminder/notification system

### Module: General Approval Workflow

| Item | Detail |
|------|--------|
| **Priority** | High |
| **Est. effort** | 4–6 weeks |
| **Status** | 📅 Planned for Q3 2026 |
| **Dependencies** | None (new module) |

**Scope:**
- Configurable approval chains (sequential, parallel)
- Approval types: Purchase Order, Expense, Leave, Sales Discount
- Approval notifications (in-app, WhatsApp, email)
- Approval dashboard (pending, approved, rejected)
- Audit trail for all approvals

### Module: Helpdesk Enhancement

| Item | Detail |
|------|--------|
| **Priority** | Medium |
| **Est. effort** | 4–6 weeks |
| **Status** | 📅 Planned for Q4 2026 |
| **Dependencies** | Existing support tickets |

**Scope:**
- Ticket categorization and prioritization
- SLA management with escalation rules
- Canned responses / knowledge base integration
- Customer-facing ticket portal
- Satisfaction surveys

## 7.3 Phase 5: Scale & Platform (2027–2028)

| Module | Est. Effort | Description |
|--------|-------------|-------------|
| Multi-company Consolidation | 8–12 weeks | Consolidate financials across multiple companies |
| App Marketplace | 12–16 weeks | Third-party app store for RhinoKhata extensions |
| Advanced BI | 8–12 weeks | Custom dashboards, drill-down OLAP, predictive analytics |
| ISV Integrations | Ongoing | REST API for third-party developers |
| Subscription (Product) | 4–6 weeks | Recurring billing for non-SaaS products |
| Fleet Management | 6–8 weeks | Vehicle tracking, fuel logs, maintenance |

## 7.4 Phase 6: Ecosystem & Intelligence (2028+)

| Module | Description |
|--------|-------------|
| Autonomous Bookkeeping | AI-driven full bookkeeping with human oversight |
| Predictive Business Intelligence | ML-based revenue forecasting, cash flow prediction |
| Industry-specific AI | Pre-trained models for retail, manufacturing, hospitality |
| Voice-First Interface | Full conversational UI for all modules |
| Multi-region Deployment | India, Bangladesh, Sri Lanka expansion |

## 7.5 In-Scope vs Out-of-Scope (Current)

### Permanently Out of Scope

| Feature | Rationale |
|---------|-----------|
| HR for 500+ employees | Enterprise HR is a separate product category |
| Multi-country payroll | Each country requires dedicated tax compliance |
| Custom CRM platform | SAP/Oracle/Salesforce domain |
| Hardware/IoT manufacturing | We integrate; we do not manufacture |
| Payment gateway | We integrate; we do not become a payments company |
| Communications platform | We use WhatsApp/SMS APIs; we do not build a telco |

## 7.6 Dependency Map

```
Phase 1-3 (Complete)
  ├── Auth (no deps)
  ├── Multi-tenancy (no deps)
  ├── RBAC (needs Auth)
  ├── Sales (needs Auth, Multi-tenancy)
  ├── Customers (needs Auth)
  ├── Inventory (needs Auth)
  ├── Purchasing (needs Inventory)
  ├── Manufacturing (needs Inventory)
  │     ├── QMS (needs Manufacturing)
  │     ├── Costing (needs Manufacturing)
  │     └── MRP (needs Manufacturing + Purchasing)
  ├── Accounting (needs Auth, Sales, Purchasing)
  │     ├── Banking (needs Accounting)
  │     └── Payroll (needs Accounting)
  └── Platform Admin (needs Multi-tenancy)

Phase 4 (Planned)
  ├── Projects (no deps) ← NEW
  ├── HR Expansion (needs Payroll) ← EXTENDS
  ├── Approval Workflow (no deps) ← NEW
  ├── eCommerce (needs Inventory, Sales) ← NEW
  ├── Email Marketing (needs Customers) ← NEW
  └── Helpdesk (extends Platform Admin) ← EXTENDS
```

---

*End of Chapter 7: Scope & Phasing*
