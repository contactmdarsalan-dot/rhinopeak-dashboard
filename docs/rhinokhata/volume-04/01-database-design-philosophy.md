# Chapter 01: Database Design Philosophy

> **Volume 4:** Database Design & ERD  
> **Chapter:** 01 of 13  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Database Stack

RhinoKhata uses a **polyglot persistence** model with MongoDB as the primary operational database.

| Database | Version | Role | Data Share |
|----------|---------|------|------------|
| **MongoDB** | 7.0+ | Primary operational store — all transactional data | ~95% |
| **Redis** | 7.2+ | Cache, sessions, rate limiting, pub/sub, Celery broker | ~4% |
| **PostgreSQL** | 16 | BI/reporting read replica (CDC from MongoDB) | ~1% |
| **Elasticsearch** | 8.x | Full-text search indexes | Indexed from MongoDB |

## 2. Design Principles

| Principle | Application |
|-----------|-------------|
| **Document per Aggregate** | Each business aggregate stored as a single document (order + line items, BOM + components) |
| **Tenant Isolation via workspaceId** | Every document carries `workspaceId` as shard key and query filter |
| **Polymorphic Discriminator** | The `records` collection uses `kind` field to support 40+ entity types in one collection |
| **Embed for Read Performance** | Line items, addresses, and audit stamps embedded (always read with parent) |
| **Reference with Denormalization** | Cross-entity refs carry both ID and display name (customer: {id, name}) |
| **Soft Delete** | Documents use `deletedAt` timestamp; no hard deletes |
| **Schema-at-Read** | Schema enforced in Python via `ENTITY_SCHEMAS`, not at database level |
| **Polyglot Views** | Materialized views in PostgreSQL for complex reporting queries |

## 3. Two Collection Patterns

### 3.1 Dedicated Collections

Standalone collections for system-critical entities with unique constraints or TTL indexes:

```
workspaces, users, roles, sessions, password_reset_tokens,
settings, platform_admins, platform_sessions, platform_feature_flags,
accounts, journal_entries, cost_centers, budgets,
purchase_orders, supplier_invoices, gdns_dispatch,
work_centers, boms, routings, work_orders, batch_records,
fixed_assets, depreciation_runs, payroll_runs,
bank_statements, checkout_sessions
```

### 3.2 Polymorphic `records` Collection

A single collection storing 40+ entity types discriminated by `kind`:

```
{
  _id: ObjectId,
  workspaceId: "wks-xxx",
  kind: "sales",              // discriminator
  id: "SALE-2026-0042",      // business key
  payload: { ... },           // entity-specific fields
  createdAt: ISODate,
  updatedAt: ISODate,
  deletedAt: null             // soft delete
}
```

**Why polymorphic?**
- Single read/write abstraction (`put_record`, `get_record`)
- Uniform indexing, sharding, and soft-delete behavior
- Reduced connection overhead (one collection vs 40+)
- Simple audit and cross-entity search
- Startup backfill runs once for all entity kinds

## 4. Embedding vs Referencing Decision Matrix

| Entity | Relationship | Strategy | Rationale |
|--------|-------------|----------|-----------|
| Sales → Line Items | 1:N (bounded ≤100) | **Embed** | Always read together, never queried independently |
| Purchase → Line Items | 1:N (bounded ≤100) | **Embed** | Same rationale |
| Customer → Sales | 1:N (unbounded) | **Reference** | Customer ID + denormalized name on sale |
| Product → Movements | 1:N (unbounded) | **Reference** | Product ID + denormalized name on movement |
| Document → Parent Record | N:1 | **Reference** | `parentKind` + `parentId` on document |
| Account → Journal Lines | 1:N (unbounded) | **Embed lines** in journal | Lines bounded per entry (≤50) |
| BOM → Components | 1:N (bounded ≤500) | **Embed** | Always read with BOM |

## 5. Naming Conventions

| Convention | Rule | Example |
|------------|------|---------|
| Collection names | snake_case, plural | `workspaces`, `journal_entries` |
| Document IDs | kebab-case prefix + number | `SALE-2026-0042`, `CUS-001` |
| Field names | camelCase | `workspaceId`, `createdAt` |
| Discriminator | PascalCase for kind values | `sales`, `inventoryProduct` |
| Soft delete | `deletedAt: ISODate or null` | — |

---

*End of Chapter 01: Database Design Philosophy*
