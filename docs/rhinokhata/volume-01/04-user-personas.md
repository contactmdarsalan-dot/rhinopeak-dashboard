# Chapter 4: User Personas

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V1-CH04 |
| **Volume** | Volume 1 — Business Analysis |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 4.1 Persona Methodology

The 12 personas in this chapter were developed through:
- Interviews with 25 Nepali SME owners and managers (Q1 2026)
- Analysis of 45 survey responses from accounting and manufacturing professionals
- Observational research in 8 manufacturing facilities in Kathmandu and Biratnagar
- Competitive product analysis (Tally, Odoo, Zoho user forums for Nepali users)

Each persona includes:
- Demographics and background
- Goals and responsibilities
- Pain points with current tools
- Desired outcomes from a new solution
- Feature priorities ranked (1 first)
- Technology comfort level

---

## 4.2 Persona 1: Rajesh — The Business Owner

| Attribute | Detail |
|---|---|
| **Name** | Rajesh Sharma |
| **Age** | 42 |
| **Role** | Owner / Managing Director |
| **Company** | Himal Steel Fabrication Pvt. Ltd. — 45 employees |
| **Location** | Kathmandu |
| **Education** | B.E. Mechanical, but no formal business training |
| **Tech Comfort** | Medium — uses smartphone for WhatsApp, email, banking |

### Profile
Rajesh started his steel fabrication business 15 years ago and grew it from a 3-person workshop to a 45-employee manufacturing operation. He still personally approves every purchase above NPR 50,000 and reviews financials weekly. He uses Tally for basic accounting but has no visibility into his manufacturing operations (BOM, work order status, production costs).

### Goals
- Get real-time visibility into business performance (sales, profit, cash flow)
- Understand true product costs (raw material + labor + overhead)
- Reduce manual work — currently spends 10+ hours/week reviewing reports
- Make informed decisions from mobile while traveling

### Pain Points
- "I don't know if an order is profitable until after it's shipped"
- "My accountant gives me reports 2 weeks after month-end — too late to act"
- "I can't approve purchases or check cash flow when I'm traveling"
- "Tally doesn't tell me about my factory, only my accounts"

### Desired Outcomes
- Real-time dashboard on mobile with cash position, P&L, outstanding orders
- Auto-costing for each production order
- One-click report sharing with partners/bankers
- Role-based access so managers can handle approvals

### Feature Priorities
1. Dashboard (real-time KPIs) — Must-have
2. Manufacturing costing — Must-have
3. Cash/bank management — Must-have
4. Mobile access — Must-have
5. Automated reports — High
6. Approval workflows — High

---

## 4.3 Persona 2: Sita — The Finance Manager / Accountant

| Attribute | Detail |
|---|---|
| **Name** | Sita Adhikari |
| **Age** | 34 |
| **Role** | Finance Manager |
| **Company** | Bagmati Trading Group — 30 employees, 3 locations |
| **Location** | Pokhara |
| **Education** | B.Com, pursuing CA |
| **Tech Comfort** | High — expert in Tally, intermediate in Excel |

### Profile
Sita manages the full accounting cycle for a multi-location trading business. She handles AP/AR, bank reconciliation, payroll, TDS/VAT filing, and financial reporting. She has 10 years of experience, the last 6 using Tally. She is responsible for closing books monthly and filing tax returns quarterly.

### Goals
- Reduce month-end close from 15 days to 3 days
- Automate bank reconciliation (currently 3 days/month for 4 bank accounts)
- Generate IRD-compliant invoices and reports without manual formatting
- Track inter-location transfers and consolidations

### Pain Points
- "Bank reconciliation is the most tedious part of my job — I match transactions manually"
- "Tally doesn't handle our POS sales data — I re-enter everything manually"
- "IRD filing requires me to export from Tally, reformat in Excel, then upload"
- "I can't see real-time cash position — bank balances are 2 days old"
- "TDS calculation and return filing is entirely manual"

### Desired Outcomes
- Auto-reconciliation with bank feeds
- One-click TDS/VAT report generation in IRD format
- Direct integration with bank accounts for real-time balance
- Consolidated reports across all business locations

### Feature Priorities
1. Bank reconciliation automation — Must-have
2. TDS/VAT compliance reports — Must-have
3. Real-time cash visibility — Must-have
4. Multi-location consolidation — High
5. Journal entry templates — High
6. Audit trail — High

---

## 4.4 Persona 3: Mohan — The Production Manager

