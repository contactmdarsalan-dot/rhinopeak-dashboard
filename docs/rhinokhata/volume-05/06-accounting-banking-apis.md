# Chapter 06: Accounting & Banking APIs

> **Volume 5:** API Documentation  
> **Chapter:** 06 of 20  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Chart of Accounts

### GET /api/v1/accounting/accounts

**Response (200):**
```json
{
  "data": [
    {
      "accountId": "ACC-1010",
      "code": "1010",
      "name": "Cash & Bank",
      "nature": "asset",
      "type": "current_asset",
      "normalBalance": "debit",
      "balance": 1250000.00,
      "isActive": true,
      "children": [
        {
          "accountId": "ACC-1011",
          "code": "1011",
          "name": "NMB Current Account",
          "balance": 1200000.00
        },
        {
          "accountId": "ACC-1012",
          "code": "1012",
          "name": "Petty Cash",
          "balance": 50000.00
        }
      ]
    }
  ]
}
```

### POST /api/v1/accounting/accounts

```json
{
  "code": "1020",
  "name": "Trade Receivables",
  "nature": "asset",
  "type": "current_asset",
  "parentId": "ACC-1000"
}
```

---

## 2. Journal Entries

### GET /api/v1/accounting/journal

**Query Parameters:** `?date[gte]=2026-01-01&voucherType=sales&locked=false`

### POST /api/v1/accounting/journal

```json
{
  "date": "2026-07-15",
  "voucherType": "sales",
  "memo": "Sales invoice INV-2026-0042",
  "source": "sales",
  "sourceId": "SALE-2026-0042",
  "lines": [
    { "accountId": "ACC-1010", "debit": 91247.50, "credit": 0 },
    { "accountId": "ACC-4010", "debit": 0, "credit": 80750.00 },
    { "accountId": "ACC-2500", "debit": 0, "credit": 10497.50 }
  ]
}
```

**Response (201):**
```json
{
  "data": {
    "journalId": "JRNL-2026-0001",
    "date": "2026-07-15",
    "totalDebit": 91247.50,
    "totalCredit": 91247.50,
    "balanced": true,
    "locked": false
  }
}
```

### POST /api/v1/accounting/journal/{journalId}/lock

Lock a journal entry (prevents editing).

### POST /api/v1/accounting/journal/{journalId}/reverse

Create reversing entry.

```json
{
  "reason": "Incorrect account posted"
}
```

---

## 3. Financial Statements

### GET /api/v1/accounting/trial-balance

**Query Parameters:** `?asOf=2026-07-15`

```json
{
  "data": {
    "asOf": "2026-07-15",
    "accounts": [
      {
        "accountId": "ACC-1010",
        "accountName": "Cash & Bank",
        "code": "1010",
        "debit": 1250000.00,
        "credit": 0,
        "balance": 1250000.00
      },
      {
        "accountId": "ACC-4010",
        "accountName": "Sales Revenue",
        "code": "4010",
        "debit": 0,
        "credit": 8500000.00,
        "balance": -8500000.00
      }
    ],
    "totals": { "debit": 12500000.00, "credit": 12500000.00 },
    "balanced": true
  }
}
```

### GET /api/v1/accounting/profit-loss

**Query Parameters:** `?from=2026-01-01&to=2026-07-15`

```json
{
  "data": {
    "period": { "from": "2026-01-01", "to": "2026-07-15" },
    "income": {
      "accounts": [
        { "accountId": "ACC-4010", "name": "Sales Revenue", "amount": 8500000.00 }
      ],
      "total": 8500000.00
    },
    "cogs": {
      "accounts": [
        { "accountId": "ACC-5010", "name": "Cost of Goods Sold", "amount": 5200000.00 }
      ],
      "total": 5200000.00
    },
    "grossProfit": 3300000.00,
    "expenses": {
      "accounts": [
        { "accountId": "ACC-6010", "name": "Salaries", "amount": 1500000.00 },
        { "accountId": "ACC-6020", "name": "Rent", "amount": 300000.00 }
      ],
      "total": 2100000.00
    },
    "netProfit": 1200000.00
  }
}
```

### GET /api/v1/accounting/balance-sheet

### GET /api/v1/accounting/cash-flow

### GET /api/v1/accounting/aging

**Query Parameters:** `?type=receivable&asOf=2026-07-15`

```json
{
  "data": [
    {
      "customerId": "CUS-001",
      "customerName": "Ram Steel Traders",
      "current": 25000.00,
      "days_1_30": 50000.00,
      "days_31_60": 91247.50,
      "days_61_90": 0,
      "days_90_plus": 0,
      "total": 166247.50
    }
  ]
}
```

---

## 4. Banking

### GET /api/v1/banking/accounts

### POST /api/v1/banking/accounts

```json
{
  "name": "NMB Current Account",
  "type": "bank",
  "accountNumber": "0123-456-789",
  "bankName": "NMB Bank",
  "branch": "New Road",
  "openingBalance": 500000.00,
  "currency": "NPR"
}
```

### GET /api/v1/banking/statements

### POST /api/v1/banking/statements/import

Import bank statement CSV.

**Request:** `multipart/form-data` with CSV file.

**Response:**
```json
{
  "data": {
    "statementId": "STM-001",
    "transactionsImported": 245,
    "duplicatesSkipped": 3,
    "period": { "from": "2026-07-01", "to": "2026-07-31" }
  }
}
```

### POST /api/v1/banking/statements/{statementId}/reconcile

Auto-match bank transactions with journal entries.

```json
{
  "data": {
    "totalLines": 245,
    "autoMatched": 198,
    "unmatched": 47,
    "suggestions": [
      {
        "bankLine": { "date": "2026-07-15", "description": "Salary", "amount": 250000 },
        "matchedJournal": { "id": "JRNL-2026-010", "date": "2026-07-15", "amount": 250000 },
        "confidence": 0.95
      }
    ]
  }
}
```

### POST /api/v1/banking/statements/{statementId}/reconcile/complete

Finalize reconciliation.

---

## 5. Cheques

### GET /api/v1/banking/cheques

### POST /api/v1/banking/cheques/issue

```json
{
  "bankAccountId": "ACC-001",
  "chequeNumber": "CHQ-001234",
  "payeeName": "Hari Steels",
  "amount": 327700.00,
  "date": "2026-07-25"
}
```

### POST /api/v1/banking/cheques/{chequeId}/deposit

### POST /api/v1/banking/cheques/{chequeId}/bounce

```json
{
  "reason": "Insufficient funds",
  "bankCharges": 500.00
}
```

---

*End of Chapter 06: Accounting & Banking APIs*
