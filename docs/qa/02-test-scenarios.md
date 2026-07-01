# RhinoKhata Cloud ERP — Test Scenarios

| Field | Detail |
| --- | --- |
| Document ID | RKT-TS-001 |
| Version | 1.0 |
| Product | RhinoKhata Cloud ERP |
| Prepared by | QA Engineering |
| Date | 2026-06-27 |
| Status | Draft |

---

## Flow Conventions

- **Precondition** steps assume a fresh tenant unless noted otherwise.
- **Expected Outcome** is the success path; negative scenarios are noted explicitly.
- All API calls require Bearer token auth unless marked `[PUBLIC]`.
- Correlation IDs and trace contexts are verified in every response.

---

## 1. Authentication (6 scenarios)

### AUTH-001: New workspace registration with valid data
| | |
| --- | --- |
| **Module** | Authentication |
| **Description** | A new user registers a workspace with valid credentials |
| **Preconditions** | MongoDB available, no existing user with this email |
| **Test Steps** | 1. `POST /api/register` with `{email, password, businessName, workspaceName}` → 200<br>2. Capture tokens from response<br>3. `GET /api/health` with Bearer token → 200 |
| **Expected Outcome** | Workspace, owner user, and 4 default roles created. JWT access + refresh tokens returned. Health endpoint confirms database online. |

### AUTH-002: Duplicate email registration rejected
| | |
| --- | --- |
| **Module** | Authentication |
| **Description** | Registering with an already-used email returns 409 |
| **Preconditions** | Existing workspace registered with `test@example.com` |
| **Test Steps** | 1. `POST /api/register` with same `email: test@example.com` → 409<br>2. Verify error body contains `detail` or `email` field error |
| **Expected Outcome** | HTTP 409 Conflict. Response indicates email already registered. |

### AUTH-003: Login with valid credentials
| | |
| --- | --- |
| **Module** | Authentication |
| **Description** | Registered user logs in with correct email and password |
| **Preconditions** | Workspace exists, user active |
| **Test Steps** | 1. `POST /api/login` with `{email, password}` → 200<br>2. Verify `access`, `refresh` tokens in response<br>3. Use access token to call `GET /api/bootstrap` → 200 |
| **Expected Outcome** | JWT tokens returned. Access token usable for authenticated requests. |

### AUTH-004: Refresh token rotation
| | |
| --- | --- |
| **Module** | Authentication |
| **Description** | Refresh an expired access token using a valid refresh token |
| **Preconditions** | User logged in with valid refresh token |
| **Test Steps** | 1. `POST /api/token/refresh` with `{refresh: <token>}` → 200<br>2. Verify new `access` and `refresh` tokens returned<br>3. Call bootstrap with old access token → 401<br>4. Call bootstrap with new access token → 200 |
| **Expected Outcome** | Token pair rotated. Old access token immediately invalidated. |

### AUTH-005: Platform admin setup flow
| | |
| --- | --- |
| **Module** | Authentication |
| **Description** | First-time platform owner setup with setup token |
| **Preconditions** | No platform admin exists, setup token from environment |
| **Test Steps** | 1. `POST /api/platform/setup` with `{setupToken, email, password}` → 200<br>2. `POST /api/platform/login` with credentials → 200<br>3. `GET /api/platform/admins` → list containing setup user |
| **Expected Outcome** | Platform owner created. Login possible. Platform admin list includes the setup admin. |

### AUTH-006: Session revocation (logout)
| | |
| --- | --- |
| **Module** | Authentication |
| **Description** | Logout revokes the current session; token cannot be reused |
| **Preconditions** | User logged in with active session |
| **Test Steps** | 1. `POST /api/logout` with Bearer token → 200<br>2. `GET /api/bootstrap` with same token → 401<br>3. `POST /api/token/refresh` with old refresh token → 401 |
| **Expected Outcome** | Session deleted. Token rejected on subsequent calls. Refresh also rejected. |

---

## 2. Workspace Setup (5 scenarios)

### WKS-001: Tenant bootstrap returns workspace configuration
| | |
| --- | --- |
| **Module** | Workspace Setup |
| **Description** | After login, bootstrap endpoint returns user, business, roles, and settings |
| **Preconditions** | Workspace created and user authenticated |
| **Test Steps** | 1. `GET /api/bootstrap` → 200<br>2. Verify response contains: `user`, `business`, `roles`, `settings`, `featureFlags` |
| **Expected Outcome** | Full bootstrap payload with default roles, business profile, and workspace settings returned. |

### WKS-002: Update business profile settings
| | |
| --- | --- |
| **Module** | Workspace Setup |
| **Description** | Update workspace business name, address, PAN/VAT, and locale |
| **Preconditions** | Workspace exists, user is owner |
| **Test Steps** | 1. `PUT /api/settings` with `{businessName, address, pan, vat, language: "ne"}` → 200<br>2. `GET /api/settings` → verify fields updated |
| **Expected Outcome** | Settings persisted. Language set to Nepali. |

### WKS-003: Invalid timezone rejected
| | |
| --- | --- |
| **Module** | Workspace Setup |
| **Description** | Setting an invalid timezone returns validation error |
| **Preconditions** | Workspace exists |
| **Test Steps** | 1. `PUT /api/settings` with `{timezone: "Invalid/Zone"}` → 400<br>2. Verify error message indicates invalid timezone |
| **Expected Outcome** | HTTP 400 with validation error. Settings unchanged. |

### WKS-004: Billing plan change from Free to Pro
| | |
| --- | --- |
| **Module** | Workspace Setup |
| **Description** | Upgrade workspace billing plan to Pro Monthly |
| **Preconditions** | Workspace on Free plan, valid payment method (or bypass) |
| **Test Steps** | 1. `POST /api/billing/change-plan` with `{plan: "pro_monthly"}` → 200<br>2. `GET /api/bootstrap` → verify `billing.plan === "pro_monthly"`<br>3. `GET /api/billing/history` → verify history record created |
| **Expected Outcome** | Plan changed to Pro Monthly. Billing history entry recorded. |

