# Chapter 12: WebSocket Events & Real-time APIs

> **Volume 5:** API Documentation  
> **Chapter:** 12 of 20  
> **Est. Pages:** 15  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. WebSocket Connection

### Endpoint

```
wss://api.rhinokhata.com/ws/v1
```

### Authentication

Connect with JWT as query parameter:

```javascript
const ws = new WebSocket('wss://api.rhinokhata.com/ws/v1?token=eyJhbG...');
```

### Subscription Protocol

```json
// Subscribe to channel
{ "type": "subscribe", "channel": "workspace:wks-001:notifications" }

// Unsubscribe
{ "type": "unsubscribe", "channel": "workspace:wks-001:notifications" }

// Server acknowledgment
{ "type": "subscribed", "channel": "workspace:wks-001:notifications" }
```

---

## 2. Channel Catalog

| Channel | Scope | Payload |
|---------|-------|---------|
| `workspace:{id}:notifications` | All workspace members | `{ type, title, body, link }` |
| `workspace:{id}:user:{uid}:notifications` | Specific user | `{ type, title, body, link, unreadCount }` |
| `workspace:{id}:user:{uid}:approvals` | Specific user | `{ type: "approval_pending", documentId, step }` |
| `workspace:{id}:doc:{type}:{docId}` | Document followers | `{ type: "status_change", from, to, by }` |
| `workspace:{id}:dashboard:{module}` | Dashboard subscribers | `{ type: "kpi_update", metrics: {...} }` |
| `workspace:{id}:stock:alerts` | Inventory managers | `{ type: "low_stock", productId, productName, qty }` |

---

## 3. Event Payloads

### Notification Event

```json
{
  "type": "notification",
  "channel": "workspace:wks-001:user:usr-001:notifications",
  "data": {
    "id": "notif-001",
    "type": "order_confirmed",
    "title": "Order SALE-2026-0042 Confirmed",
    "body": "Order for Ram Steel Traders — ₹91,247.50 has been confirmed",
    "link": "/sales/orders/SALE-2026-0042",
    "createdAt": "2026-07-15T10:30:00Z"
  }
}
```

### Approval Event

```json
{
  "type": "approval",
  "channel": "workspace:wks-001:user:usr-001:approvals",
  "data": {
    "type": "pending",
    "documentType": "purchase_order",
    "documentId": "PO-2026-0055",
    "step": "Manager Approval",
    "submittedBy": "Sita Sharma",
    "amount": 327700.00,
    "deadline": "2026-07-16T10:30:00Z"
  }
}
```

### Document Change Event

```json
{
  "type": "document_change",
  "channel": "workspace:wks-001:doc:sales_order:SALE-2026-0042",
  "data": {
    "event": "status_change",
    "from": "draft",
    "to": "confirmed",
    "changedBy": "usr-001",
    "timestamp": "2026-07-15T10:30:00Z"
  }
}
```

### Stock Alert Event

```json
{
  "type": "stock_alert",
  "channel": "workspace:wks-001:stock:alerts",
  "data": {
    "alertType": "critical",
    "productId": "PROD-002",
    "productName": "Steel Pipe 2\"",
    "currentStock": 50,
    "reorderLevel": 100,
    "shortage": 50
  }
}
```

---

## 4. REST-based Real-time (SSE)

For environments where WebSocket is unavailable, SSE is supported:

```
GET /api/v1/events/stream
Authorization: Bearer <jwt>
Accept: text/event-stream

→ Server-Sent Events stream
```

---

*End of Chapter 12: WebSocket Events & Real-time APIs*
