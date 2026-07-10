# Module 10: Inventory Management

> **Volume 2:** Complete SRS  
> **Module:** 10 of 35  
> **Est. Pages:** 45  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 02 (Multi-tenancy)

---

## 1. Description & Purpose

The Inventory module manages product catalog, stock levels, movements, valuations, batch/lot tracking, reorder management, and warehouse operations. It is the central data source for all modules that deal with physical goods (Sales, Purchasing, Manufacturing).

## 2. Functional Requirements

### 2.1 Product Catalog

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-INV-001 | Product with name, SKU, barcode, category, brand, unit | P0 |
| RK-REQ-INV-002 | Product types: goods (stockable), service (non-stockable), consumable | P0 |
| RK-REQ-INV-003 | Product category hierarchy (parent-child) | P0 |
| RK-REQ-INV-004 | Base selling price and cost price per product | P0 |
| RK-REQ-INV-005 | Tax rate per product (13% VAT, 0% exempt, etc.) | P0 |
| RK-REQ-INV-006 | Reorder level and reorder quantity per product | P1 |
| RK-REQ-INV-007 | Product image upload | P1 |
| RK-REQ-INV-008 | Barcode generation (EAN-13) for products without barcode | P2 |
| RK-REQ-INV-009 | Category delete guard: cannot delete if products exist | P0 |

### 2.2 Stock Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-INV-010 | Stock-in recording with reason: Purchase, Return, Transfer In, Correction, Production | P0 |
| RK-REQ-INV-011 | Stock-out recording with reason: Sale, Return to Supplier, Transfer Out, Damage, Theft, Correction, Consumption | P0 |
| RK-REQ-INV-012 | Current stock level display with color-coded status (green/yellow/red) | P0 |
| RK-REQ-INV-013 | Stock movement history with user, timestamp, delta, reason | P0 |
| RK-REQ-INV-014 | Stock status: In Stock, Low Stock, Out of Stock | P0 |
| RK-REQ-INV-015 | Low-stock threshold alerts (in-app notification) | P0 |

### 2.3 Batch & Lot Tracking

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-INV-020 | Batch creation with batch number, manufacturing date, expiry date | P1 |
| RK-REQ-INV-021 | Batch linked to product and godown location | P1 |
| RK-REQ-INV-022 | Batch quantity tracking (in/out per batch) | P1 |
| RK-REQ-INV-023 | Expiry date alerts (30/15/7 days before expiry) | P1 |
| RK-REQ-INV-024 | FIFO/FEFO allocation recommendation | P1 |
| RK-REQ-INV-025 | Batch genealogy (upstream: which purchases supplied this batch; downstream: which sales used it) | P1 |

### 2.4 Stock Valuation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-INV-030 | FIFO (First In, First Out) cost layers | P1 |
| RK-REQ-INV-031 | AVCO (Average Cost) valuation | P1 |
| RK-REQ-INV-032 | LIFO (Last In, First Out) cost layers | P1 |
| RK-REQ-INV-033 | Valuation report: current stock value by method | P1 |
| RK-REQ-INV-034 | Landed cost allocation (freight, insurance, duties) | P2 |

### 2.5 Reorder Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-INV-040 | Reorder level per product triggers low-stock alert | P1 |
| RK-REQ-INV-041 | Reorder analysis page: products below reorder level with suggested order qty | P1 |
| RK-REQ-INV-042 | Auto-generate purchase requisition from reorder analysis | P1 |
| RK-REQ-INV-043 | Reorder calculation: (lead time demand + safety stock) - current stock | P1 |

### 2.6 Stock Transfers

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-INV-050 | Stock transfer between godowns/locations | P1 |
| RK-REQ-INV-051 | Transfer status: Draft, In Transit, Received, Cancelled | P1 |
| RK-REQ-INV-052 | Transfer reduces source stock, increases destination stock on receipt | P1 |
| RK-REQ-INV-053 | Transfer note with reference number | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-INV-001 | Stock cannot go negative (configurable: block or warn) |
| RK-BR-INV-002 | Sale confirmation reduces stock by sold quantity |
| RK-BR-INV-003 | Purchase GRN increases stock by received quantity |
| RK-BR-INV-004 | Credit note returns stock to inventory at original cost |
| RK-BR-INV-005 | Manufacturing consumption decreases raw material stock; finished goods receipt increases it |
| RK-BR-INV-006 | COGS calculated at time of sale based on valuation method (FIFO/AVCO/LIFO) |
| RK-BR-INV-007 | Every stock movement must have a reason code for audit |
| RK-BR-INV-008 | Product SKU must be unique within workspace |

