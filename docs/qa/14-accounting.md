# RhinoKhata — Accounting Validation Checklist

**Module:** 14 — Accounting
**Platform:** RhinoKhata Cloud ERP
**Total Items:** 150+

---

## Journal Entries — 25+ Items

- [ ] TC-ACC-001 | Create a basic balanced journal entry (debit = credit) | Entry created successfully, 200 OK
- [ ] TC-ACC-002 | Create journal entry where total debits exceed credits | 400 validation error "Total debits must equal total credits"
- [ ] TC-ACC-003 | Create journal entry where total credits exceed debits | 400 validation error "Total debits must equal total credits"
- [ ] TC-ACC-004 | Create single-line journal entry (only one account) | 400 rejection — journal must have both debit and credit entries
- [ ] TC-ACC-005 | Create journal entry with zero amounts on all lines | 400 validation error "Amount must be greater than zero"
- [ ] TC-ACC-006 | Create journal entry with negative debit amount | 400 validation error "Debit amount cannot be negative"
- [ ] TC-ACC-007 | Create journal entry with negative credit amount | 400 validation error "Credit amount cannot be negative"
- [ ] TC-ACC-008 | Create multi-line compound entry (3+ lines) | Entry created, debits sum = credits sum, 200 OK
- [ ] TC-ACC-009 | Create multi-line entry with maximum 100 lines | Entry created with 100 line items, 200 OK
- [ ] TC-ACC-010 | Create multi-line entry with 101+ lines | 400 validation error "Maximum 100 lines per journal entry"
- [ ] TC-ACC-011 | Create journal entry with date in an open fiscal period | Entry created successfully, 200 OK
- [ ] TC-ACC-012 | Create journal entry with date in a locked fiscal period | 400 rejection "Fiscal period is locked"
- [ ] TC-ACC-013 | Create journal entry with date in a closed fiscal period | 400 rejection "Fiscal period is closed"
- [ ] TC-ACC-014 | Create journal entry with back-dated entry (past open period) | 400 rejection "Date is not in an open fiscal period"
- [ ] TC-ACC-015 | Create journal entry with future date beyond current fiscal year | Warning returned or 400 rejection based on config
- [ ] TC-ACC-016 | Create journal entry with non-existent account ID | 400 validation error "Account not found"
- [ ] TC-ACC-017 | Create journal entry with inactive/disabled account | 400 validation error "Account is inactive"
- [ ] TC-ACC-018 | Create journal entry with duplicate entry detection (same ref, date, amount) | Warning or 409 conflict on exact duplicate
- [ ] TC-ACC-019 | Reverse a posted journal entry (storno) | New reversal entry created with debits/credits swapped, linked to original
- [ ] TC-ACC-020 | Reverse an already-reversed entry | 400 error "Cannot reverse a reversal entry"
- [ ] TC-ACC-021 | Reverse a draft (unposted) entry | 400 error "Only posted entries can be reversed"
- [ ] TC-ACC-022 | Create a correction entry linked to an original entry | Correction entry created referencing original JE ID
- [ ] TC-ACC-023 | Post a draft journal entry atomically (posting) | Status changes to "Posted", ledger updated atomically
- [ ] TC-ACC-024 | Post an already-posted journal entry | 400 error "Journal entry is already posted"
- [ ] TC-ACC-025 | Create journal entry with dimension tags (cost center / department) | Dimensions saved and queryable on ledger reports
- [ ] TC-ACC-026 | Create journal entry for a specific branch | Entry tagged with branch ID, branch-scoped reporting reflects it
- [ ] TC-ACC-027 | Create inter-branch journal entry | Entry created with both branch dimensions, balancing between branches
- [ ] TC-ACC-028 | Create journal entry involving a control account (e.g., Accounts Receivable control) | Control account balance updates correctly; sub-ledger detail also recorded
- [ ] TC-ACC-029 | Submit journal entry for approval (workflow enabled) | Entry created in "Pending Approval" status
- [ ] TC-ACC-030 | Approve a pending journal entry | Status changes to "Approved", then available for posting
- [ ] TC-ACC-031 | Reject a pending journal entry | Status changes to "Rejected", entry not posted
- [ ] TC-ACC-032 | Audit trail: verify all mutations logged for a journal entry | Every create/update/delete/reverse recorded in audit collection
- [ ] TC-ACC-033 | Edit a posted journal entry (direct mutation) | 400 error "Cannot edit a posted entry; reverse and recreate"
- [ ] TC-ACC-034 | Edit a draft journal entry description | Description updated successfully, 200 OK
- [ ] TC-ACC-035 | Edit a draft journal entry amounts | Amounts updated if still balanced, 200 OK
- [ ] TC-ACC-036 | Lock entries in a closed fiscal period from any mutation | 400 error for any PATCH/DELETE on entries in closed period
- [ ] TC-ACC-037 | Auto-storno: reversing entry automatically created on period close | System generates automatic reversal for specific accrual entries
- [ ] TC-ACC-038 | Create recurring journal template | Template saved with frequency (monthly/quarterly/yearly)
- [ ] TC-ACC-039 | Generate entries from recurring template on schedule | Entries auto-generated on scheduled date
- [ ] TC-ACC-040 | Journal entry with missing required fields (date, description, entries) | 400 validation for each missing field
- [ ] TC-ACC-041 | Journal entry date validation rejects non-date strings | 400 error "Date must be in YYYY-MM-DD format"
- [ ] TC-ACC-042 | Journal entry description exceeds max length (e.g., 500 chars) | 400 error "Description must not exceed 500 characters"
- [ ] TC-ACC-043 | Journal entry with decimal amounts (2 decimal places) | Amounts stored with correct precision
- [ ] TC-ACC-044 | Journal entry with foreign currency amounts and FX rate | Entry stored with base currency equivalent + FX rate reference
- [ ] TC-ACC-045 | Bulk delete draft journal entries | Multiple entries deleted in one request, 200 OK
- [ ] TC-ACC-046 | Verify journal entry sequencing / numbering | Entry number auto-increments correctly per period
- [ ] TC-ACC-047 | Journal entry without authentication | 401 Unauthorized
- [ ] TC-ACC-048 | Journal entry with insufficient permission (viewer role) | 403 Forbidden

