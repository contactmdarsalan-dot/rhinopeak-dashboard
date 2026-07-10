# Module 06: Sales & Quotations

> **Volume 2:** Complete SRS  
> **Module:** 06 of 35  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 05 (CRM), Module 10 (Inventory)

---

## 1. Description & Purpose

The Sales module manages the complete order-to-cash cycle: quotations → sales orders → invoices → delivery notes → payment. It supports credit sales, returns, multi-currency, and tax-compliant invoicing for Nepal.

## 2. Functional Requirements

### 2.1 Quotations

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SALES-001 | Create quotation with customer, line items, discounts, taxes | P0 |
| RK-REQ-SALES-002 | Quotation number auto-generated from series | P0 |
| RK-REQ-SALES-003 | Quotation status: Draft, Sent, Accepted, Rejected, Expired | P0 |
| RK-REQ-SALES-004 | Convert quotation to sales order (single click) | P0 |
| RK-REQ-SALES-005 | Quotation PDF generated from template | P0 |
| RK-REQ-SALES-006 | Quotation expiry date (default 7 days) | P1 |
| RK-REQ-SALES-007 | Email/Send WhatsApp quotation to customer | P1 |

### 2.2 Sales Orders

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SALES-010 | Sales order from quotation or direct creation | P0 |
| RK-REQ-SALES-011 | Sales order status: Draft, Confirmed, Invoiced, Delivered, Cancelled | P0 |
| RK-REQ-SALES-012 | Line items: product, quantity, unit price, discount %, tax rate | P0 |
| RK-REQ-SALES-013 | Auto-inventory deduction on confirmation | P0 |
| RK-REQ-SALES-014 | Partial delivery support (split shipments) | P1 |
| RK-REQ-SALES-015 | Backorder creation when insufficient stock | P1 |

### 2.3 Invoicing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SALES-020 | Invoice generation from sales order | P0 |
| RK-REQ-SALES-021 | Invoice types: Tax Invoice, Credit Note, Debit Note, Proforma, Quotation, Sales Order, Receipt | P0 |
| RK-REQ-SALES-022 | Invoice number series with configurable format | P0 |
| RK-REQ-SALES-023 | Buyer PAN/VAT on invoice for tax compliance | P0 |
| RK-REQ-SALES-024 | 7 invoice templates: A4, Thermal, Mini, POS, Proforma, Quotation, Sales Order | P0 |
| RK-REQ-SALES-025 | Invoice PDF generation | P0 |
| RK-REQ-SALES-026 | E-invoice generation for IRD Nepal compliance | P1 |

### 2.4 Credit/Debit Notes

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SALES-030 | Credit note reverses invoice, returns inventory | P0 |
| RK-REQ-SALES-031 | Debit note for additional charges on existing invoice | P1 |
| RK-REQ-SALES-032 | Credit note linked to original invoice for audit trail | P0 |
| RK-REQ-SALES-033 | Partial credit note (return selected items only) | P1 |

### 2.5 Payment & Settlement

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SALES-040 | Payment methods: Cash, Card, eSewa, Khalti, FonePay, Bank Transfer, Credit | P0 |
| RK-REQ-SALES-041 | Credit sale creates credit ledger entry | P0 |
| RK-REQ-SALES-042 | VAT calculation: 13% of taxable amount | P0 |
| RK-REQ-SALES-043 | Discount before or after tax (configurable) | P1 |
| RK-REQ-SALES-044 | Multi-currency invoice display (NPR primary + foreign currency equivalent) | P1 |

### 2.6 Delivery Notes

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SALES-050 | Delivery note generation from sales order | P1 |
| RK-REQ-SALES-051 | Delivery note number series (separate from invoice) | P1 |
| RK-REQ-SALES-052 | Partial delivery tracking per line item | P1 |
| RK-REQ-SALES-053 | Delivery note PDF with signature field | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-SALES-001 | Inventory deduction occurs on invoice confirmation, not order creation |
| RK-BR-SALES-002 | Credit sale requires customer with credit limit >= sale total |
| RK-BR-SALES-003 | VAT = (sum of line totals - discounts) × 0.13 |
| RK-BR-SALES-004 | Credit note reverses original journal entries and restores inventory |
| RK-BR-SALES-005 | Sales below cost trigger warning (configurable threshold) |
| RK-BR-SALES-006 | Free plan limited to 100 sales entries/month |
| RK-BR-SALES-007 | Soft delete preserves audit trail; records not physically deleted |

