# Module 17: Accounting

> **Volume 2:** Complete SRS  
> **Module:** 17 of 35  
> **Est. Pages:** 60  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 01 (Auth), Module 02 (Multi-tenancy)

---

## 1. Description & Purpose

The Accounting module provides a complete double-entry bookkeeping system with journal entries, ledgers, trial balance, financial statements (P&L, Balance Sheet, Cash Flow, Fund Flow), ratio analysis, aging reports, multi-dimension accounting, fiscal period management, and automated journal generation from all operational modules.

## 2. Functional Requirements

### 2.1 Chart of Accounts

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-001 | Pre-seeded chart of accounts with 11 standard groups: Current Assets, Fixed Assets, Current Liabilities, Long-term Liabilities, Equity, Operating Income, Cost of Goods Sold, Operating Expenses, Other Income, Other Expenses, Contra Assets | P0 |
| RK-REQ-ACC-002 | Account code, name, type, normal balance (debit/credit), parent group | P0 |
| RK-REQ-ACC-003 | Account hierarchy (parent-child groups) | P0 |
| RK-REQ-ACC-004 | Custom accounts can be created by Owner/Admin | P0 |
| RK-REQ-ACC-005 | Account list sorted by code | P0 |
| RK-REQ-ACC-006 | Control accounts: Accounts Receivable, Accounts Payable, Inventory, Fixed Assets | P1 |

### 2.2 Journal Entries

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-010 | Journal entry with date, memo, and 1+ line items (total debits = total credits) | P0 |
| RK-REQ-ACC-011 | Journal line: account, debit, credit, optional reference | P0 |
| RK-REQ-ACC-012 | Auto-numbering per journal | P0 |
| RK-REQ-ACC-013 | Journal entry cannot be edited after locking | P0 |
| RK-REQ-ACC-014 | Journal reversal creates mirror entry with reference to original | P0 |
| RK-REQ-ACC-015 | Journal correction adjusts specific line items | P1 |
| RK-REQ-ACC-016 | Audit trail per journal entry (created, modified, locked, reversed) | P0 |

### 2.3 Voucher Types (Tally-Compatible)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-020 | 8 voucher types: Payment, Receipt, Contra, Sales, Purchase, Credit Note, Debit Note, Journal | P1 |
| RK-REQ-ACC-021 | Each voucher type has default debit/credit account mapping | P1 |
| RK-REQ-ACC-022 | Voucher numbering separate per type | P1 |

### 2.4 Fiscal Periods

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-030 | Fiscal year configurable (start month, default Shrawan) | P0 |
| RK-REQ-ACC-031 | Monthly periods with status: Open, Closing, Closed | P0 |
| RK-REQ-ACC-032 | Period closing: validates accounting equation, locks entries, generates closing entry | P0 |
| RK-REQ-ACC-033 | Cannot post to closed period; must reopen with audit trail | P0 |
| RK-REQ-ACC-034 | Year-end closing with P&L transfer to retained earnings | P1 |

### 2.5 Financial Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-040 | Trial Balance: all accounts with debit/credit totals and balance | P0 |
| RK-REQ-ACC-041 | Profit & Loss: income - COGS - expenses = net profit | P0 |
| RK-REQ-ACC-042 | Balance Sheet: assets = liabilities + equity | P0 |
| RK-REQ-ACC-043 | Cash Flow Statement: operating, investing, financing activities | P0 |
| RK-REQ-ACC-044 | Fund Flow Statement: sources and applications of funds | P1 |
| RK-REQ-ACC-045 | Ratio Analysis: liquidity (current, quick), profitability (gross margin, net margin, ROE), leverage (debt/equity), efficiency (asset turnover) | P1 |
| RK-REQ-ACC-046 | Accounts Receivable/Payable Aging: 0-30, 31-60, 61-90, 90+ days | P0 |
| RK-REQ-ACC-047 | Comparative Balance Sheet: current vs previous period | P1 |
| RK-REQ-ACC-048 | Account Ledger: all transactions for a single account with running balance | P0 |

