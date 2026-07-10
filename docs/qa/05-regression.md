# Regression Testing Checklist — RhinoKhata Cloud ERP

> Pre-release validation. Tick each item after manual or automated verification.

---

## Authentication

- [ ] User logs in with valid credentials and receives access + refresh tokens
- [ ] Login with invalid email returns 401
- [ ] Login with invalid password returns 401
- [ ] Login with deactivated user returns 403
- [ ] Logout invalidates the access token
- [ ] Logout clears the refresh token cookie
- [ ] Register a new user with valid fields returns 201
- [ ] Register with duplicate email returns 409
- [ ] Register with weak password returns 400
- [ ] Refresh token endpoint returns new access token
- [ ] Refresh with expired refresh token returns 401
- [ ] Refresh with tampered refresh token returns 401
- [ ] Session info endpoint returns current user + workspace
- [ ] Multiple sessions for same user are distinct
- [ ] Force logout from one session does not affect others
- [ ] Platform admin login grants admin claim in JWT
- [ ] Platform admin can impersonate a tenant session
- [ ] Token rotation on refresh invalidates old refresh token
- [ ] Password reset flow completes end-to-end
- [ ] Change password requires current password

## Dashboard

- [ ] Bootstrap endpoint returns user profile, workspace, feature flags, and modules
- [ ] Bootstrap response includes fiscal year and default currency
- [ ] Metrics endpoint returns total parties, products, sales, purchases
- [ ] Metrics endpoint returns current-period revenue and expense totals
- [ ] Health endpoint returns 200 with `ok: true`, database status, database name
- [ ] Health endpoint returns 503 when database is unreachable
- [ ] Dashboard widgets load correct counts after CRUD operations
- [ ] Recent transactions list is accurate and ordered by date desc
- [ ] Low-stock indicator shows products below reorder level
- [ ] Overdue receivables summary matches aged ledger data
- [ ] Due payables summary matches aged ledger data

## Parties

- [ ] Create party of type Customer with all required fields
- [ ] Create party of type Supplier with all required fields
- [ ] Create party of type Both (Customer + Supplier)
- [ ] Create party with optional fields (phone, email, address, PAN/VAT)
- [ ] Create party with duplicate name returns 409
- [ ] Update party name, type, and contact details
- [ ] Delete party with no transactions succeeds
- [ ] Delete party with existing transactions returns 409 (or soft-delete)
- [ ] List parties with pagination (page, limit)
- [ ] Search parties by name fragment
- [ ] Filter parties by type (Customer / Supplier / Both)
- [ ] Order parties by name, created_at, or balance
- [ ] View party detail including current balance
- [ ] Party ledger shows all transactions with running balance
- [ ] Party ledger date range filter works
- [ ] Party ledger export to CSV/Excel
- [ ] Set credit limit on a party
- [ ] Credit check blocks sale when limit exceeded
- [ ] Credit check allows sale within limit
- [ ] Opening balance for party carries into ledger

## Inventory — Products

- [ ] Create product with name, SKU, unit, price
- [ ] Create product with category and godown assignment
- [ ] Create product with HSN/SAC code
- [ ] Create product with opening stock quantity
- [ ] Create product with duplicate SKU returns 409
- [ ] Update product name, price, tax rate
- [ ] Delete product with no transactions succeeds
- [ ] Delete product with transactions returns 409
- [ ] List products with pagination
- [ ] Search products by name or SKU
- [ ] Filter products by category
- [ ] View product detail with current stock level
- [ ] Product stock movement history is accurate
- [ ] Product image upload and retrieval

## Inventory — Categories

- [ ] Create product category with name and description
- [ ] Update category name
- [ ] Delete category with no products succeeds
- [ ] Delete category with products returns 409
- [ ] List categories with product count

## Inventory — Batches

- [ ] Create batch with expiry date and quantity
- [ ] FIFO/LIFO cost layer calculation on stock out
- [ ] Batch-level stock traceability
- [ ] Expired batch flagged in reports

