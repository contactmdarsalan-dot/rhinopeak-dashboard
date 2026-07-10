# Module 15: Manufacturing — Costing

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M15 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 13 — BOM], [Module 14 — Work Orders], [Module 10 — Inventory] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Costing module provides standard costing, actual costing, and variance analysis for manufactured products. It maintains standard cost cards, captures actual production costs, and reports variances for management action.

---

## 2. Functional Requirements

### FR-01: Standard Cost Card
| Field | Type | Description |
|---|---|---|
| productId | ObjectId | |
| bomId | ObjectId | |
| routingId | ObjectId | |
| materialCost | Number | Sum of (component qty × std cost) |
| laborCost | Number | Sum of (operation hours × labor rate) |
| overheadCost | Number | Allocated overhead |
| totalCost | Number | |
| sellingPrice | Number | |
| marginPercent | Number | Computational |

### FR-02: Cost Roll-Up
- Recursive calculation for multi-level BOMs
- Material cost: current purchase price or weighted average
- Labor cost: work center cost rates × routing times
- Overhead: % allocation or activity-based

### FR-03: Actual Cost Capture
- Material: actual consumption × actual cost (from cost layers)
- Labor: actual hours × actual labor rate
- Overhead: actual allocation
- Captured per work order

### FR-04: Variance Analysis
| Variance Type | Calculation |
|---|---|
| Material Price Variance | (Std Price - Actual Price) × Actual Qty |
| Material Usage Variance | (Std Qty - Actual Qty) × Std Price |
| Labor Rate Variance | (Std Rate - Actual Rate) × Actual Hours |
| Labor Efficiency Variance | (Std Hours - Actual Hours) × Std Rate |
| Total Variance | Std Cost - Actual Cost |

### FR-05: Cost Layer Management
- FIFO cost layers for raw materials
- Cost layer created on purchase receipt
- Cost layer consumed on production consumption/sales

### FR-06: Batch Manufacturing Record (BMR)
- Record all production data for a batch
- Materials used (actual quantities, lot numbers)
- Operations performed (actual times, operators)
- Quality test results
- Equipment used
- Sign-off (production, QA, supervisor)
- BMR PDF generation

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Standard cost is re-calculated when purchase price changes by >10%. |
| BR-02 | Cost variance >5% triggers an alert to the production manager. |
| BR-03 | Cost layers are consumed in FIFO order for each product-warehouse combination. |
| BR-04 | Negative cost layers are prevented. |
| BR-05 | BMR must be completed and signed off before work order can be closed. |

---

## 4. Data Model

### `standard_cost_cards` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `productId` | ObjectId (unique) |
| `bomId` | ObjectId |
| `routingId` | ObjectId |
| `materialCost` | Number |
| `laborCost` | Number |
| `overheadCost` | Number |
| `totalCost` | Number |
| `lastReviewed` | DateTime |
| `version` | Number |

### `cost_layers` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `productId` | ObjectId (indexed) |
| `warehouseId` | ObjectId |
| `quantity` | Number |
| `unitCost` | Number |
| `totalValue` | Number |
| `referenceType` | String |
| `referenceId` | ObjectId |
| `createdAt` | DateTime |

### `batch_records` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `workOrderId` | ObjectId |
| `batchNumber` | String |
| `productId` | ObjectId |
| `materials` | Array (material consumption) |
| `operations` | Array (operation log) |
| `qualityResults` | Array (test results) |
| `signedBy` | ObjectId (production) |
| `qaSignedBy` | ObjectId (QA) |
| `status` | "open" | "completed" |
| `pdfUrl` | String |

---

## 5. Permissions

| Action | Owner | Admin | Production | Member |
|---|---|---|---|---|
| View cost cards | ✅ | ✅ | ✅ | ❌ |
| Edit std cost | ✅ | ✅ | ❌ | ❌ |
| View variance report | ✅ | ✅ | ✅ | ❌ |
| View BMR | ✅ | ✅ | ✅ | ❌ |
| Sign off BMR | ✅ | ✅ | ✅ (production) | ❌ |

---

*End of Module 15 — Manufacturing: Costing*
