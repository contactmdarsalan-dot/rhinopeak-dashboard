# Chapter 1: Executive Summary

> **Volume 1:** Product Vision & Business Analysis  
> **Chapter:** 1 of 8  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1.1 Product Overview

RhinoKhata is a cloud-based, multi-tenant Enterprise Resource Planning (ERP) platform purpose-built for small and medium enterprises (SMEs) in Nepal. It provides end-to-end business management covering sales, purchasing, inventory, manufacturing, accounting, payroll, HR, customer relationship management, quality management, and regulatory compliance — all integrated into a single, modular platform.

Formerly developed as RhinoKhata Business Dashboard, the platform has evolved from a lightweight business intelligence dashboard into a full-featured ERP system comparable to Odoo in breadth, while maintaining a laser focus on the Nepalese market and AI-native architecture.

## 1.2 Vision Statement

> **To empower every Nepalese SME with enterprise-grade business management tools that are as simple as a notebook and as powerful as a multinational ERP — by 2030.**

## 1.3 Mission

- Democratize access to ERP-grade tools for Nepal's 1.2 million SMEs
- Build an AI-native platform that automates bookkeeping, compliance, and decision support
- Achieve feature parity with Odoo 17 core modules while exceeding it in Nepal-specific compliance, AI capabilities, and ease of use
- Create a sustainable SaaS business that funds continuous product improvement

## 1.4 Product Principles

| Principle | Description |
|-----------|-------------|
| **Nepal First** | Every feature optimized for Nepalese business practices, tax laws (VAT 13%, TDS), payment gateways (eSewa, Khalti), and language (Nepali/English) |
| **AI Native** | AI is not an add-on — it is the default interaction model. Voice assistant, smart OCR, predictive procurement, automated bookkeeping |
| **Modular by Design** | Users start with what they need (Sales + Inventory) and add modules (Manufacturing, HR, Projects) as they grow |
| **Offline Resilient** | Business doesn't stop when the internet does. Mobile app and PWA support offline-first workflows with background sync |
| **Enterprise Grade, SMB Simple** | Double-entry accounting, MRP, and QMS that don't require a PhD to operate |

## 1.5 Current State (July 2026)

### Built and Shipping

The platform has completed three major development phases and now delivers:

**Foundation Layer**
- Multi-tenant architecture with workspace isolation
- JWT authentication with MFA support (TOTP)
- Role-based access control (RBAC) with custom roles
- 60+ permission keys across 16 permission areas
- Google OAuth, email/password registration, password reset
- Team management with invite flow
- Billing plans (Free / Starter / Professional / Enterprise)
- eSewa + Khalti payment gateway integration

**Sales & CRM**
- Full sales order management (Draft → Confirmed → Invoiced)
- Quote-to-Invoice pipeline
- Customer segmentation (VIP, Regular, Occasional, At-Risk)
- Price levels with multiplier support (Retail, Wholesale, Dealer, Distributor, Special)
- 7 invoice templates (A4, Thermal, Mini, POS, Proforma, Quotation, Sales Order)
- Invoice number series with prefix/suffix and yearly/monthly reset
- Credit/debit notes with inventory return
- Delivery notes
- Point of Sale (POS) interface
- Multi-currency with exchange rates
- IRD Nepal e-Invoicing

**Purchasing & Supply Chain**
- Purchase order management with receipt tracking
- Purchase requisition workflow (PR → PO conversion)
- Supplier management with payable balance tracking
- Goods Received Notes (GRN) and Goods Dispatch Notes (GDN)
- AI-powered bill scanning with vendor matching
- Predictive procurement engine (ML-based)
- Reorder analysis

**Inventory & Warehouse**
- Product catalog with SKU, barcode, category, brand, unit
- Multi-level WMS (Warehouse → Zone → Aisle → Bin)
- Godown (warehouse) hierarchy management
- Batch/lot tracking with manufacturing and expiry dates
- Stock valuation: FIFO, AVCO, LIFO cost layers
- Smart bin allocation engine
- Stock transfers and bin-to-bin transfers
- Expiry date alerts
- Cycle count support

