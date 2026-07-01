# User Acceptance Testing (UAT) Checklist — RhinoKhata Cloud ERP

> End-to-end business flow scenarios for client sign-off. Each scenario must pass in full before acceptance.

---

## UAT-001: Company Onboarding & Dashboard

| Field | Value |
|---|---|
| **ID** | UAT-001 |
| **Scenario** | Create Company → Login → Dashboard visible |
| **Preconditions** | No existing workspace for this company |
| **Steps** | 1. Register new company with name, email, password<br>2. Verify registration email (if applicable)<br>3. Login with created credentials<br>4. Observe dashboard bootstrap response<br>5. Verify metrics, recent transactions, and health widgets |
| **Expected Outcome** | Dashboard loads with zero-state metrics, health OK, bootstrap returns workspace + user profile |
| **Sign-off** | ☐ |

## UAT-002: Customer Sale & Payment Lifecycle

| Field | Value |
|---|---|
| **ID** | UAT-002 |
| **Scenario** | Create Customer → Create Sale → Receive Payment → Ledger updated |
| **Preconditions** | Logged into active workspace with Sales module enabled |
| **Steps** | 1. Create a Customer party (type: Customer)<br>2. Create a Sale with invoice_no and at least one line item<br>3. Verify stock decremented for the sold product<br>4. Record a full payment against the sale<br>5. View customer ledger — verify debit (sale) and credit (payment)<br>6. Verify sale status changes to paid |
| **Expected Outcome** | Ledger reflects sale and payment; stock reduced; sale marked paid |
| **Sign-off** | ☐ |

## UAT-003: Supplier Purchase & Payment Lifecycle

| Field | Value |
|---|---|
| **ID** | UAT-003 |
| **Scenario** | Create Supplier → Create Purchase → Make Payment → Ledger updated |
| **Preconditions** | Logged into active workspace with Purchases module enabled |
| **Steps** | 1. Create a Supplier party (type: Supplier)<br>2. Create a Purchase with invoice_no and line items<br>3. Verify stock incremented for purchased product<br>4. Record a payment against the purchase<br>5. View supplier ledger — verify credit (purchase) and debit (payment)<br>6. Verify purchase status changes to paid |
| **Expected Outcome** | Ledger reflects purchase and payment; stock increased; purchase marked paid |
| **Sign-off** | ☐ |

## UAT-004: Product Stock In & Out

| Field | Value |
|---|---|
| **ID** | UAT-004 |
| **Scenario** | Create Product → Stock In → Sell Product → Stock Reduced |
| **Preconditions** | Inventory module enabled; godown exists |
| **Steps** | 1. Create a product with opening stock = 100<br>2. Verify product detail shows stock = 100<br>3. Create a sale of 10 units of the product<br>4. Verify product stock now = 90<br>5. Create a purchase return of 5 units<br>6. Verify product stock now = 95 |
| **Expected Outcome** | Stock quantities reflect all inventory movements accurately |
| **Sign-off** | ☐ |

## UAT-005: Accounting — Journal, Trial Balance, P&L

| Field | Value |
|---|---|
| **ID** | UAT-005 |
| **Scenario** | Create Journal Entry → Trial Balance balanced → P&L correct |
| **Preconditions** | Chart of accounts exists; fiscal period open |
| **Steps** | 1. Create a revenue journal entry (Dr Bank, Cr Sales Revenue)<br>2. Create an expense journal entry (Dr Rent Expense, Cr Bank)<br>3. Generate Trial Balance — verify debits = credits<br>4. Generate P&L — verify Net Profit = Revenue − Expenses<br>5. Generate Balance Sheet — verify Assets = Liabilities + Equity |
| **Expected Outcome** | All three reports are balanced and consistent with posted entries |
| **Sign-off** | ☐ |

## UAT-006: Billing Gating — Payment Required

| Field | Value |
|---|---|
| **ID** | UAT-006 |
| **Scenario** | Enable Billing Automation → Workspace Expires → Payment Required (402) |
| **Preconditions** | Billing Automation flag enabled; trial period set to short duration (e.g. 1 day) |
| **Steps** | 1. Create a new workspace with trial enabled<br>2. Wait for trial expiration (or manually trigger)<br>3. Attempt to create a sale<br>4. Verify 402 Payment Required response<br>5. Attempt to access dashboard — verify login and billing page accessible<br>6. Complete payment / upgrade plan<br>7. Verify write operations resume |
| **Expected Outcome** | 402 blocks writes; login and billing remain accessible; payment restores full access |
| **Sign-off** | ☐ |

