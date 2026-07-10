# Module 18: Banking & Reconciliation

> **Volume 2:** Complete SRS  
> **Module:** 18 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 17 (Accounting)

---

## 1. Description & Purpose

The Banking module provides bank account management, transaction import, automated bank reconciliation, cheque management, and bank-related reports. It connects the general ledger to actual bank statements and manages the cash and bank account lifecycle.

## 2. Functional Requirements

### 2.1 Bank Accounts

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BNK-001 | Bank account creation: bank name, branch, account number, type (savings, current, loan) | P0 |
| RK-REQ-BNK-002 | Link bank account to GL account in Chart of Accounts | P0 |
| RK-REQ-BNK-003 | Opening balance with effective date | P1 |
| RK-REQ-BNK-004 | Multiple bank accounts per workspace | P0 |

### 2.2 Transaction Import

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BNK-010 | CSV/XLSX import of bank statement | P0 |
| RK-REQ-BNK-011 | Automatic column mapping (date, description, debit, credit, balance) | P1 |
| RK-REQ-BNK-012 | Manual transaction entry | P0 |
| RK-REQ-BNK-013 | Duplicate transaction detection | P1 |

### 2.3 Bank Reconciliation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BNK-020 | Match bank statement lines to journal entries | P0 |
| RK-REQ-BNK-021 | Auto-match rules: amount, date range, reference, description fuzzy match | P0 |
| RK-REQ-BNK-022 | Manual match and unmatch | P0 |
| RK-REQ-BNK-023 | Reconciliation status per statement line (matched, unmatched, cleared) | P0 |
| RK-REQ-BNK-024 | Reconciliation report with outstanding items | P0 |
| RK-REQ-BNK-025 | Partial reconciliation support | P1 |

### 2.4 Cheque Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BNK-030 | Cheque book registration: starting number, ending number | P1 |
| RK-REQ-BNK-031 | Cheque issuance: payee, amount, date, status | P1 |
| RK-REQ-BNK-032 | Cheque receipt from customer | P1 |
| RK-REQ-BNK-033 | Cheque status: In Hand, Issued, Deposited, Cleared, Bounced, Cancelled | P1 |
| RK-REQ-BNK-034 | Cheque deposit tracking | P1 |
| RK-REQ-BNK-035 | Cheque bounce handling with auto debit note and fees | P1 |

### 2.5 Payment Transactions

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BNK-040 | Payment to supplier: bank transfer or cheque | P0 |
| RK-REQ-BNK-041 | Payment from customer: receipt entry | P0 |
| RK-REQ-BNK-042 | Payment reference to related invoice | P0 |
| RK-REQ-BNK-043 | Batch payment processing for multiple suppliers | P2 |

### 2.6 Bank Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BNK-050 | Bank book: all transactions for a bank account with running balance | P0 |
| RK-REQ-BNK-051 | Reconciliation statement: cleared vs outstanding items | P0 |
| RK-REQ-BNK-052 | Cheque status report | P1 |
| RK-REQ-BNK-053 | Cash flow forecast from bank position | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-BNK-001 | Bank GL account balance should match bank book after reconciliation |
| RK-BR-BNK-002 | Reconciled items cannot be modified unless unreconciled |
| RK-BR-BNK-003 | Cheque issuance reduces bank GL balance immediately (if issued) |
| RK-BR-BNK-004 | Cheque bounce reverses the original entry and generates bank charges |
| RK-BR-BNK-005 | Imported statement lines cannot be edited (locked) |
| RK-BR-BNK-006 | Unmatched items flagged for manual review |

## 4. Data Requirements

### BankAccount Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| bankName | string |
| branch | string |
| accountNumber | string |
| accountType | enum (savings, current, loan) |
| glAccountId | string |
| openingBalance | decimal |
| isActive | boolean |

### BankStatementLine Entity