### 2.6 Cost Centers & Budgets

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-050 | Cost center creation by department, project, or branch | P1 |
| RK-REQ-ACC-051 | Journal lines can be allocated to cost centers | P1 |
| RK-REQ-ACC-052 | Budget per cost center with period (monthly/quarterly/annual) | P1 |
| RK-REQ-ACC-053 | Budget variance report: budget vs actual | P1 |
| RK-REQ-ACC-054 | Multi-dimension accounting: same transaction tracked across branch + cost center + project | P1 |

### 2.7 Automated Journal Generation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-060 | Sale transaction → Dr. Cash/AR, Cr. Revenue, Dr. COGS, Cr. Inventory | P0 |
| RK-REQ-ACC-061 | Purchase transaction → Dr. Inventory, Cr. Cash/AP | P0 |
| RK-REQ-ACC-062 | Expense → Dr. Expense, Cr. Cash/AP | P0 |
| RK-REQ-ACC-063 | Payment received → Dr. Cash, Cr. AR | P0 |
| RK-REQ-ACC-064 | Supplier payment → Dr. AP, Cr. Cash | P0 |
| RK-REQ-ACC-065 | Credit note → Dr. Sales Return, Cr. AR (and Dr. Inventory, Cr. COGS) | P0 |
| RK-REQ-ACC-066 | Payroll → Dr. Salary Expense, Cr. Salary Payable | P1 |
| RK-REQ-ACC-067 | Depreciation → Dr. Depreciation Expense, Cr. Accumulated Depreciation | P1 |
| RK-REQ-ACC-068 | Loan received → Dr. Cash, Cr. Loan Payable | P1 |
| RK-REQ-ACC-069 | Loan payment → Dr. Loan Payable (principal), Dr. Interest Expense, Cr. Cash | P1 |

### 2.8 Control Account Validation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ACC-070 | AR control account balance = sum of all customer outstanding balances | P1 |
| RK-REQ-ACC-071 | AP control account balance = sum of all supplier payables | P1 |
| RK-REQ-ACC-072 | Inventory control account = sum of all product stock × cost | P1 |
| RK-REQ-ACC-073 | Validation report with discrepancies highlighted | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-ACC-001 | Every journal entry must balance: sum(debits) = sum(credits) |
| RK-BR-ACC-002 | Debit accounts increase with debit entries; credit accounts increase with credit entries |
| RK-BR-ACC-003 | Locked entries cannot be modified; reverse or correct only |
| RK-BR-ACC-004 | Fiscal period must be open to post entries |
| RK-BR-ACC-005 | Period closing generates automatic closing entries (P&L → Retained Earnings) |
| RK-BR-ACC-006 | Accounting equation (Assets = Liabilities + Equity) validated at period close |
| RK-BR-ACC-007 | Audit log records all journal entry lifecycle events |

## 4. Data Requirements

### Account Entity

| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK |
| workspaceId | string | FK |
| code | string | Unique, sortable |
| name | string | Required |
| type | enum | Asset, Liability, Equity, Income, Expense, ContraAsset |
| normalBalance | enum | debit, credit |
| groupSlug | string | FK to account group |
| system | boolean | true for seed accounts (immutable) |
| isActive | boolean | Default true |

### JournalEntry Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| workspaceId | string |
| date | datetime |
| source | enum (manual, sales, purchase, expense, payroll, etc.) |
| sourceId | string (link to originating record) |
| memo | string |
| lines | JournalLine[] |
| locked | boolean |
| lockedAt | datetime |
| lockedBy | string |
| reversedById | string (null if not reversed) |

### JournalLine Entity

| Field | Type |
|-------|------|
| accountId | string |
| accountName | string (denormalized) |
| debit | decimal |
| credit | decimal |
| costCenterId | string (optional) |
| reference | string (optional) |

## 5. UI Requirements

### Pages

