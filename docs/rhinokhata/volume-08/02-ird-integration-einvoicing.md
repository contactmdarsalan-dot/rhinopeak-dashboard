# Chapter 02: IRD Integration & e-Invoicing

> **Volume 8:** Nepal Localization  
> **Chapter:** 02 of 08  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. IRD Real-Time Invoice API

Nepal Inland Revenue Department (IRD) mandates real-time invoice submission for all VAT-registered businesses. Invoices must be submitted to IRD within 24 hours of issuance.

### 1.1 IRD API Specification

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/ird/invoice` | POST | Submit invoice to IRD |
| `/api/ird/invoice/{ref}` | GET | Check invoice status |
| `/api/ird/sales-book` | GET | Retrieve sales book |
| `/api/ird/purchase-book` | GET | Retrieve purchase book |
| `/api/ird/vat-return` | POST | Submit VAT return |

### 1.2 IRD Invoice Payload

```json
{
  "invoiceNumber": "INV-2026-0042",
  "invoiceDate": "2026-07-15",
  "invoiceType": "tax_invoice",
  "seller": {
    "pan": "123456789",
    "name": "RhinoKhata Pvt Ltd",
    "address": "Kathmandu, Nepal",
    "isRegistered": true
  },
  "buyer": {
    "pan": "987654321",
    "name": "Ram Steel Traders",
    "address": "New Road, Kathmandu",
    "isRegistered": true
  },
  "items": [
    {
      "description": "Steel Pipe 2\"",
      "quantity": 100,
      "unitPrice": 850.00,
      "totalAmount": 85000.00,
      "vatRate": 13,
      "vatAmount": 11050.00
    }
  ],
  "totalTaxableAmount": 85000.00,
  "totalVATAmount": 11050.00,
  "totalAmount": 96050.00,
  "paymentMethod": "credit",
  "remarks": "Credit period: 30 days"
}
```

### 1.3 IRD QR Code

Each IRD-compliant invoice includes a QR code containing:

- Seller PAN
- Buyer PAN
- Invoice number
- Invoice date
- Total amount
- VAT amount
- IRD reference number

---

## 2. e-Invoice Workflow

```
Invoice Created (Draft)
    │
    ▼
Invoice Confirmed (Confirmed)
    │
    ▼
IRD Submitted ──── Success ──▶ QR Code Generated
    │                              │
    │                              ▼
    │                         Invoice Finalized
    │
    └──── Failure ──▶ Retry Queue (auto-retry 3x)
                           │
                           ▼
                     Manual Review Required
```

---

## 3. IRD Purchase Book Integration

```
Purchase Bill Received
    │
    ▼
Input VAT Calculation
    │
    ▼
IRD Purchase Book Entry
    │
    ▼
Monthly Purchase Book Report
    │
    ▼
VAT Return Input Section
```

---

*End of Chapter 02: IRD Integration & e-Invoicing*