## Inventory — Godowns / Warehouses

- [ ] Create godown with name and address
- [ ] Create nested godown (parent-child hierarchy)
- [ ] Transfer stock between godowns
- [ ] Godown-wise stock report matches physical counts
- [ ] Update godown details

## Inventory — Stock Valuation

- [ ] Average cost method calculates correctly after purchases
- [ ] FIFO cost method calculates correctly on sale
- [ ] Stock valuation report matches ledger
- [ ] Negative stock is prevented (or flagged)

## Inventory — Purchase Orders

- [ ] Create purchase order with line items
- [ ] Purchase order status tracking (draft → confirmed → received)
- [ ] Receive purchase order increments stock
- [ ] Partial receipt of purchase order
- [ ] Cancel purchase order reverts stock

## Inventory — Sales Orders

- [ ] Create sales order with line items
- [ ] Sales order status tracking (draft → confirmed → delivered)
- [ ] Deliver sales order decrements stock
- [ ] Partial delivery of sales order

## Inventory — Stock Transfers

- [ ] Create stock transfer from godown A to godown B
- [ ] Stock transfer updates both godown quantities
- [ ] Stock transfer audit trail
- [ ] Cancel stock transfer reverts quantities

## Sales

- [ ] Create sale with invoice_no and line items
- [ ] Create sale auto-decrements product stock
- [ ] Create sale creates party ledger entry
- [ ] Create sale with zero quantity returns 400
- [ ] Create sale with insufficient stock returns 400
- [ ] Update sale invoice (line item, quantity, price)
- [ ] Update sale adjusts stock and ledger
- [ ] Delete sale reverses stock and ledger
- [ ] Delete sale with linked payment returns 409
- [ ] Create sales return (credit note)
- [ ] Sales return increases stock
- [ ] Sales return updates party ledger
- [ ] Generate sales invoice PDF
- [ ] Record payment against sale
- [ ] Full payment marks sale as paid
- [ ] Partial payment leaves balance due
- [ ] Over-payment returns 400 or creates credit
- [ ] Credit check on sale creation
- [ ] List sales with pagination, date range, and status filter
- [ ] Sales summary by customer, product, or period

## Purchases

- [ ] Create purchase with invoice_no and line items
- [ ] Create purchase auto-increments product stock
- [ ] Create purchase creates party ledger entry
- [ ] Create purchase with zero quantity returns 400
- [ ] Update purchase adjusts stock and ledger
- [ ] Delete purchase reverses stock and ledger
- [ ] Delete purchase with linked payment returns 409
- [ ] Create purchase return (debit note)
- [ ] Purchase return decrements stock
- [ ] Goods Receipt Note (GRN) creation
- [ ] GRN links to purchase order
- [ ] Supplier invoice matching with GRN
- [ ] Record payment against purchase
- [ ] List purchases with pagination, date range, and status
- [ ] Purchase summary by supplier, product, or period

## Expenses

- [ ] Create expense with amount, category, and date
- [ ] Create expense with attachment
- [ ] Update expense description, amount, or category
- [ ] Delete expense reverses accounting entry
- [ ] Create expense category
- [ ] Update expense category name
- [ ] Delete expense category with no expenses succeeds
- [ ] Delete expense category with expenses returns 409
- [ ] List expenses with pagination and date range
- [ ] Filter expenses by category
- [ ] Expense summary by category and period
- [ ] Recurring expense auto-creation

## Accounting — Core

