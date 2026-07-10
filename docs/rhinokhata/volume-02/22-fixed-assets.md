# Module 22: Fixed Assets

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M22 |
| **Status** | Draft v1.0 |
| **Priority** | P2 — Medium |
| **Dependencies** | [Module 18 — Accounting] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Fixed Assets module tracks company assets (equipment, vehicles, buildings, furniture), manages depreciation, disposals, and transfers. Posts automatic depreciation journal entries.

---

## 2. Functional Requirements

### FR-01: Asset Register
| Field | Type | Description |
|---|---|---|
| name | String | |
| assetType | Enum | "equipment" | "vehicle" | "building" | "furniture" | "computer" | "land" | "other" |
| purchaseDate | DateTime | |
| purchaseCost | Number | |
| depreciationMethod | Enum | "straight_line" | "declining_balance" | "wdv" |
| usefulLife | Number | Years |
| salvageValue | Number | |
| accumulatedDepreciation | Number | Computed |
| netBookValue | Number | Computed |
| location | String | Physical location |
| assignedTo | ObjectId | Employee responsible |
| status | Enum | "active" | "disposed" | "under_maintenance" |

### FR-02: Depreciation Calculation
- Monthly/quarterly/annual depreciation run
- Straight-line: (cost - salvage) / useful life
- WDV (Written Down Value): Nepal-compliant rates
- Auto-create journal entry

### FR-03: Nepal Depreciation Rates (Example)
| Asset Type | Rate (WDV) |
|---|---|
| Computers | 25% |
| Plant & Machinery | 15% |
| Furniture | 10% |
| Buildings | 5% |
| Vehicles | 20% |

### FR-04: Asset Disposal
- Record sale/scrap of asset
- Calculate gain/loss on disposal
- Remove from register, post journal entry

### FR-05: Asset Transfer
- Transfer between locations, departments, employees
- Audit trail preserved

### FR-06: Asset Reports
- Asset register
- Depreciation schedule
- Asset age analysis
- Asset summary by type/location

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Depreciation starts the month after purchase (Nepal standard). |
| BR-02 | Fully depreciated assets remain in register with zero NBV until disposed. |
| BR-03 | Gain/loss on disposal = sale proceeds - NBV at disposal date. |

---

## 4. Data Model

### `fixed_assets` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `assetCode` | String (unique) |
| `type` | String |
| `purchaseDate` | DateTime |
| `purchaseCost` | Number |
| `depreciationMethod` | String |
| `usefulLife` | Number |
| `salvageValue` | Number |
| `accumulatedDepreciation` | Number |
| `nbv` | Number |
| `status` | String |
| `location` | String |
| `assignedTo` | ObjectId |
| `depreciationEntries` | Array (history) |

---

*End of Module 22 — Fixed Assets*
