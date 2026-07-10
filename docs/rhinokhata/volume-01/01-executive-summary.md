# Chapter 1: Executive Summary & Product Introduction

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V1-CH01 |
| **Volume** | Volume 1 — Business Analysis |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |
| **Target Audience** | Executives, Investors, Product Team |

---

## 1.1 What Is RhinoKhata?

RhinoKhata (from Nepali *Khata* meaning "account" or "ledger") is a **cloud-based, multi-tenant Business Management Dashboard and Manufacturing ERP** built for small and medium enterprises (SMEs) in Nepal. It replaces the legacy desktop-first Tally ERP with a modern, mobile-ready, intelligent platform that covers the full spectrum of business operations — from accounting and sales to manufacturing and warehouse management.

The product is structured as a **Software-as-a-Service (SaaS)** offering with a tiered pricing model (Free / Pro), a SaaS owner portal for platform administration, and a growing ecosystem of mobile, API, and AI capabilities.

---

## 1.2 The Problem

Nepalese SMEs face a critical gap in business management software:

| Problem | Impact |
|---|---|
| **Tally ERP is desktop-only** | Requires physical presence at the office; no mobile or remote access |
| **Tally lacks manufacturing capabilities** | No BOM, routing, work order, or quality management |
| **No integrated inventory and accounting** | Manual reconciliation between separate systems |
| **No Nepali compliance automation** | PAN/VAT, TDS, e-Invoicing, IRD reporting are manual processes |
| **No SaaS/cloud model** | Upfront hardware + license costs; no Opex model |
| **No AI/automation** | Manual data entry (bills, bank feeds, reconciliations) |

Odoo 17, while powerful, is too complex, expensive, and unlocalized for Nepalese SMEs. RhinoKhata fills the middle gap: simpler than Odoo, more modern than Tally, and fully localized for Nepal.

---

## 1.3 The Solution: RhinoKhata Platform

RhinoKhata provides an **end-to-end business operating system** with:

### Core Modules
- **Sales & CRM** — Invoicing, customer management, order-to-cash lifecycle
- **Purchasing & Inventory** — Procurement, stock control, warehouse management
- **Accounting & Banking** — Double-entry accounting, cash/bank management, bank reconciliation
- **Manufacturing ERP** — BOM, work centers, work orders, routings, batch records, costing
- **Quality Management** — NCR, CAPA, inspection plans
- **Warehouse Management** — Multi-tier locations (warehouse → zone → aisle → bin)
- **HR & Payroll** — Employee management, attendance, leave, payroll, fixed assets
- **Projects & Helpdesk** — Project tracking, support ticket management
- **eCommerce & POS** — Online storefront, point of sale
- **Analytics & Reports** — Dashboards, financial statements, custom reports

### Cross-Cutting Capabilities
- **Multi-tenancy** — Workspace-scoped data isolation with SaaS owner portal
- **Role-Based Access Control** — Custom roles with feature-level permissions
- **Mobility** — Mobile sync API, offline-capable mobile app (Flutter)
- **AI & Automation** — Bill scanning, anomaly detection, AI assistant, predictive procurement
- **Nepal Compliance** — PAN/VAT, TDS calculation, e-Invoicing, IRD reconciliation
- **IoT Integration** — Machine registration, sensor data, OEE tracking

---

## 1.4 Target Market

| Segment | Description |
|---|---|
| **Primary** | SMEs in Nepal (manufacturing, trading, distribution, retail) with 5–500 employees |
| **Secondary** | Service businesses, accounting firms, and NGOs operating in Nepal |
| **Tertiary** | SMEs in other South Asian markets (India, Bangladesh, Sri Lanka) with localization |

### Total Addressable Market (TAM)
- ~50,000 registered manufacturing SMEs in Nepal
- ~250,000 trading and retail businesses
- Estimated TAM: $15M–$25M annually in Nepal alone

### Target User Personas
12 distinct personas (detailed in Chapter 4) spanning:
- Business owners, finance managers, production managers
- Warehouse operators, sales representatives, accountants
- IT administrators, auditors, mobile field workers

---

## 1.5 Business Model

