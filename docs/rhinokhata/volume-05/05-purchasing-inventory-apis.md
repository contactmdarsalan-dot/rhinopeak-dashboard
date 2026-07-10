# Chapter 05: Purchasing & Inventory APIs

> **Volume 5:** API Documentation  
> **Chapter:** 05 of 20  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Products

### GET /api/v1/inventory/products

**Query Parameters:** `?category=Raw+Materials&search=steel&stockBelow=100&sort=-createdAt`

### POST /api/v1/inventory/products

```json
{
  "name": "Steel Pipe 2\"",
  "sku": "SP-2IN",
  "barcode": "8901234567890",
  "category": "Raw Materials",
  "unit": "meter",
  "stockQuantity": 1200,
  "stockAlert": 100,
  "unitCost": 580.00,
  "sellingPrice": 850.00,
  "wholesalePrice": 780.00,
  "warehouse": "Main Warehouse",
  "location": "Aisle-1, Bin-12",
  "batchTracking": false,
  "expiryTracking": false,
  "taxRate": 13.0,
  "isActive": true
}
```

**Response (201):**
```json
{
  "data": {
    "id": "PROD-001",
    "name": "Steel Pipe 2\"",
    "sku": "SP-2IN",
    "stockQuantity": 1200,
    "valuation": 696000.00,
    "createdAt": "2026-07-15T10:30:00Z"
  }
}
```

### GET /api/v1/inventory/products/{productId}

Full product detail with stock history.

### PATCH /api/v1/inventory/products/{productId}

```json
{
  "sellingPrice": 875.00,
  "stockAlert": 150
}
```

### DELETE /api/v1/inventory/products/{productId}

Soft-delete (fails if stock > 0 or linked to active orders).

### GET /api/v1/inventory/products/{productId}/movements

Stock movement history for product.

```json
{
  "data": [
    {
      "type": "in",
      "quantity": 500,
      "afterQuantity": 1200,
      "unitCost": 580.00,
      "reference": "BILL-2026-0088",
      "referenceType": "purchase",
      "date": "2026-07-10T00:00:00Z"
    },
    {
      "type": "out",
      "quantity": 100,
      "afterQuantity": 1100,
      "unitCost": 580.00,
      "reference": "SALE-2026-0042",
      "referenceType": "sales",
      "date": "2026-07-15T10:30:00Z"
    }
  ]
}
```

---

## 2. Stock Adjustments

### POST /api/v1/inventory/stock/adjust

```json
{
  "productId": "PROD-001",
  "type": "adjustment",
  "quantity": -10,
  "reason": "Damaged during handling",
  "reference": "ADJ-2026-001"
}
```

---

## 3. Inventory Categories

### GET /api/v1/inventory/categories

### POST /api/v1/inventory/categories

```json
{
  "name": "Raw Materials",
  "description": "Raw materials for production",
  "parentId": null
}
```

---

## 4. Purchase Orders

### GET /api/v1/purchase/orders

### POST /api/v1/purchase/orders

```json
{
  "supplierId": "SUP-001",
  "orderDate": "2026-07-10",
  "expectedDelivery": "2026-07-20",
  "items": [
    {
      "productId": "PROD-001",
      "productName": "Steel Pipe 2\"",
      "quantity": 500,
      "unitPrice": 580.00,
      "total": 290000.00
    }
  ],
  "notes": "Urgent — production running low"
}
```

### POST /api/v1/purchase/orders/{poId}/approve

Approval workflow step.

### POST /api/v1/purchase/orders/{poId}/send

Send PO to supplier (email).

### POST /api/v1/purchase/orders/{poId}/receive

Mark as received (creates GRN).

---

## 5. Goods Receipt Notes (GRN)

### GET /api/v1/purchase/grns

### POST /api/v1/purchase/grns

```json
{
  "poId": "PO-2026-0055",
  "receivedDate": "2026-07-18",
  "items": [
    {
      "productId": "PROD-001",
      "productName": "Steel Pipe 2\"",
      "orderedQuantity": 500,
      "receivedQuantity": 500,
      "acceptedQuantity": 495,
      "rejectedQuantity": 5,
      "rejectionReason": "Surface rust"
    }
  ],
  "notes": "5 units rejected due to rust"
}
```

---

## 6. Supplier Invoices

### GET /api/v1/purchase/supplier-invoices

### POST /api/v1/purchase/supplier-invoices

```json
{
  "poId": "PO-2026-0055",
  "supplierId": "SUP-001",
  "invoiceNo": "SUP-INV-0099",
  "invoiceDate": "2026-07-18",
  "amount": 290000.00,
  "taxAmount": 37700.00,
  "total": 327700.00
}
```

### POST /api/v1/purchase/supplier-invoices/{id}/match

Trigger 3-way matching: PO + GRN + Invoice.

---

## 7. Purchase Payments

### POST /api/v1/purchase/payments

```json
{
  "invoiceId": "PINV-001",
  "amount": 327700.00,
  "paymentMethod": "bank_transfer",
  "bankAccountId": "ACC-002",
  "reference": "NEFT-SUP-001",
  "date": "2026-07-25"
}
```

---

*End of Chapter 05: Purchasing & Inventory APIs*
