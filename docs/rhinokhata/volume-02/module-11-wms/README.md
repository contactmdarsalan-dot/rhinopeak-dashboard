# Module 11: Warehouse Management System (WMS)

> **Volume 2:** Complete SRS  
> **Module:** 11 of 35  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 10 (Inventory)

---

## 1. Description & Purpose

The WMS module extends basic inventory management with a physical warehouse hierarchy (Warehouse → Zone → Aisle → Bin), putaway strategies, picking optimization, bin transfers, and smart allocation. It is designed for businesses that need granular location-level stock tracking.

## 2. Functional Requirements

### 2.1 Warehouse Hierarchy

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-WMS-001 | 4-level hierarchy: Warehouse → Zone → Aisle → Bin | P1 |
| RK-REQ-WMS-002 | Warehouse: name, code, address, in-charge person | P1 |
| RK-REQ-WMS-003 | Zone: name, code, zone type (Receiving, Storage, Picking, Shipping, Quarantine) | P1 |
| RK-REQ-WMS-004 | Aisle: name, code, optional barcode | P1 |
| RK-REQ-WMS-005 | Bin: name, code, bin type (pallet, shelf, floor, bulk), capacity, bin barcode | P1 |
| RK-REQ-WMS-006 | Godown (alternative warehouse model) with hierarchy support | P1 |

### 2.2 Putaway Strategies

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-WMS-010 | Smart putaway: suggest bin based on product velocity (fast-movers near shipping) | P1 |
| RK-REQ-WMS-011 | Fixed bin: product always stored in same location | P1 |
| RK-REQ-WMS-012 | ABC analysis: A-items (high value) in secure/special location | P2 |
| RK-REQ-WMS-013 | FIFO/FEFO putaway: suggest bin with oldest stock for same product | P2 |

### 2.3 Picking & Packing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-WMS-020 | Pick list generation from sales orders with bin sequence optimization | P1 |
| RK-REQ-WMS-021 | Single order picking: one order at a time | P1 |
| RK-REQ-WMS-022 | Batch picking: multiple orders in one trip | P2 |
| RK-REQ-WMS-023 | Cluster picking: pick multiple orders, sort at packing | P2 |
| RK-REQ-WMS-024 | Wave picking: release orders by wave (aisle, time slot) | P2 |

### 2.4 Bin Transfers

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-WMS-030 | Bin-to-bin transfer within same warehouse | P1 |
| RK-REQ-WMS-031 | Stock transfer between warehouses (inter-warehouse) | P1 |
| RK-REQ-WMS-032 | Transfer reason tracking | P1 |
| RK-REQ-WMS-033 | Partial bin transfer support | P2 |

### 2.5 Smart Allocation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-WMS-040 | Smart allocation: select best bin for outbound based on product and order | P1 |
| RK-REQ-WMS-041 | Allocation algorithm considers: bin capacity, product velocity, FIFO/FEFO | P1 |
| RK-REQ-WMS-042 | Allocation override (manual bin assignment) | P1 |

### 2.6 Cycle Counting

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-WMS-050 | Cycle count creation per bin/zone/product | P1 |
| RK-REQ-WMS-051 | Count entry: expected qty vs actual qty, variance | P1 |
| RK-REQ-WMS-052 | Count approval workflow (count → verify → approve) | P1 |
| RK-REQ-WMS-053 | Auto-adjustment on count approval | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-WMS-001 | Stock quantity tracked per bin (not just per warehouse) |
| RK-BR-WMS-002 | Product can exist in multiple bins across multiple warehouses |
| RK-BR-WMS-003 | Bin capacity enforced (optional: warn or block) |
| RK-BR-WMS-004 | Putaway strategy configurable per product category |
| RK-BR-WMS-005 | Picking route optimized for minimum travel distance |
| RK-BR-WMS-006 | Bin transfer does not change total stock, only location |

## 4. Data Requirements

### Warehouse Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| name | string |
| code | string (unique within workspace) |
| address | string |
| inCharge | string (person name) |
| isActive | boolean |

### Zone Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| warehouseId | string |
| name | string |
| code | string |
| zoneType | enum (Receiving, Storage, Picking, Shipping, Quarantine) |

### Bin Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| aisleId | string |
| name | string |
| code | string |
| binType | enum (pallet, shelf, floor, bulk) |
| capacity | decimal (optional) |
| currentFill | decimal (optional, computed) |
| barcode | string (optional) |

### StockInBin View

| Field | Type |
|-------|------|
| binId | string |
| productId | string |
| batchId | string (optional) |
| quantity | decimal |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| WMS Dashboard | /wms |
| Warehouse List | /wms/warehouses |
| Zone Manager | /wms/warehouses/:id/zones |
| Aisle/Bin Manager | /wms/zones/:id |
| Bin Transfer | /wms/transfers |
| Cycle Count | /wms/cycle-counts |
| Stock by Location | /wms/location-stock |
| Smart Allocation | /wms/allocate |

## 6. Reports

| Report | Description |
|--------|-------------|
| Stock by Location | All products with bin, quantity, batch |
| Bin Capacity | Fill percentage per bin |
| Putaway Efficiency | Time taken per putaway task |
| Picking Performance | Lines picked per hour |
| Cycle Count Summary | Counts completed, variances found |
| Inventory Accuracy | System vs physical count accuracy % |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | Products and stock levels at bin granularity |
| Barcode | Bin barcode for scanning operations |
| Sales | Pick list from confirmed sales orders |
| Purchasing | Putaway suggestion from GRN |
| Manufacturing | Material staging for work orders |

---

## Related Documentation
- **API**: [Warehouse Management (WMS) APIs](../../volume-05/14-wms-barcode-apis.md)
- **Database**: [Schema Reference](../../volume-04/10-wms-collections.md)
- **SRS**: [Module Warehouse Management (WMS)](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Warehouse Management (WMS) APIs](../../volume-05/14-wms-barcode-apis.md)
- **Database**: [Schema Reference](../../volume-04/10-wms-collections.md)
- **SRS**: [Module Warehouse Management (WMS)](./README.md) (this document)

---

*End of Module 11: Warehouse Management System*