## 4. Data Requirements

### Sale Entity

| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK |
| workspaceId | string | FK |
| customerId | string | FK to customer |
| invoiceNo | string | Auto from series |
| invoiceType | enum | tax_invoice, credit_note, debit_note, etc. |
| items | SaleLineItem[] | Embedded array |
| subtotal | decimal | Sum of line totals before tax/discount |
| discountTotal | decimal | Sum of all discounts |
| taxTotal | decimal | Calculated |
| grandTotal | decimal | subtotal - discount + tax |
| paymentMethod | enum | |
| status | enum | Completed, Pending, Refunded |
| buyerPan | string | |
| creditDueDate | datetime | For credit sales |
| auditTrail | AuditEntry[] | Timestamped state changes |
| createdAt | datetime | Auto |

### SaleLineItem Entity

| Field | Type |
|-------|------|
| productId | string |
| productName | string (denormalized) |
| sku | string |
| quantity | decimal |
| unitPrice | decimal |
| discount | decimal |
| tax | decimal |
| costPrice | decimal (for margin calc) |
| lineTotal | decimal |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Sales List | /sales |
| Add Sale (Form) | /sales/new |
| Sale Detail | /sales/:id |
| Invoicing | /invoicing |
| Credit Notes | /credit-notes |
| Debit Notes | /debit-notes |
| Delivery Notes | /delivery-notes |
| Order-to-Cash Pipeline | /order-to-cash |
| Invoice Templates | /invoice-templates |
| Quick Add (POS-style) | /quick-add |

### Add Sale UI Flow

```
Step 1: Select Customer ───────────► Step 2: Add Items ────────► Step 3: Payment
┌─────────────────────┐            ┌─────────────────────┐     ┌─────────────────┐
│ 🔍 Search customer  │            │ Add Product: [___]   │     │ Total: ₹5,650   │
│ or create new       │            │ Qty: [5] Price:100  │     │ Method: [Cash ▼]│
│                     │            │ Discount: [10%]     │     │ Amount: [5,650] │
│ Current: Hari Sharma│            │ ──────────────────  │     │ Change: ₹0      │
│ Balance: ₹12,000    │            │ Item 1: ₹4,500      │     │                 │
│ Credit Limit: ₹50K  │            │ Item 2: ₹1,150      │     │ [Confirm Sale]  │
└─────────────────────┘            └─────────────────────┘     └─────────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Sales Summary | Daily/monthly/yearly revenue, count, AOV |
| Top Products | Revenue, quantity, margin ranking |
| Customer Sales | Revenue per customer, ranking |
| Payment Method Mix | Revenue by payment type |
| Tax Summary | Output VAT, input VAT, net payable |
| Credit Aging | Outstanding credit by age bucket |
| Sales Trend | Hourly/daily/monthly revenue trends with comparison |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | Auto-deduction on invoice confirmation, return on credit note |
| Accounting | Journal entries for revenue, COGS, VAT, AR |
| CRM | Customer balance update, credit ledger |
| Reminders | Due payment reminders for credit sales |
| Documents | Invoice PDF generation, attachment |
| Tax | VAT calculation, TDS applicability |
| e-Invoice | IRD real-time invoice submission |

---

## Related Documentation
- **API**: [Sales & Quotations APIs](../../volume-05/04-crm-sales-apis.md)
- **Database**: [Schema Reference](../../volume-04/06-sales-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module Sales & Quotations](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Sales & Quotations APIs](../../volume-05/04-crm-sales-apis.md)
- **Database**: [Schema Reference](../../volume-04/06-sales-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module Sales & Quotations](./README.md) (this document)

---

*End of Module 06: Sales & Quotations*