## Ledger & Trial Balance — 15+ Items

- [ ] TC-ACC-050 | Retrieve general ledger for all accounts in a period | All posted entries returned grouped by account
- [ ] TC-ACC-051 | Retrieve account-specific ledger with opening balance | Ledger shows opening balance + period transactions + closing balance
- [ ] TC-ACC-052 | Generate trial balance — all accounts | Complete list of accounts with debit/credit balances
- [ ] TC-ACC-053 | Trial balance invariant: sum of debits = sum of credits | Report balances correctly
- [ ] TC-ACC-054 | Trial balance with zero-balance accounts included | Zero-balance accounts listed with 0.00 balance
- [ ] TC-ACC-055 | Trial balance with opening balances carried forward | Opening balances correctly reflected in trial balance
- [ ] TC-ACC-056 | Trial balance filtered by date range | Only entries within date range included in balances
- [ ] TC-ACC-057 | Trial balance filtered by branch | Branch-specific trial balance returned
- [ ] TC-ACC-058 | Sub-ledger to general ledger reconciliation | Sub-ledger totals match GL control account balance
- [ ] TC-ACC-059 | Customer ledger aging report (AR aging) | Receivables grouped by aging buckets (0-30, 31-60, 61-90, 90+ days)
- [ ] TC-ACC-060 | Supplier ledger aging report (AP aging) | Payables grouped by aging buckets
- [ ] TC-ACC-061 | Multi-currency ledger with FX conversion display | Ledger shows transaction in original currency + base currency equivalent
- [ ] TC-ACC-062 | Ledger with dimension filter (cost center) | Only entries matching cost center returned
- [ ] TC-ACC-063 | Trial balance export to CSV/Excel | File downloaded with correct column mapping
- [ ] TC-ACC-064 | Trial balance for period with no transactions | All accounts show zero balance, debits=credits=0
- [ ] TC-ACC-065 | Verify ledger pagination for large datasets | Entries paginated, total count accurate

## Financial Statements — 15+ Items

