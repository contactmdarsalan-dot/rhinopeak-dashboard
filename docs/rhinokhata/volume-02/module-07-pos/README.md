# Module 07: Point of Sale (POS)

> **Volume 2:** Complete SRS  
> **Module:** 7 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 06 (Sales), Module 10 (Inventory)

---

## 1. Description & Purpose

The POS module provides a fast, offline-capable point-of-sale interface for retail transactions. It supports barcode scanning, multiple payment methods, touch-screen operation, receipt printing, cash management, and real-time inventory deduction.

## 2. Functional Requirements

### 2.1 POS Session Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-POS-001 | POS session open/close per register | P0 |
| RK-REQ-POS-002 | Session opening cash count | P0 |
| RK-REQ-POS-003 | Session closing with cash reconciliation | P0 |
| RK-REQ-POS-004 | Multiple POS registers per outlet | P1 |
| RK-REQ-POS-005 | Operator login per session | P0 |

### 2.2 Transaction Processing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-POS-010 | Barcode scan → product lookup and add to cart | P0 |
| RK-REQ-POS-011 | Manual product search by name/SKU | P0 |
| RK-REQ-POS-012 | Quantity modification (increase, decrease, remove) | P0 |
| RK-REQ-POS-013 | Unit price override with reason | P1 |
| RK-REQ-POS-014 | Discount: line-item or cart-level (percentage or flat) | P0 |
| RK-REQ-POS-015 | Tax calculation inclusive/exclusive | P0 |
| RK-REQ-POS-016 | Multi-payment split across methods | P1 |

### 2.3 Payment Methods

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-POS-020 | Cash payment with change calculation | P0 |
| RK-REQ-POS-021 | Card payment (terminal integration) | P0 |
| RK-REQ-POS-022 | QR payment (ESewa, Khalti, ConnectIPS, QR code generation) | P1 |
| RK-REQ-POS-023 | Credit sale (charge to customer account) | P1 |
| RK-REQ-POS-024 | Mobile wallet integration | P2 |

### 2.4 Receipt & Invoice

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-POS-030 | Thermal receipt printing after sale | P0 |
| RK-REQ-POS-031 | Invoice generation (VAT-compliant) | P0 |
| RK-REQ-POS-032 | Receipt reprint from session history | P1 |
| RK-REQ-POS-033 | Email/SMS receipt delivery | P1 |

### 2.5 Offline Mode

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-POS-040 | Full transaction processing offline | P0 |
| RK-REQ-POS-041 | Local queue of transactions when offline | P0 |
| RK-REQ-POS-042 | Auto-sync on reconnection | P0 |
| RK-REQ-POS-043 | Conflict resolution on sync | P1 |

### 2.6 Cash Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-POS-050 | Cash in/Cash out (petty cash, drawer removal) | P1 |
| RK-REQ-POS-051 | Cash count report per session | P0 |
| RK-REQ-POS-052 | Expected vs actual cash calculation | P0 |

### 2.7 Customer Display

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-POS-060 | Customer-facing display showing items, prices, total | P2 |
| RK-REQ-POS-061 | Loyalty points earned on transaction | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-POS-001 | Product price taken from current active price list |
| RK-BR-POS-002 | Inventory deducted in real-time on order confirmation |
| RK-BR-POS-003 | Offline transactions synced in creation order |
| RK-BR-POS-004 | Cash reconciliation must match to close session |
| RK-BR-POS-005 | Only one active session per register |
| RK-BR-POS-006 | Discount cannot exceed max discount % per user role |
| RK-BR-POS-007 | Voided line items logged in audit trail |

## 4. Data Requirements

### POS Session

| Field | Type |
|-------|------|
| id | string |
| registerNo | string |
| operatorId | string |
| outletId | string |
| openedAt | datetime |
| closedAt | datetime (null if open) |
| openingCash | decimal |
| closingCash | decimal (null) |
| status | enum (Open, Closed, Paused) |

### POS Order

| Field | Type |
|-------|------|
| id | string |
| sessionId | string |
| customerId | string (optional) |
| items | POSLineItem[] |
| payments | PaymentSplit[] |
| subtotal | decimal |
| discountTotal | decimal |
| taxTotal | decimal |
| total | decimal |
| createdAt | datetime |
| synced | boolean |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| POS Terminal | /pos/:registerId |
| Session List | /pos/sessions |
| Session Detail | /pos/sessions/:id |
| Register Management | /pos/registers |
| POS Settings | /pos/settings |
| Cash Management | /pos/cash |

### POS Terminal UI

```
┌──────────────────────────────────────────────────────────────┐
│ Register #1   │   Operator: Ram   │   Session: ACTIVE        │
├────────────────────────────────┬─────────────────────────────┤
│                                │  [Search/Barcode]           │
│  CART                          │  [1] [2] [3]  [Qty +]      │
│  ──────────────────            │  [4] [5] [6]  [Qty -]      │
│  Chair x2     ₹4,000           │  [7] [8] [9]  [Disc]       │
│  Table x1     ₹8,000           │  [0] [ . ] [CLR]           │
│  Paint x3     ₹1,500           │                             │
│  ──────────────────            │  QUICK PRODUCTS             │
│  Subtotal     ₹13,500          │  [Chair] [Table] [Desk]     │
│  Discount     -₹500            │  [Paint] [Nail] [Brush]     │
│  Tax (13%)    ₹1,690           │  [Hammer] [Saw] [Glue]     │
│  TOTAL        ₹14,690          │                             │
│                                │                             │
│  [CASH] [CARD] [QR] [CREDIT]  │                             │
└────────────────────────────────┴─────────────────────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| X-Report | Mid-day sales summary per register |
| Z-Report | End-of-day closing report per register |
| Cash Summary | All cash movements per session |
| Product Sales | Quantity sold per product per register |
| Payment Summary | Payment method totals per period |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Sales | POS order syncs as sales invoice |
| Inventory | Real-time stock deduction |
| CRM | Loyalty points and customer tracking |
| Accounting | Auto-journal from POS sales |
| Banking | Payment settlement from card/QR |
| Barcode | Product lookup via barcode scan |

---

## Related Documentation
- **API**: [Point of Sale APIs](../../volume-05/13-pos-ecommerce-apis.md)
- **Database**: [Schema Reference](../../volume-04/07-pos-collections.md)
- **UI**: [Screen Designs](../../volume-06/06-pos-interface-designs.md)
- **SRS**: [Module Point of Sale](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Point of Sale APIs](../../volume-05/13-pos-ecommerce-apis.md)
- **Database**: [Schema Reference](../../volume-04/07-pos-collections.md)
- **UI**: [Screen Designs](../../volume-06/06-pos-interface-designs.md)
- **SRS**: [Module Point of Sale](./README.md) (this document)

---

*End of Module 07: Point of Sale*
