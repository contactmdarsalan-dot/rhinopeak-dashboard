# Module 6: Sales & Invoicing

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M06 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 5 — CRM], [Module 10 — Inventory], [Module 18 — Accounting] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Sales module manages the complete order-to-cash lifecycle: quotes, sales orders, invoices, credit notes, debit notes, and payment collection. Supports both goods and services, with tax, discount, and multi-warehouse allocation.

---

## 2. Functional Requirements

### FR-01: Sales Invoice Creation
| Field | Type | Constraints |
|---|---|---|
| customerId | ObjectId | Required, must be active |
| invoiceDate | Date | Default: today |
| dueDate | Date | Default: invoiceDate + creditDays |
| invoiceNumber | String | Auto-generated, unique per fiscal year |
| reference | String | Optional customer PO reference |
| lineItems | Array | See below |
| subtotal | Number | Sum of line items (before discount/tax) |
| discountType | Enum | "percentage" | "fixed" |
| discountValue | Number | |
| discountAmount | Number | Computed |
| taxableAmount | Number | |
| vatRate | Number | Default from settings |
| vatAmount | Number | Computed |
| total | Number | Computed |
| paidAmount | Number | Partial payment tracking |
| balanceDue | Number | total - paidAmount |
| status | Enum | "draft" | "confirmed" | "paid" | "overdue" | "cancelled" |
| notes | String | Internal notes |
| termsAndConditions | String | Configurable template |

### FR-02: Line Items

| Field | Type | Constraints |
|---|---|---|
| productId | ObjectId | Optional (if selling a product) |
| description | String | Required |
| quantity | Number | >0 |
| unit | String | pcs, kg, meter, hour, etc. |
| rate | Number | Per-unit price |
| amount | Number | quantity × rate |
| discountPercent | Number | Per-line discount |
| taxRate | Number | Override default VAT rate |
| taxAmount | Number | Computed |
| warehouseId | ObjectId | For inventory deduction |
| total | Number | amount - discount + tax |

### FR-03: Invoice Status Lifecycle

```
Draft → Confirmed → Paid (full payment)
                  → Overdue (past due date, partial/no payment)
                  → Cancelled (from Draft or Confirmed)

Payment updates:
  Confirmed + Partial Payment → Partially Paid
  Partially Paid + Full Payment → Paid
  Overdue + Payment → Partially Paid / Paid
```

### FR-04: Credit Notes
- Create credit note referencing an invoice
- Full or partial credit
- Affects accounting (decreases receivables)
- Inventory return (if goods)

### FR-05: Debit Notes
- Create debit note for additional charges after invoice
- Increases receivable amount

### FR-06: Invoice Templates
- Configurable templates (modern, classic, minimal)
- Company logo and details from settings
- IRD-compliant format option

### FR-07: Payment Recording
- Record payment against invoice
- Payment methods: cash, bank transfer, cheque, credit card, eSewa, Khalti
- Multiple partial payments allowed
- Payment automatically updates invoice status and accounting

### FR-08: Quotations
- Convert quote → invoice with one click
- Quote expiry date
- Quote PDF download

### FR-09: Recurring Invoices
- Daily, weekly, monthly, yearly frequency
- Auto-generate on schedule
- Email to customer automatically

### FR-10: Duplicate Warning
- Warn if creating invoice with same customer + amount + date as existing invoice

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Invoice number format: `<prefix>-<fiscal year>-<6-digit sequence>`. Resets each fiscal year. |
| BR-02 | Confirmed invoice deducts inventory (if products with warehouse). Cancelling confirmed invoice restores inventory. |
| BR-03 | Credit limit check: invoice total + outstanding balance must not exceed customer credit limit. |
| BR-04 | Overdue detection: daily job marks invoices as "overdue" where dueDate < today and balanceDue > 0. |
| BR-05 | VAT is calculated at line level, summed for total VAT. Rounding applied at invoice level. |
| BR-06 | Invoice in "paid" status cannot be edited. Create credit note for corrections. |
| BR-07 | Payment allocation: payments auto-allocate to oldest outstanding invoices first (FIFO payment allocation). |

---

## 4. Data Model

### `sales` Collection (kind = "sale")

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId | |
| `kind` | String | "sale" |
| `customerId` | ObjectId | |
| `invoiceNumber` | String (indexed) | |
| `invoiceDate` | DateTime | |
| `dueDate` | DateTime | |
| `status` | String | |
| `lineItems` | Array | Product/service lines |
| `subtotal` | Number | |
| `discountPercent` | Number | |
| `discountAmount` | Number | |
| `taxableAmount` | Number | |
| `vatRate` | Number | |
| `vatAmount` | Number | |
| `total` | Number | |
| `paidAmount` | Number | |
| `balanceDue` | Number | |
| `paymentStatus` | String | "unpaid" | "partial" | "paid" |
| `notes` | String | |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

### Indexes
- `(workspaceId, invoiceNumber)` — unique
- `(workspaceId, customerId, invoiceDate)` — for customer timeline
- `(workspaceId, status, dueDate)` — for overdue processing

---

## 5. User Interface Requirements

### UI-01: Sales List
- Table: invoice#, date, customer, total, status, balance due
- Filters by status, date range, customer
- Quick status badge (color-coded)
- "Create Invoice" button
- Bulk actions: export, print, status change

### UI-02: Invoice Creation/Edit Page
- Customer search with auto-complete
- Line items table (add/remove rows, inline editing)
- Product search with stock display
- Discount and tax fields
- Real-time total calculation
- Save as draft / confirm buttons

### UI-03: Invoice Detail Page
- PDF preview/download
- Payment timeline
- Status change actions (confirm, cancel, record payment)
- Link to customer profile
- Related credit/debit notes

### UI-04: Payment Recording Modal
- Amount, date, payment method, reference
- Bank account selection (for bank transfers)
- Cheque number and date (for cheque payments)

---

## 6. Permissions & Roles

| Action | Owner | Admin | Sales Role | Member |
|---|---|---|---|---|
| View invoices | ✅ | ✅ | ✅ | ✅ |
| Create invoice | ✅ | ✅ | ✅ | ❌ |
| Edit draft invoice | ✅ | ✅ | ✅ | ❌ |
| Confirm invoice | ✅ | ✅ | ✅ (limit: NPR 50K) | ❌ |
| Cancel invoice | ✅ | ✅ | ❌ | ❌ |
| Record payment | ✅ | ✅ | ❌ | ❌ |
| Create credit note | ✅ | ✅ | ❌ | ❌ |

---

## 7. Integrations

| Integration | Purpose |
|---|---|
| [Module 5 — CRM] | Customer data, credit check |
| [Module 10 — Inventory] | Stock deduction on confirm |
| [Module 18 — Accounting] | Journal entries for invoice, payment, credit note |
| [Module 35 — Nepal Compliance] | VAT, TDS, IRD e-Invoicing |

---

## 8. Error Handling

| Scenario | HTTP | Code |
|---|---|---|
| Customer credit limit exceeded | 400 | SALES_001 |
| Product out of stock | 400 | SALES_002 |
| Invoice not found | 404 | SALES_003 |
| Cannot edit paid invoice | 400 | SALES_004 |
| Duplicate invoice detected | 409 | SALES_005 |

---

## 9. Performance Requirements

| Metric | Target |
|---|---|
| Invoice list (1,000 invoices) | <1.5s |
| Invoice creation | <1s |
| PDF generation (P95) | <3s |
| Recurring invoice batch (100) | <30s |

---

*End of Module 6 — Sales & Invoicing*