## UAT-007: Role-Based Permission Enforcement

| Field | Value |
|---|---|
| **ID** | UAT-007 |
| **Scenario** | Create User with Limited Role → Verify Permission Enforcement |
| **Preconditions** | Platform admin access; at least one additional user |
| **Steps** | 1. Create a role with read-only permission (e.g. Viewer)<br>2. Create a user and assign the Viewer role<br>3. Login as the new user<br>4. Attempt GET on parties — verify 200<br>5. Attempt POST to create a party — verify 403<br>6. Attempt DELETE a party — verify 403<br>7. Attempt access to Settings — verify 403 |
| **Expected Outcome** | Read-only user can view data but all write/delete operations return 403 |
| **Sign-off** | ☐ |

## UAT-008: Report Export to PDF

| Field | Value |
|---|---|
| **ID** | UAT-008 |
| **Scenario** | Create Report Executive → Export PDF |
| **Preconditions** | Transactions exist in the current fiscal period |
| **Steps** | 1. Navigate to Executive Report<br>2. Set date range for the period<br>3. Verify KPIs load (revenue, expenses, profit, counts)<br>4. Click Export → PDF<br>5. Verify PDF downloads with correct data, logo, and date<br>6. Verify PDF is not blank and is properly formatted |
| **Expected Outcome** | PDF exports with full executive summary, branded with company logo |
| **Sign-off** | ☐ |

## UAT-009: Mobile — Login, Sync, Offline Access

| Field | Value |
|---|---|
| **ID** | UAT-009 |
| **Scenario** | Mobile Login → Sync Data → Offline Access |
| **Preconditions** | Mobile feature flag enabled; mobile app installed |
| **Steps** | 1. Login via mobile API with valid credentials<br>2. Bootstrap endpoint returns workspace schema<br>3. Pull latest data via sync endpoint<br>4. Disconnect network (airplane mode)<br>5. Access previously loaded data from local cache<br>6. Create a transaction offline<br>7. Reconnect — push offline transactions via sync<br>8. Verify server reflects the offline-created transaction |
| **Expected Outcome** | Offline transactions sync to server without data loss or duplication |
| **Sign-off** | ☐ |

## UAT-010: Full Fiscal Year Cycle

| Field | Value |
|---|---|
| **ID** | UAT-010 |
| **Scenario** | Full Fiscal Year: Opening Balance → Transactions → Closing |
| **Preconditions** | Fiscal year defined; opening balances posted |
| **Steps** | 1. Verify opening balances in Trial Balance<br>2. Post sales, purchases, expenses, and journal entries throughout the year<br>3. Generate quarterly P&L reports<br>4. At year-end, lock the fiscal period<br>5. Generate final Trial Balance, P&L, Balance Sheet<br>6. Verify retained earnings transfers to equity<br>7. Open new fiscal year with closing balances as opening |
| **Expected Outcome** | Year-end reports balance; retained earnings flow correctly; new year opens with correct opening balances |
| **Sign-off** | ☐ |

## UAT-011: Sales Return (Credit Note) Flow

| Field | Value |
|---|---|
| **ID** | UAT-011 |
| **Scenario** | Customer returns goods → Credit note issued → Stock restored |
| **Preconditions** | An existing sale with delivered status |
| **Steps** | 1. Create a sales return referencing the original sale invoice<br>2. Verify credit note is generated with negative amount<br>3. Verify product stock increases by returned quantity<br>4. Verify customer ledger shows the credit<br>5. Verify original sale invoice shows return reference |
| **Expected Outcome** | Credit note posted; stock corrected; customer ledger updated |
| **Sign-off** | ☐ |

## UAT-012: Purchase Return (Debit Note) Flow

| Field | Value |
|---|---|
| **ID** | UAT-012 |
| **Scenario** | Supplier return → Debit note issued → Stock reduced |
| **Preconditions** | An existing purchase with received status |
| **Steps** | 1. Create a purchase return referencing the original purchase invoice<br>2. Verify debit note is generated with negative amount<br>3. Verify product stock decreases by returned quantity<br>4. Verify supplier ledger shows the debit |
| **Expected Outcome** | Debit note posted; stock corrected; supplier ledger updated |
| **Sign-off** | ☐ |

## UAT-013: Bank Reconciliation

