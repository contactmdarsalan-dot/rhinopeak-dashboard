# Chapter 04: Dedicated Collection Schemas — Accounting & Finance

> **Volume 4:** Database Design & ERD  
> **Chapter:** 04 of 13  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. accounts — Chart of Accounts

```
┌─────────────────────────────────────────────────────────────┐
│ accounts                                                      │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string   (ref → workspaces.id)        │
│ accountId            : string   ("ACC-1010")                 │
│ code                 : string   ("1010")                      │
│ name                 : string   ("Cash & Bank")              │
│ nature               : string   (asset, liability, equity,    │
│                                  income, expense)             │
│ type                 : string   (current_asset, fixed_asset,  │
│                                  current_liability,           │
│                                  long_term_liability,         │
│                                  equity, operating_income,    │
│                                  cost_of_goods_sold,          │
│                                  operating_expense,           │
│                                  other_income,                │
│                                  other_expense)               │
│ isActive             : boolean  (default: true)               │
│ parentId             : string   (null for root, ref account)  │
│ normalBalance        : string   ("debit", "credit")           │
│ description          : string   (optional)                    │
│ isSystem             : boolean  (true = seed, cannot delete)   │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { workspaceId: 1, accountId: 1 }      unique
  { workspaceId: 1, code: 1 }           unique
  { workspaceId: 1, nature: 1 }
  { workspaceId: 1, type: 1 }
```

## 2. journal_entries — General Journal (Dedicated Collection)

Higher-volume, accounting-specific journal entries use the dedicated collection.

```
┌─────────────────────────────────────────────────────────────┐
│ journal_entries                                                │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string   (ref → workspaces.id)        │
│ journalId            : string   ("JRNL-2026-001")            │
│ date                 : ISODate                                │
│ voucherType          : string   (payment, receipt, contra,    │
│                                  sales, purchase, credit_note,│
│                                  debit_note, journal)        │
│ memo                 : string                                 │
│ source               : string   (manual, sales, purchase,     │
│                                  expense, payroll,            │
│                                  depreciation, bank)         │
│ sourceId             : string   (optional, ref to source doc) │
│ lines                : [{                                     │
│   lineId: "line-001",                                         │
│   accountId: "ACC-1010",                                      │
│   accountName: "Cash & Bank",                                 │
│   debit: 91247.50,                                            │
│   credit: 0,                                                  │
│   reference: "INV-2026-0042"                                  │
│ }],                                                            │
│ locked               : boolean  (default: false)              │
│ lockedAt             : ISODate  (optional)                    │
│ lockedBy             : string   (ref → users.id)              │
│ reversedById         : string   (optional, ref journal)       │
│ fiscalPeriodId       : string   (ref → fiscal_periods)       │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { workspaceId: 1, journalId: 1 }            unique
  { workspaceId: 1, date: -1 }
  { workspaceId: 1, voucherType: 1, date: -1 }
  { workspaceId: 1, source: 1, sourceId: 1 }
  { workspaceId: 1, "lines.accountId": 1, date: -1 }
  { workspaceId: 1, fiscalPeriodId: 1, locked: 1 }
  { workspaceId: 1, locked: 1 }
```

## 3. cost_centers

```
┌─────────────────────────────────────────────────────────────┐
│ cost_centers                                                   │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string   (ref → workspaces.id)        │
│ costCenterId         : string   ("CC-001")                   │
│ name                 : string   ("Production Department")     │
│ code                 : string   ("PROD-01")                   │
│ departmentId         : string   (optional, ref)              │
│ isActive             : boolean                                │
│ createdAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 4. budgets

```
┌─────────────────────────────────────────────────────────────┐
│ budgets                                                       │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string                                │
│ budgetId             : string   ("BGT-2026-001")             │
│ name                 : string   ("FY 2081/82 Operating")     │
│ fiscalYear           : string   ("2081/82")                   │
│ period               : string   ("annual", "quarterly",       │
│                                  "monthly")                  │
│ type                 : string   ("operating", "capital",      │
│                                  "revenue")                  │
│ amount               : decimal  (total budget)                │
│ lines                : [{                                     │
│   accountId: "ACC-...",                                       │
│   accountName: "...",                                         │
│   budgetAmount: 500000,                                       │
│   actualAmount: 0                                             │
│ }]                                                             │
│ status               : string   (draft, submitted, approved,  │
│                                  locked)                      │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 5. fixed_assets

