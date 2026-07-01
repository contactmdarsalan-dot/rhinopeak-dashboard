# RhinoKhata — Reports Validation Checklist

**Module:** 16 — Reports
**Platform:** RhinoKhata Cloud ERP
**Total Items:** 100+

---

## Sales Reports — 15+ Items

- [ ] TC-RPT-001 | Sales summary report — daily | Daily sales total, count, tax amounts correct
- [ ] TC-RPT-002 | Sales summary report — monthly | Monthly aggregated sales figures correct
- [ ] TC-RPT-003 | Sales summary report — yearly | Yearly aggregated sales figures correct
- [ ] TC-RPT-004 | Sales by customer | Sales grouped by customer, totals correct
- [ ] TC-RPT-005 | Sales by product | Sales grouped by product with quantities and amounts
- [ ] TC-RPT-006 | Sales by category | Sales grouped by product category
- [ ] TC-RPT-007 | Sales by salesperson | Sales attributed to each salesperson
- [ ] TC-RPT-008 | Sales trend analysis (daily/monthly rolling) | Trend chart/data shows correct period-over-period change
- [ ] TC-RPT-009 | Sales vs target report | Actual sales compared to target with variance %
- [ ] TC-RPT-010 | Sales return analysis | Returns listed with reason, total return value, impact on net sales
- [ ] TC-RPT-011 | Top-selling products (by quantity/value) | Products ranked correctly, ties handled
- [ ] TC-RPT-012 | Slow-moving products (low turnover) | Products below turnover threshold identified
- [ ] TC-RPT-013 | Sales report filtered by date range | Only sales within range included
- [ ] TC-RPT-014 | Sales report filtered by branch/godown | Branch-specific sales totals
- [ ] TC-RPT-015 | Sales report with tax breakdown | Tax amounts shown per rate slab
- [ ] TC-RPT-016 | Sales report export to PDF | PDF generated with proper formatting
- [ ] TC-RPT-017 | Sales report with zero sales period | Report shows zero values, no errors

## Purchase Reports — 10+ Items

- [ ] TC-RPT-020 | Purchase summary report (daily/monthly/yearly) | Aggregated purchase figures correct
- [ ] TC-RPT-021 | Purchase by supplier | Purchases grouped by supplier with totals
- [ ] TC-RPT-022 | Purchase by product | Purchases grouped by product with quantities and rates
- [ ] TC-RPT-023 | Purchase by category | Purchases grouped by product category
- [ ] TC-RPT-024 | Purchase trend analysis | Period-over-period purchase trend correct
- [ ] TC-RPT-025 | Purchase return analysis | Returns listed with reason and value
- [ ] TC-RPT-026 | Supplier performance report | On-time delivery %, quality rating, lead time
- [ ] TC-RPT-027 | Purchase price variance | Difference between standard cost and actual purchase price
- [ ] TC-RPT-028 | Purchase report filtered by date range and supplier | Filters applied correctly
- [ ] TC-RPT-029 | Purchase report export to CSV | CSV with all columns mapped correctly

## Inventory Reports — 15+ Items

- [ ] TC-RPT-035 | Stock summary report | Total products, total quantity, total value
- [ ] TC-RPT-036 | Stock valuation report | Products with qty, rate, value, valuation method
- [ ] TC-RPT-037 | Stock movement report (in/out/adjustment) | All movements listed with type and reference
- [ ] TC-RPT-038 | Stock aging report | Stock classified by age (0-30, 31-60, 61-90, 90+ days)
- [ ] TC-RPT-039 | Low stock alert report | Products below reorder level listed
- [ ] TC-RPT-040 | Out-of-stock report | Products with zero available stock
- [ ] TC-RPT-041 | Inventory turnover ratio | Turnover calculated correctly (COGS / avg inventory)
- [ ] TC-RPT-042 | Godown-wise stock report | Stock broken down by warehouse
- [ ] TC-RPT-043 | Category-wise stock report | Stock grouped by product category
- [ ] TC-RPT-044 | Batch-wise stock report | Stock grouped by batch with expiry info
- [ ] TC-RPT-045 | Expiry tracking report | Near-expiry and expired products listed
- [ ] TC-RPT-046 | Reorder suggestion report | Suggested purchase quantities for low-stock items
- [ ] TC-RPT-047 | Inventory report filtered by product group | Group filter applied correctly
- [ ] TC-RPT-048 | Overstock alert report | Products exceeding maximum stock level
- [ ] TC-RPT-049 | Stock reconciliation report | System stock vs physical stock variance

## Accounting Reports — 15+ Items

- [ ] TC-RPT-055 | Trial balance report | Sum of debits = sum of credits, all accounts listed
- [ ] TC-RPT-056 | Profit & Loss statement | Income - Expense = Net Profit/Loss calculated correctly
- [ ] TC-RPT-057 | Balance sheet | Total Assets = Total Liabilities + Equity
- [ ] TC-RPT-058 | Cash flow statement | Operating + Investing + Financing = Net change in cash
- [ ] TC-RPT-059 | General ledger report | All posted entries grouped by account
- [ ] TC-RPT-060 | Account summary report | Account balance summary across periods
- [ ] TC-RPT-061 | Account aging report (AR/AP) | Receivables/payables by aging bucket
- [ ] TC-RPT-062 | Bank reconciliation report | Cleared, uncleared, unmatched items listed
- [ ] TC-RPT-063 | Fixed asset register | All assets with cost, depreciation, NBV
- [ ] TC-RPT-064 | Depreciation schedule | Depreciation amounts per asset per period
- [ ] TC-RPT-065 | Journal register report | All journal entries listed for a period
- [ ] TC-RPT-066 | Day book report | All transactions in chronological order
- [ ] TC-RPT-067 | Accounting report with branch filter | Branch-specific financial data
- [ ] TC-RPT-068 | Comparative financial statements | Period-over-period comparison
- [ ] TC-RPT-069 | Accounting report with cost center filter | Cost center specific data

