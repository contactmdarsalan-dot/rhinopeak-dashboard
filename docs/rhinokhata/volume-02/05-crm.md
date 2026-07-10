# Module 5: CRM & Customer Management

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M05 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 2 — Multi-Tenancy] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The CRM module manages customer profiles, interactions, segmentation, credit management, and customer lifecycle tracking. Customers are used across Sales, Invoicing, Receivables, and eCommerce modules.

---

## 2. Functional Requirements

### FR-01: Customer Profile

| Field | Type | Constraints |
|---|---|---|
| name | String | Required, max 200 chars |
| companyName | String | Optional |
| email | String | Optional |
| phone | String | Required — at least one contact method |
| mobile | String | Optional |
| panNumber | String | Optional — validated if provided |
| vatNumber | String | Optional |
| billingAddress | Embedded | Street, city, province, country |
| shippingAddress | Embedded | Same structure as billing |
| customerGroup | Enum | "regular" | "wholesale" | "retail" | "vip" |
| creditLimit | Number | 0 = no credit |
| creditDays | Number | Payment terms in days |
| tags | Array<String> | Custom labels |
| notes | String | Free text |
| status | Enum | "active" | "inactive" | "blocked" |

### FR-02: Customer Segmentation
Customers can be segmented by:
- Group (regular, wholesale, retail, VIP)
- Tags (custom labels)
- Geography (province, city)
- Purchase behavior (frequency, average order value)
- Credit status

### FR-03: Customer Purchase History
- List of all sales invoices with date, amount, status
- Payment timeline
- Product purchase history
- Returns/credit notes

### FR-04: Credit Management
- Credit limit tracking and enforcement
- Outstanding balance display
- Aging analysis (0–30, 31–60, 61–90, 90+ days)
- Credit hold (auto-block sales when credit limit exceeded)
- Credit limit increase request workflow

### FR-05: Customer Interaction Log
- Call notes, emails, meetings
- Linked to customer timeline
- Type classification (inquiry, complaint, follow-up, support, other)

### FR-06: Duplicate Detection
- Auto-detect potential duplicates by phone, email, name similarity
- Merge workflow: primary record + merged record references

### FR-07: CSV Import/Export
- Import customers from CSV with field mapping
- Field validation on import
- Export filtered customer list to CSV
- Import error report generation

### FR-08: Customer Statement
- Generate statement for a date range
- Show opening balance, transactions, closing balance
- Download as PDF
- Email directly to customer

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | A customer cannot be deleted if they have linked sales invoices or outstanding balance. Soft delete (status = "inactive") only. |
| BR-02 | Credit limit check is performed at invoice creation. If exceeded, invoice save is blocked with error message. |
| BR-03 | PAN number must be unique across active customers in the workspace. |
| BR-04 | "Blocked" customers cannot be selected in new sales invoices. Existing invoices remain unchanged. |
| BR-05 | Customer lifetime value (LTV) is calculated as: sum of all paid invoice amounts - total returns. |
| BR-06 | Repeat customer detection: 2+ invoices in last 12 months = repeat badge on customer card. |

---

## 4. Data Model

### `customers` Collection (kind = "customer" in records collection)

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId (indexed) | |
| `kind` | String | "customer" |
| `name` | String | |
| `companyName` | String | |
| `email` | String (indexed) | |
| `phone` | String (indexed) | |
| `panNumber` | String (indexed) | |
| `creditLimit` | Number | Default 0 |
| `creditDays` | Number | Default 30 |
| `outstandingBalance` | Number | Computed/denormalized |
| `totalSales` | Number | Lifetime sales amount |
| `totalInvoices` | Number | Count of invoices |
| `lastPurchaseDate` | DateTime | |
| `ltv` | Number | Lifetime value |
| `tags` | Array<String> | |
| `status` | String | Default "active" |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

---

## 5. User Interface Requirements

### UI-01: Customer List
- Table: name, company, phone, email, outstanding, last purchase
- Search by name, phone, email, PAN
- Filters by group, status, tags
- Sort by any column
- Bulk actions: export, add tag, change group
- Quick action: "+ New Sale" button per row

### UI-02: Customer Detail Page
- **Summary Card:** Name, contact, group, LTV, outstanding, credit limit
- **Tabs:**
  - **Invoices** — List of sales invoices with status
  - **Payments** — Payment history
  - **Activity** — Interaction timeline
  - **Details** — Full profile edit
  - **Statements** — Generate and view statements

### UI-03: New/Edit Customer Form
- Layout: two-column form with sections
- Address fields with Nepal province dropdown
- Credit limit with warning if above default
- Tag multi-select (type to add new)

---

## 6. Permissions & Roles

| Action | Owner | Admin | Sales Role | Member |
|---|---|---|---|---|
| View customers | ✅ | ✅ | ✅ | ✅ |
| Create customer | ✅ | ✅ | ✅ | ❌ |
| Edit customer | ✅ | ✅ | ✅ (name/phone) | ❌ |
| Delete customer | ✅ | ✅ | ❌ | ❌ |
| Adjust credit limit | ✅ | ✅ | ❌ | ❌ |
| Block customer | ✅ | ✅ | ❌ | ❌ |
| Export customers | ✅ | ✅ | ✅ | ✅ |

---

## 7. Integrations

| Integration | Purpose |
|---|---|
| [Module 6 — Sales] | Customer linked to invoices |
| [Module 10 — Inventory] | Customer product history |
| [Module 18 — Accounting] | Receivables tracking |
| [Module 35 — Nepal Compliance] | PAN/VAT validation |

---

## 8. Error Handling

| Scenario | HTTP | Code |
|---|---|---|
| Duplicate PAN | 409 | CRM_001 |
| Credit limit exceeded | 400 | CRM_002 |
| Customer not found | 404 | CRM_003 |
| Cannot delete with invoices | 400 | CRM_004 |
| Invalid phone format | 400 | CRM_005 |

---

## 9. Performance Requirements

| Metric | Target |
|---|---|
| Customer list load (1,000 customers) | <1s |
| Customer search | <300ms |
| Import 5,000 customers | <30s |

---

## 10. Acceptance Criteria

| AC-ID | Criterion |
|---|---|
| AC-01 | Create customer with all fields; appears in list immediately |
| AC-02 | Search by phone/email returns customer within 300ms |
| AC-03 | Customer with PAN duplicate shows clear error |
| AC-04 | Invoice creation blocked if customer exceeds credit limit |
| AC-05 | Customer statement PDF generated and matches ledger |
| AC-06 | Import 1,000 customers from CSV with error report |

---

*End of Module 5 — CRM & Customer Management*