| Field | Value |
|---|---|
| **ID** | UAT-013 |
| **Scenario** | Upload bank statement → Match transactions → Reconcile |
| **Preconditions** | Bank account exists in chart of accounts; transactions posted to bank account |
| **Steps** | 1. Upload bank statement CSV (or enter statement lines manually)<br>2. System matches transaction based on amount and date<br>3. Manually match any unmatched items<br>4. Flag a fraudulent unmatched item<br>5. Confirm reconciliation<br>6. Verify reconciled balance matches bank statement closing balance |
| **Expected Outcome** | Reconciliation report shows matched, unmatched, and flagged items |
| **Sign-off** | ☐ |

## UAT-014: Budget vs Actual

| Field | Value |
|---|---|
| **ID** | UAT-014 |
| **Scenario** | Set budget → Post transactions → Compare actual vs budget |
| **Preconditions** | Chart of accounts with revenue and expense accounts |
| **Steps** | 1. Create a budget for a revenue account (e.g. Sales Revenue: 1,000,000)<br>2. Create a budget for an expense account (e.g. Rent: 120,000)<br>3. Post transactions against these accounts<br>4. Generate Budget vs Actual report<br>5. Verify variances are calculated correctly<br>6. Verify percentage utilisation shown |
| **Expected Outcome** | Report shows budgeted amount, actual amount, variance, and % used |
| **Sign-off** | ☐ |

## UAT-015: Fixed Asset — Acquisition to Disposal

| Field | Value |
|---|---|
| **ID** | UAT-015 |
| **Scenario** | Acquire fixed asset → Depreciate → Dispose |
| **Preconditions** | Fixed asset module enabled; chart of accounts includes asset accounts |
| **Steps** | 1. Record fixed asset acquisition (Dr Asset, Cr Bank)<br>2. Set depreciation method (straight-line, 5 years)<br>3. Run monthly depreciation — verify journal entry created<br>4. Check accumulated depreciation balance<br>5. Dispose asset part-way through useful life<br>6. Verify gain/loss on disposal calculated |
| **Expected Outcome** | Asset register tracks cost, depreciation, and net book value correctly |
| **Sign-off** | ☐ |

## UAT-016: Payroll Processing

| Field | Value |
|---|---|
| **ID** | UAT-016 |
| **Scenario** | Create employee → Run payroll → Post journal |
| **Preconditions** | Employee records exist; salary structure defined |
| **Steps** | 1. Create employee with salary, tax, and deduction components<br>2. Run payroll for a period<br>3. Verify payslip shows gross, deductions, and net<br>4. Post payroll journal (Dr Salary Expense, Cr Bank, Cr Tax Payable)<br>5. Verify ledger entries for salary expense and liabilities<br>6. Generate payroll register report |
| **Expected Outcome** | Payroll journal posts correctly; payslip and register are accurate |
| **Sign-off** | ☐ |

## UAT-017: ECL Provisioning

| Field | Value |
|---|---|
| **ID** | UAT-017 |
| **Scenario** | Aging receivables → ECL calculation → Provision journal |
| **Preconditions** | Outstanding receivables with aging buckets |
| **Steps** | 1. View accounts receivable aging report<br>2. Apply ECL rates per aging bucket (e.g. 30 days: 2%, 60 days: 5%, 90+: 20%)<br>3. System calculates expected credit loss<br>4. Post ECL provision journal (Dr Bad Debt Expense, Cr ECL Allowance)<br>5. Verify ECL allowance on balance sheet |
| **Expected Outcome** | ECL calculated consistently; provision matches expected loss |
| **Sign-off** | ☐ |

## UAT-018: Manufacturing — Raw Material to Finished Good

| Field | Value |
|---|---|
| **ID** | UAT-018 |
| **Scenario** | Create BOM → Issue raw materials → Produce finished good |
| **Preconditions** | Raw material products exist; finished good product defined |
| **Steps** | 1. Create Bill of Materials (BOM) for finished good<br>2. Issue raw materials from stock (Dr WIP, Cr Raw Material Stock)<br>3. Manufacture finished goods (Dr Finished Good Stock, Cr WIP)<br>4. Verify raw material stock reduced<br>5. Verify finished good stock increased<br>6. Check cost of goods manufactured |
| **Expected Outcome** | BOM consumption matches output; stock movements recorded accurately |
| **Sign-off** | ☐ |

## UAT-019: Inter-Branch Transactions

