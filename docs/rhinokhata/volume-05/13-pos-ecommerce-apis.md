# Chapter 13: POS & eCommerce APIs

> **Volume 5:** API Documentation  
> **Chapter:** 13 of 20  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. POS Sessions

### POST /api/v1/pos/sessions/open

Open a POS register session.

```json
{
  "registerNo": "REG-001",
  "openingCash": 10000.00,
  "operatorId": "usr-001"
}
```

### POST /api/v1/pos/sessions/{sessionId}/close

Close session with cash reconciliation.

```json
{
  "closingCash": 45000.00,
  "actualCash": 45250.00,
  "difference": 250.00,
  "cashMovements": [
    { "type": "cash_in", "amount": 5000.00, "reason": "Petty cash top-up" }
  ]
}
```

### GET /api/v1/pos/sessions/{sessionId}/x-report

Mid-day summary.

### GET /api/v1/pos/sessions/{sessionId}/z-report

End-of-day closing summary.

---

## 2. POS Transactions

### POST /api/v1/pos/orders

Create POS order (works offline, syncs later).

```json
{
  "registerNo": "REG-001",
  "items": [
    { "barcode": "8901234567890", "productId": "PROD-001", "productName": "Steel Pipe", "quantity": 2, "unitPrice": 850.00, "discount": 0 }
  ],
  "payments": [
    { "method": "cash", "amount": 2000.00 },
    { "method": "card", "amount": 0 }
  ],
  "customerId": null,
  "subtotal": 1700.00,
  "taxTotal": 221.00,
  "total": 1921.00,
  "tendered": 2000.00,
  "change": 79.00
}
```

---

## 3. eCommerce

### GET /api/v1/ecommerce/products

Public product listing (no auth required).

### GET /api/v1/ecommerce/products/{slug}

Public product detail.

### POST /api/v1/ecommerce/cart/items

Add to cart (guest or logged in).

```json
{
  "productId": "PROD-001",
  "quantity": 2,
  "sessionId": "cart-abc-123"
}
```

### POST /api/v1/ecommerce/checkout

```json
{
  "sessionId": "cart-abc-123",
  "customerEmail": "buyer@example.com",
  "shippingAddress": { "street": "...", "city": "Kathmandu" },
  "paymentMethod": "esewa"
}
```

**Response:**
```json
{
  "data": {
    "orderId": "ECO-2026-001",
    "paymentUrl": "https://pay.esewa.com.np/...",
    "total": 1921.00
  }
}
```

---

*End of Chapter 13: POS & eCommerce APIs*