### WKS-005: Billing plan change to invalid plan rejected
| | |
| --- | --- |
| **Module** | Workspace Setup |
| **Description** | Attempting to set a non-existent plan returns 400 |
| **Preconditions** | Workspace exists |
| **Test Steps** | 1. `POST /api/billing/change-plan` with `{plan: "ultra_enterprise"}` → 400<br>2. Verify error message |
| **Expected Outcome** | HTTP 400. Invalid plan name rejected. |

---

## 3. Party Management (5 scenarios)

### PTY-001: Create a customer with credit limit
| | |
| --- | --- |
| **Module** | Party Management |
| **Description** | Create a customer party with credit terms |
| **Preconditions** | Workspace exists, user authenticated |
| **Test Steps** | 1. `POST /api/parties` with `{name, type: "customer", creditLimit: 50000, dueDays: 30}` → 200<br>2. `GET /api/parties/{id}` → verify type, credit limit, due days |
| **Expected Outcome** | Customer created. Credit limit and payment terms stored. |

### PTY-002: Create a supplier
| | |
| --- | --- |
| **Module** | Party Management |
| **Description** | Create a supplier party |
| **Preconditions** | Workspace exists |
| **Test Steps** | 1. `POST /api/parties` with `{name, type: "supplier", pan, contact}` → 200<br>2. `GET /api/parties` → supplier appears in list |
| **Expected Outcome** | Supplier created. PAN and contact information stored. |

### PTY-003: Update party type from Customer to Both
| | |
| --- | --- |
| **Module** | Party Management |
| **Description** | Change a customer party to serve as both customer and supplier |
| **Preconditions** | Customer party exists with no supplier-linked transactions |
| **Test Steps** | 1. `PUT /api/parties/{id}` with `{type: "both"}` → 200<br>2. `GET /api/parties/{id}` → verify `type === "both"` |
| **Expected Outcome** | Party type updated to Both. Party now selectable in both customer and supplier contexts. |

### PTY-004: Credit limit enforcement on sale
| | |
| --- | --- |
| **Module** | Party Management |
| **Description** | Sale exceeding customer credit limit is blocked |
| **Preconditions** | Customer with credit limit 10,000 exists; no outstanding ledger |
| **Test Steps** | 1. `POST /api/sales` with `{partyId, items, grandTotal: 15000}` → 409 or 400<br>2. Verify error indicates credit limit exceeded |
| **Expected Outcome** | Transaction blocked. Error message references credit limit. |

### PTY-005: Delete a party with no transactions
| | |
| --- | --- |
| **Module** | Party Management |
| **Description** | Delete a party that has no ledger entries or transactions |
| **Preconditions** | Party exists with zero transactions |
| **Test Steps** | 1. `DELETE /api/parties/{id}` → 200<br>2. `GET /api/parties/{id}` → 404 |
| **Expected Outcome** | Party permanently deleted. Subsequent fetch returns 404. |

---

## 4. Inventory (6 scenarios)

### INV-001: Create product with category and unit
| | |
| --- | --- |
| **Module** | Inventory |
| **Description** | Create a product under an existing category with custom unit |
| **Preconditions** | Category exists (e.g., "Dairy") |
| **Test Steps** | 1. `POST /api/inventory/products` with `{name, categoryId, unit: "liter", rate: 80}` → 200<br>2. `GET /api/inventory/products/{id}` → verify category, unit, rate |
| **Expected Outcome** | Product created with specified category and liter unit. |

### INV-002: Stock movement (stock-in)
| | |
| --- | --- |
| **Module** | Inventory |
| **Description** | Record a stock-in movement for a product |
| **Preconditions** | Product exists with initial quantity 0 |
| **Test Steps** | 1. `POST /api/inventory/movements` with `{productId, type: "in", quantity: 100, rate: 80}` → 200<br>2. `GET /api/inventory/products/{id}` → verify `stockQuantity === 100` |
| **Expected Outcome** | Stock movement recorded. Product quantity increased. Valuation calculated. |

### INV-003: Batch tracking — create and consume batch
| | |
| --- | --- |
| **Module** | Inventory |
| **Description** | Create a product batch and consume from it |
| **Preconditions** | Product exists with batch tracking enabled |
| **Test Steps** | 1. `POST /api/inventory/batches` with `{productId, batchNo, quantity, expiryDate}` → 200<br>2. `POST /api/inventory/movements` with `{productId, batchId, type: "out", quantity: 10}` → 200<br>3. `GET /api/inventory/batches/{id}` → verify `remainingQuantity` decremented |
| **Expected Outcome** | Batch created. Stock-out movement consumes from batch. Batch remaining quantity updated. |

### INV-004: Godown (warehouse) transfer
| | |
| --- | --- |
| **Module** | Inventory |
| **Description** | Transfer stock between two godowns |
| **Preconditions** | Two godowns exist (e.g., "Main Godown", "Branch Godown"), product has stock in source |
| **Test Steps** | 1. `POST /api/inventory/transfers` with `{productId, fromGodownId, toGodownId, quantity: 20}` → 200<br>2. Verify source godown stock decreases<br>3. Verify destination godown stock increases |
| **Expected Outcome** | Stock moved between godowns. Both godown quantities updated. Movement audit trail created. |

### INV-005: Reorder alert triggers
| | |
| --- | --- |
| **Module** | Inventory |
| **Description** | Product with stock below reorder level triggers an alert |
| **Preconditions** | Product has `reorderLevel: 10` and current stock 5 |
| **Test Steps** | 1. `GET /api/inventory/products?belowReorder=true` → 200<br>2. Verify product appears in low-stock list |
| **Expected Outcome** | Product flagged as below reorder level. Low-stock query returns the product. |

