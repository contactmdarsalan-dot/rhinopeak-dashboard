# Module 16: Material Requirements Planning (MRP)

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M16 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | [Module 13 — BOM], [Module 14 — Work Orders], [Module 10 — Inventory], [Module 9 — Purchasing] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The MRP module calculates material requirements based on production plans, sales forecasts, and existing inventory levels. It generates purchase suggestions and production order suggestions to ensure materials are available when needed.

---

## 2. Functional Requirements

### FR-01: MRP Run Engine
Trigger an MRP calculation for a planning horizon:

| Parameter | Description |
|---|---|
| planningHorizon | Days/weeks to plan for (default: 4 weeks) |
| demandSources | Sales orders + forecast + safety stock |
| bomExplosion | Full multi-level BOM explosion |
| inventoryOffset | Subtract available + on-order stock |
| output | Procurement proposals + production proposals |

### FR-02: Demand Sources
- **Sales orders:** Confirmed orders in planning horizon
- **Forecast:** Manual or AI-based demand forecast
- **Safety stock:** Products below reorder point
- **Min-max rules:** Products below min stock level

### FR-03: MRP Output — Procurement Proposals

| Field | Description |
|---|---|
| productId | Material to procure |
| quantity | Net requirement |
| suggestedDeliveryDate | When material is needed |
| source | "purchase" | "transfer" |
| status | "open" | "ordered" | "cancelled" |
| linkedTo | PO or work order reference |

### FR-04: MRP Output — Production Proposals

| Field | Description |
|---|---|
| productId | Product to manufacture |
| quantity | Net requirement |
| suggestedStartDate | When production should start |
| status | "open" | "scheduled" | "cancelled" |

### FR-05: Action Messages
- **Order now:** Immediate procurement/production needed
- **Expedite:** Move order earlier
- **Defer:** Push order later
- **Cancel:** No longer needed

### FR-06: What-If Simulation
- Run MRP with different parameters (change lead times, lot sizes, safety stock)
- Compare results side-by-side

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | MRP run uses BOM explosion with infinite capacity assumption (finite scheduling separate). |
| BR-02 | Lead times: purchase lead time from supplier, manufacturing lead time from routing. |
| BR-03 | Lot sizing: fixed (configurable), lot-for-lot, or economic order quantity (EOQ). |
| BR-04 | Existing POs and work orders are netted against demand. |
| BR-05 | MRP does not automatically create POs/WOs — generates proposals for review. |

---

## 4. Data Model

### `procurement_proposals` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `mrpRunId` | ObjectId |
| `productId` | ObjectId |
| `quantity` | Number |
| `suggestedDate` | DateTime |
| `source` | "purchase" | "produce" | "transfer" |
| `status` | "open" | "ordered" | "cancelled" |
| `linkedDocumentType` | String |
| `linkedDocumentId` | ObjectId |
| `actionMessage` | String |

---

*End of Module 16 — Material Requirements Planning*