## 4. Data Requirements

### InventoryProduct Entity

| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK |
| workspaceId | string | FK |
| name | string | Required |
| sku | string | Unique within workspace |
| barcode | string | Optional |
| category | string | FK to category |
| brand | string | Optional |
| unit | enum | pcs, kg, liter, meter, box, dozen, etc. |
| price | decimal | Base selling price |
| costPrice | decimal | Last purchase cost |
| taxRate | decimal | Default 13.00 |
| reorderLevel | decimal | Low stock threshold |
| reorderQty | decimal | Suggested order quantity |
| stock | decimal | Current quantity (computed) |
| status | enum | In Stock, Low Stock, Out of Stock |
| imageUrl | string | Optional |
| createdAt | datetime | Auto |

### InventoryMovement Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| productId | string |
| delta | decimal (positive = in, negative = out) |
| reason | enum (Sale, Purchase, Damage, Theft, Return, Transfer, Correction, Production, Consumption) |
| referenceId | string (link to sale/purchase/etc.) |
| costPerUnit | decimal |
| userId | string |
| createdAt | datetime |

### Batch Entity

| Field | Type |
|-------|------|
| batchId | string (UUID) |
| productId | string |
| batchNo | string |
| manufacturingDate | datetime |
| expiryDate | datetime |
| quantity | decimal |
| costPrice | decimal |
| godownId | string |

## 5. UI Requirements

### Pages

| Page | Route | Description |
|------|-------|-------------|
| Product List | /inventory | Searchable table with stock status indicators |
| Product Detail | /inventory/:id | Stock levels, movements, batches, costing |
| Stock Movements | /inventory/movements | All movements with filter by reason |
| Stock Transfers | /stock-transfers | Inter-godown transfer management |
| Reorder Analysis | /inventory/reorder | Products below reorder level |
| Valuation Report | /inventory/valuation | Stock value by costing method |

### Product List UI

```
┌──────────────────────────────────────────────────────────────────┐
│ 🔍 Search products...   [Category ▼] [Stock ▼]  [Import] [+ New] │
├───────┬──────────┬────────┬──────┬────────┬──────┬──────────────┤
│ Name  │ SKU      │ Stock  │Status│ Price  │ Cost │ Actions      │
├───────┼──────────┼────────┼──────┼────────┼──────┼──────────────┤
│ Cement│ CMT-001  │ 1,250  │ 🟢   │ 850    │ 720  │ ✏️ 🗑️ 📦    │
│ Bricks│ BRK-001  │ 45     │ 🟡   │ 12     │ 8    │ ✏️ 🗑️ 📦    │
│ Steel │ STL-001  │ 0      │ 🔴   │ 5,500  │4,200 │ ✏️ 🗑️ 📦    │
└───────┴──────────┴────────┴──────┴────────┴──────┴──────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Stock Report | All products with current stock, value, status |
| Movement History | All stock movements with reason, user, timestamp |
| Valuation Report | Stock value by FIFO/AVCO/LIFO method |
| Reorder Analysis | Products below reorder level with suggested orders |
| Expiry Report | Batches expiring within configurable horizon |
| Inventory Aging | Days since last movement for each product |
| Godown-wise Stock | Stock break per godown/warehouse |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Sales | Stock deduction on invoice, stock check at order |
| Purchasing | Stock increase on GRN |
| Manufacturing | Raw material consumption, finished goods receipt |
| WMS | Bin/slot assignment for putaway and picking |
| Barcode | Barcode scanning for receipt, picking, counting |
| Accounting | COGS calculation, inventory valuation GL impact |
| QMS | Quality hold on batch, inspection at receipt |

---

## Related Documentation
- **API**: [Inventory Management APIs](../../volume-05/05-purchasing-inventory-apis.md)
- **Database**: [Schema Reference](../../volume-04/09-inventory-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module Inventory Management](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Inventory Management APIs](../../volume-05/05-purchasing-inventory-apis.md)
- **Database**: [Schema Reference](../../volume-04/09-inventory-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module Inventory Management](./README.md) (this document)

---

*End of Module 10: Inventory Management*