### INV-006: Category delete guard — used category blocked
| | |
| --- | --- |
| **Module** | Inventory |
| **Description** | Deleting a category that has associated products returns 409 |
| **Preconditions** | Category exists with at least one product assigned |
| **Test Steps** | 1. `DELETE /api/inventory/categories/{id}` → 409<br>2. Verify error body |
| **Expected Outcome** | HTTP 409 Conflict. Category not deleted. Error indicates products associated. |

---

## 5. Sales (5 scenarios)

### SAL-001: Create a credit sale with items and tax
| | |
| | |
| --- | --- |
| **Module** | Sales |
| **Description** | Create a credit sale with multiple line items and VAT |
| **Preconditions** | Customer party exists, products in stock |
| **Test Steps** | 1. `POST /api/sales` with `{partyId, items[{productId, quantity, rate}], taxRate: 13, paymentType: "credit"}` → 200<br>2. Verify response contains sale ID, grand total, tax amount<br>3. `GET /api/accounting/journal-entries` → verify journal entry created |
| **Expected Outcome** | Sale recorded. Inventory deducted. Journal entry created with debit to receivables and credit to sales income + VAT payable. |

### SAL-002: Generate invoice from sale
| | |
| --- | --- |
| **Module** | Sales |
| **Description** | Generate an invoice document for an existing sale |
| **Preconditions** | Sale exists in "confirmed" status |
| **Test Steps** | 1. `POST /api/sales/{id}/generate-invoice` → 200<br>2. Verify invoice number generated per workspace prefix<br>3. `GET /api/sales/{id}` → verify invoice fields populated |
| **Expected Outcome** | Invoice generated with sequential number. PDF/HTML download available. |

### SAL-003: Record payment against credit sale
| | |
| --- | --- |
| **Module** | Sales |
| **Description** | Record a partial payment against an outstanding credit sale |
| **Preconditions** | Credit sale exists with outstanding balance |
| **Test Steps** | 1. `POST /api/sales/{id}/payments` with `{amount, paymentMode: "cash"}` → 200<br>2. `GET /api/sales/{id}` → verify `paidAmount` and `balanceDue` updated<br>3. `GET /api/accounting/ledger?partyId={partyId}` → verify ledger entry |
| **Expected Outcome** | Payment recorded. Sale balance updated. Receivables ledger reduced. |

### SAL-004: Sales return (full)
| | |
| --- | --- |
| **Module** | Sales |
| **Description** | Full return of a sale with inventory restocking |
| **Preconditions** | Sale exists with delivered items |
| **Test Steps** | 1. `POST /api/sales/{id}/return` with `{items, reason}` → 200<br>2. `GET /api/inventory/products/{productId}` → verify stock restored<br>3. `GET /api/accounting/journal-entries` → verify reversal entry |
| **Expected Outcome** | Sale reversed. Inventory restocked. Journal reversal entry created. |

### SAL-005: Soft delete a sale
| | |
| --- | --- |
| **Module** | Sales |
| **Description** | Soft-delete a sale (mark as deleted without removing record) |
| **Preconditions** | Sale exists |
| **Test Steps** | 1. `DELETE /api/sales/{id}` → 200<br>2. `GET /api/sales/{id}` → 404 or `isDeleted: true`<br>3. `GET /api/sales?includeDeleted=true` → sale appears with `isDeleted` flag |
| **Expected Outcome** | Sale soft-deleted. Not visible in normal queries. Recoverable via admin endpoint. |

---

## 6. Purchases (5 scenarios)

### PUR-001: Create a purchase order
| | |
| --- | --- |
| **Module** | Purchases |
| **Description** | Create a purchase order for a supplier |
| **Preconditions** | Supplier party exists, product exists |
| **Test Steps** | 1. `POST /api/purchases` with `{partyId, items[{productId, quantity, rate}], paymentStatus: "unpaid"}` → 200<br>2. Verify purchase ID, grand total<br>3. `GET /api/accounting/journal-entries` → verify entry created |
| **Expected Outcome** | Purchase recorded. Inventory increased. Supplier payable created in ledger. |

### PUR-002: Goods Receipt Note (GRN) processing
| | |
| --- | --- |
| **Module** | Purchases |
| **Description** | Receive goods against a purchase order |
| **Preconditions** | Purchase order exists in "ordered" status |
| **Test Steps** | 1. `POST /api/purchases/{id}/receive` with `{items: received quantities}` → 200<br>2. `GET /api/purchases/{id}` → verify status changed to "partially_received" or "received"<br>3. Verify inventory stock increased per received quantities |
| **Expected Outcome** | GRN processed. Purchase status updated. Inventory updated with received stock. |

### PUR-003: Supplier invoice against purchase
| | |
| --- | --- |
| **Module** | Purchases |
| **Description** | Record supplier invoice for a purchase |
| **Preconditions** | Purchase received, no supplier invoice yet |
| **Test Steps** | 1. `POST /api/purchases/{id}/supplier-invoice` with `{invoiceNo, amount, taxAmount}` → 200<br>2. `GET /api/purchases/{id}` → verify supplier invoice fields<br>3. Verify journal entry for input VAT |
| **Expected Outcome** | Supplier invoice recorded. Input VAT journal entry created (if applicable). |

### PUR-004: Purchase return
| | |
| --- | --- |
| **Module** | Purchases |
| **Description** | Return defective items to supplier |
| **Preconditions** | Purchase received, items in inventory |
| **Test Steps** | 1. `POST /api/purchases/{id}/return` with `{items, reason: "defective"}` → 200<br>2. Verify inventory reduced by returned quantity<br>3. Verify supplier payable reduced |
| **Expected Outcome** | Purchase return processed. Inventory adjusted. Supplier ledger updated. |

### PUR-005: Update purchase notes
| | |
| --- | --- |
| **Module** | Purchases |
| **Description** | Update the note/description on an existing purchase |
| **Preconditions** | Purchase exists |
| **Test Steps** | 1. `PUT /api/purchases/{id}` with `{note: "Updated note"}` → 200<br>2. `GET /api/purchases/{id}` → verify note updated |
| **Expected Outcome** | Purchase note updated. Other fields unchanged. |

