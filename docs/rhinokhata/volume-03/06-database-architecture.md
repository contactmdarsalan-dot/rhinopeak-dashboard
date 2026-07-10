# Chapter 06: Database Architecture

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 06 of 13  
> **Est. Pages:** 50  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Database Strategy

RhinoKhata uses a **polyglot persistence** model:

| Database | Purpose | Data Volume |
|----------|---------|-------------|
| **MongoDB** (Primary) | All transactional data, document storage | 80% of total data |
| **PostgreSQL** (Reporting) | BI queries, materialized views, cross-service joins | 15% (synced via CDC) |
| **Redis** (Cache) | Session, API cache, rate limiter, pub/sub | 5% (ephemeral) |
| **Elasticsearch** (Search) | Full-text product search, log search | Indexed from MongoDB |

## 2. MongoDB Architecture

### 2.1 Cluster Topology

```
┌──────────────────────────────────────────────────────┐
│                  MongoDB Cluster                       │
│                                                        │
│  Shard 1 (wks-0001 to wks-4xxx)                       │
│  ├── Primary (replica set of 3)                        │
│  ├── Secondary 1 (read)                                │
│  └── Secondary 2 (read)                                │
│                                                        │
│  Shard 2 (wks-4xxx to wks-8xxx)                       │
│  ├── Primary                                           │
│  ├── Secondary 1                                       │
│  └── Secondary 2                                       │
│                                                        │
│  Shard 3 (wks-8xxx to wks-12xxx)                      │
│  ├── Primary                                           │
│  ├── Secondary 1                                       │
│  └── Secondary 2                                       │
│                                                        │
│  ... (additional shards as needed)                     │
│                                                        │
│  Config Servers (3) — metadata for sharding            │
│  Mongos Routers (3+) — query routing layer             │
└──────────────────────────────────────────────────────┘
```

### 2.2 Shard Key

**Shard Key:** `{workspaceId: 1, _id: 1}`

Rationale:
- `workspaceId` as leading field ensures all documents for a tenant are co-located on one shard
- Compound with `_id` provides high cardinality and even distribution
- Query pattern: 99% of queries filtered by `workspaceId` → routed to single shard (scatter-gather avoided)

### 2.3 Index Strategy

Every collection has these indexes as baseline:

```javascript
// Every collection
{ workspaceId: 1, _id: 1 }   // Primary shard key + unique
{ workspaceId: 1, createdAt: -1 }  // Default sort
{ workspaceId: 1, status: 1 }  // Status-based queries
{ workspaceId: 1, updatedAt: -1 }  // Recent changes

// Module-specific indexes
// Sales Orders
{ workspaceId: 1, orderNo: 1 }  // unique
{ workspaceId: 1, customerId: 1, createdAt: -1 }
{ workspaceId: 1, status: 1, createdAt: -1 }
{ workspaceId: 1, "lineItems.productId": 1 }  // Product lookup

// Inventory
{ workspaceId: 1, sku: 1 }  // unique
{ workspaceId: 1, productCategory: 1, name: 1 }
{ workspaceId: 1, "stock.warehouseId": 1, "stock.quantity": 1 }

// Accounting
{ workspaceId: 1, accountCode: 1 }  // unique
{ workspaceId: 1, "journal.date": 1, "journal.locked": 1 }
{ workspaceId: 1, "lines.accountId": 1, date: -1 }

// Text indexes for search (Elasticsearch primary, MongoDB fallback)
{ workspaceId: 1, name: "text", description: "text", sku: "text" }
```

### 2.4 Document Schema Design

Documents are designed to embed related data where read patterns dominate:

```javascript
// Sales Order — embeds line items (no separate collection)
{
  _id: "SO-2026-0042",
  workspaceId: "wks-001",
  orderNo: "SO-2026-0042",
  customer: {
    id: "cus-001",
    name: "Ram Steel Traders",
    pan: "123456789"
  },
  lineItems: [
    {
      lineNo: 1,
      productId: "prod-001",
      productName: "Steel Pipe 2\"",
      sku: "SP-2IN",
      quantity: 100,
      unitPrice: 850.00,
      discountPercent: 5,
      taxPercent: 13,
      amount: 80750.00,
      taxAmount: 10497.50,
      totalAmount: 91247.50
    }
  ],
  subtotal: 80750.00,
  discountTotal: 4250.00,
  taxTotal: 10497.50,
  total: 91247.50,
  status: "confirmed",
  createdBy: "usr-001",
  createdAt: ISODate("2026-07-15T10:30:00Z"),
  updatedAt: ISODate("2026-07-15T10:35:00Z")
}
```

