# Module 13: Manufacturing (MRP)

> **Volume 2:** Complete SRS  
> **Module:** 13 of 35  
> **Est. Pages:** 50  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 10 (Inventory)

---

## 1. Description & Purpose

The Manufacturing module provides comprehensive production management: work centers, bills of materials, routings, work orders, batch manufacturing records, costing, MRP engine, OEE tracking, and quality management. It covers the full production lifecycle from planning through execution to analysis.

## 2. Functional Requirements

### 2.1 Work Centers

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-001 | Work center creation with code, name, department, location | P0 |
| RK-REQ-MFG-002 | Capacity per shift (units or hours) | P0 |
| RK-REQ-MFG-003 | Work center status: active, inactive, maintenance | P1 |
| RK-REQ-MFG-004 | Work center calendar: working days, shifts, holidays | P1 |

### 2.2 Bills of Materials (BOM)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-010 | BOM with product, quantity, version, and line items (components) | P0 |
| RK-REQ-MFG-011 | Multi-level BOM: sub-assemblies with their own BOMs | P0 |
| RK-REQ-MFG-012 | BOM versioning: active/inactive/draft status | P1 |
| RK-REQ-MFG-013 | BOM item: component, quantity, scrap percentage, unit | P0 |
| RK-REQ-MFG-014 | BOM cost rollup: standard cost = sum(component costs) + routing costs | P1 |
| RK-REQ-MFG-015 | Where-used analysis: find all BOMs that use a given component | P1 |
| RK-REQ-MFG-016 | Engineering change log for BOM revisions | P2 |

### 2.3 Routings

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-020 | Routing with sequential operations | P0 |
| RK-REQ-MFG-021 | Each operation: work center, setup time, run time, queue time | P0 |
| RK-REQ-MFG-022 | Routing linked to BOM (product-specific) | P0 |
| RK-REQ-MFG-023 | Alternate routing support | P2 |

### 2.4 Work Orders

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-030 | Work order creation from product, quantity, BOM, routing, schedule dates | P0 |
| RK-REQ-MFG-031 | Work order status: Draft, Confirmed, In Progress, Completed, Cancelled | P0 |
| RK-REQ-MFG-032 | Material availability check: compare required components vs on-hand stock | P0 |
| RK-REQ-MFG-033 | Shortage report: components with insufficient stock | P1 |
| RK-REQ-MFG-034 | Operation-level status tracking within work order | P1 |
| RK-REQ-MFG-035 | Work order scheduling: planned start/end dates per operation | P1 |

### 2.5 Batch Manufacturing Records (BMR)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-040 | BMR from work order with batch number, raw material lots, equipment | P1 |
| RK-REQ-MFG-041 | Operator signoffs at each operation | P1 |
| RK-REQ-MFG-042 | In-process quality checks | P1 |
| RK-REQ-MFG-043 | Yield percentage tracking (planned vs actual output) | P1 |
| RK-REQ-MFG-044 | QA decision: pass, hold, reject | P1 |
| RK-REQ-MFG-045 | Certificate of Analysis (COA) generation from test results | P1 |

### 2.6 Costing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-050 | Standard cost card: direct materials + direct labor + variable overhead + fixed overhead | P1 |
| RK-REQ-MFG-051 | Marginal costing: variable costs only | P1 |
| RK-REQ-MFG-052 | Absorption costing: full cost including fixed overhead allocation | P1 |
| RK-REQ-MFG-053 | Variance analysis: actual vs standard (material, labor, overhead) | P1 |
| RK-REQ-MFG-054 | Break-even analysis: units to break even at given selling price | P1 |
| RK-REQ-MFG-055 | Scrap cost analysis: cost of rejected/damaged output | P1 |
| RK-REQ-MFG-056 | Byproduct cost allocation: allocate joint costs to primary and byproducts | P2 |

### 2.7 MRP Engine

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-060 | MRP netting calculation: gross requirements - on-hand - on-order = net requirements | P1 |
| RK-REQ-MFG-061 | Time-phased requirements with lead time offset | P1 |
| RK-REQ-MFG-062 | Capacity planning: work center load vs capacity | P1 |
| RK-REQ-MFG-063 | Purchase requisition generation from MRP | P1 |
| RK-REQ-MFG-064 | MRP explosion: parent demand → children requirements through BOM | P1 |

### 2.8 OEE & Production Monitoring

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MFG-070 | OEE calculation: Availability × Performance × Quality | P1 |
| RK-REQ-MFG-071 | Downtime tracking with reason codes | P1 |
| RK-REQ-MFG-072 | OEE dashboard by work center, shift, product | P1 |
| RK-REQ-MFG-073 | Production KPI: cycle time, throughput, yield | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-MFG-001 | Work order confirmation reserves raw material inventory (cannot be sold) |
| RK-BR-MFG-002 | Work order completion produces finished goods and consumes raw materials |
| RK-BR-MFG-003 | BOM cost rollup calculates standard cost recursively through multi-level BOMs |
| RK-BR-MFG-004 | MRP run considers lead times, existing stock, open POs, and open work orders |
| RK-BR-MFG-005 | Scrap percentage in BOM adds buffer to component requirements |
| RK-BR-MFG-006 | Work order cannot exceed work center capacity without warning |
| RK-BR-MFG-007 | Batch genealogy tracks all input lots to each production batch |