---

## 7. Expenses (5 scenarios)

### EXP-001: Record expense with category and receipt attachment
| | |
| --- | --- |
| **Module** | Expenses |
| **Description** | Create an expense with a category and upload receipt document |
| **Preconditions** | Expense category exists (e.g., "Rent") |
| **Test Steps** | 1. `POST /api/expenses` with `{categoryId, amount, description, date}` → 200<br>2. `POST /api/documents` with expense ID and receipt file → 200<br>3. `GET /api/accounting/journal-entries` → verify expense journal entry |
| **Expected Outcome** | Expense recorded. Receipt attached. Journal entry debits expense and credits cash/payable. |

### EXP-002: Update expense details
| | |
| --- | --- |
| **Module** | Expenses |
| **Description** | Update amount or description of an existing expense |
| **Preconditions** | Expense exists |
| **Test Steps** | 1. `PUT /api/expenses/{id}` with `{description: "Updated", amount: 15000}` → 200<br>2. `GET /api/expenses/{id}` → verify fields updated |
| **Expected Outcome** | Expense updated. Journal entry adjusted if amount changed. |

### EXP-003: Create expense category
| | |
| --- | --- |
| **Module** | Expenses |
| **Description** | Create a new expense category |
| **Preconditions** | Workspace exists |
| **Test Steps** | 1. `POST /api/expense-categories` with `{name: "Utilities"}` → 200<br>2. `GET /api/expense-categories` → new category in list |
| **Expected Outcome** | Expense category created. |

### EXP-004: Expense category delete guard
| | |
| --- | --- |
| **Module** | Expenses |
| **Description** | Deleting a category with associated expenses returns 409 |
| **Preconditions** | Category exists with at least one expense |
| **Test Steps** | 1. `DELETE /api/expense-categories/{id}` → 409<br>2. Verify error body |
| **Expected Outcome** | HTTP 409 Conflict. Category not deleted. |

### EXP-005: Delete unused expense category
| | |
| --- | --- |
| **Module** | Expenses |
| **Description** | Delete an expense category that has no associated expenses |
| **Preconditions** | Category exists with zero associated expenses |
| **Test Steps** | 1. `DELETE /api/expense-categories/{id}` → 200<br>2. `GET /api/expense-categories/{id}` → 404 |
| **Expected Outcome** | Category permanently deleted. |

---

## 8. Accounting (6 scenarios)

### ACC-001: Journal entry recorded from a sale
| | |
| --- | --- |
| **Module** | Accounting |
| **Description** | Verify that creating a sale auto-generates the correct journal entry |
| **Preconditions** | Customer party exists, product in stock |
| **Test Steps** | 1. Create a sale (SAL-001)<br>2. `GET /api/accounting/journal-entries?saleId={id}` → 200<br>3. Verify entries: Dr Receivables, Cr Sales Income, Cr VAT Payable |
| **Expected Outcome** | Double-entry journal created with correct accounts and amounts. |

### ACC-002: Trial balance matches totals
| | |
| --- | --- |
| **Module** | Accounting |
| **Description** | Generate trial balance and verify debits equal credits |
| **Preconditions** | At least 3 journal entries exist from sales, purchases, expenses |
| **Test Steps** | 1. `GET /api/accounting/trial-balance` → 200<br>2. Sum all debit balances<br>3. Sum all credit balances<br>4. Verify totals match |
| **Expected Outcome** | Trial balance generated. Total debits === total credits. |

### ACC-003: Profit & Loss statement
| | |
| --- | --- |
| **Module** | Accounting |
| **Description** | Generate P&L for a given fiscal period |
| **Preconditions** | Revenue and expense journal entries exist in period |
| **Test Steps** | 1. `GET /api/accounting/profit-loss?from=YYYY-MM-DD&to=YYYY-MM-DD` → 200<br>2. Verify income and expense categories grouped<br>3. Verify net profit/loss calculated |
| **Expected Outcome** | P&L statement generated with correct income, expense totals, and net result. |

### ACC-004: Balance sheet
| | |
| --- | --- |
| **Module** | Accounting |
| **Description** | Generate balance sheet with assets, liabilities, and equity |
| **Preconditions** | Journal entries include asset, liability, and equity accounts |
| **Test Steps** | 1. `GET /api/accounting/balance-sheet?asOf=YYYY-MM-DD` → 200<br>2. Verify assets section<br>3. Verify liabilities + equity section<br>4. Verify total assets === total liabilities + equity |
| **Expected Outcome** | Balance sheet balances. Accounting equation holds. |

### ACC-005: Fiscal year closing
| | |
| --- | --- |
| **Module** | Accounting |
| **Description** | Close a fiscal year — lock period and transfer net income to retained earnings |
| **Preconditions** | Fiscal period end date reached, all entries posted |
| **Test Steps** | 1. `POST /api/accounting/fiscal-year/{id}/close` → 200<br>2. Verify period `isClosed === true`<br>3. Verify closing journal entry created (retained earnings)<br>4. Attempt to post entry to closed period → 400 |
| **Expected Outcome** | Fiscal year closed. Closing entry created. New period opened. Posting to closed period blocked. |

### ACC-006: Bank reconciliation
| | |
| --- | --- |
| **Module** | Accounting |
| **Description** | Reconcile a bank account against a statement |
| **Preconditions** | Bank account with recorded transactions, statement data available |
| **Test Steps** | 1. `POST /api/accounting/reconciliation/start` with `{accountId, statementBalance, date}` → 200<br>2. Match transactions to statement lines<br>3. `POST /api/accounting/reconciliation/{id}/complete` → 200<br>4. Verify reconciliation status is "completed" |
| **Expected Outcome** | Bank account reconciled. Difference posted as adjustment entry if needed. |

---

## 9. VAT / Tax (5 scenarios)