| Field | Value |
|---|---|
| **ID** | UAT-019 |
| **Scenario** | Create branches → Transfer inventory → Consolidate reports |
| **Preconditions** | Multiple branches configured; inventory exists in branch A |
| **Steps** | 1. Create Branch A and Branch B<br>2. Transfer stock from Branch A to Branch B<br>3. Verify branch A stock decreased; branch B stock increased<br>4. Post inter-branch journal entry (Dr Branch B, Cr Branch A)<br>5. Generate consolidated trial balance<br>6. Generate branch-wise P&L |
| **Expected Outcome** | Inter-branch transfers net to zero in consolidation; branch reports are accurate |
| **Sign-off** | ☐ |

## UAT-020: Multi-Currency Transaction

| Field | Value |
|---|---|
| **ID** | UAT-020 |
| **Scenario** | Set foreign currency → Create invoice in foreign currency → Revalue |
| **Preconditions** | Multi-currency enabled; exchange rate configured |
| **Steps** | 1. Set up foreign currency (USD)<br>2. Create a sale in USD with exchange rate<br>3. Verify local currency equivalent calculated<br>4. Record payment in foreign currency<br>5. Run currency revaluation at period end<br>6. Verify exchange gain/loss posted |
| **Expected Outcome** | Foreign transactions translate correctly; exchange differences accounted |
| **Sign-off** | ☐ |

## UAT-021: VAT Return Filing

| Field | Value |
|---|---|
| **ID** | UAT-021 |
| **Scenario** | Generate VAT return → Verify input/output tax → File return |
| **Preconditions** | Taxable sales and purchases exist in the period |
| **Steps** | 1. Verify output VAT on sales register<br>2. Verify input VAT on purchase register<br>3. Generate VAT return for the period<br>4. Verify output VAT − input VAT = net VAT payable<br>5. File VAT return — mark as submitted<br>6. Verify return status changes to filed |
| **Expected Outcome** | VAT return matches registers; net payable correct; filing updates status |
| **Sign-off** | ☐ |

## UAT-022: TDS Compliance

| Field | Value |
|---|---|
| **ID** | UAT-022 |
| **Scenario** | Create TDS-liable transaction → Deduct TDS → Generate certificate |
| **Preconditions** | TDS configuration active; supplier with PAN on file |
| **Steps** | 1. Create a purchase from a TDS-liable supplier<br>2. Verify TDS deducted at configured rate<br>3. Verify net payment = invoice amount − TDS<br>4. Verify TDS payable liability created<br>5. Generate TDS certificate for the supplier<br>6. Generate TDS return summary |
| **Expected Outcome** | TDS deducted correctly; certificate generated; return summary matches |
| **Sign-off** | ☐ |

## UAT-023: Stock Valuation — FIFO

| Field | Value |
|---|---|
| **ID** | UAT-023 |
| **Scenario** | Purchase at different costs → Sell → FIFO cost applied |
| **Preconditions** | Inventory valuation method set to FIFO |
| **Steps** | 1. Purchase 10 units @ 100<br>2. Purchase 10 units @ 120<br>3. Sell 12 units<br>4. Verify COGS = (10 × 100) + (2 × 120) = 1,240<br>5. Verify remaining stock valued at 8 × 120 = 960 |
| **Expected Outcome** | FIFO cost layer consumed in order; COGS and closing stock correct |
| **Sign-off** | ☐ |

## UAT-024: Stock Valuation — Average Cost

| Field | Value |
|---|---|
| **ID** | UAT-024 |
| **Scenario** | Purchase at different costs → Sell → Average cost applied |
| **Preconditions** | Inventory valuation method set to Average |
| **Steps** | 1. Purchase 10 units @ 100 (total 1,000)<br>2. Purchase 10 units @ 120 (total 1,200)<br>3. Average cost = (1,000 + 1,200) / 20 = 110<br>4. Sell 12 units<br>5. Verify COGS = 12 × 110 = 1,320<br>6. Verify remaining stock = 8 × 110 = 880 |
| **Expected Outcome** | Average cost recalculated after each purchase; COGS and closing stock correct |
| **Sign-off** | ☐ |

## UAT-025: GST / HSN Code Validation

