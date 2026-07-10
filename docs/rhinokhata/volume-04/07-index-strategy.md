# Chapter 07: Index Strategy & Query Patterns

> **Volume 4:** Database Design & ERD  
> **Chapter:** 07 of 13  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Index Strategy Principles

| Principle | Implementation |
|-----------|---------------|
| **workspaceId always first** | Every compound index starts with `workspaceId` (shard key + tenant filter) |
| **ESR Rule** | Index order: Equality fields first, Sort fields second, Range fields last |
| **Covering queries** | Index includes all selected fields where possible |
| **Selectivity** | High-selectivity fields (id, code) before low (status) |
| **TTL for expiry** | Expiring data uses TTL indexes (sessions, temp tokens) |
| **Sparse for nulls** | Sparse indexes on optional fields to save space |

## 2. Universal Indexes (Every Collection)

These indexes exist on every collection (both dedicated and polymorphic `records`):

```javascript
// Primary access pattern — all queries scoped by workspace
{ workspaceId: 1, _id: 1 }              // Works with shard key
{ workspaceId: 1, createdAt: -1 }        // Default list ordering
{ workspaceId: 1, updatedAt: -1 }        // Recent changes
```

For the `records` collection:
```javascript
{ workspaceId: 1, kind: 1, id: 1 }       // unique compound — primary access
{ workspaceId: 1, kind: 1, createdAt: -1 } // list by kind
{ workspaceId: 1, kind: 1, updatedAt: -1 }
{ workspaceId: 1, kind: 1, "payload.status": 1 }  // status filter
{ workspaceId: 1, kind: 1, deletedAt: 1 }          // soft-delete filter
```

## 3. Collection-Specific Indexes

### 3.1 Dedicated Collection Indexes

```
workspaces:
  { id: 1 }                              unique
  { plan: 1, status: 1 }
  { country: 1, timezone: 1 }

users:
  { id: 1 }                              unique
  { emailNormalized: 1 }                 unique
  { workspaceId: 1, role: 1 }
  { status: 1 }

roles:
  { id: 1 }                              unique
  { workspaceId: 1, slug: 1 }            unique

sessions:
  { accessTokenHash: 1 }                 unique
  { expiresAt: 1 }                       TTL (auto-delete expired)
  { userId: 1, createdAt: -1 }

password_reset_tokens:
  { tokenHash: 1 }                       unique, TTL

accounts (chart of accounts):
  { workspaceId: 1, accountId: 1 }       unique
  { workspaceId: 1, code: 1 }            unique
  { workspaceId: 1, type: 1 }
  { workspaceId: 1, nature: 1 }

journal_entries (dedicated):
  { workspaceId: 1, journalId: 1 }       unique
  { workspaceId: 1, date: -1 }
  { workspaceId: 1, voucherType: 1, date: -1 }
  { workspaceId: 1, source: 1, sourceId: 1 }
  { workspaceId: 1, "lines.accountId": 1, date: -1 }
  { workspaceId: 1, fiscalPeriodId: 1, locked: 1 }
  { workspaceId: 1, locked: 1 }

work_orders:
  { workspaceId: 1, id: 1 }              unique
  { workspaceId: 1, status: 1, scheduledStart: 1 }
  { workspaceId: 1, productId: 1 }

boms:
  { workspaceId: 1, id: 1 }              unique
  { workspaceId: 1, productId: 1, version: -1 }
  { workspaceId: 1, status: 1 }

bank_statements:
  { workspaceId: 1, statementId: 1 }     unique
  { workspaceId: 1, bankAccountId: 1, "period.start": -1 }
  { workspaceId: 1, "transactions.matchedJournalId": 1 }

fixed_assets:
  { workspaceId: 1, id: 1 }              unique
  { workspaceId: 1, category: 1, status: 1 }
  { workspaceId: 1, custodian: 1 }

payroll_runs:
  { workspaceId: 1, id: 1 }              unique
  { workspaceId: 1, period: 1 }
  { workspaceId: 1, status: 1 }
```

### 3.2 Polymorphic `records` Collection — Per-Kind Indexes

