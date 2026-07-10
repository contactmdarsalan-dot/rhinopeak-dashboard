# Module 20: Banking & Reconciliation

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M20 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | [Module 18 — Accounting Core], [Module 6 — Sales], [Module 9 — Purchasing] |
| **Last Updated** | 2026-07-03 |

---

## 2. Functional Requirements

### FR-01: Cash & Bank Accounts
| Field | Type | Description |
|---|---|---|
| name | String | e.g., "NMB Bank - Current" |
| accountType | Enum | "cash" | "bank" | "mobile_wallet" | "credit_card" |
| bankName | String | |
| accountNumber | String | Masked |
| branch | String | |
| openingBalance | Number | |
| currentBalance | Number | Computed from transactions |
| currency | String | NPR (default) |
| isActive | Boolean | |

### FR-02: Money Movements (Transactions)
| Field | Type | Description |
|---|---|---|
| fromAccountId | ObjectId | Source account |
| toAccountId | ObjectId | Destination account |
| amount | Number | |
| date | DateTime | |
| type | Enum | "transfer" | "payment" | "receipt" | "expense" |
| reference | String | Reference number |
| description | String | |
| status | Enum | "pending" | "cleared" | "reconciled" |

### FR-03: Bank Feed Integration
- Connect to Nepali bank APIs (NMB, Global IME, NIC Asia, etc.)
- Auto-import daily bank statements
- Match transactions to system entries
- Unmatched transaction management

### FR-04: Bank Reconciliation
- Manual or auto-reconciliation
- Matching rules: amount + date window (±3 days)
- Partial matching (split transactions)
- Reconciliation report
- Status tracking by period

### FR-05: Reconciliation Rules
| Field | Type | Description |
|---|---|---|
| name | String | e.g., "Match NMC Bank Fees" |
| description | String | |
| matchCriteria | Embedded | Amount, date, description patterns |
| autoReconcile | Boolean | |

### FR-06: Forex Valuation
- Multi-currency bank accounts
- Auto-fetch exchange rates (Nepal Rastra Bank rates)
- Unrealized gain/loss calculation
- Periodic forex revaluation journal entry

### FR-07: Cash Flow Management
- Cash flow forecast (7, 15, 30 day)
- Upcoming payments and receivables
- Minimum cash balance alerts

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | A transfer creates two entries: credit from source, debit to destination in same journal entry. |
| BR-02 | Cash accounts cannot go negative. Bank accounts can go negative only if overdraft enabled. |
| BR-03 | Reconciliation is per bank account per statement period. |
| BR-04 | Forex valuation is performed at month-end using NRB mid-rate. |

---

## 4. Data Model

### `cash_bank_accounts` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `type` | String |
| `bankName` | String |
| `accountNumber` | String |
| `currentBalance` | Number |
| `currency` | String |

### `money_movements` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `fromAccountId` | ObjectId |
| `toAccountId` | ObjectId |
| `amount` | Number |
| `date` | DateTime |
| `type` | String |
| `reference` | String |
| `status` | String |

### `bank_feed_connections` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `bankAccountId` | ObjectId |
| `provider` | String |
| `apiKey` | String (encrypted) |
| `lastSync` | DateTime |
| `isActive` | Boolean |

### `reconciliation_rules` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `matchCriteria` | Embedded |
| `autoReconcile` | Boolean |
| `isActive` | Boolean |

---

*End of Module 20 — Banking & Reconciliation*