| Field | Value |
|---|---|
| **ID** | UAT-025 |
| **Scenario** | Create product with HSN → Sale with HSN → Return with same HSN |
| **Preconditions** | HSN/SAC codes configured in system |
| **Steps** | 1. Create product with HSN code 84713000<br>2. Create a sale invoice showing HSN on line items<br>3. Verify HSN appears on invoice PDF<br>4. Create a sales return referencing the invoice<br>5. Verify HSN code carries to credit note<br>6. Generate HSN-wise summary report |
| **Expected Outcome** | HSN codes propagate through documents; summary report groups by HSN |
| **Sign-off** | ☐ |

## UAT-026: Workspace Suspension by Platform Admin

| Field | Value |
|---|---|
| **ID** | UAT-026 |
| **Scenario** | Admin suspends workspace → Tenant locked out → Admin reactivates |
| **Preconditions** | Platform admin account; tenant workspace exists |
| **Steps** | 1. Login as platform admin<br>2. Navigate to tenant management<br>3. Suspend the tenant workspace<br>4. Attempt login as tenant user — verify 403 with suspension message<br>5. Reactivate workspace via admin panel<br>6. Attempt login as tenant user — verify successful login |
| **Expected Outcome** | Suspended workspace blocks all access; reactivation restores access |
| **Sign-off** | ☐ |

## UAT-027: Audit Trail Immutability

| Field | Value |
|---|---|
| **ID** | UAT-027 |
| **Scenario** | Post journal → Attempt to hard-delete → Verify audit trail |
| **Preconditions** | Accounting module enabled |
| **Steps** | 1. Post a journal entry<br>2. Note the created_by and created_at timestamps<br>3. Attempt to delete the journal entry directly from the database<br>4. Verify that the audit trail entry still exists<br>5. Via UI, reverse the entry (not delete)<br>6. Verify reversal entry shows in audit trail with reference to original |
| **Expected Outcome** | No hard deletion of journal entries; reversals are linked and traceable |
| **Sign-off** | ☐ |

## UAT-028: Idempotent Payment Verification

| Field | Value |
|---|---|
| **ID** | UAT-028 |
| **Scenario** | Initiate payment → Verify twice → Same result |
| **Preconditions** | Payment gateway configured (eSewa / Khalti) |
| **Steps** | 1. Initiate a payment and obtain transaction ID<br>2. Call verify endpoint with the transaction ID<br>3. Call verify endpoint again with the same transaction ID<br>4. Verify both responses are identical<br>5. Verify only one payment ledger entry was created |
| **Expected Outcome** | Duplicate verification returns identical result; no double-entry |
| **Sign-off** | ☐ |

## UAT-029: Scheduled Report Delivery

| Field | Value |
|---|---|
| **ID** | UAT-029 |
| **Scenario** | Schedule report → Verify generation → Confirm email delivery |
| **Preconditions** | Reports module enabled; email server configured |
| **Steps** | 1. Create a scheduled report (daily executive summary)<br>2. Set recipients list<br>3. Trigger scheduled generation (or wait for cron)<br>4. Verify report PDF generated and stored<br>5. Verify email sent to all recipients with attachment<br>6. Verify report content matches live data |
| **Expected Outcome** | Scheduled report generates and delivers on time with accurate data |
| **Sign-off** | ☐ |

## UAT-030: Feature Flag — Mobile API Gate

| Field | Value |
|---|---|
| **ID** | UAT-030 |
| **Scenario** | Disable mobile flag → Mobile API returns 404 → Enable → Works |
| **Preconditions** | Platform admin access; feature flag management available |
| **Steps** | 1. Disable the `mobile` feature flag<br>2. Call mobile bootstrap endpoint — verify 404<br>3. Enable the `mobile` feature flag<br>4. Call mobile bootstrap endpoint — verify 200<br>5. Verify feature flag audit log updated |
| **Expected Outcome** | Feature flag toggles gate mobile endpoints without restart |
| **Sign-off** | ☐ |

## UAT-031: Search with Pagination & Ordering

| Field | Value |
|---|---|
| **ID** | UAT-031 |
| **Scenario** | Search across modules → Verify pagination, ordering, filtering |
| **Preconditions** | At least 50 products exist |
| **Steps** | 1. Search products with `?search=laptop&page=1&limit=10`<br>2. Verify 10 results returned<br>3. Verify `count` shows total matching results<br>4. Verify `next` and `previous` URLs correct<br>5. Order by `?ordering=-price` — verify descending price<br>6. Filter by category — verify only matching category returned |
| **Expected Outcome** | Consistent pagination, ordering, and filtering across all list endpoints |
| **Sign-off** | ☐ |