```javascript
// Sales (kind: "sales")
{ workspaceId: 1, kind: 1, "payload.customerId": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.status": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.invoiceNo": 1 }

// Customers (kind: "customers")
{ workspaceId: 1, kind: 1, "payload.name": 1 }
{ workspaceId: 1, kind: 1, "payload.pan": 1 }
{ workspaceId: 1, kind: 1, "payload.phone": 1 }
{ workspaceId: 1, kind: 1, "payload.segment": 1, "payload.name": 1 }

// Suppliers (kind: "suppliers")
{ workspaceId: 1, kind: 1, "payload.name": 1 }
{ workspaceId: 1, kind: 1, "payload.pan": 1 }

// Inventory Products (kind: "inventory")
{ workspaceId: 1, kind: 1, "payload.sku": 1 }
{ workspaceId: 1, kind: 1, "payload.barcode": 1 }
{ workspaceId: 1, kind: 1, "payload.category": 1, "payload.name": 1 }
{ workspaceId: 1, kind: 1, "payload.stockQuantity": 1 }  // low stock alerts

// Inventory Movements (kind: "inventory_movements")
{ workspaceId: 1, kind: 1, "payload.productId": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.type": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.reference": 1 }

// Party Ledger (kind: "party_ledger")
{ workspaceId: 1, kind: 1, "payload.partyId": 1, createdAt: -1 }

// Money Movements (kind: "money_movements")
{ workspaceId: 1, kind: 1, "payload.fromAccount": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.toAccount": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.reference": 1 }

// WMS: Warehouses, Zones, Aisles, Bins
{ workspaceId: 1, kind: 1, "payload.code": 1 }
// Zones: { workspaceId: 1, kind: 1, "payload.warehouseId": 1 }
// Aisles: { workspaceId: 1, kind: 1, "payload.zoneId": 1 }
// Bins: { workspaceId: 1, kind: 1, "payload.aisleId": 1 }

// QC Tickets
{ workspaceId: 1, kind: 1, "payload.productId": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.type": 1, "payload.result": 1 }

// Cost Layers (FIFO)
{ workspaceId: 1, kind: 1, "payload.productId": 1, "payload.date": 1 }
{ workspaceId: 1, kind: 1, "payload.productId": 1, "payload.remainingQty": 1 }

// Audit Logs
{ workspaceId: 1, kind: 1, "payload.module": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.actor.id": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.resourceId": 1 }

// Notifications
{ workspaceId: 1, kind: 1, "payload.recipientId": 1, createdAt: -1 }
{ workspaceId: 1, kind: 1, "payload.recipientId": 1, "payload.isRead": 1 }

// E-Invoice Logs
{ workspaceId: 1, kind: 1, "payload.status": 1 }
{ workspaceId: 1, kind: 1, "payload.invoiceId": 1 }

// Documents
{ workspaceId: 1, kind: 1, "payload.parentKind": 1, "payload.parentId": 1 }
```

## 4. Query Pattern Catalog

### 4.1 Common Read Patterns

```javascript
// 1. Get single record by business key
db.records.findOne({ workspaceId: "wks-001", kind: "sales", id: "SALE-2026-0042" })

// 2. List with pagination (cursor-based)
db.records.find({ workspaceId: "wks-001", kind: "customers", deletedAt: null })
  .sort({ createdAt: -1 })
  .limit(20)

// 3. List with status filter
db.records.find({
  workspaceId: "wks-001",
  kind: "purchases",
  "payload.status": "pending",
  deletedAt: null
}).sort({ createdAt: -1 }).limit(20)

// 4. Search by name (regex)
db.records.find({
  workspaceId: "wks-001",
  kind: "inventory",
  "payload.name": { $regex: "steel", $options: "i" }
})

// 5. Find documents related to a parent
db.records.find({
  workspaceId: "wks-001",
  kind: "inventory_movements",
  "payload.productId": "PROD-001"
}).sort({ createdAt: -1 })

// 6. Get all sales for a customer
db.records.find({
  workspaceId: "wks-001",
  kind: "sales",
  "payload.customerId": "CUS-001",
  deletedAt: null
}).sort({ createdAt: -1 })

// 7. Dashboard aggregation — monthly sales
db.records.aggregate([
  { $match: { workspaceId: "wks-001", kind: "sales",
      "payload.status": { $ne: "cancelled" },
      createdAt: { $gte: oneYearAgo } } },
  { $group: {
      _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } },
      totalRevenue: { $sum: "$payload.total" },
      orderCount: { $sum: 1 }
  }},
  { $sort: { "_id.year": 1, "_id.month": 1 } }
])
```

### 4.2 Common Write Patterns

```javascript
// 1. Create record
db.records.insertOne({
  workspaceId: "wks-001",
  kind: "sales",
  id: "SALE-2026-0042",
  payload: { customerId: "CUS-001", ... },
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null
})

// 2. Update record (with audit)
db.records.updateOne(
  { workspaceId: "wks-001", kind: "sales", id: "SALE-2026-0042" },
  { $set: { "payload.status": "confirmed", updatedAt: new Date() } }
)

// 3. Soft delete
db.records.updateOne(
  { workspaceId: "wks-001", kind: "sales", id: "SALE-2026-0042" },
  { $set: { deletedAt: new Date() } }
)

// 4. Batch status update
db.records.updateMany(
  { workspaceId: "wks-001", kind: "purchases",
    "payload.status": "approved" },
  { $set: { "payload.status": "received", updatedAt: new Date() } }
)
```

## 5. Text Search Fallback

For Elasticsearch-unavailable environments, MongoDB text indexes provide basic search:

```javascript
// Text index on inventory products
db.records.createIndex({
  "payload.name": "text",
  "payload.sku": "text",
  "payload.barcode": "text"
}, { default_language: "none" })

// Search query
db.records.find({
  workspaceId: "wks-001",
  kind: "inventory",
  $text: { $search: "steel pipe" }
})
```

## 6. Index Maintenance

| Operation | Frequency | Tool |
|-----------|-----------|------|
| Index usage analysis | Weekly | `$indexStats` aggregation |
| Unused index identification | Monthly | `$indexStats` + query analysis |
| Index rebuild (after bulk ops) | On-demand | `collMod` + `reIndex` |
| Query performance review | Per sprint | MongoDB profiler (slow queries >100ms) |
| Explain plan review | Per PR | `.explain("executionStats")` |

---

*End of Chapter 07: Index Strategy & Query Patterns*
