# Module 9: Purchasing & Procurement

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M09 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 10 — Inventory], [Module 18 — Accounting] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Purchasing module manages the complete procure-to-pay lifecycle: purchase requisitions, purchase orders (PO), goods receipt (GRN), supplier bills, and payment processing.

---

## 2. Functional Requirements

### FR-01: Supplier Management
| Field | Type |
|---|---|
| name | String |
| companyName | String |
| email | String |
| phone | String |
| panNumber | String |
| address | Embedded |
| paymentTerms | String (Net 15, Net 30, etc.) |
| creditLimit | Number |
| tags | Array<String> |

### FR-02: Purchase Order Creation
| Field | Type |
|---|---|
| supplierId | ObjectId |
| poNumber | String (auto-generated) |
| poDate | Date |
| expectedDeliveryDate | Date |
| lineItems | Array (product, qty, rate, amount) |
| subtotal | Number |
| discount | Number |
| tax | Number |
| total | Number |
| status | Enum: "draft" | "sent" | "partially_received" | "received" | "cancelled" |

### FR-03: Goods Receipt Note (GRN)
- Reference PO for automatic line item population
- Receive quantity, reject quantity
- Quality check pass/fail per line
- Warehouse assignment
- GRN number auto-generated

### FR-04: Supplier Bill
- Create bill from PO (matching received quantities)
- Bill number (supplier's invoice reference)
- Due date from payment terms
- TDS applicability (if above threshold)
- Status: "unpaid" | "paid" | "overdue"

### FR-05: Purchase Requisition
- Internal request for purchase
- Approval workflow trigger
- Converted to PO after approval

### FR-06: Supplier Returns
- Return defective/incorrect goods
- Debit note generation
- Inventory reduction (return-out)

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | PO number format: PO-<fiscal year>-<6-digit seq>. |
| BR-02 | GRN cannot exceed PO ordered quantity. Partial receipts are allowed. |
| BR-03 | Supplier bill amount must match GRN total (configurable tolerance: ±1%). |
| BR-04 | 3-way matching: PO ⇄ GRN ⇄ Supplier Bill must reconcile before payment. |
| BR-05 | TDS is applied to supplier payments above configurable threshold (e.g., NPR 50,000). |

---

## 4. Data Model

### `suppliers` Collection (kind = "supplier")

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `companyName` | String |
| `email` | String |
| `phone` | String |
| `panNumber` | String |
| `outstandingBalance` | Number |
| `status` | "active" | "inactive" |

### `purchases` Collection (kind = "purchase")

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `supplierId` | ObjectId |
| `poNumber` | String (indexed) |
| `status` | String |
| `lineItems` | Array |
| `total` | Number |
| `paidAmount` | Number |

### `grns` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `poId` | ObjectId |
| `grnNumber` | String |
| `warehouseId` | ObjectId |
| `items` | Array (product, qty, accepted, rejected) |

---

## 5. User Interface Requirements

### UI-01: Supplier List
- Table: name, phone, PAN, outstanding
- Search, filter, sort
- Quick action: "+ New PO"

### UI-02: Purchase Order Form
- Supplier selector
- Line items with product search
- Expected delivery date picker
- Save as draft / send to supplier

### UI-03: GRN Screen
- Load PO by number
- Receive quantities with barcode scan
- Mark damaged/rejected items
- Assign to warehouse

### UI-04: AP Aging
- Supplier-wise aging of unpaid bills
- 0–30, 31–60, 61–90, 90+ days buckets

---

## 6. Permissions

| Action | Owner | Admin | Purchaser |
|---|---|---|---|
| View suppliers | ✅ | ✅ | ✅ |
| Create PO | ✅ | ✅ | ✅ |
| Approve PO | ✅ | ✅ | ❌ |
| Receive GRN | ✅ | ✅ | ✅ |
| Pay supplier bill | ✅ | ✅ | ❌ |

---

*End of Module 9 — Purchasing & Procurement*
