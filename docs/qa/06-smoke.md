# Smoke Testing Checklist — RhinoKhata Cloud ERP

> Quick post-deployment validation. All items must pass before proceeding to regression.

---

## Authentication & Session

- [ ] Login with valid credentials returns 200 with access + refresh tokens
- [ ] Login with invalid password returns 401
- [ ] Login with disabled user returns 403
- [ ] Logout clears session and invalidates tokens
- [ ] Refresh token endpoint returns new access token
- [ ] Unauthenticated request to protected endpoint returns 401
- [ ] Forbidden resource returns 403
- [ ] OPTIONS request returns 204 with CORS headers

## Health & Dashboard

- [ ] Health endpoint returns 200 with `ok`, `database`, `databaseName`
- [ ] Dashboard bootstrap loads user profile, workspace, and modules
- [ ] Metrics endpoint returns party count, product count, revenue, expenses
- [ ] Schema audit returns 200 with collection validation report

## Parties

- [ ] Create a Customer party returns 201
- [ ] Create a Supplier party returns 201
- [ ] List parties returns paginated results
- [ ] Search party by name returns matching results
- [ ] View party ledger shows transactions with running balance
- [ ] Delete party with no transactions returns 204

## Inventory

- [ ] Create a product with SKU returns 201
- [ ] Create a product category returns 201
- [ ] List products with pagination returns correct structure
- [ ] Search product by name/SKU returns matching results
- [ ] View product detail shows stock quantity
- [ ] Create a stock transfer between godowns
- [ ] Create a purchase order

## Sales

- [ ] Create a sale with invoice_no returns 201 with auto stock decrement
- [ ] List sales with pagination returns correct structure
- [ ] Filter sales by date range returns accurate results
- [ ] Record a payment against a sale
- [ ] Create a sales return (credit note)
- [ ] Delete a sale with no linked payment returns 204

## Purchases

- [ ] Create a purchase with invoice_no returns 201 with auto stock increment
- [ ] List purchases with pagination returns correct structure
- [ ] Record a payment against a purchase
- [ ] Create a purchase return (debit note)

## Expenses

- [ ] Create an expense with category returns 201
- [ ] Create an expense category returns 201
- [ ] List expenses with pagination returns correct structure

## Accounting

- [ ] Record a balanced journal entry returns 201
- [ ] Unbalanced journal entry returns 400
- [ ] General ledger shows posted entries
- [ ] Trial balance is balanced (total debits = total credits)
- [ ] Generate P&L statement for a period
- [ ] Generate balance sheet (assets = liabilities + equity)
- [ ] Bank reconciliation — match statement line

## Reports

- [ ] Executive report returns summary KPIs
- [ ] Detailed report returns line-item data
- [ ] Minimal report returns condensed data
- [ ] Export report to PDF succeeds
- [ ] Scheduled report generates on trigger

## Payments

- [ ] Initiate an eSewa payment returns payment URL
- [ ] Verify a Khalti payment completes successfully

## Billing

- [ ] Trial expired workspace returns 402
- [ ] Plan upgrade changes accessible features

## Mobile API

- [ ] Mobile bootstrap returns 200 (if feature flag enabled)
- [ ] Mobile CRUD — create a customer
- [ ] Mobile sync — pull changes since last sync
- [ ] Mobile bootstrap returns 404 (if feature flag disabled)

## VAT / Tax

- [ ] VAT 13% calculated correctly on a taxable sale
- [ ] VAT return generation returns summary

## Settings

- [ ] Update business profile returns 200
- [ ] Configure fiscal year start date

## Rate Limiting & Security

- [ ] Rate limit exceeded returns 429
- [ ] JWT with tampered signature returns 401
- [ ] Workspace A data inaccessible from workspace B token

## API Contracts

- [ ] All endpoints return correct Content-Type: application/json
- [ ] Error responses include `message` and `code` fields
- [ ] List responses include `count`, `next`, `previous`, `results`
- [ ] CORS preflight OPTIONS returns Access-Control-Allow-Origin
- [ ] Response includes X-Correlation-ID header