| Page | Route | Description |
|------|-------|-------------|
| Accounting Dashboard | /accounting | Key metrics, recent entries, period status |
| Chart of Accounts | /accounting/accounts | Account list with balances |
| Journal Entries | /accounting/journal | Entry list with filters |
| Trial Balance | /accounting/trial-balance | All accounts with balances |
| Profit & Loss | /accounting/profit-loss | Income statement with period comparison |
| Balance Sheet | /accounting/balance-sheet | Financial position |
| Cash Flow | /accounting/cash-flow | Cash movement statement |
| Fund Flow | /accounting/fund-flow | Sources & applications of funds |
| Ratios | /accounting/ratios | Financial health indicators |
| Aging | /accounting/aging | AR/AP aging analysis |
| Period Locking | /period-locking | Fiscal period open/close management |
| Cost Centers | /accounting/cost-centers | Cost center management and reports |
| Budgets | /accounting/budgets | Budget creation and variance analysis |
| Advanced Accounting | /advanced-accounting | Comparison reports, dimension analysis |

### Trial Balance UI

```
┌──────────────────────────────────────────────────────────────┐
│                    TRIAL BALANCE                              │
│ Period: Shrawan 2081 - Ashad 2082         [Export] [Print]   │
├────────────────────────────────┬─────────────┬───────────────┤
│ Account                        │ Debit (₹)   │ Credit (₹)    │
├────────────────────────────────┼─────────────┼───────────────┤
│ Cash & Bank                    │  12,45,000  │               │
│ Accounts Receivable            │   8,30,000  │               │
│ Inventory                      │  15,20,000  │               │
│ Fixed Assets                   │  45,00,000  │               │
│ Accounts Payable               │             │    5,60,000   │
│ Loan Payable                   │             │   25,00,000   │
│ Owner's Equity                 │             │   50,00,000   │
│ Sales Revenue                  │             │   85,00,000   │
│ Cost of Goods Sold             │  52,00,000  │               │
│ Operating Expenses             │  28,00,000  │               │
├────────────────────────────────┼─────────────┼───────────────┤
│ TOTAL                          │ 1,60,95,000 │ 1,60,95,000  │
│                                │    ✅ Balanced              │
└────────────────────────────────┴─────────────┴───────────────┘
```

## 6. Reports

| Report | Description | Frequency |
|--------|-------------|-----------|
| Trial Balance | All accounts with debit/credit totals | On demand |
| Profit & Loss | Revenue - COGS - Expenses = Net Profit | Monthly |
| Balance Sheet | Assets = Liabilities + Equity | Monthly |
| Cash Flow Statement | Operating/Investing/Financing | Monthly |
| Fund Flow Statement | Sources and applications of funds | Quarterly |
| Ratio Analysis | Liquidity, profitability, leverage, efficiency | Monthly |
| AR Aging | Customer outstanding by age bucket | Weekly |
| AP Aging | Supplier payable by age bucket | Weekly |
| Comparative BS | Period-over-period balance sheet | Quarterly |
| Control Account Validation | AR/AP/Inventory vs sub-ledgers | Monthly |
| Account Ledger | Per-account transaction history | On demand |
| Cost Center Report | Budget vs actual by cost center | Monthly |
| Budget Variance | Budget vs actual by account | Monthly |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Sales | Auto-journal from sale invoices and credit notes |
| Purchasing | Auto-journal from purchases and supplier payments |
| Inventory | Auto-COGS on sale, auto-valuation adjustment |
| Payroll | Auto-journal from payroll runs |
| Banking | Bank reconciliation with ledger entries |
| Expenses | Auto-journal from expense records |
| Tax | VAT summary from journal accounts |
| Audit | All journal entries have full audit trail |
| Reporting | Materialized views for report performance |

---

## Related Documentation
- **API**: [Accounting - Core APIs](../../volume-05/06-accounting-banking-apis.md)
- **Database**: [Schema Reference](../../volume-04/03-polymorphic-records-collection.md)
- **UI**: [Screen Designs](../../volume-06/08-accounting-finance-designs.md)
- **SRS**: [Module Accounting - Core](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Accounting - Core APIs](../../volume-05/06-accounting-banking-apis.md)
- **Database**: [Schema Reference](../../volume-04/03-polymorphic-records-collection.md)
- **UI**: [Screen Designs](../../volume-06/08-accounting-finance-designs.md)
- **SRS**: [Module Accounting - Core](./README.md) (this document)

---

*End of Module 17: Accounting*
