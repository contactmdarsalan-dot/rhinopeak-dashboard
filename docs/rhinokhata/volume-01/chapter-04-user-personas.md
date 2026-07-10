# Chapter 4: User Personas & Stakeholders

> **Volume 1:** Product Vision & Business Analysis  
> **Chapter:** 4 of 8  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 4.1 Persona Methodology

This chapter defines 12 detailed user personas covering the primary stakeholders of RhinoKhata. Each persona includes:
- Demographics and background
- Primary goals and responsibilities
- Pain points with current tools
- Success metrics
- Device usage and tech literacy
- Feature priorities and adoption journey

## 4.2 Primary Personas

### Persona 1: Rajesh — The Retail Shop Owner

| Attribute | Detail |
|-----------|--------|
| **Age** | 42 |
| **Business** | Electronics shop, Kathmandu |
| **Employees** | 3 (himself + 2 helpers) |
| **Tech literacy** | Low — uses smartphone for WhatsApp and YouTube |
| **Device** | Android phone (mid-range), shared family laptop |
| **Current system** | Notebook + calculator + WhatsApp for orders |

**Goals:**
- Know daily revenue without manual tallying
- Identify which products sell best
- Never run out of top-selling items
- Reduce time spent on bookkeeping from 2 hours/day to 15 minutes

**Pain Points:**
- Does not know monthly profit — only cash in hand
- Frequently runs out of popular phone models during Dashain/Tihar
- Cannot remember which customers bought on credit
- Spends Sunday mornings manually calculating weekly totals

**Success Metrics:**
- Can see today's revenue in under 10 seconds
- Receives low-stock alerts before running out
- Reduces bookkeeping time by 75%
- Increases profit margin by identifying best-selling items

**Feature Priority:** Dashboard → Sales Entry → Inventory Alerts → Basic Reports

**RhinoKhata Entry Point:** Free plan (Sales + Inventory), upgrade to Starter when they need more products or reports.

---

### Persona 2: Sunita — The Restaurant Manager

| Attribute | Detail |
|-----------|--------|
| **Age** | 29 |
| **Business** | Family restaurant, Pokhara |
| **Employees** | 8 (kitchen + service) |
| **Tech literacy** | Medium — comfortable with apps, billing software |
| **Device** | iPhone + restaurant tablet (POS) |
| **Current system** | Paper-based KOT system, Excel for monthly |

**Goals:**
- Digitize order management from table to kitchen
- Track food cost vs. selling price for each menu item
- Identify slow-selling items to rotate the menu
- Split bills and accept multiple payment methods

**Pain Points:**
- Waiters write paper KOTs that get lost during rush hour
- No idea which menu items are profitable
- Manual inventory counting takes 3 hours every Sunday
- Cannot split bills for large groups

**Success Metrics:**
- KOT-to-kitchen time under 30 seconds
- Knows food cost % for every menu item
- Reduces inventory counting to 30 minutes
- 100% accurate bill splitting

**Feature Priority:** POS → Menu Management → Inventory → Purchase Orders → Reports

**RhinoKhata Entry Point:** Starter plan (POS + Inventory), needs Professional for multi-user and reporting.

---

### Persona 3: Bijay — The Manufacturing Unit Owner

| Attribute | Detail |
|-----------|--------|
| **Age** | 38 |
| **Business** | Furniture manufacturing, Bharatpur |
| **Employees** | 25 (production + admin + sales) |
| **Tech literacy** | High — uses Excel, AutoCAD, Tally for accounting |
| **Device** | Windows laptop + Android phone |
| **Current system** | Tally for accounting, Excel for production, paper for shop floor |

**Goals:**
- Track raw material inventory (wood, hardware, finishes)
- Create BOMs for standard furniture designs
- Schedule production orders and track work center load
- Calculate actual vs. standard cost per product

**Pain Points:**
- Cannot track work-in-progress across 5 production stages
- No visibility into which products are profitable
- Frequent stockouts of hardware items (hinges, screws)
- Labor cost tracking is manual and inaccurate

**Success Metrics:**
- Real-time WIP visibility across all work centers
- Accurate product costing within 2% variance
- 50% reduction in raw material stockouts
- Automated labor cost capture per work order

**Feature Priority:** Inventory → BOM → Work Orders → Costing → MRP → Payroll