**Embedding decisions:**
- **Embedded**: Line items, address, contact info, audit timestamps
- **Referenced**: Customer (by id + name denormalized), product (by id + name + sku), user
- **Why embed line items**: Always read with order, never queried independently, bounded size (<100 items)

### 2.5 Aggregation Pipeline for Reporting

```javascript
// Monthly sales by customer (used by Reporting Service)
db.sales_orders.aggregate([
  { $match: { workspaceId: "wks-001", status: { $in: ["confirmed", "invoiced"] } } },
  { $group: {
      _id: { customerId: "$customer.id", month: { $month: "$createdAt" } },
      totalSales: { $sum: "$total" },
      orderCount: { $sum: 1 }
  }},
  { $sort: { "_id.month": 1 } }
])
```

## 3. PostgreSQL Reporting Schema

### 3.1 Change Data Capture (CDC) Pipeline

```
MongoDB Oplog → Debezium (MongoDB Connector) → Kafka → Kafka Connect → PostgreSQL
                                                                              │
                                                                         Materialized Views
                                                                              │
                                                                         BI Tools
```

### 3.2 Materialized Views

```sql
-- Sales KPI (refreshed every 15 minutes via CDC)
CREATE MATERIALIZED VIEW mv_daily_sales AS
SELECT
    workspace_id,
    DATE(created_at) AS sale_date,
    COUNT(*) AS order_count,
    SUM(total) AS revenue,
    SUM(tax_total) AS tax_collected,
    COUNT(DISTINCT customer_id) AS unique_customers
FROM sales_orders
WHERE status IN ('confirmed', 'invoiced', 'completed')
GROUP BY workspace_id, DATE(created_at);

-- Inventory valuation
CREATE MATERIALIZED VIEW mv_inventory_valuation AS
SELECT
    workspace_id,
    product_category,
    COUNT(*) AS product_count,
    SUM(stock_quantity * unit_cost) AS total_value
FROM products
WHERE is_active = true
GROUP BY workspace_id, product_category;
```

### 3.3 BI Tool Connection

| Tool | Connection String | Scope |
|------|------------------|-------|
| Metabase | PostgreSQL read replica | Business dashboards, ad-hoc queries |
| Power BI | PostgreSQL via ODBC | Executive reporting |
| Grafana | PostgreSQL + Prometheus | Operational dashboards |

## 4. Redis Usage

### 4.1 Cache Key Naming

```
rhino:{env}:{service}:{entity}:{id}:{field}
rhino:prod:sales:product:prod-001
rhino:prod:auth:session:sess-001
rhino:prod:inventory:stock:wks-001:prod-001
```

### 4.2 Session Storage

```json
{
  "key": "rhino:prod:auth:session:sess-001",
  "value": {
    "userId": "usr-001",
    "workspaceId": "wks-001",
    "role": "admin",
    "permissions": ["sales.*", "inventory.*"],
    "ipAddress": "192.168.1.1",
    "deviceInfo": "Mozilla/5.0..."
  },
  "ttl": 900
}
```

## 5. Elasticsearch Integration

### 5.1 Search Index Strategy

```
Index: rhino_products_{workspace_id}
    ├── name (text, analyzer: nepali_analyzer or standard)
    ├── description (text)
    ├── sku (keyword)
    ├── barcode (keyword)
    ├── category (keyword)
    └── tags (text)

Index: rhino_audit_log_{workspace_id}
    ├── action (keyword)
    ├── resourceType (keyword)
    ├── userId (keyword)
    ├── timestamp (date)
    └── details (text)
```

### 5.2 Sync Mechanism

```
Product saved → Django signal → Celery task → Elasticsearch bulk index
```

## 6. Backup & Disaster Recovery

### 6.1 Backup Schedule

| Backup | Frequency | Retention | Method |
|--------|-----------|-----------|--------|
| MongoDB full | Daily | 30 days | mongodump → S3 |
| MongoDB oplog | Continuous | 24 hours | Debezium → Kafka |
| PostgreSQL full | Daily | 30 days | pg_dump → S3 |
| File storage | Continuous | 90 days | S3 versioning |
| Configuration | On change | Git history | GitOps (ArgoCD) |

### 6.2 Recovery Procedures

```
Scenario: Single document accidentally deleted
    → Restore from oplog → upsert document

Scenario: Single shard failure
    → Replica set failover (automatic, <10s)

Scenario: Entire cluster failure
    → Restore from daily backup + oplog replay
    → RTO: <1 hour for critical services
    → RPO: <15 minutes

Scenario: Workspace deletion by user
    → 30-day soft delete → manual restore possible via admin
```

---

*End of Chapter 06: Database Architecture*
