# Chapter 05: Service Communication & Event Bus

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 05 of 13  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Communication Patterns

RhinoKhata uses a **hybrid communication model**:

| Pattern | Protocol | Use Case |
|---------|----------|----------|
| **Synchronous (Request-Response)** | REST/HTTP | CRUD operations, queries, real-time reads |
| **Asynchronous (Event-Driven)** | AMQP (RabbitMQ) | Cross-service workflows, state changes |
| **Real-time** | WebSocket (via API Gateway) | Notifications, live dashboard updates |
| **Streaming** | SSE (Server-Sent Events) | Report generation progress, bulk export |

## 2. RESTful Communication

### 2.1 Service-to-Service Calls

Services communicate synchronously via REST through the API Gateway. Direct service-to-service calls (bypassing gateway) are allowed only for internal service mesh traffic.

```
Service A → API Gateway → Service B
                │
                └── Alternative: Service A → Service B (internal K8s DNS)
                    Only for read operations; writes must go through gateway
```

### 2.2 Request Headers

All inter-service requests carry these headers:
```
X-Workspace-Id: wks-001
X-User-Id: usr-001
X-Request-Id: req-uuid (for tracing)
Authorization: Bearer <service-token>
X-Service-Name: sales-service
```

### 2.3 Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Order total cannot be negative",
    "details": [
      {
        "field": "line_items[0].quantity",
        "code": "min_value",
        "message": "Quantity must be greater than 0"
      }
    ],
    "requestId": "req-uuid"
  }
}
```

## 3. Event-Driven Architecture

### 3.1 Event Bus Topology

```
                    ┌─────────────────┐
                    │   RabbitMQ       │
                    │   Cluster        │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
         Topic Exchange:     │         Topic Exchange:
         rhino.events        │         rhino.events.dlq
              │              │              │
    ┌─────────┼─────────┐    │    ┌─────────┼─────────┐
    │         │         │    │    │         │         │
 Queue:   Queue:   Queue:    │ Queue:   Queue:   Queue:
 sales.*  mfg.*    notif.#   │ sales.*  mfg.*    notif.#
    │         │         │         │         │         │
    ▼         ▼         ▼         ▼         ▼         ▼
 Sales   Mfg      Notif     Sales   Mfg      Notif
Service  Service  Service   DLQ     DLQ      DLQ
```

### 3.2 Event Format (CloudEvents)

All events follow the CloudEvents 1.0 specification:

```json
{
  "specversion": "1.0",
  "type": "com.rhinokhata.sales.order.created",
  "source": "/services/sales/v1",
  "id": "evt-uuid",
  "time": "2026-07-15T10:30:00Z",
  "datacontenttype": "application/json",
  "subject": "order/SO-2026-0042",
  "data": {
    "workspaceId": "wks-001",
    "orderId": "SO-2026-0042",
    "customerId": "cus-001",
    "total": 14690.00,
    "currency": "NPR",
    "lineItems": [
      {"productId": "prod-001", "quantity": 2, "amount": 4000}
    ]
  }
}
```

### 3.3 Event Catalog

| Event Type | Publisher | Consumers |
|-----------|-----------|-----------|
| `sales.order.created` | Sales | Inventory (reserve stock), Accounting (draft journal), Notification (email) |
| `sales.order.confirmed` | Sales | Inventory (commit stock), MRP (demand), Mfg (production trigger), Notification |
| `sales.invoice.posted` | Sales | Accounting (post journal), CRM (update customer balance) |
| `purchase.po.approved` | Purchase | Inventory (scheduled receipt), Budget (commit budget) |
| `purchase.grn.created` | Purchase | Inventory (increase stock), QMS (trigger QC), Accounting (accrue liability) |
| `inventory.stock.moved` | Inventory | WMS (update bin), Costing (update WAC) |
| `inventory.stock.below_rol` | Inventory | Purchasing (auto-PO suggestion), Notification (alert) |
| `manufacturing.wo.completed` | Mfg | Inventory (receive FG), Costing (variance), QMS (trigger QC) |
| `manufacturing.wo.created` | Mfg | Inventory (reserve components), MRP (update open WO) |
| `accounting.journal.posted` | Accounting | Budget (update actual), Reporting (update materialized views) |
| `accounting.period.closed` | Accounting | All services (lock period) |
| `hr.employee.joined` | HR | Payroll (create pay assignment), Leave (allocate leave), Auth (create user) |
| `hr.employee.exited` | HR | Payroll (full & final), Leave (encashment), Auth (deactivate user) |
| `workflow.approval.completed` | Workflow | Document service (update status) |
| `helpdesk.ticket.created` | Helpdesk | Notification (assignee alert) |
| `recruitment.offer.accepted` | Recruitment | HR (create employee record) |

### 3.4 Event Reliability

| Property | Implementation |
|----------|---------------|
| **Exactly-once delivery** | Publisher confirms + consumer acknowledgments + idempotency keys |
| **Ordered delivery** | Per-workspace message sequencing via partition key = workspaceId |
| **Dead letter** | Failed events routed to DLQ after 3 retries with exponential backoff |
| **Retry policy** | Retry at 5s, 30s, 120s intervals; then DLQ |
| **Idempotency** | Event `id` stored in consumer's processed_events collection (TTL index) |

## 4. Asynchronous Job Processing (Celery)

Long-running operations are offloaded to Celery workers:

| Task | Service | Expected Duration |
|------|---------|-----------------|
| MRP Run | MRP | 2-30 seconds (depends on product count) |
| Payroll Run | Payroll | 5-60 seconds |
| Cost Rollup | Costing | 10-120 seconds |
| Report Generation | Reporting | 5-300 seconds |
| Bulk Email Send | Marketing | Variable |
| Data Export | Reporting | 10-600 seconds |
| Bank Statement Import | Banking | 2-30 seconds |
| Depreciation Batch | Fixed Assets | 2-10 seconds |
| OEE Calculation | Mfg | 1-5 seconds |

```
Client → API → Celery task (async) → Task ID returned → Client polls status
    │                                                    │
    └── Status endpoint: GET /api/v1/{service}/tasks/:id ┘