## 4. Data Requirements

### WorkOrder Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| workspaceId | string |
| orderNo | string (auto from series) |
| productId | string |
| bomId | string |
| routingId | string |
| quantity | decimal |
| quantityProduced | decimal (actual) |
| scheduledStart | datetime |
| scheduledEnd | datetime |
| actualStart | datetime |
| actualEnd | datetime |
| status | enum (Draft, Confirmed, In Progress, Completed, Cancelled) |
| materialShortages | ShortageItem[] |

### BOM Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| workspaceId | string |
| productId | string |
| productName | string |
| version | int |
| items | BOMItem[] |
| routingId | string (optional) |
| standardCost | decimal (computed) |
| parentBomId | string (for sub-assemblies) |
| status | enum (Draft, Active, Inactive) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Manufacturing Dashboard | /manufacturing |
| Work Centers | /manufacturing/work-centers |
| BOMs | /manufacturing/boms |
| BOM Detail | /manufacturing/boms/:id |
| Routings | /manufacturing/routings |
| Work Orders | /manufacturing/work-orders |
| Work Order Detail | /manufacturing/work-orders/:id |
| Batch Records (BMR) | /manufacturing/batch-records |
| Standard Cost Cards | /manufacturing/standard-cost-cards |
| Costing Engine | /manufacturing/costing-engine |
| MRP Engine | /manufacturing/mrp |
| OEE/KPI Dashboard | /manufacturing/oee-kpi |
| Production BI | /manufacturing/production-bi |
| Approval Workflow | /manufacturing/approval-workflow |

### Work Order Detail UI

```
┌──────────────────────────────────────────────────────────────┐
│  WO-2026-0042    Status: ● In Progress    [Complete] [Hold]  │
│  Product: Steel Chair (SKU: CHR-001)     Quantity: 100       │
│  BOM: CHR-BOM-v3    Routing: CHR-RTG-001                     │
│  Scheduled: 2081-03-15 → 2081-03-20                          │
├──────────────────────────────────────────────────────────────┤
│  RAW MATERIALS                     ON HAND     REQUIRED  STATUS │
│  ─────────────────────────────────────────────────────────  │
│  Steel Pipe 2"                      1,200 m     800 m     ✅ │
│  Welding Rod 3mm                     450 pcs     200 pcs   ✅ │
│  Chair Foam                          120 pcs     100 pcs   ✅ │
│  Paint Black                         80 ltr      50 ltr    ✅ │
├──────────────────────────────────────────────────────────────┤
│  OPERATIONS           WORK CENTER    START     END     STATUS │
│  ─────────────────────────────────────────────────────────  │
│  10 - Cut to Size     Cutting Bay   03-15     03-16    ✅   │
│  20 - Weld Frame      Welding Stn   03-16     03-18    🔄  │
│  30 - Foam Assembly   Assembly      03-18     03-19    ⬜  │
│  40 - Paint           Paint Booth   03-19     03-20    ⬜  │
│  50 - QC Inspect      QC Station    03-20     03-20    ⬜  │
└──────────────────────────────────────────────────────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Production Plan | Scheduled work orders by work center and date |
| BOM Cost Rollup | Standard cost breakdown per BOM level |
| Variance Analysis | Actual vs standard cost per work order |
| OEE Report | Availability, Performance, Quality by work center |
| Downtime Analysis | Downtime by reason, work center, shift |
| MRP Report | Net requirements with time phasing |
| Capacity Load | Work center load vs capacity chart |
| Batch Genealogy | Input lot traceability per batch |
| Cost Card | Standard cost detail per product |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | Material consumption, finished goods receipt |
| Purchasing | MRP → Purchase Requisition generation |
| QMS | Quality checks at receipt and production |
| Accounting | WIP valuation, COGS, variance postings |
| Costing | Cost rollup, variance analysis |
| Labor | Operator signoffs, labor hours per work order |
| Documents | COA attachment, BMR document generation |
| Approval | WO/BOM/Routing approval workflow |

---

## Related Documentation
- **API**: [Manufacturing - BOMs APIs](../../volume-05/07-manufacturing-mrp-apis.md)
- **Database**: [Schema Reference](../../volume-04/12-manufacturing-collections.md)
- **UI**: [Screen Designs](../../volume-06/07-manufacturing-mrp-designs.md)
- **SRS**: [Module Manufacturing - BOMs](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Manufacturing - BOMs APIs](../../volume-05/07-manufacturing-mrp-apis.md)
- **Database**: [Schema Reference](../../volume-04/12-manufacturing-collections.md)
- **UI**: [Screen Designs](../../volume-06/07-manufacturing-mrp-designs.md)
- **SRS**: [Module Manufacturing - BOMs](./README.md) (this document)

---

*End of Module 13: Manufacturing*
