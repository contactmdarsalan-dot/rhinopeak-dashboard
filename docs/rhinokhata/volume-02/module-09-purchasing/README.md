# Module 09: Purchasing & Procurement

> **Volume 2:** Complete SRS  
> **Module:** 09 of 35  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 10 (Inventory)

---

## 1. Description & Purpose

The Purchasing module manages the end-to-end procurement cycle: purchase requisitions → purchase orders → goods receipt → supplier invoicing → payment. It integrates with inventory for automated stock updates and with predictive procurement for intelligent reordering.

## 2. Functional Requirements

### 2.1 Purchase Requisitions

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PUR-001 | Create purchase requisition with requested items, quantities, required date | P1 |
| RK-REQ-PUR-002 | Requisition status: Draft, Submitted, Approved, Rejected, Converted | P1 |
| RK-REQ-PUR-003 | Convert requisition to purchase order | P1 |
| RK-REQ-PUR-004 | Auto-generate requisition from MRP/reorder point | P1 |

### 2.2 Purchase Orders

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PUR-010 | Create PO from requisition or directly | P0 |
| RK-REQ-PUR-011 | PO status: Draft, Sent, Partially Received, Received, Cancelled | P0 |
| RK-REQ-PUR-012 | Supplier selection from supplier list | P0 |
| RK-REQ-PUR-013 | Line items with product, quantity, unit cost, discount, tax | P0 |
| RK-REQ-PUR-014 | Expected delivery date tracking | P1 |
| RK-REQ-PUR-015 | Partial receipt tracking per line item | P1 |
| RK-REQ-PUR-016 | PO PDF/print | P1 |

### 2.3 Goods Receipt (GRN)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PUR-020 | GRN creation from purchase order | P0 |
| RK-REQ-PUR-021 | GRN number series (separate from PO) | P0 |
| RK-REQ-PUR-022 | Auto-increase inventory on GRN confirmation | P0 |
| RK-REQ-PUR-023 | Quality inspection flag on GRN (integrate with QMS) | P1 |
| RK-REQ-PUR-024 | Batch/lot number capture at receipt | P1 |

### 2.4 Supplier Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PUR-030 | Supplier profile with name, phone, email, address, PAN | P0 |
| RK-REQ-PUR-031 | Supplier payable balance tracking | P0 |
| RK-REQ-PUR-032 | Supplier payment history | P1 |
| RK-REQ-PUR-033 | Supplier performance metrics (on-time delivery, quality) | P2 |

### 2.5 Supplier Payments

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PUR-040 | Record payment to supplier | P0 |
| RK-REQ-PUR-041 | Payment reduces supplier payable balance | P0 |
| RK-REQ-PUR-042 | Payment methods: Cash, Bank Transfer, Cheque, eSewa, Khalti | P0 |
| RK-REQ-PUR-043 | TDS deduction on eligible payments (rent, contract) | P1 |

### 2.6 Predictive Procurement

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PUR-050 | ML-based procurement analysis for each product | P1 |
| RK-REQ-PUR-051 | Generates procurement proposals with quantity, supplier, suggested date | P1 |
| RK-REQ-PUR-052 | Proposal can be approved, rejected, or converted to PO | P1 |
| RK-REQ-PUR-053 | Model trained on historical purchase and sales data | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-PUR-001 | GRN confirmation increases inventory quantity for each received product |
| RK-BR-PUR-002 | Purchase cost is used for inventory valuation (FIFO/AVCO layer creation) |
| RK-BR-PUR-003 | Supplier payment creates journal entry (Dr. Accounts Payable, Cr. Cash/Bank) |
| RK-BR-PUR-004 | TDS deducted at source per configured rate and deposited to IRD |
| RK-BR-PUR-005 | Return to supplier creates inventory deduction and debit note |

## 4. Data Requirements

### Purchase Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| workspaceId | string |
| supplierId | string |
| billNo | string |
| date | datetime |
| dueDate | datetime |
| items | PurchaseLineItem[] |
| subtotal | decimal |
| discountTotal | decimal |
| taxTotal | decimal |
| amount | decimal |
| paid | decimal |
| balance | decimal |
| status | enum (Received, Pending, Returned) |

### Supplier Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| workspaceId | string |
| name | string |
| phone | string |
| email | string |
| address | string |
| pan | string |
| contactPerson | string |
| payableBalance | decimal |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Purchase List | /purchases |
| Purchase Detail | /purchases/:id |
| Purchase Orders | /purchases/orders |
| Purchase Requisitions | /purchases/requisitions |
| Suppliers | /suppliers |
| GRN | /purchases/grn |
| GDN | /purchases/gdn |
| Procurement (Predictive) | /procurement |
| Procure-to-Pay Pipeline | /procure-to-pay |

## 6. Reports

| Report | Description |
|--------|-------------|
| Purchase Summary | Spend by supplier, product, period |
| Supplier Aging | Payable balance by age bucket |
| Purchase Price Trend | Unit cost changes over time |
| Supplier Performance | On-time delivery %, quality score |
| Procurement Forecast | ML-generated purchase recommendations |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | GRN increases stock; returns decrease stock |
| Accounting | Journal entries for purchases, payables, payments |
| Manufacturing | MRP generates purchase requisitions |
| QMS | Quality inspection on GRN |
| Tax | TDS calculation on eligible supplier payments |
| Predictive Engine | ML procurement analysis and proposals |

---

## Related Documentation
- **API**: [Purchasing & Procurement APIs](../../volume-05/05-purchasing-inventory-apis.md)
- **Database**: [Schema Reference](../../volume-04/08-purchasing-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module Purchasing & Procurement](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Purchasing & Procurement APIs](../../volume-05/05-purchasing-inventory-apis.md)
- **Database**: [Schema Reference](../../volume-04/08-purchasing-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module Purchasing & Procurement](./README.md) (this document)

---

*End of Module 09: Purchasing & Procurement*