### VAT-001: TDS calculation on supplier payment
| | |
| --- | --- |
| **Module** | VAT/Tax |
| **Description** | TDS deducted at source on supplier invoice payment |
| **Preconditions** | Supplier with PAN, TDS rate configured |
| **Test Steps** | 1. Create purchase with `tdsRate: 1.5`<br>2. `POST /api/purchases/{id}/payments` with amount<br>3. Verify TDS amount calculated correctly (1.5% of taxable amount)<br>4. Verify TDS payable ledger entry created |
| **Expected Outcome** | TDS deducted. TDS payable recorded in separate ledger account. |

### VAT-002: VAT calculation on sale
| | |
| --- | --- |
| **Module** | VAT/Tax |
| **Description** | 13% VAT applied on taxable sale items |
| **Preconditions** | Workspace VAT rate set to 13% |
| **Test Steps** | 1. Create sale with items subtotal 10,000 and `taxRate: 13`<br>2. Verify `taxAmount === 1300`<br>3. Verify `grandTotal === 11300`<br>4. Verify VAT payable journal entry for 1300 |
| **Expected Outcome** | VAT correctly calculated and recorded in separate VAT payable account. |

### VAT-003: VAT return data generation
| | |
| --- | --- |
| **Module** | VAT/Tax |
| **Description** | Generate VAT return summary for a period |
| **Preconditions** | Multiple sales (output VAT) and purchases (input VAT) exist in period |
| **Test Steps** | 1. `GET /api/tax/vat-return?from=YYYY-MM-DD&to=YYYY-MM-DD` → 200<br>2. Verify output VAT total (from sales)<br>3. Verify input VAT total (from purchases)<br>4. Verify net VAT payable/receivable |
| **Expected Outcome** | VAT return data matches calculated totals. Net VAT payable = output VAT − input VAT. |

### VAT-004: TDS certificate generation
| | |
| | |
| --- | --- |
| **Module** | VAT/Tax |
| **Description** | Generate TDS certificate for a supplier for a fiscal period |
| **Preconditions** | TDS deducted on supplier payments |
| **Test Steps** | 1. `GET /api/tax/tds-certificate?supplierId=X&fiscalYear=YYYY` → 200<br>2. Verify total TDS amount, PAN details, periods |
| **Expected Outcome** | TDS certificate data generated with correct deduction summary. |

### VAT-005: Zero-rated sale (VAT exempt)
| | |
| --- | --- |
| **Module** | VAT/Tax |
| **Description** | Create a sale with zero tax rate (export or exempt) |
| **Preconditions** | Customer exists |
| **Test Steps** | 1. `POST /api/sales` with `{taxRate: 0, items}` → 200<br>2. Verify `taxAmount === 0`<br>3. Verify no VAT payable entry created |
| **Expected Outcome** | Sale created without VAT. Grand total equals subtotal. |

---

## 10. Reports (5 scenarios)

### RPT-001: Generate executive report
| | |
| --- | --- |
| **Module** | Reports |
| **Description** | Generate an executive summary report |
| **Preconditions** | Sales, purchases, expenses data exist |
| **Test Steps** | 1. `POST /api/reports` with `{type: "executive", period}` → 200<br>2. `GET /api/reports/{id}` → verify report generated<br>3. Verify report contains revenue, expenses, profit figures |
| **Expected Outcome** | Executive report generated. HTML content returned with summary metrics. |

### RPT-002: Schedule a periodic report
| | |
| --- | --- |
| **Module** | Reports |
| **Description** | Create a scheduled report configuration |
| **Preconditions** | Workspace exists |
| **Test Steps** | 1. `POST /api/reports/schedules` with `{type, frequency: "monthly", recipients}` → 200<br>2. `GET /api/reports/schedules` → schedule appears in list |
| **Expected Outcome** | Scheduled report created. Will trigger at next interval. |

### RPT-003: Materialized view refresh
| | |
| --- | --- |
| **Module** | Reports |
| **Description** | Trigger manual refresh of reporting materialized views |
| **Preconditions** | New data added since last refresh |
| **Test Steps** | 1. `POST /api/reports/refresh-materialized-views` → 200<br>2. Verify endpoint returns success<br>3. Re-generate report (RPT-001) and verify new data reflected |
| **Expected Outcome** | Materialized views refreshed. Reports reflect latest data. |

### RPT-004: Report access denied for unauthorized role
| | |
| --- | --- |
| **Module** | Reports |
| **Description** | User without report permission receives 403 |
| **Preconditions** | User with role that lacks `view_reports` permission |
| **Test Steps** | 1. Login as restricted user<br>2. `GET /api/reports` → 403 |
| **Expected Outcome** | HTTP 403 Forbidden. Report endpoints gated by RBAC. |

### RPT-005: Generate inventory valuation report
| | |
| --- | --- |
| **Module** | Reports |
| **Description** | Generate current stock valuation report |
| **Preconditions** | Products with stock quantities and rates |
| **Test Steps** | 1. `POST /api/reports` with `{type: "inventory_valuation"}` → 200<br>2. Verify each product's `quantity × rate` calculated<br>3. Verify total inventory value provided |
| **Expected Outcome** | Inventory valuation report with correct total value. |

---

## 11. Payments (5 scenarios)

### PAY-001: Initiate eSewa payment
| | |
| --- | --- |
| **Module** | Payments |
| **Description** | Initiate a payment via eSewa gateway |
| **Preconditions** | Workspace with eSewa merchant credentials configured |
| **Test Steps** | 1. `POST /api/payments/esewa/initiate` with `{amount, orderId, productName}` → 200<br>2. Verify response contains `paymentUrl` |
| **Expected Outcome** | eSewa payment session initiated. Redirect URL returned. |

### PAY-002: Verify eSewa payment (callback)
| | |
| --- | --- |
| **Module** | Payments |
| **Description** | Verify eSewa payment after successful gateway redirect |
| **Preconditions** | Initiated eSewa payment with `refId` from gateway |
| **Test Steps** | 1. `POST /api/payments/esewa/verify` with `{refId, oid, amt}` → 200<br>2. Verify response confirms payment<br>3. Verify billing history updated |
| **Expected Outcome** | eSewa payment verified. Workspace billing credit applied. |