```

## 5. Caching Strategy

### 5.1 Redis Cache Layers

| Layer | TTL | Content | Invalidation |
|-------|-----|---------|-------------|
| **Session** | 15 min (access) / 7 days (refresh) | JWT blacklist, user sessions | On logout |
| **API Response** | 60-300s | Product list, account list, chart of accounts | On write to related resource |
| **Query** | 30-120s | Aggregated dashboard data, KPI values | On relevant event |
| **Rate Limiter** | Sliding window | Request counts per workspace/user | Automatic expiration |

### 5.2 Cache-Aside Pattern

```python
def get_product_with_cache(product_id):
    cache_key = f"product:{product_id}"
    product = cache.get(cache_key)
    if not product:
        product = Product.objects.get(id=product_id)
        cache.set(cache_key, product, ttl=300)
    return product
```

### 5.3 Cache Invalidation on Event

```
Event: inventory.product.updated
    │
    ▼
Consumer (cache invalidator):
    ├── Delete cache key: product:{product_id}
    ├── Delete cache key: product:list:{workspace_id}
    └── Delete cache key: product:search:{workspace_id}:{query}
```

## 6. WebSocket Architecture

### 6.1 Connection Flow

```
Client (Web App / Mobile) → API Gateway (WebSocket upgrade)
    │
    ▼
Gateway validates JWT → Extracts workspace_id + user_id
    │
    ▼
User subscribes to channels:
    ├── workspace:{wks_id}:notifications (all members)
    ├── workspace:{wks_id}:user:{user_id}:personal (individual)
    └── workspace:{wks_id}:doc:{doc_type}:{doc_id} (specific document)
```

### 6.2 Real-time Events

| Event | Channel | Trigger |
|-------|---------|---------|
| New notification | `workspace:{id}:user:{uid}:notifications` | Notification created |
| Dashboard KPI update | `workspace:{id}:dashboard` | Periodically (every 30s) or on data change |
| Document status change | `workspace:{id}:doc:sales_order:{id}` | Order confirmed, shipped, etc. |
| Approval pending | `workspace:{id}:user:{uid}:approvals` | New approval request |
| Stock alert | `workspace:{id}:notifications` | Stock below reorder level |

---

*End of Chapter 05: Service Communication & Event Bus*