| Attribute | Detail |
|---|---|
| **Name** | Mohan Gurung |
| **Age** | 38 |
| **Role** | Production Manager |
| **Company** | Nepal Polytech Industries — 120 employees |
| **Location** | Biratnagar |
| **Education** | Diploma in Mechanical Engineering |
| **Tech Comfort** | Low-Medium — uses mobile apps but not comfortable with complex software |

### Profile
Mohan runs the factory floor for a plastic pipe manufacturer. He manages 3 shifts, 15 machine operators, and a daily output of ~5,000 units. He currently uses paper-based production orders and Excel for tracking. His biggest challenge is knowing what to produce, with what materials, and whether they'll meet quality standards.

### Goals
- Digitize work order creation and tracking
- Know material requirements for each production run
- Track machine efficiency and downtime
- Reduce manual data entry for batch records

### Pain Points
- "My work orders are on paper slips — I lose track of what's in production"
- "I don't know if we have enough raw material until we run out"
- "Quality issues are found at the end of the line, not during production"
- "My boss wants OEE data but I have no way to capture it"
- "I spend 2 hours/day typing Excel reports for the owner"

### Desired Outcomes
- Digital work orders that flow from sales orders
- Auto-BOM explosion showing material requirements
- Simple mobile interface for shop floor workers
- OEE dashboards for management

### Feature Priorities
1. Work order management — Must-have
2. BOM / material requirements — Must-have
3. Mobile shop floor UI — Must-have
4. Production tracking dashboard — High
5. Quality checks during production — High
6. Machine OEE tracking — Medium

---

## 4.5 Persona 4: Anjali — The Sales Manager

| Attribute | Detail |
|---|---|
| **Name** | Anjali Thapa |
| **Age** | 29 |
| **Role** | Sales Manager |
| **Company** | City Mart Retail Pvt. Ltd. — 15 employees |
| **Location** | Kathmandu |
| **Education** | BBA |
| **Tech Comfort** | High — comfortable with CRMs, mobile-first user |

### Profile
Anjali manages a team of 5 sales representatives for a wholesale distribution company. She handles customer quotes, sales orders, and receivables follow-up. She currently uses WhatsApp and phone calls for customer communication, and Tally for invoicing.

### Goals
- Track sales pipeline (quotes → orders → invoices → payments)
- Get alerts on overdue payments from customers
- Generate sales reports by product, customer, and sales rep
- Access customer history and credit limit instantly

### Pain Points
- "I don't know which of my customers haven't paid until my accountant tells me"
- "There's no CRM — customer interactions are in WhatsApp and my memory"
- "I can't generate a quick customer statement for a client who's asking"
- "Sales reports are Excel-based and always out of date"
- "Credit limit management is a conversation, not a system"

### Desired Outcomes
- Mobile CRM with customer history, interactions, payment status
- Automated alerts for overdue invoices
- Self-service customer portal for account statements
- Sales dashboard with real-time pipeline and conversion rates

### Feature Priorities
1. Customer management / CRM — Must-have
2. Sales invoicing — Must-have
3. Receivables tracking — Must-have
4. Sales analytics dashboard — High
5. Mobile access — High
6. Customer portal — Medium

---

## 4.6 Persona 5: Prakash — The Warehouse Manager

| Attribute | Detail |
|---|---|
| **Name** | Prakash Rai |
| **Age** | 36 |
| **Role** | Warehouse Manager |
| **Company** | Eastern Distributors Pvt. Ltd. — 25 employees |
| **Location** | Birgunj |
| **Education** | Intermediate (+2) |
| **Tech Comfort** | Low — comfortable with basic mobile apps, not with desktop |

### Profile
Prakash manages inventory for a trading company with 3 warehouses and ~5,000 SKUs. He handles goods receipt, stock transfers, picking/packing, and cycle counts. He currently uses paper records and a simple Excel spreadsheet.

### Goals
- Know exact stock levels across all warehouses in real-time
- Reduce stock discrepancies between physical and system counts
- Track inventory movements by batch and expiry date
- Speed up goods receipt and dispatch processes

### Pain Points
- "I don't know my actual stock until I walk to the shelf and count"
- "Expired products are discovered too late — we lose money"
- "Inter-warehouse transfers take 3 days of paperwork"
- "I receive goods but the accounting department doesn't know for 2 days"
- "No barcode scanning — everything is manual entry"

### Desired Outcomes
- Mobile-first inventory app with barcode scanning
- Real-time stock levels across all warehouses
- Automated low-stock and expiry alerts
- Simple GRN/GDN with barcode support

### Feature Priorities
1. Inventory levels (real-time) — Must-have
2. Barcode scanning — Must-have
3. Stock transfer between warehouses — Must-have
4. Batch/expiry tracking — High
5. Goods receipt note — High
6. Low-stock alerts — High