### PAY-003: Initiate Khalti payment
| | |
| --- | --- |
| **Module** | Payments |
| **Description** | Initiate a payment via Khalti gateway |
| **Preconditions** | Workspace with Khalti merchant credentials configured |
| **Test Steps** | 1. `POST /api/payments/khalti/initiate` with `{amount, orderId, returnUrl}` → 200<br>2. Verify response contains `paymentUrl` or `token` |
| **Expected Outcome** | Khalti payment session initiated. Redirect URL returned. |

### PAY-004: Verify Khalti payment (lookup)
| | |
| --- | --- |
| **Module** | Payments |
| **Description** | Look up Khalti payment status using transaction ID |
| **Preconditions** | Khalti payment completed |
| **Test Steps** | 1. `POST /api/payments/khalti/verify` with `{transactionId}` → 200<br>2. Verify status is "completed" |
| **Expected Outcome** | Khalti payment verified. |

### PAY-005: Payment gating — expired workspace gets 402
| | |
| --- | --- |
| **Module** | Payments |
| **Description** | Expired workspace receives 402 on transactional endpoints |
| **Preconditions** | Workspace trial expired, no active subscription |
| **Test Steps** | 1. `POST /api/parties` with expired workspace token → 402<br>2. Verify error body contains billing information and payment link<br>3. After payment, repeat request → 200 |
| **Expected Outcome** | HTTP 402 Payment Required. Transactional endpoints gated. After payment, endpoints function normally. |

---

## 12. Billing (5 scenarios)

### BIL-001: Trial workspace auto-created with expiry date
| | |
| --- | --- |
| **Module** | Billing |
| **Description** | New registration creates workspace on Free/Trial plan with expiry |
| **Preconditions** | Fresh registration |
| **Test Steps** | 1. `POST /api/register` → 200<br>2. `GET /api/bootstrap` → verify `billing.plan === "free"`<br>3. Verify `trialEndDate` is set to 14 days from registration<br>4. `GET /api/billing/status` → verify trial active |
| **Expected Outcome** | Workspace on Free plan with trial period set. Billing status indicates trial active. |

### BIL-002: Trial expiry enforcement
| | |
| --- | --- |
| **Module** | Billing |
| **Description** | After trial expiry, workspace receives 402 on write endpoints |
| **Preconditions** | Workspace trial expired (date in past, or forced expiry) |
| **Test Steps** | 1. Login as expired workspace user<br>2. `POST /api/sales` → 402<br>3. `POST /api/parties` → 402<br>4. `GET /api/health` → 200 (read-only still works)<br>5. `POST /api/billing/change-plan` → 200 (billing still accessible) |
| **Expected Outcome** | Write endpoints return 402. Read endpoints and billing management still functional. |

### BIL-003: Billing plan upgrade from Free to Pro
| | |
| --- | --- |
| **Module** | Billing |
| **Description** | Upgrade plan and verify feature access restored |
| **Preconditions** | Workspace on Free plan |
| **Test Steps** | 1. `POST /api/billing/change-plan` with `{plan: "pro_monthly"}` → 200<br>2. `GET /api/bootstrap` → verify `billing.plan === "pro_monthly"`<br>3. `POST /api/sales` → 200 (write access restored)<br>4. `GET /api/billing/history` → verify upgrade entry |
| **Expected Outcome** | Plan upgraded. Write endpoints functional. Billing history recorded. |

### BIL-004: Billing plan downgrade restrictions
| | |
| --- | --- |
| **Module** | Billing |
| **Description** | Downgrading from paid to free outside renewal window is blocked |
| **Preconditions** | Workspace on Pro plan, mid-cycle |
| **Test Steps** | 1. `POST /api/billing/change-plan` with `{plan: "free"}` → 400 or 409<br>2. Verify error indicates downgrade allowed only at period end |
| **Expected Outcome** | Downgrade blocked mid-cycle. Error explains renewal window constraint. |

### BIL-005: Billing history pagination
| | |
| | |
| --- | --- |
| **Module** | Billing |
| **Description** | Billing history endpoint returns paginated results |
| **Preconditions** | Multiple billing events recorded (upgrade, payment, plan change) |
| **Test Steps** | 1. `GET /api/billing/history?limit=2&offset=0` → 200<br>2. Verify 2 entries returned<br>3. Verify `total`, `limit`, `offset` in response |
| **Expected Outcome** | Billing history paginated correctly. Next page available. |

---

## 13. Feature Flags (5 scenarios)

### FLG-001: pf-mobile-api enabled/disabled
| | |
| --- | --- |
| **Module** | Feature Flags |
| **Description** | Toggle pf-mobile-api flag and verify mobile endpoint access |
| **Preconditions** | Platform admin access |
| **Test Steps** | 1. `PUT /api/platform/feature-flags/pf-mobile-api` with `{enabled: false}` → 200<br>2. `GET /api/mobile/bootstrap` with tenant token → 403 or 404<br>3. `PUT /api/platform/feature-flags/pf-mobile-api` with `{enabled: true}` → 200<br>4. `GET /api/mobile/bootstrap` → 200 |
| **Expected Outcome** | Mobile API endpoints return 403 when flag disabled. Access restored when flag re-enabled. |

### FLG-002: pf-billing-automation disabled prevents expiry
| | |
| --- | --- |
| **Module** | Feature Flags |
| **Description** | Disabling billing automation flag stops trial expiry enforcement |
| **Preconditions** | Platform admin access, expired workspace |
| **Test Steps** | 1. `PUT /api/platform/feature-flags/pf-billing-automation` with `{enabled: false}` → 200<br>2. Post to expired workspace write endpoint → 200 (bypasses 402)<br>3. Re-enable flag → 200<br>4. Post again → 402 |
| **Expected Outcome** | Billing gating suspended when flag disabled. Restored when flag re-enabled. |