## Customer / Supplier Reports — 10+ Items

- [ ] TC-RPT-075 | Customer ledger | Complete transaction history for a customer
- [ ] TC-RPT-076 | Supplier ledger | Complete transaction history for a supplier
- [ ] TC-RPT-077 | Customer aging (AR) report | Outstanding receivables by aging bucket
- [ ] TC-RPT-078 | Supplier aging (AP) report | Outstanding payables by aging bucket
- [ ] TC-RPT-079 | Customer statement | Transactions + balance for a period (for sharing with customer)
- [ ] TC-RPT-080 | Supplier statement | Transactions + balance for a period
- [ ] TC-RPT-081 | Credit limit utilization report | Customers with credit limit, used %, available
- [ ] TC-RPT-082 | Customer activity summary | Total sales, payments, returns by customer
- [ ] TC-RPT-083 | Party report filtered by group/category | Group filter applied correctly
- [ ] TC-RPT-084 | Customer / supplier report export to PDF | Formatted PDF generated

## Tax Reports — 10+ Items

- [ ] TC-RPT-090 | VAT return summary (sales + purchase summary) | Output VAT and Input VAT calculated correctly
- [ ] TC-RPT-091 | TDS report | TDS deducted per transaction, total per party
- [ ] TC-RPT-092 | Tax invoice summary | All tax invoices listed with tax amounts
- [ ] TC-RPT-093 | Input Tax Credit (ITC) report | Eligible ITC amount computed correctly
- [ ] TC-RPT-094 | Output tax liability report | Total output tax payable
- [ ] TC-RPT-095 | Tax rate-wise breakdown | Sales/purchases grouped by tax rate slab
- [ ] TC-RPT-096 | Exempt sales report | Sales with zero tax / exempt transactions
- [ ] TC-RPT-097 | VAT return date-wise summary | Day-wise VAT summary for the period
- [ ] TC-RPT-098 | Tax report filtered by branch | Branch-wise tax liability
- [ ] TC-RPT-099 | Tax report export to CSV/Excel | File downloaded with correct data

## Management Reports — 10+ Items

- [ ] TC-RPT-105 | Executive dashboard — key metrics | Revenue, expenses, profit, cash balance shown correctly
- [ ] TC-RPT-106 | Key Performance Indicators (KPIs) | Gross margin %, net profit %, current ratio calculated correctly
- [ ] TC-RPT-107 | Financial ratios report | Liquidity, profitability, efficiency ratios computed
- [ ] TC-RPT-108 | Budget vs actual — company level | Variances computed accurately
- [ ] TC-RPT-109 | Budget vs actual — department/cost center | Department-level variance analysis
- [ ] TC-RPT-110 | Variance analysis report | Favorable vs unfavorable variances highlighted
- [ ] TC-RPT-111 | Trend analysis — revenue/expense/profit | 3/6/12 month trends plotted correctly
- [ ] TC-RPT-112 | Comparative financials (multi-period) | Side-by-side comparison with % change
- [ ] TC-RPT-113 | Management report with drill-down | Click-through from summary to detail works
- [ ] TC-RPT-114 | Dashboard refresh on data update | Metrics update after new transaction posted

## Operational Reports — 8+ Items

- [ ] TC-RPT-120 | Audit trail report | All data mutations logged with user, timestamp, action
- [ ] TC-RPT-121 | User activity log | Login/logout times, actions performed by user
- [ ] TC-RPT-122 | Session log report | Active and historical sessions listed
- [ ] TC-RPT-123 | API usage metrics report | Endpoint call counts, response times, error rates
- [ ] TC-RPT-124 | Error log summary | Application errors grouped by type and frequency
- [ ] TC-RPT-125 | Rate limit violation report | Users/IPs hitting rate limits
- [ ] TC-RPT-126 | Workspace usage statistics | Storage used, API calls, user count per workspace
- [ ] TC-RPT-127 | Report generation history | Generated reports log with parameters and timestamps

## Report Features — 12+ Items

- [ ] TC-RPT-135 | PDF export — correct formatting and layout | PDF renders with proper tables, headers, pagination
- [ ] TC-RPT-136 | CSV export — correct column mapping | CSV opens in spreadsheet, columns in right order
- [ ] TC-RPT-137 | Excel export with formulas | Excel file has working formulas (SUM, etc.)
- [ ] TC-RPT-138 | Schedule report for periodic delivery | Report generated on schedule (daily/weekly/monthly)
- [ ] TC-RPT-139 | Email delivery of scheduled report | Report PDF/CSV sent as attachment
- [ ] TC-RPT-140 | Report parameter filtering (date, branch, customer) | All filters applied correctly to report data
- [ ] TC-RPT-141 | Date range selector — presets (Today, This Week, This Month, Custom) | Presets calculate correct date range
- [ ] TC-RPT-142 | Report drill-down — click summary to see detail | Detail view loads correct underlying transactions
- [ ] TC-RPT-143 | Bookmark / save favorite report | Saved with parameters, accessible from bookmarks list
- [ ] TC-RPT-144 | Share report with other users | Shared report accessible by target user with their permissions
- [ ] TC-RPT-145 | Large dataset report — pagination and performance | Report loads within acceptable time (< 10s for 10k rows)
- [ ] TC-RPT-146 | Report with empty data set | "No data found" message displayed gracefully
- [ ] TC-RPT-147 | Cancel report generation in progress | Generation cancelled without side effects
- [ ] TC-RPT-148 | Report access control — user without permission | 403 Forbidden / report not listed
