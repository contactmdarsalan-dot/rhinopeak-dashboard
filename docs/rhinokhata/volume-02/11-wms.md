# Module 11: Warehouse Management (WMS)

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M11 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | [Module 10 — Inventory] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The WMS module manages physical warehouse locations using a multi-tier hierarchy: Warehouse → Zone → Aisle → Bin. Supports putaway, picking, cycle counting, and bin-level inventory tracking.

---

## 2. Functional Requirements

### FR-01: Warehouse Hierarchy
- **Warehouse:** Top-level (e.g., "Main Warehouse", "Godown-1")
- **Zone:** Area within warehouse (e.g., "A-Rack", "Cold Storage")
- **Aisle:** Row within zone (e.g., "A-01", "A-02")
- **Bin:** Specific location (e.g., "A-01-01")

### FR-02: Bin Management
- Each bin has a unique code (auto-generated or custom)
- Bin type: storage, receiving, shipping, quarantine, returns
- Max capacity (weight or volume)
- Current occupancy

### FR-03: Putaway Rules
- Default bin assignment by product category
- Automatic bin suggestion on GRN
- Manual override allowed

### FR-04: Picking
- Pick list generation from sales orders
- Wave picking (batch multiple orders)
- Zone-based picking
- Pick confirmation (scan bin + product)

### FR-05: Cycle Counting
- Schedule cycle counts by zone/product category
- Counting frequency: daily, weekly, monthly
- Blind counting (counter sees location only, not expected qty)
- Discrepancy resolution workflow

### FR-06: Physical Inventory
- Full warehouse count
- Freeze movements during count
- Count sheets by bin
- Variance report and adjustment

### FR-07: Warehouse Transfers
- Transfer order: source bin → destination bin
- In-transit status
- Single or batch product transfer

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Bin code must be unique within a warehouse. |
| BR-02 | A bin cannot be deleted if it contains stock. |
| BR-03 | Cycle count discrepancies >2% trigger an investigation workflow. |
| BR-04 | Quarantine bins cannot be picked for sales orders. |

---

## 4. Data Model

### `warehouses` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `code` | String (unique per workspace) |
| `address` | String |
| `isActive` | Boolean |

### `zones` Collection

| Field | Type |
|---|---|
| `warehouseId` | ObjectId |
| `name` | String |
| `code` | String (unique per warehouse) |

### `aisles` Collection

| Field | Type |
|---|---|
| `zoneId` | ObjectId |
| `name` | String |
| `code` | String (unique per zone) |

### `bins` Collection

| Field | Type |
|---|---|
| `aisleId` | ObjectId |
| `code` | String (unique per aisle) |
| `type` | "storage" | "receiving" | "shipping" | "quarantine" | "returns" |
| `maxCapacity` | Number |
| `currentOccupancy` | Number |

---

*End of Module 11 — Warehouse Management*