- [ ] Create journal entry with balanced debits and credits
- [ ] Create journal entry with unbalanced entries returns 400
- [ ] Create journal entry with 3+ lines (compound entry)
- [ ] Update journal entry (reversible or locked)
- [ ] Delete journal entry reverses all ledger posts
- [ ] General ledger shows all posted entries
- [ ] Ledger account detail with running balance
- [ ] Trial balance report — total debits equals total credits
- [ ] Trial balance includes opening balances
- [ ] Profit & Loss statement for a period
- [ ] P&L matches revenue — expense
- [ ] Balance Sheet — assets = liabilities + equity
- [ ] Balance Sheet shows retained earnings
- [ ] Fiscal period creation and locking
- [ ] Locked fiscal period rejects new entries
- [ ] Open / close fiscal period
- [ ] Bank reconciliation — match statement lines
- [ ] Bank reconciliation — flagged unmatched items
- [ ] Budget creation against ledger accounts
- [ ] Budget vs actual report
- [ ] Cost center creation and allocation
- [ ] Cost center P&L report
- [ ] Fixed asset register — acquisition entry
- [ ] Fixed asset depreciation — straight-line calculation
- [ ] Fixed asset depreciation — reducing balance method
- [ ] Fixed asset disposal entry
- [ ] Payroll journal posting (salary, deductions, employer contributions)
- [ ] Payroll register report
- [ ] Expected Credit Loss (ECL) calculation on receivables
- [ ] ECL provision journal entry
- [ ] Manufacturing journal — raw material consumption
- [ ] Manufacturing journal — finished goods output
- [ ] Branch accounting — inter-branch transactions
- [ ] Branch trial balance consolidation
- [ ] Dimension journal — tagging with custom dimensions
- [ ] Dimension journal — filtered reports by dimension
- [ ] Atomic journal — all-or-nothing posting
- [ ] Atomic journal rollback on failure
- [ ] Audit trail — every entry has created_by, created_at, changed_by
- [ ] Audit trail — immutable history (no hard delete of journal lines)

## VAT / Tax

- [ ] VAT 13% calculated correctly on taxable sale
- [ ] VAT 13% calculated correctly on taxable purchase
- [ ] VAT-exempt products bypass tax calculation
- [ ] VAT return generation matches input/output tax
- [ ] TDS deduction on eligible transactions
- [ ] TDS certificate generation
- [ ] TDS return filing summary
- [ ] Sales tax register report
- [ ] Purchase tax register report

## Reports

- [ ] Executive report — summary KPIs for a period
- [ ] Executive report — comparison with previous period
- [ ] Detailed report — line-item drill-down
- [ ] Minimal report — condensed view for print
- [ ] Export report to PDF
- [ ] Export report to Excel / CSV
- [ ] Schedule report generation (daily, weekly, monthly)
- [ ] Scheduled report delivery via email
- [ ] Materialized view refresh for large datasets
- [ ] Materialized view returns correct aggregated data

## Payments

- [ ] Initiate eSewa payment returns payment URL
- [ ] Verify eSewa payment completes order
- [ ] eSewa payment failure returns appropriate error
- [ ] Initiate Khalti payment returns payment URL
- [ ] Verify Khalti payment completes order
- [ ] Khalti payment failure returns appropriate error
- [ ] Duplicate payment verification returns idempotent result
- [ ] Payment ledger entry created on successful verification

## Billing

- [ ] Trial workspace created with expiration date
- [ ] Trial expiration flags workspace as expired
- [ ] Expired workspace returns 402 Payment Required
- [ ] Payment gating blocks all write operations on 402
- [ ] Payment gating allows login and billing page
- [ ] Plan upgrade changes feature flags
- [ ] Plan downgrade restricts access to gated features
- [ ] Invoice generation for subscription payment
- [ ] Billing history for past payments
- [ ] Coupon / discount application on plan change

## Feature Flags

- [ ] Mobile flag enables mobile API endpoints
- [ ] Billing flag controls payment gating behaviour
- [ ] Reports flag enables report generation endpoints
- [ ] Feature flag toggle takes effect without restart
- [ ] Feature flag audit log

## Mobile API

