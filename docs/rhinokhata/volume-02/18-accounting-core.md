# Module 18: Accounting — Core Double-Entry

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M18 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | None (foundational finance module) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Core Accounting module implements double-entry bookkeeping with a flexible chart of accounts, journal entries, ledgers, trial balance, and financial statements. It follows Nepali accounting standards and supports the Nepali chart of accounts.

---

## 2. Functional Requirements

### FR-01: Chart of Accounts
Hierarchical account structure with configurable depth:

| Account Level | Example | Depth |
|---|---|---|
| **Group** | Current Assets | 1 |
| **Ledger** | Bank Accounts | 2 |
| **Sub-Ledger** | NMB Bank | 3 |

Default account groups:
- Assets (Current, Fixed, Investments, Intangible)
- Liabilities (Current, Long-term, Provisions)
- Equity (Capital, Reserves, Retained Earnings)
- Revenue (Sales, Other Income)
- Expenses (Direct, Indirect, Administrative, Selling)

### FR-02: Journal Entries
| Field | Type | Constraints |
|---|---|---|
| entryNumber | String | Auto-generated |
| entryDate | Date | In open fiscal period |
| reference | String | Source document reference |
| description | String | Narratives |
| lines | Array | 2+ lines (debits = credits) |
| status | Enum | "draft" | "posted" |
| postedBy | ObjectId | |
| postedAt | DateTime | |

### Journal Entry Lines

| Field | Type |
|---|---|
| accountId | ObjectId |
| debit | Number (default 0) |
| credit | Number (default 0) |
| costCenterId | ObjectId (optional) |
| projectId | ObjectId (optional) |
| description | String (line-level narration) |

### FR-03: Ledger
- Account-wise transaction view
- Running balance
- Date range filter
- Export to CSV/PDF

### FR-04: Trial Balance
- All accounts with debit/credit balances
- Date range filter
- Group/sub-group hierarchy display
- Dr/Cr totals must match

### FR-05: Financial Statements
**Profit & Loss (Income Statement)**
- Revenue − Expenses = Net Profit/Loss
- Configurable grouping
- Period comparison (current vs previous)

**Balance Sheet**
- Assets = Liabilities + Equity
- As of a specific date
- Configurable grouping

**Cash Flow Statement**
- Operating, Investing, Financing activities
- Direct method (default)

### FR-06: Fiscal Year Management
- Define fiscal year start/end dates (default: July 16–July 15)
- Open/close fiscal year
- Opening balance carry-forward
- Period locking: prevent edits to closed periods

### FR-07: Cost Centers
- Create cost centers (departments, projects, locations)
- Allocate expenses to cost centers
- Cost center P&L report

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Every journal entry must have debits = credits (balance within 0.01 NPR tolerance). |
| BR-02 | Journal entries in a closed fiscal period cannot be edited or deleted. |
| BR-03 | Account codes follow Nepal standard: 1-xxxx = Assets, 2-xxxx = Liabilities, 3-xxxx = Equity, 4-xxxx = Revenue, 5-xxxx = Expenses. |
| BR-04 | Automatic journal entries are created by: Sales, Purchasing, Payments, Payroll, Depreciation modules. |
| BR-05 | Posted entries cannot be deleted — reversing entry required. |

---

## 4. Data Model

### `accounts` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `code` | String (e.g., "1-1001") |
| `name` | String |
| `parentId` | ObjectId | null for root |
| `type` | "asset" | "liability" | "equity" | "revenue" | "expense" |
| `normalBalance` | "debit" | "credit" |
| `isActive` | Boolean |
| `openingBalance` | Number |

### `journal_entries` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `entryNumber` | String (unique per fiscal year) |
| `entryDate` | DateTime (indexed) |
| `fiscalPeriod` | String (e.g., "2025-26") |
| `lines` | Array (see above) |
| `totalDebit` | Number |
| `totalCredit` | Number |
| `referenceType` | String |
| `referenceId` | ObjectId |
| `status` | "draft" | "posted" |
| `postedBy` | ObjectId |
| `postedAt` | DateTime |

---

## 5. User Interface Requirements

### UI-01: Chart of Accounts
- Tree view with expandable groups
- Search accounts by code or name
- Create/edit account form
- Account activity drill-down

### UI-02: Journal Entry Form
- Select date, enter lines (account, debit, credit)
- Real-time debit/credit balance display
- Auto-complete account search
- Save as draft / Post

### UI-03: Trial Balance
- Expandable table: Group → Sub-group → Account
- Dr/Cr columns, inverted for liability/equity/revenue
- Date range filter

### UI-04: Financial Statements
- P&L: Revenue sections → Expense sections → Net Profit
- Balance Sheet: Assets (LHS) = Liabilities + Equity (RHS)
- Export to PDF/Excel

---

## 6. Permissions

| Action | Owner | Admin | Accountant | Viewer |
|---|---|---|---|---|
| View accounts | ✅ | ✅ | ✅ | ✅ |
| Create account | ✅ | ✅ | ✅ | ❌ |
| Post journal entry | ✅ | ✅ | ✅ | ❌ |
| Close fiscal year | ✅ | ✅ | ❌ | ❌ |
| View P&L / BS | ✅ | ✅ | ✅ | ✅ |
| Export reports | ✅ | ✅ | ✅ | ✅ |

---

*End of Module 18 — Accounting: Core Double-Entry*