**RhinoKhata Entry Point:** Professional plan (Manufacturing + Inventory + Accounting). Needs Enterprise when scaling to multi-branch.

---

### Persona 4: Anju — The Accountant

| Attribute | Detail |
|-----------|--------|
| **Age** | 34 |
| **Firm** | Chartered Accountant serving 20+ SME clients |
| **Tech literacy** | High — expert in Tally, Excel, Nepal tax law |
| **Device** | Windows laptop, prefers keyboard shortcuts |
| **Current system** | TallyPrime for all clients, Excel for advisory |

**Goals:**
- Access client data remotely without visiting their office
- Auto-generate VAT returns (Annex 5) for all clients
- Reduce data entry by connecting client sales directly to books
- Generate TDS certificates automatically

**Pain Points:**
- Tally requires visiting client offices or receiving backups via email
- Manually reconciles client bank statements each month
- Preparing Annex 5 for 20 clients takes 3 full days
- Cannot give clients real-time financial dashboards

**Success Metrics:**
- Can review any client's books in under 5 minutes, remotely
- Annex 5 generated in 1 click per client
- Bank reconciliation automated for 80% of transactions
- Client advisory hours increase from 20% to 50% of work week

**Feature Priority:** Accounting → VAT Reports → Bank Reconciliation → Client Portal → Audit Trail

**RhinoKhata Entry Point:** Professional plan. Would recommend to all clients. Key influencer.

---

### Persona 5: Hari — The Sales Representative

| Attribute | Detail |
|-----------|--------|
| **Age** | 26 |
| **Company** | Beverage distributor, 3 warehouses |
| **Employees** | 15 sales reps in field |
| **Tech literacy** | Medium — comfortable with smartphone apps |
| **Device** | Android phone (company-provided) |
| **Current system** | Paper order books, WhatsApp to office |

**Goals:**
- Take customer orders on phone during field visits
- Check real-time stock availability before promising delivery
- View customer payment history and credit limit
- Get paid commission based on collected amount

**Pain Points:**
- Writes orders on paper, office re-enters them (double work, errors)
- Cannot check stock while at customer site
- Does not know which customers have exceeded credit limit
- Commission calculation is opaque and delayed

**Success Metrics:**
- Order entry takes <2 minutes on phone
- Zero orders rejected due to stock unavailability
- Credit limit violations reduced by 90%
- Commission visible in real-time

**Feature Priority:** Mobile Sales → Customer Ledger → Stock Check → Delivery Management

**RhinoKhata Entry Point:** Professional plan + Mobile app access.

---

### Persona 6: Prakash — The Warehouse Manager

| Attribute | Detail |
|-----------|--------|
| **Age** | 45 |
| **Company** | Large trading company, 2 warehouses |
| **Employees** | 8 warehouse staff |
| **Tech literacy** | Low — uses basic mobile phone |
| **Device** | Feature phone, shared barcode scanner |
| **Current system** | Paper bin cards, physical counts |

**Goals:**
- Know exact stock location for every product
- Receive putaway suggestions for incoming goods
- Manage FIFO rotation for expiry-sensitive items
- Run cycle counts without shutting down warehouse

**Pain Points:**
- Cannot find products quickly — walks entire warehouse
- Expired goods found only during annual physical count
- Putaway is random — fast-movers end up in far locations
- Cycle counts require 2 days of warehouse closure

**Success Metrics:**
- Pick time reduced by 40%
- Zero expired goods shipped
- Cycle count of 100 items done in 1 hour during operations
- 99.5% inventory accuracy

**Feature Priority:** WMS → Barcode Scanning → Batch Tracking → Putaway Rules → Cycle Count

---

## 4.3 Secondary Personas

### Persona 7: Meena — The HR Manager

| Attribute | Detail |
|-----------|--------|
| **Age** | 31 |
| **Company** | 50-employee manufacturing company |
| **Primary needs** | Employee records, attendance, leave management, payroll |

**Pain Points:** Spreadsheets for attendance, manual payroll calculation, no leave balance visibility for employees  
**RhinoKhata Priority:** HR modules (expansion needed for full coverage)

### Persona 8: Deepak — The IT Administrator

| Attribute | Detail |
|-----------|--------|
| **Age** | 28 |
| **Company** | SaaS platform admin (RhinoKhata operator) |
| **Primary needs** | Tenant management, billing, monitoring, support |