- [ ] Mobile bootstrap returns workspace schema
- [ ] Mobile bootstrap includes last-sync timestamp
- [ ] Mobile CRUD — create customer via mobile endpoint
- [ ] Mobile CRUD — list products
- [ ] Mobile CRUD — create sale
- [ ] Mobile sync — pull changes since last sync
- [ ] Mobile sync — push offline transactions
- [ ] Mobile conflict resolution (server wins / merge)

## Settings

- [ ] Update business profile (name, address, logo)
- [ ] Set fiscal year start date
- [ ] Configure invoice numbering pattern
- [ ] Configure invoice tax defaults
- [ ] Configure tax settings (VAT rate, TDS rate)
- [ ] Configure notification preferences (email, in-app)
- [ ] Security — enable/disable 2FA
- [ ] Security — view active sessions
- [ ] Security — revoke a session
- [ ] Change workspace timezone
- [ ] Configure default currency

## Platform Admin

- [ ] Owner setup — create initial platform owner account
- [ ] Owner setup — idempotent (cannot create second owner)
- [ ] Tenant management — list all workspaces
- [ ] Tenant management — suspend a workspace
- [ ] Tenant management — activate a suspended workspace
- [ ] Tenant management — delete a workspace
- [ ] Tenant management — view workspace usage metrics
- [ ] Flag management — create feature flag
- [ ] Flag management — toggle flag globally
- [ ] Flag management — toggle flag per tenant
- [ ] Ticket / support session management
- [ ] Platform admin audit log

## Security

- [ ] JWT with valid signature is accepted
- [ ] JWT with expired signature returns 401
- [ ] JWT with tampered payload returns 401
- [ ] JWT with wrong issuer is rejected
- [ ] Permission enforcement — user without role gets 403
- [ ] Permission enforcement — read-only user cannot write
- [ ] Workspace isolation — tenant A cannot access tenant B data
- [ ] Workspace isolation — URL parameter injection returns 403
- [ ] Rate limiting — >N requests/minute returns 429
- [ ] Rate limiting — different limits for auth vs API endpoints
- [ ] Session revocation — revoked token rejected immediately
- [ ] Session revocation — other sessions stay valid
- [ ] CORS — allowed origin returns correct headers
- [ ] CORS — disallowed origin returns no ACAO header
- [ ] SQL injection attempts are sanitized

## Schema Audit

- [ ] Collection validation — all required fields present in MongoDB
- [ ] Collection validation — index coverage check
- [ ] Schema migration runs without data loss
- [ ] Schema audit endpoint returns 200 with report
- [ ] Schema drift is detected and reported

## API

- [ ] 200 returned for successful GET
- [ ] 201 returned for successful POST (creation)
- [ ] 204 returned for successful DELETE
- [ ] 400 returned for validation errors
- [ ] 401 returned for unauthenticated request
- [ ] 403 returned for unauthorized access
- [ ] 404 returned for non-existent resource
- [ ] 409 returned for conflict (duplicate, referential integrity)
- [ ] 422 returned for unprocessable entity
- [ ] 429 returned for rate limit exceeded
- [ ] 500 returned for internal server error (no stack leak)
- [ ] CORS preflight OPTIONS returns 204 with ACA headers
- [ ] CORS preflight includes Access-Control-Allow-Methods
- [ ] CORS preflight includes Access-Control-Allow-Headers
- [ ] Response includes X-Correlation-ID header
- [ ] Response includes X-Request-ID for tracing
- [ ] Correlation ID is propagated across microservice calls
- [ ] Pagination — ?page=1&limit=20 returns 20 items
- [ ] Pagination — ?page=-1 returns 400
- [ ] Pagination — ?limit=999 returns 400 (above max)
- [ ] Search — ?search=term filters by name/SKU
- [ ] Search — empty search returns all (paginated)
- [ ] Ordering — ?ordering=name sorts ascending
- [ ] Ordering — ?ordering=-name sorts descending
- [ ] Date range filter works on all list endpoints