---

## 4.7 Persona 6: Deepak — The Purchasing Officer

| Attribute | Detail |
|---|---|
| **Name** | Deepak Poudel |
| **Age** | 31 |
| **Role** | Procurement Officer |
| **Company** | Himal Steel Fabrication Pvt. Ltd. — 45 employees |
| **Location** | Kathmandu |
| **Education** | B.Com |
| **Tech Comfort** | Medium — uses Tally, Excel |

### Profile
Deepak manages all procurement for a steel fabrication company. He handles ~50 purchase orders per month across raw materials (steel, consumables), indirect materials, and services. He works closely with Mohan (Production Manager) to align purchasing with production schedules.

### Goals
- Streamline the procure-to-pay cycle (requisition → PO → receipt → bill → payment)
- Get visibility into pending PO fulfillment
- Track supplier performance (on-time delivery, quality, pricing)
- Generate procurement analytics

### Pain Points
- "I don't know when production needs materials — Mohan calls me day-of"
- "Pricing history is in my email inbox — I can't compare supplier quotes easily"
- "Supplier payments are managed in accounting, I don't know what's paid"
- "GRN is paper-based — discrepancies take weeks to resolve"

### Desired Outcomes
- Integrated requisition → PO → GRN workflow
- Supplier catalog with price history
- Automated PO creation from production demand (MRP)
- Supplier portal

### Feature Priorities
1. Purchase order management — Must-have
2. Goods receipt matching — Must-have
3. Supplier management — Must-have
4. Procurement dashboard — High
5. MRP integration — Medium (future)
6. Supplier portal — Nice-to-have

---

## 4.8 Persona 7: Radhika — The Human Resources Manager

| Attribute | Detail |
|---|---|
| **Name** | Radhika Koirala |
| **Age** | 33 |
| **Role** | HR Manager |
| **Company** | Nepal Polytech Industries — 120 employees |
| **Location** | Biratnagar |
| **Education** | MBA (HR) |
| **Tech Comfort** | Medium — uses HR software at previous job |

### Profile
Radhika manages HR for a medium-sized manufacturer. She handles attendance, leave, payroll, recruitment, and employee records. Currently using Excel spreadsheets and paper files.

### Goals
- Digitize employee records and attendance tracking
- Streamline leave application and approval
- Automate payroll calculation (salary, deductions, TDS, PF)
- Track employee performance and training

### Pain Points
- "Attendance is paper-based — I spend 2 days/month just tallying sheets"
- "Leave applications are on WhatsApp — I have no way to track balances"
- "Payroll takes 3 full days of Excel work every month"
- "Employee records are in a physical file cabinet"
- "TDS calculation on salary is manual and error-prone"

### Desired Outcomes
- Centralized employee database
- Mobile attendance (clock-in/out via app)
- Automated leave management with balance tracking
- Integrated payroll with tax calculation

### Feature Priorities
1. Employee records — Must-have
2. Attendance tracking — Must-have
3. Leave management — Must-have
4. Payroll calculation — High
5. TDS on salary — High
6. Recruitment tracking — Medium

---

## 4.9 Persona 8: Binod — The IT Administrator / SaaS Owner

| Attribute | Detail |
|---|---|
| **Name** | Binod Shrestha |
| **Age** | 40 |
| **Role** | Platform Administrator (SaaS Owner) |
| **Company** | RhinoKhata Platform Operations |
| **Location** | Kathmandu |
| **Education** | B.E. Computer |
| **Tech Comfort** | Expert — full-stack developer and DevOps |

### Profile
Binod is the platform administrator who manages the RhinoKhata SaaS platform. He handles tenant provisioning, monitoring, billing, support tickets, and platform-level configuration.

### Goals
- Monitor platform health (uptime, performance, errors)
- Manage tenants (create, suspend, delete, upgrade)
- Track SaaS metrics (MRR, churn, active users, feature adoption)
- Respond to support tickets from workspace owners

### Pain Points
- "I don't have a dashboard showing platform-level KPIs"
- "Tenant management is manual — I use MongoDB queries"
- "No visibility into which features are being used"
- "Support tickets are scattered across WhatsApp and email"

### Desired Outcomes
- SaaS owner portal with tenant management dashboard
- Real-time platform health monitoring
- Automated billing and subscription management
- Support ticket system integrated with the platform

### Feature Priorities
1. Tenant management — Must-have
2. Platform monitoring — Must-have
3. Subscription/billing management — Must-have
4. Support ticket system — High
5. MRR/ARR analytics — High
6. Feature usage analytics — Medium

