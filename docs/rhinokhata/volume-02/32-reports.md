# Module 32: Reports & Analytics

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M32 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | All modules (reporting draws from all data sources) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Reports & Analytics module provides dashboards, KPI widgets, financial reports, operational reports, and custom report builder. Serves as the central analytics hub for all business data.

---

## 2. Functional Requirements

### FR-01: Dashboard
- Configurable dashboard per user role
- KPI cards: revenue, expenses, profit, cash balance, outstanding receivables, open work orders
- Trend charts: daily/weekly/monthly revenue, expense breakdown
- Tables: top customers, top products, low stock items, overdue invoices
- Date range filter (presets: Today, This Week, This Month, This Quarter, This Year, Custom)

### FR-02: Financial Reports
| Report | Description | Module Source |
|---|---|---|
| Profit & Loss | Revenue - Expenses by period | [M18] |
| Balance Sheet | Assets = Liabilities + Equity | [M18] |
| Trial Balance | All account balances | [M18] |
| Cash Flow | Operating/Investing/Financing | [M18] |
| General Ledger | Account transaction history | [M18] |
| Receivables Aging | Customer outstanding by aging bucket | [M19] |
| Payables Aging | Supplier outstanding by aging bucket | [M19] |
| Budget vs Actual | Variance analysis | [M23] |
| Ratio Analysis | Financial health ratios | [M19] |
| Fund Flow | Sources and uses of funds | [M19] |

### FR-03: Operational Reports
| Report | Description | Module Source |
|---|---|---|
| Sales Summary | By customer, product, salesperson, period | [M6] |
| Purchase Summary | By supplier, product, period | [M9] |
| Inventory Valuation | Stock value at cost | [M10] |
| Stock Movement | In/out transactions | [M10] |
| Production Summary | WO output, efficiency, variance | [M14] |
| Cost Variance | Planned vs actual cost | [M15] |
| Quality Report | NCR trend, FPY, supplier quality | [M17] |
| Employee Attendance | Present/absent by period | [M25] |

### FR-04: Custom Report Builder
- Select data source (collection)
- Select fields/columns
- Filters, grouping, sorting
- Aggregation (sum, count, avg, min, max)
- Save as report template
- Schedule report generation (daily/weekly/monthly)

### FR-05: Report Export & Delivery
- Export formats: PDF, CSV, Excel (XLSX), HTML
- Email report to configured recipients
- Save generated report in `generated_reports` collection
- Report archive with date-stamped versions

### FR-06: Report Templates
- Pre-built templates for all standard reports
- Configurable company logo and branding
- Configurable columns and grouping

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Financial reports are locked to closed periods but allow period selection. |
| BR-02 | Report generation > 10 seconds runs asynchronously (Celery task). |
| BR-03 | CSV export is limited to 100,000 rows per export. |
| BR-04 | Scheduled reports are generated at 6 AM local time (Asia/Kathmandu). |

---

## 4. Data Model

### `generated_reports` Collection

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId | |
| `userId` | ObjectId | Who generated it |
| `reportType` | String | |
| `parameters` | Embedded | Filters, date range |
| `format` | String | "pdf" | "csv" | "xlsx" | "html" |
| `fileUrl` | String | Storage URL |
| `status` | String | "generating" | "ready" | "failed" |
| `generatedAt` | DateTime | |

---

## 5. Permissions

| Action | Owner | Admin | Manager | Member |
|---|---|---|---|---|
| View dashboard | ✅ | ✅ | ✅ | ✅ |
| View financial reports | ✅ | ✅ | ✅ | ❌ |
| View operational reports | ✅ | ✅ | ✅ | ✅ (assigned) |
| Create custom reports | ✅ | ✅ | ✅ | ❌ |
| Schedule reports | ✅ | ✅ | ✅ | ❌ |
| Export reports | ✅ | ✅ | ✅ | ✅ (own) |

---

*End of Module 32 — Reports & Analytics*