**Pain Points:** Multiple orgs to manage, need centralized view of usage/billing/health  
**RhinoKhata Priority:** Platform admin portal, feature flags, usage analytics

### Persona 9: Sita — The Micro-entrepreneur

| Attribute | Detail |
|-----------|--------|
| **Age** | 36 |
| **Business** | Home-based bakery, sells via Facebook/WhatsApp |
| **Tech literacy** | Low — uses Facebook, YouTube, WhatsApp |
| **Device** | Budget Android phone |
| **Primary needs** | Track orders, expenses, and profit; generate invoices for customers |

**Pain Points:** Loses track of orders, cannot calculate profit, customers ask for bills  
**RhinoKhata Priority:** Free plan → Basic Sales + Expenses → Upgrade path

### Persona 10: Ramesh — The Platform Owner / Investor

| Attribute | Detail |
|-----------|--------|
| **Age** | 45 |
| **Role** | RhinoKhata Labs board / investor |
| **Primary needs** | MRR, churn, NPS, feature adoption, runway |

**Success Metrics:** ARR >₹240M by Year 5, NPS >50, monthly churn <3%

## 4.4 Stakeholder Map

| Stakeholder | Role | Key Interest | Priority | Influence |
|-------------|------|-------------|----------|-----------|
| Business Owner | Primary End User | Revenue, profit, ease of use | Critical | High |
| Accountant | Power User | Accuracy, compliance, speed | Critical | High |
| Sales Rep | Daily User | Quick entry, accurate data | High | Medium |
| Warehouse Staff | Operational User | Speed, accuracy, simplicity | High | Medium |
| HR Manager | Functional User | Employee data, payroll | Medium | Medium |
| IT Admin (Platform) | Internal User | System health, billing | Medium | High |
| RhinoKhata Labs CEO | Product Owner | ARR, market share, quality | Critical | Final |
| Investors | Financial Backer | ROI, growth, market position | Medium | High |

## 4.5 Persona-Feature Mapping

| Feature | Rajesh (Shop) | Sunita (Restaurant) | Bijay (Factory) | Anju (CA) | Hari (Sales) | Prakash (Warehouse) |
|---------|:---:|:---:|:---:|:---:|:---:|:---:|
| Dashboard/KPIs | ★★★ | ★★★ | ★★★ | ★★★ | ★★ | ★★ |
| Sales Entry | ★★★ | ★★★ | ★★ | ★ | ★★★ | ★ |
| POS | ★ | ★★★ | ★ | — | — | — |
| Invoicing | ★★★ | ★★ | ★★ | ★★★ | ★ | — |
| Inventory | ★★★ | ★★★ | ★★★ | ★ | ★★★ | ★★★ |
| WMS | — | — | ★★ | — | — | ★★★ |
| Barcode | ★ | — | ★★ | — | ★ | ★★★ |
| Purchasing | ★★ | ★★★ | ★★★ | ★ | ★ | ★★ |
| Manufacturing | — | — | ★★★ | — | — | — |
| BOM/Routing | — | — | ★★★ | — | — | — |
| MRP | — | — | ★★★ | — | — | — |
| Costing | — | ★★ | ★★★ | ★★ | — | — |
| Quality/QMS | — | ★ | ★★★ | — | — | — |
| Accounting | ★★ | ★★ | ★★★ | ★★★ | — | — |
| Bank Reconciliation | ★ | ★ | ★★ | ★★★ | — | — |
| Payroll | — | ★★ | ★★★ | ★★ | — | — |
| Customer/CRM | ★★ | ★★ | ★★ | ★ | ★★★ | — |
| Supplier | ★ | ★★ | ★★★ | ★ | — | ★★ |
| Reports | ★★ | ★★ | ★★★ | ★★★ | ★ | ★ |
| Mobile App | ★★★ | ★★ | ★★ | ★ | ★★★ | ★ |
| AI Assistant | ★★ | ★ | ★★ | ★★ | ★★ | — |
| VAT/TDS/Compliance | ★ | ★ | ★★ | ★★★ | — | — |

★ = Nice-to-have, ★★ = Important, ★★★ = Critical

---

*End of Chapter 4: User Personas & Stakeholders*