**Manufacturing & Quality**
- Work Centers with capacity planning
- Multi-level Bills of Materials (BOM) with sub-assemblies
- Routing with operation-level setup/run/queue times
- Work Orders with material availability check
- Batch Manufacturing Records (BMR) with operator signoffs
- Certificate of Analysis (COA) generation
- OEE (Overall Equipment Effectiveness) dashboard
- Downtime tracking
- MRP (Material Requirements Planning) engine
- Capacity planning and purchase requisition generation
- Costing Engine: marginal, absorption, variance, break-even, scrap, byproduct
- QMS: QC Tickets, NCR, CAPA, Inspection Plans
- Standard Cost Cards
- Manufacturing approval workflow
- Production BI dashboard

**Accounting & Finance**
- Full double-entry accounting system
- Chart of Accounts (11 standard groups, pre-seeded)
- Trial Balance, P&L, Balance Sheet
- Cash Flow Statement and Fund Flow Statement
- Financial ratio analysis (liquidity, profitability, leverage, efficiency)
- Accounts Receivable/Payable ageing (0–30, 31–60, 61–90, 90+)
- Comparative Balance Sheet (period-over-period)
- 8 voucher types (Tally Prime-compatible)
- Fiscal period locking with audit trail
- Journal reversal and correction (immutable ledger)
- Control account validation
- Cost centers with budgets and variance reports
- Multi-dimension accounting (branches, cost centers, segments)
- Materialized reporting views
- Auto journal generation from sales, purchases, expenses, inventory
- Depreciation, accruals, loan journaling
- Bank reconciliation (auto + manual) with MT940 support

**Payroll & HR**
- Employee master (name, code, department, designation, bank, PAN)
- Salary structures (basic, allowances, deductions)
- Payroll run generation with TDS calculation
- Payroll approval workflow
- Salary journaling (accrual + payment)
- Loan management with repayment schedules

**Platform & SaaS**
- 4-tier subscription plans with feature gating
- Platform admin portal (tenant management, MRR, health scoring)
- Feature flags with phased rollout
- Support ticket system
- Audit logging across all modules
- Offline sync protocol for mobile

**AI & Intelligence**
- Voice/text AI assistant (command interface)
- AI product identification from image
- AI bill scanning with vendor matching
- Predictive procurement with ML forecasting
- Auto-learning memory for AI assistant
- Custom GPT model for receipt extraction (Devanagari support)

### Coverage Summary

| Domain | Status | Modules |
|--------|--------|---------|
| Sales & CRM | ✅ Robust | 10+ features |
| Purchasing | ✅ Robust | 8+ features |
| Inventory & WMS | ✅ Robust | 14+ features |
| Manufacturing (MRP) | ✅ Robust | 25+ features |
| Quality (QMS) | ✅ Robust | 6+ features |
| Accounting | ✅ Robust | 25+ features |
| Banking | ✅ Robust | 6+ features |
| Payroll & HR | ⚠️ Partial | 7 features |
| Projects | ❌ Missing | 0 |
| eCommerce | ❌ Missing | 0 |
| Marketing | ❌ Missing | 0 |

### Near-term Gaps (Phase 4+ Priority)

| Gap | Priority | Est. Effort |
|-----|----------|-------------|
| Project Management (tasks, Gantt, milestones) | High | 8–12 weeks |
| HR Expansion (leave, attendance, recruitment) | High | 6–10 weeks |
| General Approval Workflow (PO, expense, leave) | High | 4–6 weeks |
| eCommerce (online storefront) | Medium | 10–14 weeks |
| Email Marketing (campaigns, templates) | Medium | 6–8 weeks |
| Helpdesk (SLAs, canned responses, KB) | Medium | 4–6 weeks |
| Subscriptions (recurring billing for products) | Medium | 4–6 weeks |
| Website Builder (public pages for tenants) | Medium | 8–12 weeks |

## 1.6 Target Market

