# Module 23: Budgeting

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M23 |
| **Status** | Draft v1.0 |
| **Priority** | P2 — Medium |
| **Dependencies** | [Module 18 — Accounting Core], [Module 19 — Accounting Advanced] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Budgeting module enables creation and tracking of financial budgets against actual performance. Supports department/cost center budgets, rolling forecasts, and variance analysis.

---

## 2. Functional Requirements

### FR-01: Budget Creation
| Field | Type | Description |
|---|---|---|
| name | String | Budget identifier |
| fiscalPeriod | String | FY 2025-26 |
| type | Enum | "annual" | "quarterly" | "monthly" |
| accounts | Array | Budget per account |
| costCenters | Array | Budget per cost center (optional) |
| status | Enum | "draft" | "approved" | "active" | "closed" |

### FR-02: Budget Lines

| Field | Type |
|---|---|
| accountId | ObjectId |
| costCenterId | ObjectId (optional) |
| period | String (YYYY-MM) |
| budgetAmount | Number |
| actualAmount | Number (auto-populated) |
| variance | Number (computed) |
| variancePercent | Number (computed) |

### FR-03: Budget vs Actual Reporting
- Period comparison (monthly, quarterly, YTD)
- Variance color: green (favorable), red (adverse)
- Drill-down to transactions
- Export to Excel

### FR-04: Budget Alerts
- Notify when actual exceeds budget by configurable % (default 10%)
- Per-account or per-cost center alert

### FR-05: Rolling Forecast
- Extend budget based on actual trends
- Manual adjustment of future periods

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Annual budget is auto-allocated monthly (equal split or weighted by seasonality). |
| BR-02 | Budget cannot be edited once "approved" without creating a revision. |
| BR-03 | Negative variance >15% triggers alert to budget owner. |

---

## 4. Data Model

### `budgets` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `fiscalPeriod` | String |
| `type` | String |
| `status` | String |
| `lines` | Array (budget line items) |
| `approvedBy` | ObjectId |
| `approvedAt` | DateTime |

---

*End of Module 23 — Budgeting*