## UAT-032: CORS Preflight & Cross-Origin

| Field | Value |
|---|---|
| **ID** | UAT-032 |
| **Scenario** | Allow origin → Disallow origin → Verify CORS headers |
| **Preconditions** | CORS configuration set in environment |
| **Steps** | 1. Send OPTIONS request from allowed origin<br>2. Verify 204 with Access-Control-Allow-Origin: allowed-origin<br>3. Verify Access-Control-Allow-Methods header present<br>4. Send OPTIONS request from disallowed origin<br>5. Verify no Access-Control-Allow-Origin header<br>6. Send GET from disallowed origin — verify response still works but no ACAO |
| **Expected Outcome** | Allowed origins get CORS headers; disallowed origins blocked at browser level |
| **Sign-off** | ☐ |

## UAT-033: Rate Limiting — Burst Protection

| Field | Value |
|---|---|
| **ID** | UAT-033 |
| **Scenario** | Exceed rate limit → 429 → Wait → Requests succeed again |
| **Preconditions** | Rate limiter configured (e.g. 100 requests/min) |
| **Steps** | 1. Send 101 requests to a single endpoint within 1 minute<br>2. Verify request 101 returns 429 Too Many Requests<br>3. Check Retry-After header present<br>4. Wait for the rate limit window to reset<br>5. Send a new request — verify 200 |
| **Expected Outcome** | Rate limiter enforces limit; 429 includes Retry-After; window resets correctly |
| **Sign-off** | ☐ |

## UAT-034: Correlation ID Propagation

| Field | Value |
|---|---|
| **ID** | UAT-034 |
| **Scenario** | Send request with correlation ID → Verify header in response → Trace through services |
| **Preconditions** | Correlation ID middleware enabled |
| **Steps** | 1. Send a request with X-Correlation-ID header (UUID)<br>2. Verify response includes the same X-Correlation-ID<br>3. Send a request without correlation ID<br>4. Verify system generates a new correlation ID<br>5. Verify response includes the generated correlation ID |
| **Expected Outcome** | Every request gets a correlation ID; client-supplied IDs are preserved |
| **Sign-off** | ☐ |

## UAT-035: Notification — Trigger on Sale Creation

| Field | Value |
|---|---|
| **ID** | UAT-035 |
| **Scenario** | Create sale → Verify notification generated → Read notification |
| **Preconditions** | Notifications module enabled |
| **Steps** | 1. Configure notification for sale creation<br>2. Create a new sale<br>3. Verify a notification is generated<br>4. Open notification list — verify new notification appears<br>5. Click notification — verify it navigates to the sale<br>6. Verify notification marked as read |
| **Expected Outcome** | Sale creation triggers notification; notification is actionable |
| **Sign-off** | ☐ |

## UAT-036: Invoice Customisation

| Field | Value |
|---|---|
| **ID** | UAT-036 |
| **Scenario** | Configure invoice template → Generate invoice → Verify customisation |
| **Preconditions** | Invoice configuration settings available |
| **Steps** | 1. Set custom invoice prefix (e.g. INV-2026-)<br>2. Upload company logo<br>3. Add terms & conditions text<br>4. Create a sale with auto-generated invoice_no<br>5. Verify invoice_no uses configured prefix<br>6. Generate PDF invoice — verify logo, terms, and formatting |
| **Expected Outcome** | Invoice reflects all customisations; PDF is properly formatted |
| **Sign-off** | ☐ |

## UAT-037: Opening Balance Migration

| Field | Value |
|---|---|
| **ID** | UAT-037 |
| **Scenario** | Import opening balances → Verify trial balance → Begin transactions |
| **Preconditions** | New fiscal year created; no transactions exist |
| **Steps** | 1. Upload opening balance CSV (or enter manually) for all accounts<br>2. Verify total debits = total credits<br>3. Generate opening Trial Balance — verify balances match import<br>4. Create a transaction<br>5. Generate Trial Balance again — verify opening + transactions = current |
| **Expected Outcome** | Opening balances import correctly; trial balance remains balanced |
| **Sign-off** | ☐ |

## UAT-038: Concurrent Session Handling

| Field | Value |
|---|---|
| **ID** | UAT-038 |
| **Scenario** | Login from two devices → Both active → Revoke one |
| **Preconditions** | Session management supports multiple sessions |
| **Steps** | 1. Login from device A<br>2. Login from device B (same user)<br>3. Verify both sessions active in session list<br>4. Revoke device A session<br>5. Verify device A gets 401 on next request<br>6. Verify device B remains active |
| **Expected Outcome** | Multiple concurrent sessions supported; individual session revocation works |
| **Sign-off** | ☐ |

