# Performance Testing Checklist — RhinoKhata Cloud ERP

> 50+ items covering API response times, concurrency, data volume, large payloads, database performance, and resource usage.
>
> **Test Environment**: Single API node, MongoDB 7.0 replica set, 4 vCPU / 8GB RAM. All tests run from same region (low latency <5ms). Warm cache before timing runs.

---

## API Response Times (15 items)

| Endpoint | Target (P95) | Notes |
|----------|-------------|-------|
| GET /api/health | <50ms | No DB query, straight response |
| POST /api/auth/login | <200ms | Password verify + JWT sign |
| POST /api/auth/register | <500ms | User create + workspace init |
| GET /api/bootstrap | <500ms | User + workspace + flags |
| POST /api/inventory (create product) | <200ms | Single document insert |
| GET /api/sales?page=1&pageSize=100 | <300ms | List with pagination |
| POST /api/sales (10 line items) | <300ms | Sale create with line items |
| POST /api/accounting/journal-entries (5 entries) | <500ms | Double-entry validation |
| GET /api/accounting/trial-balance | <2000ms | Aggregation across accounts |
| GET /api/accounting/profit-and-loss | <3000ms | Date-range aggregation |
| GET /api/accounting/balance-sheet | <3000ms | Multi-period aggregation |
| GET /api/reports?type=sales&from=...&to=... | <2000ms | Report generation |
| GET /api/metrics | <100ms | Cached aggregation results |
| GET /api/schema/audit | <3000ms | Full collection scan |
| GET /api/parties?search=... | <200ms | Indexed text search |

### Detailed Timing Tests

- [ ] **<50ms**: GET /api/health — bare-minimum response, no dependencies
- [ ] **<200ms**: POST /api/auth/login with valid credentials — bcrypt/argon2 password verification + JWT signing
- [ ] **<200ms**: POST /api/auth/login with invalid credentials — password verification only (no JWT)
- [ ] **<500ms**: POST /api/auth/register — user creation, workspace seeding, role assignment
- [ ] **<500ms**: GET /api/bootstrap — user profile + workspace settings + feature flags + module config
- [ ] **<200ms**: POST /api/inventory with 1 product — single document insert, index update
- [ ] **<300ms**: GET /api/sales?page=1&pageSize=100 — 100 records returned, paginated
- [ ] **<300ms**: POST /api/sales with 10 line items — transactional insert with stock validation
- [ ] **<500ms**: POST /api/accounting/journal-entries with 5 entries — double-entry integrity checks
- [ ] **<2000ms**: GET /api/accounting/trial-balance — aggregation pipeline over account balances
- [ ] **<3000ms**: GET /api/accounting/profit-and-loss — income/expense aggregation for period
- [ ] **<3000ms**: GET /api/accounting/balance-sheet — assets/liabilities/equity computation
- [ ] **<2000ms**: GET /api/reports with date filter — report generation + data materialization
- [ ] **<100ms**: GET /api/metrics — cached counter/aggregate fetch, no heavy computation
- [ ] **<3000ms**: GET /api/schema/audit — collection-by-collection schema validation scan

---

## Concurrency (20 items)

- [ ] **10 concurrent logins**: all return 200 within 2 seconds — no deadlock on auth endpoint
- [ ] **10 concurrent logins from same IP**: 9 succeed, 1 gets 429 (rate limit 10/5min) — correct limiting under concurrency
- [ ] **5 concurrent sale creations**: each with 5 unique products, stock sufficient — all 5 return 200, stock reduced correctly
- [ ] **5 concurrent sale creations**: same last product stock < total requested — at least 1 returns 400 "insufficient stock"
- [ ] **3 concurrent report generations**: same date range — all return 200 within 5 seconds, no timeout
- [ ] **10 concurrent inventory movements**: different products — all complete within 2 seconds
- [ ] **10 concurrent inventory movements**: same product, total movement <= available stock — all succeed, stock = expected
- [ ] **10 concurrent inventory movements**: same product, total movement > available stock — movements beyond stock rejected
- [ ] **5 concurrent PATCH users**: same user record — last-write-wins or conflict error, no data corruption
- [ ] **5 concurrent DELETE parties**: different parties — all return 204 or 404
- [ ] **5 concurrent DELETE same party**: 1 returns 204, rest return 404 — idempotent delete
- [ ] **Concurrent register (10 users)**: all return 200/201 within 5 seconds — no duplicate key race
- [ ] **Concurrent register same email**: 1 succeeds, rest get 400 duplicate — unique constraint holds under concurrency
- [ ] **20 concurrent GET /api/parties**: all return 200 within 1 second — read scalability
- [ ] **20 concurrent GET /api/sales?page=1&pageSize=20**: all return 200 within 1 second
- [ ] **10 concurrent POST /api/purchases**: with stock update side effects — all complete without deadlock
- [ ] **5 concurrent expense creations with receipt upload**: all return 200 within 3 seconds
- [ ] **3 concurrent trial balance requests**: different fiscal periods — each completes within 3 seconds
- [ ] **Concurrency under rate limit**: >120 concurrent GET requests from same IP — at least 1 gets 429 after limit
- [ ] **Simultaneous login + bootstrap**: 10 pairs of login-then-bootstrap — all bootstrap calls return 200

