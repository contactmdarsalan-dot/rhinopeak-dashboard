# Module 7: Point of Sale (POS)

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M07 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | [Module 6 — Sales], [Module 10 — Inventory] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The POS module provides a web-based point of sale interface optimized for retail counters. Supports offline mode, barcode scanning, multiple payment methods, and receipt printing.

---

## 2. Functional Requirements

### FR-01: POS Terminal
- Product search (name, barcode, SKU)
- Cart with line items, quantity adjustment
- Customer selection (walk-in or registered)
- Subtotal, discount, tax, total display
- Payment method selection
- Receipt generation

### FR-02: Barcode Scanning
- Scan barcode to add product to cart
- Support for multiple barcode formats
- Quantity input after scan

### FR-03: Multiple Payment Methods
- Split payment (e.g., NPR 500 cash + NPR 1,000 card)
- Payment methods: cash, card, eSewa, Khalti, credit

### FR-04: Offline Mode
- Cache product catalog locally
- Queue transactions offline
- Sync when online
- Conflict resolution on sync

### FR-05: Receipt Printing
- Thermal printer support (ESC/POS)
- USB and Bluetooth printer connectivity
- Configurable receipt template
- Reprint last receipt

### FR-06: Order Hold
- Hold an active cart and start a new order
- Resume held orders

### FR-07: Quick Keys
- Configurable product quick-key grid for fast-moving items
- Category tabs for product browsing

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | POS invoice uses a separate numbering prefix (POS-) from regular sales invoices. |
| BR-02 | Offline transactions are queued with a UUID; backend checks for duplicates on sync. |
| BR-03 | Walk-in customer is auto-created if "Customer" field is left blank. |
| BR-04 | POS discounts cannot exceed a configurable percentage (default 10%) without manager approval. |
| BR-05 | Inventory deduction happens at the time of transaction sync (online mode: immediately). |

---

## 4. Data Model

Uses the `sales` collection (kind = "sale") with additional POS-specific fields:

| Field | Type | Description |
|---|---|---|
| `posTerminalId` | String | Which POS device |
| `posTransactionId` | String | UUID for offline sync |
| `offlineSync` | Boolean | True if synced from offline |

---

## 5. User Interface Requirements

### UI-01: POS Main Screen

```
┌──────────────────────┬────────────────────────────┐
│     PRODUCT PANEL     │         CART               │
│                      │                            │
│  [Search Bar]        │  Item 1    x2   NPR 1,000  │
│                      │  Item 2    x1   NPR   500  │
│  Category Tabs       │  Item 3    x3   NPR 1,500  │
│  ┌───┬───┬───┐      │  ───────────────────────── │
│  │ A │ B │ C │      │  Subtotal:       NPR 3,000 │
│  ├───┼───┼───┤      │  Discount:        NPR  -150 │
│  │ D │ E │ F │      │  VAT (13%):      NPR   390 │
│  └───┴───┴───┘      │  Total:          NPR 3,240 │
│                      │                            │
│  Product Grid        │  [Hold] [Pay] [Cancel]    │
│  (Quick Keys)        │                            │
└──────────────────────┴────────────────────────────┘
```

---

## 6. Permissions

| Action | Owner | Admin | Cashier |
|---|---|---|---|
| Create POS transaction | ✅ | ✅ | ✅ |
| Apply discount (>10%) | ✅ | ✅ | ❌ |
| Void transaction | ✅ | ✅ | ❌ |
| View POS summary | ✅ | ✅ | ✅ |
| Access offline mode | ✅ | ✅ | ✅ |

---

*End of Module 7 — Point of Sale*