## UAT-039: Data Export — All Modules

| Field | Value |
|---|---|
| **ID** | UAT-039 |
| **Scenario** | Export parties, products, ledger → Verify CSV/Excel format |
| **Preconditions** | Data exists in all modules |
| **Steps** | 1. Export parties list as CSV<br>2. Verify CSV headers match API fields<br>3. Export products list as Excel<br>4. Verify Excel has correct sheet name and columns<br>5. Export party ledger as CSV<br>6. Verify running balance column is correct |
| **Expected Outcome** | All exports produce valid files with correct column mapping |
| **Sign-off** | ☐ |

## UAT-040: Error Response Consistency

| Field | Value |
|---|---|
| **ID** | UAT-040 |
| **Scenario** | Trigger validation, auth, and server errors → Verify response format |
| **Preconditions** | None |
| **Steps** | 1. Send a POST without required fields → verify 400 with `message` and `code`<br>2. Send request without token → verify 401 with `message` and `code`<br>3. Send request to non-existent resource → verify 404 with `message` and `code`<br>4. Send duplicate party name → verify 409 with `message` and `code`<br>5. Send exceeding rate limit → verify 429 with `message` and `code`<br>6. Verify all error responses include `X-Correlation-ID` header |
| **Expected Outcome** | Consistent error response schema across all HTTP status codes |
| **Sign-off** | ☐ |

## UAT-041: Cost Centre Allocation

| Field | Value |
|---|---|
| **ID** | UAT-041 |
| **Scenario** | Create cost centre → Allocate expenses → Generate cost centre P&L |
| **Preconditions** | Cost centre module enabled; chart of accounts exists |
| **Steps** | 1. Create two cost centres: Marketing and Operations<br>2. Create an expense allocated to Marketing cost centre<br>3. Create an expense allocated to Operations cost centre<br>4. Generate cost centre P&L<br>5. Verify Marketing shows its expense only<br>6. Verify Operations shows its expense only<br>7. Verify unallocated expenses appear in a separate column |
| **Expected Outcome** | Cost centre P&L correctly segments expenses by cost centre |
| **Sign-off** | ☐ |

## UAT-042: Dimension Journal & Filtered Reporting

| Field | Value |
|---|---|
| **ID** | UAT-042 |
| **Scenario** | Create custom dimension → Tag journal entries → Filter report by dimension |
| **Preconditions** | Dimension journal module enabled |
| **Steps** | 1. Create a custom dimension: Project (values: Alpha, Beta)<br>2. Post a journal entry tagged with Project = Alpha<br>3. Post a journal entry tagged with Project = Beta<br>4. Post a journal entry without dimension tag<br>5. Generate trial balance filtered by Project = Alpha<br>6. Verify only Alpha entries appear<br>7. Generate trial balance with no filter — verify all entries appear |
| **Expected Outcome** | Dimension filtering narrows reports; un-tagged entries appear in unfiltered view |
| **Sign-off** | ☐ |

## UAT-043: Atomic Journal — All-or-Nothing Posting

| Field | Value |
|---|---|
| **ID** | UAT-043 |
| **Scenario** | Post compound journal → Simulate failure → Verify no partial post |
| **Preconditions** | Atomic journal endpoint available |
| **Steps** | 1. Submit a compound journal with 5 lines (balanced)<br>2. Verify all 5 lines posted successfully<br>3. Submit a compound journal where line 3 is invalid (e.g. non-existent account)<br>4. Verify entire journal rejected with 400<br>5. Verify no lines from the failed journal appear in ledger |
| **Expected Outcome** | Atomic journal commits fully or rolls back fully — no partial state |
| **Sign-off** | ☐ |

## UAT-044: Branch Consolidation

| Field | Value |
|---|---|
| **ID** | UAT-044 |
| **Scenario** | Branch A profitable, Branch B loss → Consolidate → Correct group P&L |
| **Preconditions** | Multiple branches with their own transactions |
| **Steps** | 1. Branch A revenue: 500,000, expenses: 300,000 (profit: 200,000)<br>2. Branch B revenue: 200,000, expenses: 250,000 (loss: 50,000)<br>3. Generate consolidated P&L<br>4. Verify consolidated revenue = 700,000<br>5. Verify consolidated expenses = 550,000<br>6. Verify consolidated net profit = 150,000 (200,000 − 50,000)<br>7. Verify inter-branch eliminations (if any) |
| **Expected Outcome** | Consolidated P&L aggregates branches correctly with inter-branch eliminations |
| **Sign-off** | ☐ |