- [ ] TC-ACC-070 | Profit & Loss statement: Income - Expense = Net Profit/Loss | P&L correctly calculates net result
- [ ] TC-ACC-071 | Balance Sheet: Total Assets = Total Liabilities + Equity | Balance sheet balances correctly
- [ ] TC-ACC-072 | Cash Flow Statement: Operating activities section | Operating cash flow calculated correctly from P&L + balance sheet changes
- [ ] TC-ACC-073 | Cash Flow Statement: Investing activities section | Investing inflows/outflows correctly classified
- [ ] TC-ACC-074 | Cash Flow Statement: Financing activities section | Financing inflows/outflows correctly classified
- [ ] TC-ACC-075 | Cash Flow Statement: Net change in cash = sum of all sections | Statement balances
- [ ] TC-ACC-076 | Comparative P&L: period-over-period comparison | Two periods displayed side-by-side with variance
- [ ] TC-ACC-077 | Comparative Balance Sheet: period-over-period | Assets, liabilities, equity compared across periods
- [ ] TC-ACC-078 | Budget vs Actual report | Actual amounts compared against budget with variance %
- [ ] TC-ACC-079 | Department-wise P&L | Profit/loss broken down by department/cost center
- [ ] TC-ACC-080 | Branch-wise financial statements | Individual P&L and balance sheet per branch
- [ ] TC-ACC-081 | Consolidated financial statements for multi-branch | Inter-branch eliminations applied, consolidated report accurate
- [ ] TC-ACC-082 | Export P&L to PDF | PDF generated with proper formatting, headers, date range
- [ ] TC-ACC-083 | Export Balance Sheet to CSV | CSV file with correct column mapping
- [ ] TC-ACC-084 | Export Cash Flow Statement to Excel with formulas | Excel file opens with working formulas
- [ ] TC-ACC-085 | Financial statement with date range parameters | Data filtered to specified date range only
- [ ] TC-ACC-086 | Financial statement with zero income/expense period | All values shown as zero, report still renders
- [ ] TC-ACC-087 | Verify retained earnings calculation in Balance Sheet | Retained earnings = opening retained earnings + net profit - dividends

## Fiscal Periods — 10+ Items

- [ ] TC-ACC-090 | Create a new fiscal period | Period created with start/end dates, initially "Open"
- [ ] TC-ACC-091 | Post entry to an open fiscal period | Entry accepted, ledger updated
- [ ] TC-ACC-092 | Lock a fiscal period — prevents new entries | 400 error on attempt to post entry to locked period
- [ ] TC-ACC-093 | Close a fiscal period — generates closing entries | Closing entries created automatically
- [ ] TC-ACC-094 | Year-end closing: transfer net profit/loss to retained earnings | Retained earnings account updated correctly
- [ ] TC-ACC-095 | Re-open a closed period (admin only) | Period status reverted to "Open", entries allowed
- [ ] TC-ACC-096 | Operate across multiple fiscal years simultaneously | Entries accepted in current and next year if open
- [ ] TC-ACC-097 | Fiscal year transition carry-forward | Opening balances for new year match closing balances of prior year
- [ ] TC-ACC-098 | Period reopening audit trail | All period status changes logged with timestamp, user, reason
- [ ] TC-ACC-099 | Prevent deleting a fiscal period with posted entries | 400 error "Cannot delete period with posted entries"
- [ ] TC-ACC-100 | Period lock with pending approvals in queue | Workflow entries blocked until period unlocked

## Bank Reconciliation — 10+ Items

- [ ] TC-ACC-105 | Upload bank statement (CSV/Excel/OFX) | Statement lines parsed and stored
- [ ] TC-ACC-106 | Match bank transaction to ledger entry automatically | Matching based on amount/date/reference succeeds
- [ ] TC-ACC-107 | Identify unmatched bank transactions | Unmatched items listed separately for manual matching
- [ ] TC-ACC-108 | Generate bank reconciliation report | Report shows cleared, uncleared, and unmatched items
- [ ] TC-ACC-109 | Create reconciliation adjustment journal | Adjustment entry posted automatically for differences
- [ ] TC-ACC-110 | Partial reconciliation — reconcile only selected items | Only selected items marked as cleared
- [ ] TC-ACC-111 | Record bank fee via reconciliation | Bank fee entry created as journal entry
- [ ] TC-ACC-112 | Record interest income via reconciliation | Interest entry created as journal entry
- [ ] TC-ACC-113 | Reconciliation with FX differences | FX gain/loss recognized on conversion difference
- [ ] TC-ACC-114 | Reconciliation audit trail | Every match/unmatch/adjustment logged
- [ ] TC-ACC-115 | Manual match of bank statement line to ledger | Match created successfully, balance updated