---

## 4.10 Persona 9: Meena — The Field Sales Representative

| Attribute | Detail |
|---|---|
| **Name** | Meena Tamang |
| **Age** | 26 |
| **Role** | Sales Representative (Field) |
| **Company** | City Mart Retail Pvt. Ltd. — 15 employees |
| **Location** | Kathmandu (field-based) |
| **Education** | Intermediate (+2) |
| **Tech Comfort** | High — heavy smartphone user |

### Profile
Meena visits 15–20 retail customers per week, takes orders, collects payments, and builds relationships. She currently uses WhatsApp and a physical notebook. She needs a mobile-first solution that works offline (many customers have poor connectivity).

### Goals
- Take customer orders on mobile (even offline)
- Check stock availability before promising delivery
- View customer history and outstanding payments
- Upload payment proof (photo of cheque/Mobile Banking receipt)

### Pain Points
- "I write orders in my notebook and type them at the office — double work"
- "Customers ask 'is it in stock?' — I have to call Prakash at the warehouse"
- "Offline areas (outskirts of Kathmandu) — no internet, can't use anything"
- "Collection proof is WhatsApp photo — gets lost in chat history"

### Desired Outcomes
- Offline-capable mobile app for order taking
- Real-time stock lookup
- Customer 360 view on mobile
- Digital payment collection with photo upload

### Feature Priorities
1. Offline order entry — Must-have
2. Customer history view — Must-have
3. Stock availability check — Must-have
4. Payment collection (offline) — High
5. Route/visit planner — Nice-to-have
6. Sales target tracker — Nice-to-have

---

## 4.11 Persona 10: Govinda — The Auditor / CA

| Attribute | Detail |
|---|---|
| **Name** | Govinda Neupane |
| **Age** | 45 |
| **Role** | Chartered Accountant (External Auditor) |
| **Company** | Neupane & Associates — 8 employees |
| **Location** | Kathmandu |
| **Education** | CA |
| **Tech Comfort** | Medium — comfortable with Tally audit tools |

### Profile
Govinda runs a CA firm that audits 20+ SMEs annually. He also provides compliance services (TDS/VAT filing, financial statements) to 50+ clients. He needs secure, read-only access to client books for audit and compliance work.

### Goals
- Remote read-only access to client financial data
- Generate audit-ready financial statements and ledgers
- Verify TDS/VAT compliance through system reports
- Reduce time spent on site at client offices

### Pain Points
- "I have to visit every client to get their Tally backup for audit"
- "Clients don't have standardized reports — I reformat everything"
- "TDS compliance verification takes hours of manual checking"
- "No way to collaborate with client teams remotely on audit findings"

### Desired Outcomes
- Auditor role with read-only permissions
- Standardized financial statements in IRD/audit format
- Compliance checklists and automated verification
- Remote collaboration on audit findings

### Feature Priorities
1. Read-only auditor access — Must-have
2. Standard financial reports — Must-have
3. Compliance verification tools — High
4. Audit trail export — High
5. Remote collaboration — Medium
6. Working paper integration — Nice-to-have

---

## 4.12 Persona 11: Sunita — The Quality Assurance Manager

| Attribute | Detail |
|---|---|
| **Name** | Sunita Khadka |
| **Age** | 35 |
| **Role** | QA/QC Manager |
| **Company** | Nepal Polytech Industries — 120 employees |
| **Location** | Biratnagar |
| **Education** | B.Sc. Industrial Chemistry |
| **Tech Comfort** | Low — paper-based inspector |

### Profile
Sunita manages quality for a plastic pipe manufacturer. She conducts inspections on incoming raw materials, in-process production, and finished goods. She documents results on paper forms and enters summaries into Excel.

### Goals
- Digitize inspection checklists and results capture
- Track non-conformances (NCR) and corrective actions (CAPA)
- Link quality data to production batches (traceability)
- Generate quality KPIs (rejection rate, first-pass yield)

### Pain Points
- "My inspection forms are paper — I can't search or analyze historical data"
- "When a batch fails, there's no formal NCR process — defects repeat"
- "The production manager doesn't get real-time quality feedback"
- "Traceability is impossible — if a customer complains, I can't trace the batch"
- "I can't prove compliance during audits"

### Desired Outcomes
- Mobile inspection app (checklists, photo capture, pass/fail)
- Digital NCR/CAPA workflow with notifications
- Batch-level quality tracing
- Quality dashboard with trends and KPIs