### FLG-003: pf-advanced-reports gating
| | |
| --- | --- |
| **Module** | Feature Flags |
| **Description** | Advanced report types blocked when pf-advanced-reports is disabled |
| **Preconditions** | Platform admin access |
| **Test Steps** | 1. `PUT /api/platform/feature-flags/pf-advanced-reports` with `{enabled: false}` → 200<br>2. `POST /api/reports` with `{type: "executive"}` → 403<br>3. Re-enable → 200<br>4. `POST /api/reports` → 200 |
| **Expected Outcome** | Advanced report generation gated. Basic reports may still work independently. |

### FLG-004: Feature flag status in bootstrap
| | |
| --- | --- |
| **Module** | Feature Flags |
| **Description** | Bootstrap response includes current feature flag states |
| **Preconditions** | Workspace exists |
| **Test Steps** | 1. Toggle any flag via platform admin<br>2. `GET /api/bootstrap` as tenant user → 200<br>3. Verify `featureFlags` includes current state of toggled flag |
| **Expected Outcome** | Bootstrap payload reflects real-time feature flag state at workspace level. |

### FLG-005: Non-admin cannot modify flags
| | |
| --- | --- |
| **Module** | Feature Flags |
| **Description** | Tenant user cannot modify feature flags |
| **Preconditions** | Regular tenant user token |
| **Test Steps** | 1. `PUT /api/platform/feature-flags/pf-mobile-api` with tenant token → 403<br>2. Verify error |
| **Expected Outcome** | HTTP 403 Forbidden. Feature flag management restricted to platform admin. |

---

## 14. Mobile API (5 scenarios)

### MOB-001: Mobile bootstrap returns minimal payload
| | |
| --- | --- |
| **Module** | Mobile API |
| **Description** | Mobile bootstrap endpoint returns offline-friendly metadata |
| **Preconditions** | Workspace exists, pf-mobile-api enabled |
| **Test Steps** | 1. `GET /api/mobile/bootstrap` → 200<br>2. Verify response includes: `syncVersion`, `lastSyncAt`, `offlineCacheConfig`, `user`, `business` |
| **Expected Outcome** | Lightweight bootstrap payload optimized for mobile sync. |

### MOB-002: Mobile CRUD — create party from mobile
| | |
| --- | --- |
| **Module** | Mobile API |
| **Description** | Create a party via mobile-optimized endpoint |
| **Preconditions** | Mobile API enabled |
| **Test Steps** | 1. `POST /api/mobile/parties` with `{name, type, contact}` → 200<br>2. `GET /api/parties/{id}` (desktop API) → verify party created and scoped |
| **Expected Outcome** | Party created via mobile endpoint. Visible in desktop API. |

### MOB-003: Offline sync — push local changes
| | |
| --- | --- |
| **Module** | Mobile API |
| **Description** | Push local offline changes to server |
| **Preconditions** | Mobile device has offline records queued |
| **Test Steps** | 1. `POST /api/mobile/sync/push` with `{operations: [{type, entity, data}]}` → 200<br>2. Verify server reflects pushed changes |
| **Expected Outcome** | Offline changes synced to server. Each operation timestamped. |

### MOB-004: Offline sync — pull server changes
| | |
| --- | --- |
| **Module** | Mobile API |
| **Description** | Pull latest server changes for offline cache |
| **Preconditions** | Workspace has new server-side records |
| **Test Steps** | 1. `POST /api/mobile/sync/pull` with `{lastSyncAt}` → 200<br>2. Verify response contains changes since timestamp<br>3. Verify `syncVersion` updated |
| **Expected Outcome** | Server changes returned for offline caching. Pagination supported for large datasets. |

### MOB-005: Mobile rate limiting differs from desktop
| | |
| --- | --- |
| **Module** | Mobile API |
| **Description** | Mobile endpoints have separate rate limit |
| **Preconditions** | Mobile API enabled |
| **Test Steps** | 1. Rapid-fire `GET /api/mobile/bootstrap` in quick succession<br>2. Verify rate limit response after exceeding threshold |
| **Expected Outcome** | Mobile rate limit enforced (may differ from desktop 120/min). HTTP 429 returned on breach. |

---

## 15. Platform Admin (5 scenarios)

### ADM-001: List all tenants (workspaces)
| | |
| --- | --- |
| **Module** | Platform Admin |
| **Description** | Platform admin lists all registered workspaces |
| **Preconditions** | Platform admin authenticated |
| **Test Steps** | 1. `GET /api/platform/tenants` → 200<br>2. Verify paginated list of workspaces with: `id`, `businessName`, `email`, `plan`, `createdAt`, `status` |
| **Expected Outcome** | All tenants returned with subscription status, paginated. |

### ADM-002: Create support ticket
| | |
| --- | --- |
| **Module** | Platform Admin |
| **Description** | Platform admin creates a support ticket for a tenant |
| **Preconditions** | Platform admin authenticated, tenant exists |
| **Test Steps** | 1. `POST /api/platform/tickets` with `{tenantId, subject, priority, description}` → 200<br>2. `GET /api/platform/tickets/{id}` → verify ticket created<br>3. Verify tenant user can view ticket via `GET /api/tickets` |
| **Expected Outcome** | Ticket created. Visible to both platform admin and tenant user. |

### ADM-003: Manage feature flags globally
| | |
| --- | --- |
| **Module** | Platform Admin |
| **Description** | Platform admin lists and toggles feature flags |
| **Preconditions** | Platform admin authenticated |
| **Test Steps** | 1. `GET /api/platform/feature-flags` → 200<br>2. Verify all flags listed with current state<br>3. Toggle one flag (see FLG-001)<br>4. Verify change persists on re-fetch |
| **Expected Outcome** | Feature flags listed and modifiable via platform admin API. |