## Fixed Assets — 10+ Items

- [ ] TC-ACC-120 | Capitalize a new fixed asset | Asset record created with cost, useful life, depreciation method
- [ ] TC-ACC-121 | Straight-line depreciation calculation | Monthly depreciation = cost / useful life in months
- [ ] TC-ACC-122 | Written Down Value (WDV) depreciation calculation | Depreciation = WDV * rate%
- [ ] TC-ACC-123 | Run depreciation for a period | Depreciation entries generated for all eligible assets
- [ ] TC-ACC-124 | Partial year depreciation (asset mid-year) | Depreciation prorated from acquisition date
- [ ] TC-ACC-125 | Asset disposal with gain/loss calculation | Disposal entry posted, gain/loss recognized in P&L
- [ ] TC-ACC-126 | Asset revaluation | Asset carrying value updated, revaluation surplus recorded
- [ ] TC-ACC-127 | Transfer asset between branches | Asset reassigned to new branch, depreciation continues
- [ ] TC-ACC-128 | Asset impairment recognition | Impairment loss recorded, carrying value reduced
- [ ] TC-ACC-129 | Fixed asset register report | All assets listed with cost, accumulated depreciation, NBV
- [ ] TC-ACC-130 | Prevent depreciation run twice in same period | 400 error "Depreciation already run for this period"

## Payroll — 10+ Items

- [ ] TC-ACC-135 | Create employee salary structure | Salary components (basic, HRA, allowances, deductions) defined
- [ ] TC-ACC-136 | Run payroll for a period | Salary calculated for all employees based on salary structure
- [ ] TC-ACC-137 | Generate salary journal entry from payroll run | Journal entry created with salary expense and payable accounts
- [ ] TC-ACC-138 | Tax deduction at source (TDS) calculation | TDS correctly calculated and recorded
- [ ] TC-ACC-139 | Social security contribution calculation | Employer + employee contributions recorded
- [ ] TC-ACC-140 | Payroll register report | Summary of salaries, deductions, net pay for the period
- [ ] TC-ACC-141 | Year-end payroll summary report | Annual totals for each employee
- [ ] TC-ACC-142 | Multi-period payroll run (back-pay) | Payroll processed for previous periods if open
- [ ] TC-ACC-143 | Payroll reversal | Reversal entry created, salary liability adjusted
- [ ] TC-ACC-144 | Payroll with multiple pay frequencies (monthly/weekly) | Different schedules process correctly
- [ ] TC-ACC-145 | Employee salary structure with prorated joining date | Salary calculated from joining date

## Budgets & Cost Centers — 10+ Items

- [ ] TC-ACC-150 | Create budget per account per period | Budget saved with account, amount, fiscal period
- [ ] TC-ACC-151 | Budget vs Actual tracking | Actual amounts compared to budget in reports
- [ ] TC-ACC-152 | Budget variance report | Variance amount and percentage calculated correctly
- [ ] TC-ACC-153 | Create cost center / department | Cost center created with code and description
- [ ] TC-ACC-154 | Define cost allocation rules | Rules defined for distributing costs across cost centers
- [ ] TC-ACC-155 | Cost center P&L statement | Revenue and expenses grouped by cost center
- [ ] TC-ACC-156 | Cost center utilization report | Budget vs actual per cost center
- [ ] TC-ACC-157 | Budget carry-forward to next period | Unused budget carried forward if configured
- [ ] TC-ACC-158 | Budget revision workflow | Revised budget approved and replaces original
- [ ] TC-ACC-159 | Prevent deleting cost center with active transactions | 400 error "Cost center has transactions"

## Manufacturing Accounting — 10+ Items

