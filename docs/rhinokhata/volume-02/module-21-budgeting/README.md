# Module 21: Budgeting

> **Volume 2:** Complete SRS  
> **Module:** 21 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 17 (Accounting)

---

## 1. Description & Purpose

The Budgeting module enables creation of financial budgets (revenue, expense, capital), budget versions, period-based budget allocation, and variance reporting against actuals. Supports departmental budgets, rolling forecasts, and approval workflows.

## 2. Functional Requirements

### 2.1 Budget Definition

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BGT-001 | Budget creation: name, fiscal year, type (operating, capital, revenue) | P0 |
| RK-REQ-BGT-002 | Budget lines: GL account, budget amount, period allocation | P0 |
| RK-REQ-BGT-003 | Budget versioning: draft, submitted, approved, locked | P0 |
| RK-REQ-BGT-004 | Budget period allocation: monthly, quarterly, custom % per period | P1 |
| RK-REQ-BGT-005 | Budget carry-forward option (unspent to next period) | P2 |

### 2.2 Budget Types

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BGT-010 | Operating budget: revenue and expense accounts | P0 |
| RK-REQ-BGT-011 | Capital budget: asset purchases and capex | P1 |
| RK-REQ-BGT-012 | Cash budget: expected cash inflows and outflows | P1 |
| RK-REQ-BGT-013 | Department budget: budget per cost center or department | P1 |
| RK-REQ-BGT-014 | Project budget: budget allocated to specific projects | P1 |

### 2.3 Budget Control

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BGT-020 | Budget check on journal entry: warn or block if over budget | P1 |
| RK-REQ-BGT-021 | Budget check on purchase order (commitment) | P1 |
| RK-REQ-BGT-022 | Budget control level: warn only, soft block, hard block | P1 |
| RK-REQ-BGT-023 | Budget over-budget approval workflow | P2 |

### 2.4 Variance Analysis

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BGT-030 | Budget vs Actual report: account-wise comparison | P0 |
| RK-REQ-BGT-031 | Variance % and absolute variance | P0 |
| RK-REQ-BGT-032 | Period comparison: MTD, QTD, YTD | P0 |
| RK-REQ-BGT-033 | Roll-up by cost center, department, account group | P1 |
| RK-REQ-BGT-034 | Budget utilization: % consumed | P1 |

### 2.5 Rolling Forecast

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BGT-040 | Rolling forecast: +N periods ahead, updated monthly | P2 |
| RK-REQ-BGT-041 | Forecast vs budget vs actual comparison | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-BGT-001 | Budget approved version is the active version for comparisons |
| RK-BR-BGT-002 | Budget check compares actual + commitment against approved budget |
| RK-BR-BGT-003 | Over-budget approval creates approval request with reason |
| RK-BR-BGT-004 | Budget revision requires separate version (supersedes previous) |
| RK-BR-BGT-005 | Budget period allocation must sum to 100% or total budget amount |

## 4. Data Requirements

### Budget Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| name | string |
| fiscalYear | int |
| type | enum (operating, capital, revenue, cash) |
| version | int |
| status | enum (draft, submitted, approved, locked) |
| totalAmount | decimal |
| lines | BudgetLine[] |

### BudgetLine Entity

| Field | Type |
|-------|------|
| id | string |
| budgetId | string |
| glAccountId | string |
| glAccountName | string |
| budgetAmount | decimal |
| allocatedAmount | decimal (sum of period allocations) |
| periodAllocations | PeriodAllocation[] |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Budget Dashboard | /budgeting |
| Budget List | /budgeting/budgets |
| Budget Create/Edit | /budgeting/budgets/new |
| Budget Detail | /budgeting/budgets/:id |
| Budget vs Actual | /budgeting/variance |
| Budget Control Settings | /budgeting/controls |
| Department Budgets | /budgeting/departments |
| Rolling Forecast | /budgeting/forecast |

## 6. Reports

| Report | Description |
|--------|-------------|
| Budget vs Actual | Full variance report by account |
| Budget Utilization | % consumed per cost center |
| Budget Summary | Overview of all budgets |
| Department Budget Performance | Budget vs actual per department |
| Capital Budget Report | Capital expenditure tracking |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Accounting | Actual data from GL, commitment from POs |
| Purchasing | Budget check at PO creation |
| Projects | Project budget tracking |
| Cost Centers | Budget per cost center |
| Approval | Over-budget approval workflow |

---

## Related Documentation
- **API**: [Budgeting APIs](../../volume-05/06-accounting-banking-apis.md)
- **UI**: [Screen Designs](../../volume-06/08-accounting-finance-designs.md)
- **SRS**: [Module Budgeting](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Budgeting APIs](../../volume-05/06-accounting-banking-apis.md)
- **UI**: [Screen Designs](../../volume-06/08-accounting-finance-designs.md)
- **SRS**: [Module Budgeting](./README.md) (this document)

---

*End of Module 21: Budgeting*
