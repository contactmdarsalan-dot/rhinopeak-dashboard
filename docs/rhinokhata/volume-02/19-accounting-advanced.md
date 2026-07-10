# Module 19: Accounting — Advanced

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M19 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | [Module 18 — Accounting Core] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Advanced Accounting module extends core accounting with budgeting, receivables/payables aging, ratio analysis, fund flow statements, comparative analysis, and consolidated reporting.

---

## 2. Functional Requirements

### FR-01: Receivables Aging
- Customer-wise aging buckets: 0–30, 31–60, 61–90, 90+ days
- Total outstanding by aging bucket
- Expected collection date projection
- Aging summary dashboard

### FR-02: Payables Aging
- Supplier-wise aging (same buckets as receivables)
- Payment priority suggestions (by due date, discount, TDS)
- Cash requirement forecast

### FR-03: Ratio Analysis
| Ratio | Formula |
|---|---|
| Current Ratio | Current Assets / Current Liabilities |
| Quick Ratio | (Current Assets - Inventory) / Current Liabilities |
| Debt-to-Equity | Total Liabilities / Total Equity |
| Gross Profit Margin | (Revenue - COGS) / Revenue × 100 |
| Net Profit Margin | Net Profit / Revenue × 100 |
| Return on Equity | Net Profit / Total Equity × 100 |
| Inventory Turnover | COGS / Average Inventory |
| Receivables Turnover | Revenue / Average Receivables |

### FR-04: Fund Flow Statement
- Sources and uses of funds
- Change in working capital
- Period comparison

### FR-05: Comparative Analysis
- Period comparison (current vs previous month/quarter/year)
- Actual vs budget comparison
- Variance percentage
- Trend charts (12-month rolling)

### FR-06: Consolidated Reports
- Multi-location/company consolidation
- Eliminate inter-company transactions
- Consolidated P&L, Balance Sheet

### FR-07: Budget Management
| Field | Type |
|---|---|
| accountId | ObjectId |
| fiscalPeriod | String |
| budgetAmount | Number |
| actualAmount | Number (computed) |
| variance | Number (computed) |
| notes | String |

### FR-08: Period Locking
- Lock individual periods after close
- Allow only super-admin to unlock
- Lock prevents editing or posting to that period

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Aging is calculated from invoice/entry due date, not entry date. |
| BR-02 | Ratios are computed automatically from the trial balance. |
| BR-03 | Budget vs actual: variance >15% triggers notification. |
| BR-04 | Inter-company eliminations matched by reference ID between entities. |

---

## 4. Data Model

### `budgets` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `accountId` | ObjectId |
| `fiscalPeriod` | String |
| `budgetAmount` | Number |
| `actualAmount` | Number |
| `notes` | String |

---

## 5. Permissions

| Action | Owner | Admin | Accountant | Viewer |
|---|---|---|---|---|
| View ratios | ✅ | ✅ | ✅ | ✅ |
| Aging reports | ✅ | ✅ | ✅ | ✅ |
| Budget creation | ✅ | ✅ | ✅ | ❌ |
| Budget vs actual | ✅ | ✅ | ✅ | ✅ |
| Lock/unlock period | ✅ | ✅ | ❌ | ❌ |

---

*End of Module 19 — Accounting: Advanced*
