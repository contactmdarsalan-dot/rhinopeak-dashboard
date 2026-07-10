# Module 14: Costing Engine

> **Volume 2:** Complete SRS  
> **Module:** 14 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 10 (Inventory), Module 13 (Manufacturing)

---

## 1. Description & Purpose

The Costing Engine module provides comprehensive product costing across the enterprise: standard costing, actual costing, marginal costing, absorption costing, job costing (real-time), weighted average, and variance analysis. It supports cost rollup from raw materials through finished goods and generates cost cards for every product.

## 2. Functional Requirements

### 2.1 Costing Methods

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CST-001 | Weighted Average Cost (WAC): moving average across all purchases | P0 |
| RK-REQ-CST-002 | FIFO: first-in-first-out cost valuation | P0 |
| RK-REQ-CST-003 | Standard Cost: pre-determined cost with variance tracking | P0 |
| RK-REQ-CST-004 | Actual Cost: true cost from purchase invoice + manufacturing costs | P0 |
| RK-REQ-CST-005 | Cost method configurable per product category | P1 |
| RK-REQ-CST-006 | Partial cost posting from GRN (goods received, not yet invoiced) | P1 |

### 2.2 Standard Cost Card

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CST-010 | Cost card per product with cost elements | P1 |
| RK-REQ-CST-011 | Cost elements: direct materials, direct labor, variable overhead, fixed overhead | P1 |
| RK-REQ-CST-012 | Material cost from BOM component costs (standard price × qty) | P1 |
| RK-REQ-CST-013 | Labor cost from routing operation times × labor rate | P1 |
| RK-REQ-CST-014 | Overhead allocation based on cost driver (labor hours, machine hours, material cost %) | P1 |
| RK-REQ-CST-015 | Subcontracting cost from BOM services | P2 |

### 2.3 Variance Analysis

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CST-020 | Material price variance: (actual price - standard price) × actual qty | P1 |
| RK-REQ-CST-021 | Material usage variance: (actual qty - standard qty) × standard price | P1 |
| RK-REQ-CST-022 | Labor rate variance: (actual rate - standard rate) × actual hours | P1 |
| RK-REQ-CST-023 | Labor efficiency variance: (actual hours - standard hours) × standard rate | P1 |
| RK-REQ-CST-024 | Overhead variance: actual vs applied overhead | P1 |
| RK-REQ-CST-025 | Variance posting to P&L (favorable/ unfavorable) | P1 |

### 2.4 Job Costing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CST-030 | Job/Project cost tracking: accumulate actual material + labor + overhead | P1 |
| RK-REQ-CST-031 | Real-time cost summary: spent, committed, budget, remaining | P1 |
| RK-REQ-CST-032 | Timesheet → labor cost per job | P2 |
| RK-REQ-CST-033 | Expense allocation per job | P2 |
| RK-REQ-CST-034 | Job profitability: revenue - cost = profit margin | P1 |

### 2.5 Marginal & Absorption Costing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CST-040 | Marginal costing: variable costs only (material + labor + variable overhead) | P1 |
| RK-REQ-CST-041 | Absorption costing: full cost including fixed overhead allocation | P1 |
| RK-REQ-CST-042 | Break-even analysis: fixed cost / contribution margin per unit | P1 |
| RK-REQ-CST-043 | Contribution margin report: revenue - variable cost per product | P1 |

### 2.6 Byproduct & Scrap

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CST-050 | Joint cost allocation across primary and byproducts | P2 |
| RK-REQ-CST-051 | Scrap/waste cost tracking: input cost of rejected material | P1 |
| RK-REQ-CST-052 | Scrap value recovery: scrap sold as byproduct | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-CST-001 | WAC recalculated on each purchase and manufacturing completion |
| RK-BR-CST-002 | Standard cost variance posted to separate variance accounts |
| RK-BR-CST-003 | Cost method change requires audit trail and effective date |
| RK-BR-CST-004 | Job cost committed = material requisitioned + labor logged + expense allocated |
| RK-BR-CST-005 | Cost rollup recalculated when BOM/routing/purchase price changes |
| RK-BR-CST-006 | Negative inventory valuation blocked; WAC adjusted on receipt |
| RK-BR-CST-007 | Partial cost from GRN reversed/updated on invoice matching |

## 4. Data Requirements

### CostCard Entity

| Field | Type |
|-------|------|
| id | string |
| productId | string |
| costMethod | enum (WAC, FIFO, Standard, Actual) |
| materialCost | decimal |
| laborCost | decimal |
| variableOverhead | decimal |
| fixedOverhead | decimal |
| totalCost | decimal (computed) |
| effectiveDate | datetime |
| version | int |

### CostVariance Entity

| Field | Type |
|-------|------|
| id | string |
| transactionId | string (link to purchase/manufacturing) |
| varianceType | enum (materialPrice, materialUsage, laborRate, laborEff, overhead) |
| standardAmount | decimal |
| actualAmount | decimal |
| varianceAmount | decimal |
| variancePercent | decimal |
| isFavorable | boolean |

### JobCost Entity

| Field | Type |
|-------|------|
| id | string |
| jobId | string |
| budgetAmount | decimal |
| committedMaterial | decimal |
| committedLabor | decimal |
| committedOverhead | decimal |
| actualMaterial | decimal |
| actualLabor | decimal |
| actualOverhead | decimal |
| totalCost | decimal (computed) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Costing Dashboard | /costing |
| Cost Cards | /costing/cost-cards |
| Cost Card Detail | /costing/cost-cards/:id |
| Cost Rollup | /costing/cost-rollup |
| Variance Analysis | /costing/variance |
| Job Costing | /costing/job-costing |
| Marginal Costing | /costing/marginal |
| Absorption Costing | /costing/absorption |
| Break-even Analysis | /costing/break-even |
| Cost Settings | /costing/settings |

## 6. Reports

| Report | Description |
|--------|-------------|
| Cost Card Summary | All products with cost breakdown |
| Variance Summary | Favorable/unfavorable by variance type |
| Job Profitability | Revenue vs cost per job/project |
| Contribution Margin | Per-product margin analysis |
| Break-even Chart | Units to break even at given price |
| Cost Trend | Cost changes over time per product |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | Cost method applied to inventory valuation |
| Purchasing | Purchase price variance from PO vs invoice |
| Manufacturing | Material/labor/overhead from work order |
| Payroll | Labor rate for direct labor costing |
| Accounting | Variance posting, inventory valuation entries |
| MRP | Standard cost for material requirement valuation |

---

## Related Documentation
- **API**: [Manufacturing - Costing APIs](../../volume-05/07-manufacturing-mrp-apis.md)
- **Database**: [Schema Reference](../../volume-04/12-manufacturing-collections.md)
- **UI**: [Screen Designs](../../volume-06/07-manufacturing-mrp-designs.md)
- **SRS**: [Module Manufacturing - Costing](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Manufacturing - Costing APIs](../../volume-05/07-manufacturing-mrp-apis.md)
- **Database**: [Schema Reference](../../volume-04/12-manufacturing-collections.md)
- **UI**: [Screen Designs](../../volume-06/07-manufacturing-mrp-designs.md)
- **SRS**: [Module Manufacturing - Costing](./README.md) (this document)

---

*End of Module 14: Costing Engine*