### ADM-004: Tenant expired subscription management
| | |
| --- | --- |
| **Module** | Platform Admin |
| **Description** | Platform admin views and manages tenant subscription state |
| **Preconditions** | Platform admin authenticated, tenant with expired subscription |
| **Test Steps** | 1. `GET /api/platform/tenants/{id}/billing` → 200<br>2. Verify plan, status, expiry date<br>3. `POST /api/platform/tenants/{id}/extend-trial` with `{days: 30}` → 200<br>4. Verify tenant trial extended |
| **Expected Outcome** | Platform admin can view and modify tenant billing state. |

### ADM-005: Platform admin session revocation
| | |
| --- | --- |
| **Module** | Platform Admin |
| **Description** | Revoke all sessions for a specific platform admin user |
| **Preconditions** | Platform admin authenticated, other admin sessions exist |
| **Test Steps** | 1. `POST /api/platform/sessions/revoke` with `{adminId}` → 200<br>2. Affected admin's next request → 401<br>3. Non-affected admin's requests still → 200 |
| **Expected Outcome** | Sessions revoked. Targeted admin forced to re-login. Other admins unaffected. |

---

## 16. Schema Audit (5 scenarios)

### SCA-001: Full schema audit passes with clean data
| | |
| --- | --- |
| **Module** | Schema Audit |
| **Description** | Run schema audit and verify zero issues |
| **Preconditions** | Workspace exists with standard data |
| **Test Steps** | 1. `GET /api/schema/audit` → 200<br>2. Verify `missingCollections === 0`<br>3. Verify `missingFields === 0` |
| **Expected Outcome** | Schema audit clean. All required collections and fields present. |

### SCA-002: Schema audit detects missing field
| | |
| --- | --- |
| **Module** | Schema Audit |
| **Description** | Manually remove a required field and verify audit detects it |
| **Preconditions** | Direct MongoDB access |
| **Test Steps** | 1. Remove a required field from a document (e.g., `email` from a user doc)<br>2. `GET /api/schema/audit` → 200<br>3. Verify `missingFields > 0` and details list the missing field |
| **Expected Outcome** | Schema audit detects and reports the missing required field. |

### SCA-003: Schema audit detects missing collection
| | |
| --- | --- |
| **Module** | Schema Audit |
| **Description** | Drop a collection and verify audit detects it missing |
| **Preconditions** | Direct MongoDB access |
| **Test Steps** | 1. Drop a non-critical collection (e.g., `sync_operations`)<br>2. `GET /api/schema/audit` → 200<br>3. Verify `missingCollections > 0` |
| **Expected Outcome** | Schema audit detects missing collection. |

### SCA-004: Schema audit is tenant-scoped
| | |
| --- | --- |
| **Module** | Schema Audit |
| **Description** | Audit endpoint only validates the requesting tenant's workspace data |
| **Preconditions** | Two workspaces with different data |
| **Test Steps** | 1. Fetch audit as tenant A → clean<br>2. Fetch audit as tenant B → clean<br>3. Verify no cross-tenant data visible in audit results |
| **Expected Outcome** | Schema audit respects tenant isolation. |

### SCA-005: Schema audit performance under load
| | |
| --- | --- |
| **Module** | Schema Audit |
| **Description** | Schema audit completes within acceptable time for large workspaces |
| **Preconditions** | Workspace with 10,000+ records |
| **Test Steps** | 1. `GET /api/schema/audit` → 200<br>2. Measure response time<br>3. Verify response time < 5 seconds |
| **Expected Outcome** | Schema audit completes within 5 seconds even for large datasets. |

---

## 17. Health & Metrics (5 scenarios)

### HLT-001: Basic health check
| | |
| --- | --- |
| **Module** | Health & Metrics |
| **Description** | Health endpoint returns OK with database status |
| **Preconditions** | Backend running, MongoDB connected |
| **Test Steps** | 1. `GET /api/health` → 200<br>2. Verify `{"ok": true, "database": "mongodb"}` in response |
| **Expected Outcome** | Health check passes with database online. |

### HLT-002: Health with detailed status
| | |
| --- | --- |
| **Module** | Health & Metrics |
| **Description** | Health/details endpoint returns per-component status |
| **Preconditions** | Backend running |
| **Test Steps** | 1. `GET /api/health/details` → 200<br>2. Verify response includes: `database`, `cache`, `disk`, `uptime`, `version`, `connections` |
| **Expected Outcome** | Detailed health returned with component-level status. |

### HLT-003: Readiness probe
| | |
| --- | --- |
| **Module** | Health & Metrics |
| **Description** | Readiness endpoint indicates server ready to serve traffic |
| **Preconditions** | Backend fully initialized |
| **Test Steps** | 1. `GET /api/health/ready` → 200<br>2. Verify response includes `ready: true` |
| **Expected Outcome** | Readiness probe passes. All dependencies initialized. |

### HLT-004: Health failure when DB disconnected
| | |
| --- | --- |
| **Module** | Health & Metrics |
| **Description** | Health endpoint returns 503 when MongoDB is unreachable |
| **Preconditions** | MongoDB stopped or network disconnected |
| **Test Steps** | 1. Stop MongoDB service<br>2. `GET /api/health` → 503<br>3. Verify `ok: false` in response |
| **Expected Outcome** | Health check returns 503 with error details. |

### HLT-005: Metrics endpoint returns Prometheus metrics
| | |
| --- | --- |
| **Module** | Health & Metrics |
| **Description** | Metrics endpoint returns Prometheus-formatted metrics |
| **Preconditions** | Backend running, metrics middleware enabled |
| **Test Steps** | 1. `GET /api/metrics` → 200<br>2. Verify `Content-Type: text/plain; charset=utf-8`<br>3. Verify presence of `django_http_requests_total_by_method`, `http_request_duration_seconds`, `mongodb_connections_open` |
| **Expected Outcome** | Prometheus metrics endpoint returns valid format with Django and MongoDB metrics. |