---

## Data Volume (10 items)

- [ ] **Pagination at page 100**: `GET /api/parties?page=100&pageSize=10` returns 200 with correct skip/limit — 1000+ records in collection
- [ ] **Search across 10K products**: `GET /api/inventory?search=term` returns <500ms — full-text index on name/SKU
- [ ] **List sales with 10K records**: `GET /api/sales?page=1&pageSize=20` returns <500ms — index on `created_at`
- [ ] **Trial balance with 500+ accounts**: aggregation completes within 5 seconds
- [ ] **P&L with 1000+ transactions**: date-range aggregation completes within 5 seconds
- [ ] **Balance sheet with 1000+ transactions**: multi-period aggregation completes within 5 seconds
- [ ] **Party ledger with 500+ entries**: `GET /api/parties/{id}/ledger` returns <2000ms with running balance
- [ ] **Report generation across 1 year of data**: <10000ms for full-year aggregation
- [ ] **List expenses filter by category**: `GET /api/expenses?category={id}` returns <500ms with 5000+ records
- [ ] **Schema audit with 20+ collections**: each with 1000+ documents — completes within 10 seconds

---

## Large Payload (6 items)

- [ ] **Sale with 50 line items**: POST /api/sales with 50 items returns 200 within 500ms
- [ ] **Journal entry with 100 entries**: POST with 100 debit/credit lines returns 200 within 1000ms — ensures sum(credits) = sum(debits)
- [ ] **Bulk inventory creation (100 products)**: POST /api/inventory/bulk with 100 products returns 200 within 2000ms
- [ ] **Batch stock movements (100 movements)**: POST /api/inventory/movements/bulk with 100 records returns 200 within 2000ms
- [ ] **Large party update**: PATCH /api/parties/{id} with 50KB JSON payload (many custom fields) — accepted, <500ms
- [ ] **Large list response**: GET /api/parties?pageSize=200 returns max 200 records — response size <500KB

---

## Database (6 items)

- [ ] **Query execution <100ms**: all indexed queries (find by `_id`, `workspaceId`, compound indexes) return within 100ms
- [ ] **Aggregation pipeline performance**: `$match` early + `$group` with indexed fields — explain plan shows `IXSCAN` not `COLLSCAN`
- [ ] **Compound index effectiveness**: `{workspaceId: 1, createdAt: -1}` covers list queries — explain confirms index-only access
- [ ] **Write throughput**: 50 concurrent inserts to same collection — all complete within 1 second
- [ ] **No unindexed collection scans in production query patterns**: check MongoDB slow query log (>100ms)
- [ ] **TTL index on refresh tokens and sessions**: expired documents cleaned within configured window (default 24h)

---

## Resource Usage (6 items)

- [ ] **Memory <256MB per request**: peak memory during report generation stays below 256MB RSS per request
- [ ] **CPU <50% during normal load**: 20 concurrent API calls do not exceed 50% CPU utilization on a 4 vCPU node
- [ ] **MongoDB connections <50 concurrent**: one API node does not open more than 50 connections to MongoDB
- [ ] **Response payload size <1MB**: all list endpoints return <1MB JSON payload (pagination enforced)
- [ ] **Response payload size <100KB for detail endpoints**: single resource endpoints return <100KB
- [ ] **No memory leaks over 10,000 requests**: steady-state memory consumption after 10K sequential requests — no upward trend

---

## Performance Regression Triggers

- [ ] Response time degradation >20% compared to baseline after a deployment — flag for investigation
- [ ] P95 exceeds p99 baseline from previous release — regression gate
- [ ] Any endpoint exceeds its target response time in 3 consecutive runs — block promotion
- [ ] MongoDB `COLLSCAN` count increases after schema changes — review index coverage

---

**Prepared by**: QA Engineering
**Version**: 1.0
**Date**: 2026-06-27
