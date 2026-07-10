# Module 10: Inventory Management

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M10 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 11 — WMS], [Module 18 — Accounting] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Inventory module manages product catalog, stock levels, inventory movements, valuation, batch tracking, and stock adjustments. It is the central product register for the entire platform.

---

## 2. Functional Requirements

### FR-01: Product Master
| Field | Type | Constraints |
|---|---|---|
| name | String | Required |
| sku | String | Unique per workspace |
| barcode | String | Optional, unique |
| categoryId | ObjectId | Product category |
| unit | String | pcs, kg, meter, liter, box, hour |
| sellingPrice | Number | Default selling price |
| purchasePrice | Number | Cost price |
| wholesalePrice | Number | Optional |
| openingStock | Number | Initial stock (on creation) |
| currentStock | Number | Computed from movements |
| minStockLevel | Number | Low-stock threshold |
| maxStockLevel | Number | Overstock threshold |
| reorderPoint | Number | When to reorder |
| taxRate | Number | VAT rate override |
| hsnCode | String | Nepal HSN/SAC code |
| isActive | Boolean | |
| hasBatch | Boolean | Batch/expiry tracked |
| hasSerial | Boolean | Serial number tracked |
| productType | Enum | "goods" | "service" | "digital" |

### FR-02: Stock Movements
Every stock change creates a movement record:

| Field | Type |
|---|---|
| productId | ObjectId |
| warehouseId | ObjectId |
| quantity | Number (positive = in, negative = out) |
| type | Enum: "purchase_receipt" | "sale" | "adjustment" | "transfer" | "return" | "production_in" | "production_out" |
| referenceId | ObjectId | Link to source document |
| referenceType | String | Source document type |
| batchNumber | String | Optional |
| unitCost | Number | Cost at time of movement |
| notes | String | |

### FR-03: Stock Valuation
- Methods: FIFO (default), Weighted Average
- Cost layers maintained in `cost_layers` collection
- Valuation visible on product detail
- Real-time gross profit calculation on sales

### FR-04: Batch & Expiry Tracking
- Products with `hasBatch: true`
- Batch number, manufacture date, expiry date per batch
- Expiry alerts (30 days before expiry)
- Batch-wise stock and movement tracking

### FR-05: Low Stock Alerts
- Automatic notification when stock < minStockLevel
- Dashboard widget for low stock items
- Email/notification alert to procurement team

### FR-06: Stock Adjustments
- Manual adjustment (increase/decrease)
- Reason categories: damaged, lost, found, counting error, other
- Approval required for adjustments above threshold

### FR-07: Stock Transfers
- Transfer between warehouses
- In-transit status for goods in transit
- Auto-approve for same-entity transfers

### FR-08: Inventory Reports
- Stock valuation report
- Movement summary (period)
- Stock aging report
- Low stock / out of stock report
- Inventory turnover ratio

### FR-09: Categories & Branding
- Hierarchical categories (parent/child, unlimited depth)
- Brand management
- Product tags

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Current stock is computed as: sum of all movements. Never stored as a counter (source of truth = movements). |
| BR-02 | A product cannot be deleted if it has stock or movement history. Set `isActive: false` instead. |
| BR-03 | Negative stock is prevented (stock cannot go below 0). |
| BR-04 | Batch number uniqueness enforced within a product. |
| BR-05 | Cost layer is created on every purchase receipt; consumed (FIFO) on every sale. |
| BR-06 | SKU once used cannot be reused even if product is deleted/inactive. |

---

## 4. Data Model

### `inventory` Collection (kind = "inventory_item")

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String (indexed) |
| `sku` | String (indexed, unique per workspace) |
| `barcode` | String (indexed, unique) |
| `categoryId` | ObjectId |
| `unit` | String |
| `sellingPrice` | Number |
| `purchasePrice` | Number |
| `currentStock` | Number |
| `minStockLevel` | Number |
| `reorderPoint` | Number |
| `taxRate` | Number |
| `valuationMethod` | "fifo" | "weighted_average" |
| `hasBatch` | Boolean |
| `hasSerial` | Boolean |
| `isActive` | Boolean |
| `hsnCode` | String |

### `inventory_movements` Collection

| Field | Type | Index |
|---|---|---|
| `workspaceId` | ObjectId | + productId + createdAt |
| `productId` | ObjectId | + createdAt |
| `warehouseId` | ObjectId | |
| `quantity` | Number | |
| `type` | String | |
| `referenceId` | ObjectId | |
| `batchNumber` | String | |
| `unitCost` | Number | |
| `createdAt` | DateTime | |

### `inventory_categories` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `parentId` | ObjectId (null = root) |
| `description` | String |

---

## 5. User Interface Requirements

### UI-01: Product List
- Table: name, SKU, category, selling price, current stock, stock status
- Search by name, SKU, barcode
- Filters by category, stock status (in stock, low, out)
- Color-coded stock status (green ≥ reorder, yellow ≥ min, red < min)
- Bulk actions: export, price update, category change, activate/deactivate

### UI-02: Product Detail Page
- **Info Tab:** All fields, edit form
- **Stock Tab:** Current stock by warehouse, movement history
- **Batches Tab:** Batch list with quantities and expiry dates
- **Sales Tab:** Sales history for this product
- **Purchases Tab:** Purchase history

### UI-03: Stock Adjustment Form
- Product selector, warehouse, quantity (+/-)
- Reason dropdown
- Notes field
- Approval step for >NPR 10,000 adjustments

### UI-04: Stock Transfer Form
- Source warehouse, destination warehouse
- Product + quantity lines
- Transfer date
- In-transit tracking

---

## 6. Permissions

| Action | Owner | Admin | Warehouse | Member |
|---|---|---|---|---|
| View products | ✅ | ✅ | ✅ | ✅ |
| Create product | ✅ | ✅ | ✅ | ❌ |
| Edit product | ✅ | ✅ | ✅ | ❌ |
| Adjust stock | ✅ | ✅ | ✅ (with approval) | ❌ |
| Transfer stock | ✅ | ✅ | ✅ | ❌ |
| View cost price | ✅ | ✅ | ❌ | ❌ |

---

## 7. Integrations

| Integration | Purpose |
|---|---|
| [Module 6 — Sales] | Stock deduction on invoice confirm |
| [Module 9 — Purchasing] | Stock addition on GRN |
| [Module 11 — WMS] | Warehouse-bin level stock |
| [Module 13 — BOM] | Component consumption tracking |
| [Module 15 — Costing] | Cost layer management |
| [Module 18 — Accounting] | Inventory valuation |

---

## 8. Error Handling

| Scenario | HTTP | Code |
|---|---|---|
| SKU already exists | 409 | INV_001 |
| Product not found | 404 | INV_002 |
| Insufficient stock | 400 | INV_003 |
| Cannot delete with movements | 400 | INV_004 |
| Batch not found | 404 | INV_005 |

---

## 9. Performance Requirements

| Metric | Target |
|---|---|
| Product list (10,000 products) | <2s |
| Product search (autocomplete) | <200ms |
| Stock movement query (10K records) | <500ms |
| Stock valuation report | <5s |

---

*End of Module 10 — Inventory Management*
