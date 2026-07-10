# Module 13: Manufacturing — Bills of Materials (BOM)

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M13 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 10 — Inventory], [Module 14 — Work Orders] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The BOM module defines the product structure for manufactured items: what raw materials, sub-assemblies, and quantities are required to produce one unit of a finished product. Supports multi-level BOMs, byproduct tracking, and engineering change management.

---

## 2. Functional Requirements

### FR-01: BOM Header
| Field | Type | Constraints |
|---|---|---|
| name | String | Required |
| productId | ObjectId | Finished product (must be inventory item) |
| quantity | Number | Output quantity (default 1) |
| uom | String | Unit of measure |
| type | Enum | "manufacturing" | "template" | "phantom" |
| status | Enum | "draft" | "active" | "archived" |
| version | Number | Auto-incremented |
| revisionNote | String | Description of changes |

### FR-02: BOM Lines (Components)

| Field | Type | Description |
|---|---|---|
| componentId | ObjectId | Raw material / sub-assembly |
| quantity | Number | Quantity per parent BOM qty |
| uom | String | Unit of measure |
| scrapPercent | Number | Expected waste percentage |
| position | Number | Line ordering |
| operationId | ObjectId | Link to routing operation |
| costShare | Number | % of total cost (auto-calculated) |

### FR-03: Multi-Level BOM
- Sub-assemblies reference their own BOM
- BOM explosion: recursive calculation of all raw materials
- Indented BOM view

### FR-04: Byproducts & Co-products
- Define byproducts produced during manufacturing
- Waste/scrap tracking at BOM level

### FR-05: BOM Versioning
- New version created on any change to active BOM
- Version history with change log
- Work orders reference specific BOM version
- Effective date range for BOM versions

### FR-06: BOM Cost Roll-up
- Calculate standard cost: sum of (component cost × qty)
- Include scrap %
- Include operation cost (from routing)
- Currency: NPR

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | A BOM can reference a component that is itself a manufactured product (has its own BOM). Circular references are detected and blocked. |
| BR-02 | Only one active BOM per product at a time. |
| BR-03 | Phantom BOM: components are consumed directly in parent work order (no sub-work order created). |
| BR-04 | BOM cost is re-calculated when component purchase price changes. |

---

## 4. Data Model

### `boms` Collection

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId | |
| `productId` | ObjectId | Finished good |
| `name` | String | |
| `quantity` | Number | Output qty |
| `type` | String | |
| `status` | String | |
| `version` | Number | |
| `components` | Array | Component lines |
| `byproducts` | Array | Byproduct definitions |
| `routingId` | ObjectId | Linked routing |
| `totalCost` | Number | Rolled-up cost |
| `effectiveFrom` | Date | |
| `effectiveTo` | Date | Null = active |
| `createdAt` | DateTime | |

### Component Line Sub-document

| Field | Type |
|---|---|
| `componentId` | ObjectId |
| `quantity` | Number |
| `scrapPercent` | Number |
| `operationId` | ObjectId |
| `unitCost` | Number |

---

## 5. User Interface Requirements

### UI-01: BOM List
- Table: name, product, type, status, version, cost
- Filter by status, product category

### UI-02: BOM Detail / Editor
- Header fields (name, product, qty, type)
- Component table: add/remove components with inline search
- Scrap % per component
- "BOM Explosion" button — shows full indented material list
- Cost roll-up display
- Version history tab

### UI-03: BOM Comparison
- Side-by-side comparison of BOM versions
- Highlight changes in components or quantities

---

## 6. Permissions

| Action | Owner | Admin | Production Mgr | Member |
|---|---|---|---|---|
| View BOMs | ✅ | ✅ | ✅ | ✅ |
| Create BOM | ✅ | ✅ | ✅ | ❌ |
| Edit BOM | ✅ | ✅ | ✅ | ❌ |
| Approve/Activate BOM | ✅ | ✅ | ❌ | ❌ |
| Archive BOM | ✅ | ✅ | ✅ | ❌ |

---

*End of Module 13 — Manufacturing: Bills of Materials*