## UAT-045: Full Schema Migration & Audit

| Field | Value |
|---|---|
| **ID** | UAT-045 |
| **Scenario** | Run schema migration → Verify collections → Run schema audit |
| **Preconditions** | Fresh database or migrated from previous version |
| **Steps** | 1. Run all pending schema migrations<br>2. Verify each migration ran with correct version number<br>3. Verify all required collections exist<br>4. Run schema audit endpoint<br>5. Verify report includes collection count, index coverage, and validation rules<br>6. Verify no collections fail validation |
| **Expected Outcome** | Schema migration completes cleanly; audit report shows green for all collections |
| **Sign-off** | ☐ |

---

**Sign-off Summary**

| UAT ID | Scenario | Status | Notes |
|---|---|---|---|
| UAT-001 | Company Onboarding & Dashboard | ☐ | |
| UAT-002 | Customer Sale & Payment Lifecycle | ☐ | |
| UAT-003 | Supplier Purchase & Payment Lifecycle | ☐ | |
| UAT-004 | Product Stock In & Out | ☐ | |
| UAT-005 | Accounting — Journal, Trial Balance, P&L | ☐ | |
| UAT-006 | Billing Gating — Payment Required | ☐ | |
| UAT-007 | Role-Based Permission Enforcement | ☐ | |
| UAT-008 | Report Export to PDF | ☐ | |
| UAT-009 | Mobile — Login, Sync, Offline Access | ☐ | |
| UAT-010 | Full Fiscal Year Cycle | ☐ | |
| UAT-011 | Sales Return (Credit Note) Flow | ☐ | |
| UAT-012 | Purchase Return (Debit Note) Flow | ☐ | |
| UAT-013 | Bank Reconciliation | ☐ | |
| UAT-014 | Budget vs Actual | ☐ | |
| UAT-015 | Fixed Asset — Acquisition to Disposal | ☐ | |
| UAT-016 | Payroll Processing | ☐ | |
| UAT-017 | ECL Provisioning | ☐ | |
| UAT-018 | Manufacturing — Raw Material to Finished Good | ☐ | |
| UAT-019 | Inter-Branch Transactions | ☐ | |
| UAT-020 | Multi-Currency Transaction | ☐ | |
| UAT-021 | VAT Return Filing | ☐ | |
| UAT-022 | TDS Compliance | ☐ | |
| UAT-023 | Stock Valuation — FIFO | ☐ | |
| UAT-024 | Stock Valuation — Average Cost | ☐ | |
| UAT-025 | GST / HSN Code Validation | ☐ | |
| UAT-026 | Workspace Suspension by Platform Admin | ☐ | |
| UAT-027 | Audit Trail Immutability | ☐ | |
| UAT-028 | Idempotent Payment Verification | ☐ | |
| UAT-029 | Scheduled Report Delivery | ☐ | |
| UAT-030 | Feature Flag — Mobile API Gate | ☐ | |
| UAT-031 | Search with Pagination & Ordering | ☐ | |
| UAT-032 | CORS Preflight & Cross-Origin | ☐ | |
| UAT-033 | Rate Limiting — Burst Protection | ☐ | |
| UAT-034 | Correlation ID Propagation | ☐ | |
| UAT-035 | Notification — Trigger on Sale Creation | ☐ | |
| UAT-036 | Invoice Customisation | ☐ | |
| UAT-037 | Opening Balance Migration | ☐ | |
| UAT-038 | Concurrent Session Handling | ☐ | |
| UAT-039 | Data Export — All Modules | ☐ | |
| UAT-040 | Error Response Consistency | ☐ | |
| UAT-041 | Cost Centre Allocation | ☐ | |
| UAT-042 | Dimension Journal & Filtered Reporting | ☐ | |
| UAT-043 | Atomic Journal — All-or-Nothing Posting | ☐ | |
| UAT-044 | Branch Consolidation | ☐ | |
| UAT-045 | Full Schema Migration & Audit | ☐ | |

**Client Name:** ____________________ **Date:** ____________________ **Sign-off:** ☐