| Parameter | Detail |
|---|---|
| **Pricing Model** | Freemium SaaS — Free (1 user, basic features), Pro (per-user/month) |
| **Revenue Streams** | Subscription, payment gateway processing fees, premium integrations |
| **Go-to-Market** | Direct sales + partner network (CA firms, IT consultants) |
| **Launch Market** | Nepal — phased rollout by province |

---

## 1.6 Current State

| Aspect | Status |
|---|---|
| **Codebase Maturity** | 5/10 — functional but pre-production hardening required |
| **Modules Implemented** | 30+ modules across backend API (Django + MongoDB) |
| **Frontend** | Next.js 16 with 50+ route groups covering all modules |
| **Mobile** | Bootstrap API built; Flutter app pending |
| **Manufacturing ERP** | Fully implemented: work centers, BOMs, routings, work orders, batch records, costing, OEE |
| **Accounting** | Full double-entry: journal entries, trial balance, P&L, balance sheet, cash flow, cost centers, budgets, ageing, ratio analysis, fund flow, comparative analysis |
| **AI Features** | Bill scanner, anomaly detection, AI assistant chatbot, predictive procurement |
| **Production Gaps** | Live payments, email delivery, rate limiting, load testing, production security hardening |

---

## 1.7 Strategic Priorities (Next 12 Months)

1. **Production hardening** — Live payment gateways, email delivery, rate limiting, security audit
2. **Mobile app launch** — Flutter mobile app with offline sync for field operations
3. **Partner network** — Onboard 10+ CA firms and IT consultants as implementation partners
4. **Manufacturing vertical** — Deeper manufacturing features (MRP, finite scheduling, shop floor UI)
5. **Compliance automation** — IRD real-time e-Invoicing, automated TDS return filing
6. **AI roadmap** — Intelligent assistant, predictive analytics, smart reconciliation

---

## 1.8 Document Suite Map

RhinoKhata documentation is organized into 10 volumes:

| Volume | Title | Chapters | Scope |
|---|---|---|---|
| **V1** | Business Analysis | 8 | Market, personas, OKRs, vision, scope |
| **V2** | Software Requirements Specification | 35 | Complete SRS for all modules |
| **V3** | System Architecture | 13 | Microservices, security, deployment |
| **V4** | Database Design | 13 | MongoDB schema, ERDs, indexing |
| **V5** | API Documentation | 13 | REST API surface, WebSocket events |
| **V6** | UI/UX Design Specification | 12 | Design system, components, pages |
| **V7** | AI Engine Specification | — | ML models, training data, inference |
| **V8** | Nepal Localization | — | Compliance, tax rules, language, calendar |
| **V9** | Operations & Runbooks | — | Deployment, monitoring, incident response |
| **V10** | Testing & QA | — | Test plans, acceptance criteria, QA strategy |

---

## 1.9 Key Terminology

| Term | Definition |
|---|---|
| **Workspace** | A tenant — represents one company/organization |
| **Record** | A business entity stored in the polymorphic `records` collection with a `kind` discriminator |
| **Pro Plan** | Paid tier with multi-user access, advanced features, and higher limits |
| **Free Plan** | Free tier with single user, basic features, usage limits |
| **Platform Admin** | SaaS owner — manages tenants, billing, platform settings |
| **Kind** | Discriminator field for the polymorphic `records` collection (e.g., `sale`, `purchase`, `customer`) |
| **TDS** | Tax Deducted at Source — Nepali tax withholding system |
| **IRD** | Inland Revenue Department (Nepal) |
| **PAN/VAT** | Permanent Account Number / Value Added Tax registration |
| **OEE** | Overall Equipment Effectiveness — manufacturing KPI |
| **BOM** | Bill of Materials |
| **GRN/GDN** | Goods Receipt Note / Goods Dispatch Note |
| **NCR/CAPA** | Non-Conformance Report / Corrective and Preventive Action |

---

## 1.10 References

| Reference | Document ID |
|---|---|
| Market Analysis | RHD-V1-CH02 |
| Competitive Analysis | RHD-V1-CH03 |
| User Personas | RHD-V1-CH04 |
| Business Goals & OKRs | RHD-V1-CH05 |
| Product Vision | RHD-V1-CH06 |
| Scope & Phasing | RHD-V1-CH07 |
| Success Metrics & KPIs | RHD-V1-CH08 |

---

*End of Chapter 1 — Executive Summary & Product Introduction*