- [ ] TC-ACC-165 | Raw material consumption journal | Materials issued to production recorded correctly
- [ ] TC-ACC-166 | Work-in-Progress (WIP) valuation | WIP valued at end of period with correct method
- [ ] TC-ACC-167 | Finished goods receipt from production | Finished goods inventory increased, WIP decreased
- [ ] TC-ACC-168 | Manufacturing variance calculation | Standard vs actual cost variance computed
- [ ] TC-ACC-169 | Production order costing | Total cost of production order calculated
- [ ] TC-ACC-170 | By-product accounting | By-product value credited to production cost
- [ ] TC-ACC-171 | Scrap/waste accounting | Scrap value recorded, production cost adjusted
- [ ] TC-ACC-172 | Manufacturing overhead allocation | Overheads allocated to production based on allocation base
- [ ] TC-ACC-173 | Production cost report | Summary of material, labor, overhead costs
- [ ] TC-ACC-174 | Period-end manufacturing closing entries | WIP and FG balances verified and closed

## ECL (Expected Credit Loss) — 10+ Items

- [ ] TC-ACC-180 | ECL provision calculation based on aging | Provision computed using aging-bucket-specific rates
- [ ] TC-ACC-181 | ECL write-off entry | Receivable written off against ECL provision
- [ ] TC-ACC-182 | ECL reversal on recovery | Previously written-off amount recovered, provision reversed
- [ ] TC-ACC-183 | ECL provision schedule report | Opening provision + additions + reversals + write-offs = closing
- [ ] TC-ACC-184 | Configure aging-based ECL rates | Rates configurable per aging bucket (e.g., 2%, 5%, 10%, 50%)
- [ ] TC-ACC-185 | ECL impact on P&L | Provision movement reflected in profit & loss
- [ ] TC-ACC-186 | ECL audit trail | All provision changes logged with reason
- [ ] TC-ACC-187 | Portfolio-level ECL report | ECL summary across all customers / receivables portfolio
- [ ] TC-ACC-188 | ECL with multiple currencies | FX-adjusted ECL computed correctly
- [ ] TC-ACC-189 | Manual ECL override for specific customer | Override saved and used instead of formula-based provision

## Vouchers — 10+ Items

- [ ] TC-ACC-195 | Create payment voucher | Voucher created, cash/bank credited, party debited
- [ ] TC-ACC-196 | Create receipt voucher | Voucher created, cash/bank debited, party credited
- [ ] TC-ACC-197 | Create contra voucher (cash to bank transfer) | Both accounts in same side, balancing entries
- [ ] TC-ACC-198 | Create journal voucher (non-cash adjustment) | Journal voucher created with narration
- [ ] TC-ACC-199 | Voucher numbering sequence — auto-increment | Numbers sequential without gaps per voucher type
- [ ] TC-ACC-200 | Voucher approval workflow | Voucher in "Pending" until approved
- [ ] TC-ACC-201 | Cancel/void a voucher | Voucher marked void, financial effect reversed
- [ ] TC-ACC-202 | Reprint a voucher | Voucher reprint shows same data as original
- [ ] TC-ACC-203 | Void voucher audit trail | Void action logged with user, timestamp, reason
- [ ] TC-ACC-204 | Voucher with attachments (receipt/invoice scan) | Attachment linked to voucher, downloadable
- [ ] TC-ACC-205 | Print voucher with company letterhead | PDF generated with company logo, address, VAT number

## Multi-Currency & FX — 10+ Items

- [ ] TC-ACC-210 | Create foreign currency journal entry | Entry in foreign currency with FX rate, base equivalent stored
- [ ] TC-ACC-211 | Apply FX rate from rate table on entry | Latest rate from table auto-applied
- [ ] TC-ACC-212 | FX revaluation at period end | All foreign balances revalued, gain/loss recognized
- [ ] TC-ACC-213 | Unrealized FX gain/loss calculation | Revaluation gain/loss posted to unrealized FX reserve
- [ ] TC-ACC-214 | Realized FX gain/loss on settlement | Difference between booking rate and settlement rate recognized
- [ ] TC-ACC-215 | Multi-currency trial balance | Balances shown in base currency with original currency column
- [ ] TC-ACC-216 | FX rate history — track rate changes over time | Historical rates available for each currency pair
- [ ] TC-ACC-217 | Import FX rates from external API | Rates fetched and stored automatically
- [ ] TC-ACC-218 | Manual FX rate override for specific transaction | Override rate used instead of system rate
- [ ] TC-ACC-219 | Multi-currency bank reconciliation | Reconciled in both foreign and base currency
- [ ] TC-ACC-220 | FX rate table with effective date range | Rates retrieved based on transaction date
