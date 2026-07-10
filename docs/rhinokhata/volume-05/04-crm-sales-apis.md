# Chapter 04: CRM & Sales APIs

> **Volume 5:** API Documentation  
> **Chapter:** 04 of 20  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Customers

### GET /api/v1/crm/customers

List customers with pagination, filtering, search.

**Query Parameters:** `?search=ram&segment=wholesale&status=active&sort=-createdAt`

**Response (200):**
```json
{
  "data": [
    {
      "id": "CUS-001",
      "name": "Ram Steel Traders",
      "company": "Ram Steel Trading Pvt Ltd",
      "email": "ram@steel.com",
      "phone": "9841234567",
      "pan": "123456789",
      "address": {
        "street": "New Road",
        "city": "Kathmandu",
        "state": "Bagmati",
        "country": "NP"
      },
      "segment": "wholesale",
      "creditLimit": 500000.00,
      "currentBalance": 91247.50,
      "paymentTerms": "30_days",
      "status": "active",
      "totalSales": 1250000.00,
      "lastSaleAt": "2026-07-15T10:30:00Z",
      "createdAt": "2026-01-15T00:00:00Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 45, "totalPages": 3 }
}
```

### POST /api/v1/crm/customers

```json
{
  "name": "Hari Construction",
  "company": "Hari Construction Pvt Ltd",
  "email": "hari@construct.com",
  "phone": "9847654321",
  "pan": "987654321",
  "address": { "street": "Durbar Marg", "city": "Kathmandu" },
  "segment": "corporate",
  "creditLimit": 1000000.00,
  "paymentTerms": "45_days"
}
```

### GET /api/v1/crm/customers/{customerId}

Full customer detail with recent transactions.

### PATCH /api/v1/crm/customers/{customerId}

```json
{
  "creditLimit": 750000.00,
  "segment": "corporate"
}
```

### DELETE /api/v1/crm/customers/{customerId}

Soft-delete (fails if outstanding balance).

### GET /api/v1/crm/customers/{customerId}/ledger

Paginated ledger entries (invoices, payments, credit notes) with running balance.

```json
{
  "data": [
    {
      "date": "2026-07-15",
      "type": "invoice",
      "reference": "INV-2026-0042",
      "debit": 91247.50,
      "credit": 0,
      "balance": 91247.50
    },
    {
      "date": "2026-07-16",
      "type": "payment",
      "reference": "PAY-001",
      "debit": 0,
      "credit": 91247.50,
      "balance": 0
    }
  ]
}
```

---

## 2. Suppliers

### GET /api/v1/crm/suppliers

### POST /api/v1/crm/suppliers

```json
{
  "name": "Hari Steels Pvt Ltd",
  "company": "Hari Steels",
  "email": "hari@steels.com",
  "phone": "9847654321",
  "pan": "987654321",
  "paymentTerms": "30_days"
}
```

### GET /api/v1/crm/suppliers/{supplierId}/ledger

---

## 3. Sales Orders

### GET /api/v1/sales/orders

**Query Parameters:** `?status=confirmed&customerId=CUS-001&createdAt[gte]=2026-01-01`

### POST /api/v1/sales/orders

```json
{
  "customerId": "CUS-001",
  "date": "2026-07-15",
  "dueDate": "2026-08-14",
  "items": [
    {
      "productId": "PROD-001",
      "productName": "Steel Pipe 2\"",
      "sku": "SP-2IN",
      "quantity": 100,
      "unitPrice": 850.00,
      "costPrice": 580.00,
      "discount": { "percent": 5, "amount": 4250.00 },
      "tax": { "percent": 13, "amount": 10497.50 },
      "lineTotal": 91247.50
    }
  ],
  "notes": "Delivery requested by Aug 1"
}
```

**Response (201):**
```json
{
  "data": {
    "id": "SALE-2026-0042",
    "orderNo": "INV-2026-0042",
    "customerId": "CUS-001",
    "customer": { "id": "CUS-001", "name": "Ram Steel Traders" },
    "items": [...],
    "subtotal": 80750.00,
    "discountTotal": 4250.00,
    "taxTotal": 10497.50,
    "total": 91247.50,
    "balanceDue": 91247.50,
    "status": "draft",
    "type": "invoice",
    "createdAt": "2026-07-15T10:30:00Z"
  }
}
```

### GET /api/v1/sales/orders/{orderId}

### PATCH /api/v1/sales/orders/{orderId}

### POST /api/v1/sales/orders/{orderId}/confirm

Change status from `draft` → `confirmed`. Reserves inventory.

### POST /api/v1/sales/orders/{orderId}/cancel

```json
{
  "reason": "Customer cancelled order"
}
```

Releases inventory reservation.

### POST /api/v1/sales/orders/{orderId}/invoice

Generate invoice PDF and post to accounting.

**Response (200):**
```json
{
  "data": {
    "invoiceUrl": "https://storage.rhinokhata.com/invoices/INV-2026-0042.pdf",
    "accountingPosted": true,
    "journalId": "JRNL-2026-001"
  }
}
```

---

## 4. Quotations

### GET /api/v1/sales/quotations

### POST /api/v1/sales/quotations

Same schema as sales order with `type: "quotation"`.

### POST /api/v1/sales/quotations/{id}/convert

Convert quotation to sales order.

### POST /api/v1/sales/quotations/{id}/send

Email quotation to customer.

---

## 5. Price Lists

### GET /api/v1/sales/price-lists

```json
{
  "data": [
    {
      "id": "PL-001",
      "name": "Wholesale Price List",
      "type": "wholesale",
      "currency": "NPR",
      "isActive": true,
      "items": [
        { "productId": "PROD-001", "productName": "Steel Pipe 2\"", "price": 780.00 }
      ]
    }
  ]
}
```

### POST /api/v1/sales/price-lists

---

## 6. Payments

### POST /api/v1/sales/payments

Record a payment against an invoice.

```json
{
  "invoiceId": "SALE-2026-0042",
  "amount": 91247.50,
  "paymentMethod": "bank_transfer",
  "bankAccountId": "ACC-001",
  "reference": "NEFT-REF-001",
  "date": "2026-07-16"
}
```

---

*End of Chapter 04: CRM & Sales APIs*