| Field | Type |
|-------|------|
| id | string |
| bankAccountId | string |
| date | datetime |
| description | string |
| reference | string (optional) |
| debit | decimal |
| credit | decimal |
| balance | decimal |
| importBatch | string |
| matchedJournalEntryId | string (null if unmatched) |

### Cheque Entity

| Field | Type |
|-------|------|
| id | string |
| bankAccountId | string |
| chequeNumber | string |
| payeeName | string |
| amount | decimal |
| date | datetime |
| type | enum (issued, received) |
| status | enum (inHand, issued, deposited, cleared, bounced, cancelled) |
| depositDate | datetime (null) |
| clearDate | datetime (null) |
| bounceReason | string (null) |

### Reconciliation Entity

| Field | Type |
|-------|------|
| id | string |
| bankAccountId | string |
| asOfDate | datetime |
| statementBalance | decimal |
| bookBalance | decimal |
| reconciledBy | string |
| completedAt | datetime |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Banking Dashboard | /banking |
| Bank Accounts | /banking/accounts |
| Bank Account Detail | /banking/accounts/:id |
| Statement Import | /banking/import |
| Reconciliation | /banking/reconciliation |
| Cheques | /banking/cheques |
| Payments | /banking/payments |
| Bank Reports | /banking/reports |

### Reconciliation UI

```
┌──────────────────────────────────────────────────────────────┐
│  Bank Account: NMB - Current (0123-456-789)                  │
│  Statement Date: Ashad 30, 2081    Balance: ₹12,45,000      │
├──────────────────────────────────────────────────────────────┤
│  STATEMENT LINES                     JOURNAL ENTRIES         │
│  ──────────────────────────          ─────────────────────── │
│  ✓ 03-15  Salary Payment             ✓ 03-15  Salary A/c    │
│      ₹2,50,000                           ₹2,50,000          │
│  ✓ 03-16  Ram Suppliers              ✓ 03-16  Ram Suppliers │
│      ₹1,20,000                           ₹1,20,000          │
│  ☐ 03-18  Unknown Credit          →  Assign: [dropdown]     │
│      ₹15,000                            [?] New Entry       │
│  ✓ 03-20  Sita Enterprises           ✓ 03-20  Sita Ent.     │
│      ₹85,000                            ₹85,000             │
│  ☐ 03-22  Bank Charges           →   ☐ Create Charge Entry  │
│      ₹500                               [Create]            │
├──────────────────────────────────────────────────────────────┤
│  Matched: 3    Unmatched: 2    Difference: ₹15,500          │
│  [Auto-Match] [Manual Match] [Complete Reconciliation]      │
└──────────────────────────────────────────────────────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Bank Book | Per-account transaction history with balances |
| Reconciliation Statement | Cleared vs outstanding items |
| Outstanding Cheques | Issued but uncleared cheques |
| Cheque Status | All cheques by status |
| Cash Flow Summary | Bank position + receivable + payable |
| Unreconciled Items | Transactions not yet matched |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Accounting | GL account linked to bank account, auto-journal from payments |
| Sales | Customer payment receipt |
| Purchasing | Supplier payment processing |
| Payroll | Salary bank transfer |
| Reports | Cash flow from bank + AR + AP |

---

## Related Documentation
- **API**: [Banking & Reconciliation APIs](../../volume-05/06-accounting-banking-apis.md)
- **Database**: [Schema Reference](../../volume-04/04-banking-collections.md)
- **UI**: [Screen Designs](../../volume-06/08-accounting-finance-designs.md)
- **SRS**: [Module Banking & Reconciliation](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Banking & Reconciliation APIs](../../volume-05/06-accounting-banking-apis.md)
- **Database**: [Schema Reference](../../volume-04/04-banking-collections.md)
- **UI**: [Screen Designs](../../volume-06/08-accounting-finance-designs.md)
- **SRS**: [Module Banking & Reconciliation](./README.md) (this document)

---

*End of Module 18: Banking & Reconciliation*
