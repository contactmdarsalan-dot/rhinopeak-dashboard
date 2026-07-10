# Chapter 7: Scope & Phasing

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V1-CH07 |
| **Volume** | Volume 1 — Business Analysis |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 7.1 Scope Definition Approach

This chapter defines the **in-scope and out-of-scope** features for each release phase of RhinoKhata. Scope is managed using a **MoSCoW** framework (Must-have, Should-have, Could-have, Won't-have) applied to each phase.

### MoSCoW Definitions

| Priority | Meaning | Threshold |
|---|---|---|
| **M** — Must-have | Critical for phase; phase cannot launch without it | Phase gate blocker |
| **S** — Should-have | Important but phase can launch with workaround | Phase gate optional |
| **C** — Could-have | Desirable but lower impact; included if capacity allows | Deferred if resource-constrained |
| **W** — Won't-have | Explicitly excluded from this phase; may be considered later | Requires phase re-scope |

---

## 7.2 Phase 1: Foundation (Current — Q2 2026)

### Goal
Production-hardening of existing codebase to deliver a stable, secure, and scalable MVP.

### In Scope (Must-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **Payments** | Live Stripe + eSewa + Khalti payment gateway integration | M |
| **Email** | SMTP/mail service integration for invoices, invites, notifications | M |
| **Rate Limiting** | Production-grade rate limiting on all API endpoints | M |
| **Security Audit** | Third-party penetration test and vulnerability remediation | M |
| **Performance** | Database index optimization, query profiling, caching | M |
| **Monitoring** | Prometheus + Grafana dashboards, PagerDuty alerts | M |
| **Documentation** | User guides and onboarding flow for Free plan | M |
| **Backup & DR** | Automated MongoDB backups (hourly/daily), restore testing | M |

### In Scope (Should-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **2FA** | Real two-factor authentication (TOTP app, not just toggle) | S |
| **PDF Generation** | Server-side PDF invoice/report generation | S |
| **Load Testing** | k6/gatling load tests, auto-scaling config | S |
| **CI/CD** | Automated deployment pipeline (GitHub Actions) | S |
| **SLA** | Public status page and SLA documentation | S |

### Out of Scope

| Area | Reason |
|---|---|
| Mobile app launch | Deferred to Phase 2 |
| MRP engine | High complexity; deferred to Phase 2 |
| IRD live integration | Dependent on IRD API availability |
| eCommerce module | Not part of initial manufacturing focus |
| POS module | Not part of initial manufacturing focus |

---

## 7.3 Phase 2: Launch (Q3 2026 — Q1 2027)

### Goal
Ship a complete, marketable product for manufacturing SMEs with mobile access and core compliance.

### In Scope (Must-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **Mobile App v1** | Flutter app: mobile dashboard, sales entry, inventory lookup, customer view | M |
| **Mobile Offline Sync** | Offline-first architecture: local storage + background sync | M |
| **MRP Engine** | Material Requirements Planning: BOM explosion, shortage detection, suggested POs | M |
| **Shop Floor UI** | Mobile interface for Kabir persona: work order display, output recording, downtime | M |
| **IRD e-Invoicing** | Live integration with IRD e-Invoicing system (pilot 5 customers) | M |
| **BS Calendar** | Bikram Sambat date picker, fiscal year alignment | M |
| **Partner Portal** | Basic partner/CA firm access to client workspace list | S |
| **Analytics v2** | Advanced dashboards: manufacturing KPIs (OEE, yield, cycle time) | S |
| **Self-Service Onboarding** | <5-minute signup → first invoice workflow | S |

### In Scope (Should-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **Team invites** | Email-based team member invitation with role assignment | S |
| **Notification system** | Real-time push notifications (mobile + web) | S |
| **Bulk operations** | Bulk invoice generation, bulk stock adjustment | S |
| **Data import** | Tally data migration tool (ledgers, masters, opening balances) | S |

### Out of Scope

| Area | Reason |
|---|---|
| eCommerce module | Deferred |
| POS module | Deferred |
| Full HR/payroll automation | Deferred |
| Projects & helpdesk | Deferred |
| Market expansion beyond Nepal | Deferred |

---

## 7.4 Phase 3: Growth (Q2 2027 — Q4 2027)

### Goal
Expand module coverage, deepen manufacturing capabilities, and scale customer base.

### In Scope (Must-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **eCommerce** | Basic online store with product catalog, cart, checkout, order management | M |
| **POS** | Web-based POS with offline mode, barcode scanning, receipt printing | M |
| **Multi-Currency** | Forex valuation, auto-exchange rate updates, multi-currency reporting | M |
| **Advanced Manufacturing** | Finite capacity scheduling, shop floor control dashboard | M |
| **IoT Integration** | Machine registration, sensor API, OEE dashboards (pilot 2 customers) | M |
| **Predictive Analytics** | Sales forecasting, cash flow prediction, anomaly detection v2 | M |
| **Supplier Portal** | Supplier self-service: PO view, invoice upload, payment status | S |
| **Customer Portal** | Customer self-service: invoice view, payment history, statement download | S |
| **Loan Management** | Loan entry, repayment schedule, interest calculation | S |
| **Advanced QMS** | Statistical process control (SPC) charts, supplier quality scoring | S |

### In Scope (Should-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **HR module** | Employee self-service portal, basic payroll | S |
| **Project management** | Task management with time tracking, Gantt view | S |
| **Helpdesk** | Ticket management with SLA tracking | S |
| **Contract management** | Customer/supplier contract management with expiry alerts | S |

### Out of Scope

| Area | Reason |
|---|---|
| Tamil / Nepali full language UI | Deferred |
| Market expansion (India, Bangladesh) | Deferred |
| AI agent / natural language queries | Deferred |

---

## 7.5 Phase 4: Scale (2028+)

### Goal
Establish RhinoKhata as the dominant SME ERP platform in Nepal and begin regional expansion.

### In Scope (Must-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **Nepali Language UI** | Full Nepali language interface (not just 60% translation) | M |
| **Advanced HR/Payroll** | Full payroll cycle (salary, deductions, TDS, PF, gratuity) | M |
| **AI Agent** | Natural language query interface ("How much did we sell last month?") | M |
| **Advanced Projects** | Full project lifecycle: budget, resourcing, profitability | M |
| **Advanced Helpdesk** | SLA management, satisfaction surveys, knowledge base | M |
| **Market Expansion** | India-ready: GST compliance, Hindi language | S |
| **Market Expansion** | Bangladesh-ready: VAT compliance, Bengali language | S |
| **Community Marketplace** | Third-party app/integration marketplace | S |

### In Scope (Should-Have)

| Area | Deliverable | MoSCoW |
|---|---|---|
| **White-label** | Partner-branded workspace option | S |
| **Multi-company consolidation** | Consolidated reporting across group companies | S |
| **Document management** | Full document management with versioning | S |
| **Advanced budgeting** | Multi-scenario budgeting, rolling forecasts | S |

---

## 7.6 Scope Summary by Module

| Module | Phase 1 | Phase 2 | Phase 3 | Phase 4 |
|---|---|---|---|---|
| Accounting | ✅ Core | ✅ Advanced | ✅ Multi-currency | ✅ Consolidation |
| Sales / CRM | ✅ Core | ✅ Mobile | ✅ Customer portal | ✅ AI insights |
| Purchasing | ✅ Core | ✅ Mobile | ✅ Supplier portal | ✅ Auto-PO (AI) |
| Inventory / WMS | ✅ Core | ✅ Barcode | ✅ IoT | ✅ Auto-reorder |
| Manufacturing ERP | ✅ Core | ✅ MRP + Shop Floor | ✅ Finite scheduling | ✅ Digital twin |
| QMS | ✅ Core | — | ✅ SPC | ✅ AI defect detection |
| Banking / Reconciliation | ✅ Core | ✅ Bank feeds | ✅ Auto-reconciliation | ✅ AI matching |
| Tax Compliance | ✅ Core | ✅ IRD e-Invoice | ✅ Auto-filing | ✅ Full automation |
| HR / Payroll | ❌ | ❌ | ⚠️ Basic | ✅ Full |
| Projects | ❌ | ❌ | ⚠️ Basic | ✅ Full |
| Helpdesk | ❌ | ❌ | ❌ | ✅ Full |
| eCommerce | ❌ | ❌ | ✅ Core | ✅ Advanced |
| POS | ❌ | ❌ | ✅ Core | ✅ Mobile POS |
| Mobile App | ❌ | ✅ v1 | ✅ v2 | ✅ Full |
| AI / Automation | ✅ Core | — | ✅ Predictive | ✅ Agent |
| Nepal Compliance | ✅ Core | ✅ BS Calendar | ✅ IRD live | ✅ Full auto |
| Multi-Language | ❌ | ❌ | ❌ | ✅ Nepali |

---

## 7.7 Scope Change Management

| Scenario | Process |
|---|---|
| **New feature request (customer)** | Submit to product team; evaluated against phase priorities |
| **New feature request (internal)** | Submit via RFC process; impact assessment required |
| **Must-have addition to current phase** | Phase gate review: re-prioritize, defer equivalent scope |
| **Scope reduction** | Flag at phase gate; affected KRPs are adjusted |
| **P0/P1 bug discovered** | Automatically elevated to current phase as must-have |
| **Regulatory change (IRD, tax law)** | Automatically prioritized; supersedes planned scope |

### Phase Gate Criteria

Each phase must pass the following gates before the next phase begins:

| Gate | Criteria | Owner |
|---|---|---|
| **Stability** | 99.5% uptime over 30 days, zero P0 incidents | DevOps |
| **Performance** | P95 API <500ms, P95 page load <2s | Engineering |
| **Satisfaction** | NPS >30, qualitative PMF score >7/10 | Product |
| **Retention** | 80%+ monthly active workspace retention | Product |
| **Revenue** | Phase target MRR achieved | Sales |
| **Capacity** | Team has bandwidth for next phase scope | Leadership |

---

## 7.8 Key Takeaways

1. **Phase 1 is invisible to customers but critical** — hardening, security, and stability come before features
2. **Mobile app in Phase 2 is the biggest customer-facing milestone** — unlocks the Meena and Kabir personas
3. **MRP and IRD e-Invoicing are Phase 2 differentiators** — these are the features competitors cannot easily replicate
4. **Phase 3 broadens the platform** — eCommerce, POS, IoT, and predictive analytics expand TAM
5. **Phase 4 is about depth and scale** — full localization, AI agent, and regional expansion
6. **Module coverage expands from ~20 core (Phase 1) to ~35+ (Phase 4)** — phased approach prevents over-engineering

---

*End of Chapter 7 — Scope & Phasing*
