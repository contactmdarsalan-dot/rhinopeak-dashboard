# Chapter 09: System, Integration & QMS APIs

> **Volume 5:** API Documentation  
> **Chapter:** 09 of 20  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Quality Management (QMS)

### GET /api/v1/qms/tickets

### POST /api/v1/qms/tickets

```json
{
  "productId": "PROD-001",
  "productName": "Steel Pipe 2\"",
  "type": "incoming",
  "reference": "BILL-2026-0088",
  "referenceType": "purchase",
  "parameters": [
    { "name": "Diameter", "spec": "2 inch ±0.1", "actual": "2.05", "result": "pass" },
    { "name": "Wall Thickness", "spec": "3mm min", "actual": "3.2", "result": "pass" },
    { "name": "Surface Finish", "spec": "No rust", "actual": "Minor surface rust", "result": "fail" }
  ],
  "result": "hold",
  "inspectorId": "usr-003"
}
```

### POST /api/v1/qms/tickets/{ticketId}/decision

```json
{
  "decision": "rework",
  "disposition": "Return to supplier",
  "notes": "Surface rust exceeds acceptable limits"
}
```

---

## 2. Audit Logs

### GET /api/v1/system/audit-logs

**Query Parameters:** `?userId=usr-001&action=create&module=sales&from=2026-07-01&to=2026-07-15`

```json
{
  "data": [
    {
      "id": "audit-001",
      "actor": { "id": "usr-001", "name": "Ram Sharma" },
      "action": "create",
      "module": "sales",
      "resource": "order",
      "resourceId": "SALE-2026-0042",
      "details": { "before": null, "after": { "status": "draft", "total": 91247.50 } },
      "ipAddress": "192.168.1.1",
      "timestamp": "2026-07-15T10:30:00Z"
    }
  ]
}
```

### GET /api/v1/system/audit-logs/export

Export audit logs as CSV.

---

## 3. Health & Monitoring

### GET /api/v1/system/health

```json
{
  "data": {
    "status": "healthy",
    "uptime": "15d 4h 23m",
    "version": "1.0.0",
    "services": {
      "auth": "up",
      "sales": "up",
      "inventory": "up",
      "accounting": "up"
    },
    "database": {
      "mongodb": "connected",
      "redis": "connected",
      "rabbitmq": "connected"
    },
    "latency": {
      "db": "5ms",
      "cache": "2ms",
      "queue": "3ms"
    }
  }
}
```

### GET /api/v1/system/health/services

Detailed per-service health status.

---

## 4. API Key Management

### GET /api/v1/integration/api-keys

### POST /api/v1/integration/api-keys

```json
{
  "name": "Tally Integration",
  "scopes": ["sales.read", "inventory.read", "accounting.read"]
}
```

**Response (201):**
```json
{
  "data": {
    "id": "apik-001",
    "name": "Tally Integration",
    "keyPrefix": "rk_live_a1b2",
    "fullKey": "rk_example_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p_example",  // shown once
    "scopes": ["sales.read", "inventory.read", "accounting.read"],
    "createdAt": "2026-07-15T10:30:00Z"
  }
}
```

### DELETE /api/v1/integration/api-keys/{keyId}

Revoke API key.

---

## 5. Webhooks

### GET /api/v1/integration/webhooks

### POST /api/v1/integration/webhooks

```json
{
  "name": "ERP Sync",
  "eventType": "sales.order.created",
  "targetUrl": "https://erp.example.com/webhook",
  "secret": "whsec_abc123",
  "isActive": true
}
```

### GET /api/v1/integration/webhooks/{webhookId}/delivery-log

```json
{
  "data": [
    {
      "eventId": "evt-001",
      "status": "delivered",
      "httpStatus": 200,
      "attempt": 1,
      "deliveredAt": "2026-07-15T10:30:05Z"
    }
  ]
}
```

---

## 6. Data Import

### POST /api/v1/system/import/preview

Upload CSV, preview parsed data.

**Request:** `multipart/form-data` with file + `kind` field.

**Response:**
```json
{
  "data": {
    "entityKind": "inventory",
    "totalRows": 150,
    "validRows": 148,
    "errorRows": 2,
    "errors": [
      { "row": 12, "field": "sku", "error": "Duplicate SKU: SP-2IN" },
      { "row": 45, "field": "sellingPrice", "error": "Invalid number: free" }
    ],
    "preview": [
      { "row": 1, "data": { "name": "Steel Pipe", "sku": "SP-2IN", "stockQuantity": 500 } }
    ]
  }
}
```

### POST /api/v1/system/import/confirm

Confirm and execute import.

---

## 7. Notifications

### GET /api/v1/notifications

**Response:**
```json
{
  "data": [
    {
      "id": "notif-001",
      "title": "Order Confirmed",
      "body": "Order SALE-2026-0042 for Ram Steel has been confirmed",
      "type": "in_app",
      "isRead": false,
      "link": "/sales/orders/SALE-2026-0042",
      "createdAt": "2026-07-15T10:30:00Z"
    }
  ]
}
```

### PATCH /api/v1/notifications/read-all

Mark all notifications as read.

### GET /api/v1/notifications/unread-count

```json
{ "data": { "count": 5 } }
```

---

*End of Chapter 09: System, Integration & QMS APIs*