### Feature Priorities
1. Inspection checklist management — Must-have
2. NCR / CAPA workflow — Must-have
3. Quality traceability by batch — Must-have
4. Quality dashboard / KPIs — High
5. Supplier quality tracking — Medium
6. Statistical process control (SPC) — Nice-to-have

---

## 4.13 Persona 12: Kabir — The Mobile Operator / Shop Floor Worker

| Attribute | Detail |
|---|---|
| **Name** | Kabir Ansari |
| **Age** | 24 |
| **Role** | Machine Operator |
| **Company** | Himal Steel Fabrication Pvt. Ltd. — 45 employees |
| **Location** | Kathmandu |
| **Education** | SEE (10th grade) |
| **Tech Comfort** | Low — uses basic smartphone for calls/YouTube |

### Profile
Kabir operates a CNC cutting machine on the factory floor. He currently receives work orders printed on paper, records production output in a logbook, and fills out paper batch records. He has a basic smartphone (Android) but has never used business software.

### Goals
- Get work assignments assigned digitally
- Record production output quickly (scan barcode or tap)
- Report machine downtime/issues
- View his daily work schedule

### Pain Points
- "I get my work order on paper — if it's lost, I don't know what to do"
- "Recording production takes time away from my machine"
- "If my machine breaks down, I have to find the supervisor to report"
- "I don't know my daily target until the supervisor tells me"

### Desired Outcomes
- Simple mobile interface (icons, no typing if possible)
- Barcode or NFC scan to start/stop jobs
- One-tap downtime reporting
- Daily production target visible on phone

### Feature Priorities
1. Digital work order display — Must-have
2. Production output recording (1-tap) — Must-have
3. Machine status / downtime reporting — Must-have
4. Daily target view — High
5. Clock-in/out via mobile — Medium
6. Training / SOP viewer — Nice-to-have

---

## 4.14 Persona Priority Matrix

| Persona | Adoption Influence | Module Priority | Primary Modules |
|---|---|---|---|
| **Rajesh (Owner)** | Purchase decision | P0 — Critical | Dashboard, Accounting, Manufacturing |
| **Sita (Finance)** | Daily power user | P0 — Critical | Accounting, Banking, Compliance |
| **Mohan (Production)** | Daily power user | P0 — Critical | Manufacturing, BOM, Work Orders |
| **Anjali (Sales)** | Daily power user | P1 — High | CRM, Sales, Invoicing |
| **Prakash (Warehouse)** | Daily power user | P1 — High | Inventory, WMS, Barcode |
| **Deepak (Purchasing)** | Daily power user | P1 — High | Purchasing, GRN, Supplier |
| **Radhika (HR)** | Regular user | P2 — Medium | HR, Payroll, Attendance |
| **Binod (Platform Admin)** | SaaS operator | P2 — Medium | Platform Admin |
| **Meena (Field Sales)** | Mobile user | P2 — Medium | Mobile App, Offline |
| **Govinda (Auditor)** | External stakeholder | P3 — Low | Reports, Read-only |
| **Sunita (QA)** | Regular user | P3 — Low | QMS, NCR/CAPA |
| **Kabir (Operator)** | Shop floor user | P3 — Low | Mobile, Shop Floor |

---

## 4.15 Persona Archetype Distribution

```
                    HIGH INFLUENCE / LOW USAGE
                           │
               Rajesh (Owner) │
                           │
    LOW FREQUENCY ──────────────── HIGH FREQUENCY
                           │
              Govinda (Auditor) │  Sita (Finance)
              Binod (Admin)    │  Mohan (Production)
              Sunita (QA)      │  Anjali (Sales)
                              │  Prakash (Warehouse)
                              │  Deepak (Purchasing)
                              │  Radhika (HR)
                              │  Meena (Field)
                    LOW INFLUENCE / HIGH USAGE
```

---

## 4.16 Key Takeaways

1. **Rajesh (Owner) and Sita (Finance) are the two most critical personas** — they drive purchase decisions and daily usage
2. **Manufacturing-centric personas** (Mohan, Prakash, Sunita, Kabir) account for 4 of 12 — reinforcing the manufacturing focus
3. **Mobile-first personas** (Meena, Kabir) highlight that offline capability and simple UIs are non-negotiable
4. **Three distinct tech comfort levels** exist — the product must accommodate expert users (Sita, Binod), moderate users (Rajesh, Anjali), and low-tech users (Kabir, Prakash)
5. **Persona 10 (Govinda, Auditor)** represents a strategic B2B channel — CA firms can drive adoption with their clients

---

*End of Chapter 4 — User Personas*
