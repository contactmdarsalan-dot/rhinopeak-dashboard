# Chapter 19: Nepal Compliance & IRD APIs

> **Volume 5:** API Documentation  
> **Chapter:** 19 of 20  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Fiscal Year

### GET /api/v1/compliance/fiscal-years

```json
{
  "data": [
    {
      "id": "FY-082-083",
      "name": "2082/2083",
      "startDate": "2026-07-17",
      "endDate": "2027-07-16",
      "isCurrent": true,
      "isClosed": false
    }
  ]
}
```

### POST /api/v1/compliance/fiscal-years/close

Close current fiscal year (lock entries).

---

## 2. PAN Validation

### POST /api/v1/compliance/pan/validate

```json
{
  "pan": "123456789",
  "name": "Ram Steel Traders"
}
```

**Response:**
```json
{
  "data": {
    "pan": "123456789",
    "isValid": true,
    "name": "RAM STEEL TRADERS",
    "status": "active",
    "registeredDate": "2020-03-15",
    "verifiedAt": "2026-07-04T10:30:00Z"
  }
}
```

---

## 3. VAT

### GET /api/v1/compliance/vat/rates

```json
{
  "data": [
    { "rate": 13.0, "type": "standard", "isActive": true },
    { "rate": 0.0, "type": "zero_rated", "isActive": true },
    { "rate": null, "type": "exempt", "isActive": true }
  ]
}
```

### GET /api/v1/compliance/vat/return

**Query Parameters:** `?fiscalYearId=FY-082-083&period=july&month=1`

```json
{
  "data": {
    "fiscalYear": "2082/2083",
    "period": "Shrawan 2082",
    "salesBookTotal": 1250000.00,
    "salesVAT": 162500.00,
    "purchaseBookTotal": 850000.00,
    "purchaseVAT": 110500.00,
    "vatPayable": 52000.00,
    "status": "draft"
  }
}
```

### POST /api/v1/compliance/vat/return/submit

Submit VAT return to IRD.

```json
{
  "fiscalYearId": "FY-082-083",
  "period": "shrawan",
  "certifiedBy": "usr-001"
}
```

---

## 4. IRD Real-Time Invoice

### POST /api/v1/compliance/ird/invoice

Submit invoice to IRD real-time API.

```json
{
  "invoiceNumber": "INV-2026-0042",
  "invoiceDate": "2026-07-15",
  "customer": {
    "pan": "123456789",
    "name": "Ram Steel Traders",
    "isRegistered": true
  },
  "items": [
    {
      "description": "Steel Pipe 2\"",
      "quantity": 100,
      "unitPrice": 850.00,
      "total": 85000.00,
      "vatRate": 13,
      "vatAmount": 11050.00
    }
  ],
  "total": 96050.00,
  "vatAmount": 11050.00,
  "taxableAmount": 85000.00
}
```

**Response:**
```json
{
  "data": {
    "irdReference": "IRD-2026-07-15-001",
    "status": "accepted",
    "qrCode": "data:image/png;base64,...",
    "submittedAt": "2026-07-15T10:30:00Z"
  }
}
```

### GET /api/v1/compliance/ird/invoice/{irdReference}

Check invoice status.

---

## 5. IRD Sales & Purchase Books

### GET /api/v1/compliance/ird/sales-book

### GET /api/v1/compliance/ird/purchase-book

**Query Parameters:** `?fiscalYearId=FY-082-083&from=2026-07-17&to=2026-08-16`

Both return IRD-formatted JSON for sales and purchase book reporting.

---

## 6. TDS

### GET /api/v1/compliance/tds/rates

```json
{
  "data": [
    { "nature": "rent", "rate": 10.0, "section": "Section 5" },
    { "nature": "contract", "rate": 15.0, "section": "Section 6" },
    { "nature": "service", "rate": 25.0, "section": "Section 7" }
  ]
}
```

### GET /api/v1/compliance/tds/certificate

Generate TDS certificate (Form 26-like).

---

## 7. SSF & EPF

### GET /api/v1/compliance/ssf/contributions

```json
{
  "data": {
    "period": "Shrawan 2082",
    "employeeCount": 25,
    "employeeShare": 13000.00,
    "employerShare": 260000.00,
    "total": 273000.00,
    "remitted": false
  }
}
```

### POST /api/v1/compliance/ssf/remit

```json
{
  "fiscalYearId": "FY-082-083",
  "period": "shrawan",
  "amount": 273000.00,
  "bankReference": "NEFT-2026-07-25-001"
}
```

### GET /api/v1/compliance/epf/contributions

### POST /api/v1/compliance/epf/remit

---

## 8. Nepal Chart of Accounts

### GET /api/v1/compliance/chart-of-accounts/nepal

Returns the pre-seeded Nepal-compliant chart of accounts.

---

## 9. Date Conversion

### POST /api/v1/compliance/date/convert

```json
{ "date": "2026-07-15", "from": "gregorian", "to": "bs" }
```

**Response:**
```json
{
  "data": {
    "gregorian": "2026-07-15",
    "bs": "2083-03-31",
    "bsFormatted": "2083 Shrawan 1"
  }
}
```

---

*End of Chapter 19: Nepal Compliance & IRD APIs*