```
┌─────────────────────────────────────────────────────────────┐
│ fixed_assets                                                   │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string                                │
│ id                   : string   ("FA-001")                   │
│ name                 : string   ("CNC Machine X-200")        │
│ code                 : string   ("FA-CNC-001")                │
│ category             : string   (machinery, building,         │
│                                  vehicle, furniture,          │
│                                  computer, land, leasehold)  │
│ acquisitionDate      : ISODate                                │
│ originalCost         : decimal                                │
│ salvageValue         : decimal                                │
│ usefulLife           : int      (years)                      │
│ depreciationMethod   : string   (straight_line, wdv,         │
│                                  sum_of_years, units)        │
│ depreciationRate     : decimal  (for WDV method)             │
│ accumulatedDepreciation: decimal                              │
│ netBookValue         : decimal  (computed)                   │
│ location             : string                                 │
│ custodian            : string   (employee assigned)          │
│ status               : string   (active, disposed,           │
│                                  sold, scrapped)              │
│ glAssetAccount       : string   (ref accountId)              │
│ glDepreciationAccount: string   (ref accountId)              │
│ glAccumDepAccount    : string   (ref accountId)              │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 6. depreciation_runs

```
┌─────────────────────────────────────────────────────────────┐
│ depreciation_runs                                              │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ workspaceId          : string                                 │
│ id                   : string                                 │
│ period               : string   ("2081/82-03")               │
│ entries              : [{                                     │
│   assetId: "FA-001",                                          │
│   assetName: "CNC Machine",                                   │
│   depreciationAmount: 8333.33,                                │
│   bookValueBefore: 500000,                                    │
│   bookValueAfter: 491666.67                                   │
│ }]                                                             │
│ posted               : boolean                                │
│ journalId            : string   (ref journal if posted)       │
│ createdAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 7. bank_statements

```
┌─────────────────────────────────────────────────────────────┐
│ bank_statements                                                │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ workspaceId          : string                                 │
│ statementId          : string                                 │
│ bankAccountId        : string   (ref → cash_bank_account)    │
│ period               : { start: ISODate, end: ISODate }      │
│ openingBalance       : decimal                                │
│ closingBalance       : decimal                                │
│ transactions         : [{                                     │
│   date: ISODate,                                              │
│   description: "Salary Payment",                               │
│   reference: "CHQ-001234",                                    │
│   debit: 250000,                                              │
│   credit: 0,                                                  │
│   balance: 1000000,                                           │
│   matchedJournalId: null,                                     │
│   matchedAt: null                                             │
│ }]                                                             │
│ reconciled            : boolean  (all lines matched?)         │
│ reconciledAt          : ISODate  (optional)                   │
│ importBatch           : string   (batch ID for CSV import)    │
│ createdAt             : ISODate                                │
└─────────────────────────────────────────────────────────────┘
```

## 8. payroll_runs

```
┌─────────────────────────────────────────────────────────────┐
│ payroll_runs                                                   │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ workspaceId          : string                                 │
│ id                   : string                                 │
│ period               : string   ("2081/82-03")               │
│ employees            : [{                                     │
│   employeeId: "EMP-001",                                      │
│   employeeName: "Ram Sharma",                                 │
│   earnings: { basic: 30000, da: 5000, hra: 8000, ... },      │
│   deductions: { epf: 3500, ssf: 300, cit: 1000, tds: 2000 },│
│   grossPay: 50000,                                            │
│   totalDeductions: 9800,                                      │
│   netPay: 40200,                                              │
│   bankAccount: "0123456789"                                    │
│ }]                                                             │
│ totalGross           : decimal                                │
│ totalDeductions      : decimal                                │
│ totalNet             : decimal                                │
│ status               : string   (draft, approved, posted,     │
│                                  paid, reversed)             │
│ journalId            : string   (ref journal if posted)       │
│ createdAt            : ISODate                                 │
│ approvedAt           : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 9. e_invoice_logs (IRD Integration)

```
┌─────────────────────────────────────────────────────────────┐
│ e_invoice_logs                                                 │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ workspaceId          : string                                 │
│ invoiceId            : string   (ref → sales.id or id)       │
│ invoiceNo            : string                                 │
│ irdPayload           : object   (submitted JSON)             │
│ irdResponse          : object   (response from IRD)          │
│ irdReferenceNo       : string   (IRD reference number)       │
│ irdQrCode            : string   (QR code data)               │
│ status               : string   (pending, submitted,          │
│                                  acknowledged, failed)       │
│ attemptCount         : int      (default: 0)                 │
│ lastAttemptAt        : ISODate                                │
│ submittedAt          : ISODate                                │
│ createdAt            : ISODate                                │
└─────────────────────────────────────────────────────────────┘
```

## 10. Reference: Accounting Entity Relationships

```
accounts (1) ──────< (N) journal_entries.lines
    │                       (via accountId on each line)
    │
    ├── accounts (1) ──────< (N) money_movements
    │                       (via fromAccount / toAccount)
    │
    ├── accounts (1) ──────< (N) fixed_assets
    │                       (via glAssetAccount, etc.)
    │
    └── accounts (1) ──────< (N) budgets.lines
                            (via accountId on each line)

journal_entries (1) ────< (N) bank_statements.transactions
                            (via matchedJournalId)

journal_entries (1) ────< (N) journal_entries
                            (via reversedById — self-ref)

journal_entries (1) ────── (N) cost_centers
                            (via lines[].costCenterId)

fiscal_periods (1) ────< (N) journal_entries
                            (via fiscalPeriodId)
```

---

*End of Chapter 04: Dedicated Collection Schemas — Accounting & Finance*