| Segment | Description | Est. Size (Nepal) |
|---------|-------------|-------------------|
| Retail & Wholesale | Shopkeepers, distributors, trading companies | 450,000+ |
| Manufacturing | Small factories, food processing, textiles | 50,000+ |
| Hospitality | Hotels, restaurants, cafes, lodges | 100,000+ |
| Services | Travel agencies, consultants, IT firms | 200,000+ |
| Healthcare | Pharmacies, clinics, diagnostic labs | 30,000+ |
| Agriculture | Farm cooperatives, dairy, agri-traders | 80,000+ |

**Total addressable market (Nepal):** 1.2M+ businesses  
**Serviceable addressable market (SaaS-enabled):** ~150,000 businesses with >2 employees and internet access  
**Target Year 5 penetration:** 5,000 paid customers (3.3% of SAM)

## 1.7 Business Model

| Plan | Price (NPR) | Price (USD) | Target Segment |
|------|-------------|-------------|----------------|
| Free | ₹0 | $0 | Micro businesses, trial |
| Starter | ₹999/mo | ~$7.50 | Small shops, sole proprietors |
| Professional | ₹2,499/mo | ~$18.75 | Growing SMEs |
| Enterprise | ₹4,999/mo | ~$37.50 | Multi-branch, manufacturing |

**Revenue Model:** Monthly/annual subscription, per-workspace pricing  
**Payment Gateways:** eSewa, Khalti (Nepal), Stripe (international)  
**5-Year ARR Target:** ₹240M+ (~$1.8M)

## 1.8 5-Year Roadmap

| Year | Focus | Key Milestones |
|------|-------|----------------|
| 2024–25 | Foundation (Phase 1–3) | Auth, Sales, Inventory, Basic Accounting → ✅ Complete |
| 2025–26 | Manufacturing & Depth (Phase 3) | MRP, WMS, QMS, Payroll, Costing → ✅ Complete |
| 2026–27 | Breadth & AI (Phase 4) | Projects, HR, eCommerce, Marketing, AI Voice Assistant → 📅 In Progress |
| 2027–28 | Scale & Platform (Phase 5) | Marketplace, ISV integrations, multi-company, advanced BI |
| 2028–29 | Ecosystem & Intelligence (Phase 6) | Autonomous bookkeeping, predictive business intelligence, industry-specific AI |

## 1.9 Key Differentiators

| Differentiator | RhinoKhata | Odoo | TallyPrime | Karobar |
|---------------|------------|------|------------|---------|
| Nepal Compliance (VAT/TDS/IRD) | ✅ Native | ❌ Generic | ✅ Built-in | ✅ Built-in |
| AI Voice Assistant | ✅ Built-in | ❌ None | ❌ None | ❌ None |
| AI Bill Scanning | ✅ Built-in | ❌ Via 3rd party | ❌ None | ❌ None |
| MRP & Manufacturing | ✅ Deep | ✅ Deep | ❌ None | ❌ None |
| Offline Mobile | ✅ Flutter + PWA | ⚠️ PWA only | ❌ Desktop only | ❌ Limited |
| Multi-tenant SaaS | ✅ Native | ⚠️ Per-database | ❌ Desktop | ❌ Single-tenant |
| Nepali Language | ✅ Full | ❌ Limited | ❌ None | ✅ Full |
| eSewa/Khalti | ✅ Built-in | ❌ Via 3rd party | ❌ None | ❌ Limited |
| Price (Professional) | ~$18.75/mo | ~$34.90/user/mo | ~$380 one-time | ~$250 one-time |

## 1.10 Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Competition from Odoo localization | Medium | High | Build Nepal-specific features faster than Odoo can localize |
| Internet reliability in Nepal | High | Medium | Offline-first architecture, PWA, mobile sync |
| Payment gateway dependency | Medium | High | Multi-gateway strategy (eSewa + Khalti + Stripe) |
| Talent retention (tech) | Medium | Medium | Remote-friendly, competitive equity, open-source contributions |
| Regulatory changes (tax laws) | Low | Medium | Configurable tax engine, regular compliance updates |

---

*End of Chapter 1: Executive Summary*
