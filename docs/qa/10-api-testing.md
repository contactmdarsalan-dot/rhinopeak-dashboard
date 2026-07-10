# API Testing Template & Endpoint Inventory — RhinoKhata Cloud ERP

> Comprehensive API test document with endpoint inventory, per-endpoint templates, and 50+ test scenarios.
>
> **Base URL**: `/api/` (unversioned) and `/api/v1/` (versioned alias)
> **Auth Scheme**: `Authorization: Bearer <JWT>` with RS256 asymmetric keys
> **Rate Limits**: 120 req/min general, 10 req/5min auth endpoints (per IP)
> **CSRF**: `X-Requested-With: XMLHttpRequest` required on all endpoints except those routed via `api_entry`
> **Error Format**: `{"error": "..."}` for AppError, `{"detail": "..."}` for DRF errors
> **Success Format**: Varies — some return `{"data": [...]}`, some return payload directly, some return `{"ok": true}`

---

## 1. Per-Endpoint Test Template

Each endpoint in the inventory below follows this test matrix:

| Test Aspect | Detail |
|-------------|--------|
| **Endpoint** | `METHOD /api/path` |
| **Auth Required** | Yes / No / Platform Admin |
| **Rate Limited** | Yes (general 120/min) / Yes (auth 10/5min) / No |
| **Expected 200/201** | Valid request with proper auth |
| **Expected 400** | Missing/invalid fields, business rule violation |
| **Expected 401** | No auth, expired token, malformed token |
| **Expected 403** | Insufficient permissions, feature flag disabled |
| **Expected 404** | Resource not found (or hidden — workspace isolation) |
| **Expected 405** | Method not allowed |
| **Expected 409** | Duplicate resource, conflict |
| **Expected 429** | Rate limit exceeded |
| **Expected 500** | Server error (should never occur in normal testing) |
| **Request Schema** | Link to request body/params specification |
| **Response Schema** | Link to response body specification |

**Request Template**:
```http
METHOD /api/path HTTP/1.1
Host: api.rhinokhata.com
Authorization: Bearer <jwt>
Content-Type: application/json
X-Requested-With: XMLHttpRequest
X-Correlation-ID: <uuid>

{...request body...}
```

**Response Template**:
```http
HTTP/1.1 200 OK
Content-Type: application/json
X-Correlation-ID: <uuid>
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 119
X-RateLimit-Reset: <epoch>

{...response body...}
```

---

## 2. Complete Endpoint Inventory

### 2.1 Auth Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 1 | `/api/auth/register` | POST | No | Auth (10/5min) | 200 | 400 validation, 409 duplicate email/username |
| 2 | `/api/auth/login` | POST | No | Auth (10/5min) | 200 | 401 invalid credentials, 403 disabled, 429 |
| 3 | `/api/auth/logout` | POST | Yes | General | 200 | 401 unauthenticated, 400 missing refresh token |
| 4 | `/api/auth/refresh` | POST | No* | Auth (10/5min) | 200 | 401 expired/revoked RT |* |
| 5 | `/api/auth/change-password` | POST | Yes | General | 200 | 400 wrong current password, weak new password |
| 6 | `/api/auth/forgot-password` | POST | No | Auth (10/5min) | 200 | 400 email not found (or always 200 to prevent enumeration) |
| 7 | `/api/auth/reset-password` | POST | No | Auth (10/5min) | 200 | 400 invalid/expired reset token |

*Auth not required — refresh token in body substitutes authentication.

### 2.2 Platform Admin Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 8 | `/api/platform/auth/setup-owner` | POST | No | Auth (10/5min) | 200 | 400 already initialized (first-run only) |
| 9 | `/api/platform/auth/login` | POST | No | Auth (10/5min) | 200 | 401 invalid platform credentials |
| 10 | `/api/platform/feature-flags` | GET | PA | General | 200 | 401 not platform admin |
| 11 | `/api/platform/feature-flags/{id}` | PATCH | PA | General | 200 | 400 invalid flag value, 404 flag not found |
| 12 | `/api/platform/feature-flags/{id}` | GET | PA | General | 200 | 404 flag not found |
| 13 | `/api/platform/bootstrap` | POST | PA | General | 200 | 400 already bootstrapped |

### 2.3 Health Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 14 | `/api/health` | GET | No | No | 200 | 503 database down |
| 15 | `/api/health/ready` | GET | No | No | 200 | 503 not ready |
| 16 | `/api/health/details` | GET | No | No | 200 | 503 partial failure |

### 2.4 Dashboard Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 17 | `/api/bootstrap` | GET | Yes | General | 200 | 401 unauthenticated |
| 18 | `/api/metrics` | GET | Yes | General | 200 | 401 unauthenticated |

### 2.5 Schema Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 19 | `/api/schema/audit` | GET | Yes | General | 200 | 401, 403 |

### 2.6 Parties Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 20 | `/api/parties` | GET | Yes | General | 200 | 401 |
| 21 | `/api/parties` | POST | Yes | General | 200* | 400 validation |
| 22 | `/api/parties/{id}` | GET | Yes | General | 200 | 404 not found |
| 23 | `/api/parties/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 24 | `/api/parties/{id}` | DELETE | Yes | General | 204 | 404, 409 has transactions |
| 25 | `/api/suppliers` | GET | Yes | General | 200 | 401 |
| 26 | `/api/customers` | GET | Yes | General | 200 | 401 |

*Uses custom dispatch — returns 200 on create, not 201.

### 2.7 Inventory Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 27 | `/api/inventory` | GET | Yes | General | 200 | 401 |
| 28 | `/api/inventory` | POST | Yes | General | 200* | 400 validation, 409 duplicate SKU |
| 29 | `/api/inventory/{id}` | GET | Yes | General | 200 | 404 |
| 30 | `/api/inventory/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 31 | `/api/inventory/{id}` | DELETE | Yes | General | 204 | 404, 409 has transactions |
| 32 | `/api/inventory/categories` | GET | Yes | General | 200 | 401 |
| 33 | `/api/inventory/categories` | POST | Yes | General | 200* | 400, 409 duplicate name |
| 34 | `/api/inventory/categories/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 35 | `/api/inventory/categories/{id}` | DELETE | Yes | General | 204 | 404, 409 has products |
| 36 | `/api/inventory/godowns` | GET | Yes | General | 200 | 401 |
| 37 | `/api/inventory/godowns` | POST | Yes | General | 200* | 400 |
| 38 | `/api/inventory/godowns/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 39 | `/api/inventory/godowns/{id}` | DELETE | Yes | General | 204 | 404, 409 has stock |
| 40 | `/api/inventory/batches` | GET | Yes | General | 200 | 401 |
| 41 | `/api/inventory/batches` | POST | Yes | General | 200* | 400 |
| 42 | `/api/inventory/batches/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 43 | `/api/inventory/movements` | GET | Yes | General | 200 | 401 |
| 44 | `/api/inventory/movements` | POST | Yes | General | 200* | 400 insufficient stock |
| 45 | `/api/inventory/movements/bulk` | POST | Yes | General | 200 | 400 |
| 46 | `/api/inventory/stock-groups` | GET | Yes | General | 200 | 401 |
| 47 | `/api/inventory/valuation` | GET | Yes | General | 200 | 401 |
| 48 | `/api/inventory/purchase-orders` | GET | Yes | General | 200 | 401 |
| 49 | `/api/inventory/purchase-orders` | POST | Yes | General | 200* | 400 |
| 50 | `/api/inventory/purchase-orders/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 51 | `/api/inventory/sales-orders` | GET | Yes | General | 200 | 401 |
| 52 | `/api/inventory/sales-orders` | POST | Yes | General | 200* | 400 |
| 53 | `/api/inventory/stock-transfers` | GET | Yes | General | 200 | 401 |
| 54 | `/api/inventory/stock-transfers` | POST | Yes | General | 200* | 400 insufficient stock |

### 2.8 Sales Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 55 | `/api/sales` | GET | Yes | General | 200 | 401 |
| 56 | `/api/sales` | POST | Yes | General | 200* | 400 validation, 402 billing expired |
| 57 | `/api/sales/{id}` | GET | Yes | General | 200 | 404 |
| 58 | `/api/sales/{id}` | PATCH | Yes | General | 200 | 400, 404, 409 finalized |
| 59 | `/api/sales/{id}` | DELETE | Yes | General | 204 | 404, 409 finalized |

### 2.9 Purchases Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 60 | `/api/purchases` | GET | Yes | General | 200 | 401 |
| 61 | `/api/purchases` | POST | Yes | General | 200* | 400 |
| 62 | `/api/purchases/{id}` | GET | Yes | General | 200 | 404 |
| 63 | `/api/purchases/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 64 | `/api/purchases/{id}` | DELETE | Yes | General | 204 | 404, 409 |

### 2.10 Expenses Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 65 | `/api/expenses` | GET | Yes | General | 200 | 401 |
| 66 | `/api/expenses` | POST | Yes | General | 200* | 400 |
| 67 | `/api/expenses/{id}` | GET | Yes | General | 200 | 404 |
| 68 | `/api/expenses/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 69 | `/api/expenses/{id}` | DELETE | Yes | General | 204 | 404, 409 |
| 70 | `/api/expenses/categories` | GET | Yes | General | 200 | 401 |
| 71 | `/api/expenses/categories` | POST | Yes | General | 200* | 400 |
| 72 | `/api/expenses/categories/{id}` | DELETE | Yes | General | 204 | 404, 409 has expenses |

### 2.11 Accounting Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 73 | `/api/accounting/journal-entries` | GET | Yes | General | 200 | 401 |
| 74 | `/api/accounting/journal-entries` | POST | Yes | General | 200* | 400 unbalanced |
| 75 | `/api/accounting/journal-entries/{id}` | GET | Yes | General | 200 | 404 |
| 76 | `/api/accounting/journal-entries/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 77 | `/api/accounting/accounts` | GET | Yes | General | 200 | 401 |
| 78 | `/api/accounting/accounts` | POST | Yes | General | 200* | 400, 409 duplicate code |
| 79 | `/api/accounting/accounts/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 80 | `/api/accounting/accounts/{id}` | DELETE | Yes | General | 204 | 404, 409 has entries |
| 81 | `/api/accounting/budgets` | GET | Yes | General | 200 | 401 |
| 82 | `/api/accounting/budgets` | POST | Yes | General | 200* | 400 |
| 83 | `/api/accounting/budgets/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 84 | `/api/accounting/cost-centers` | GET | Yes | General | 200 | 401 |
| 85 | `/api/accounting/cost-centers` | POST | Yes | General | 200* | 400 |
| 86 | `/api/accounting/cost-centers/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 87 | `/api/accounting/vouchers` | GET | Yes | General | 200 | 401 |
| 88 | `/api/accounting/vouchers` | POST | Yes | General | 200* | 400 |
| 89 | `/api/accounting/vouchers/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 90 | `/api/accounting/close-period` | POST | Yes | General | 200 | 400 period already closed, 402 billing |
| 91 | `/api/accounting/branches` | GET | Yes | General | 200 | 401 |
| 92 | `/api/accounting/branches` | POST | Yes | General | 200* | 400 |
| 93 | `/api/accounting/branches/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 94 | `/api/accounting/dimension-journal` | GET | Yes | General | 200 | 401 |
| 95 | `/api/accounting/dimension-journal` | POST | Yes | General | 200* | 400 |
| 96 | `/api/accounting/fixed-assets` | GET | Yes | General | 200 | 401 |
| 97 | `/api/accounting/fixed-assets` | POST | Yes | General | 200* | 400 |
| 98 | `/api/accounting/fixed-assets/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 99 | `/api/accounting/fixed-assets/{id}` | DELETE | Yes | General | 204 | 404, 409 |
| 100 | `/api/accounting/depreciation/run` | POST | Yes | General | 200 | 400 no assets due |
| 101 | `/api/accounting/payroll` | GET | Yes | General | 200 | 401 |
| 102 | `/api/accounting/payroll` | POST | Yes | General | 200* | 400 |
| 103 | `/api/accounting/payroll/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 104 | `/api/accounting/manufacturing/entries` | GET | Yes | General | 200 | 401 |
| 105 | `/api/accounting/manufacturing/entries` | POST | Yes | General | 200* | 400 |

### 2.12 Reports Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 106 | `/api/reports` | GET | Yes | General | 200 | 400 invalid type/params |
| 107 | `/api/reports/trial-balance` | GET | Yes | General | 200 | 400 invalid period |
| 108 | `/api/reports/profit-and-loss` | GET | Yes | General | 200 | 400 invalid period |
| 109 | `/api/reports/balance-sheet` | GET | Yes | General | 200 | 400 invalid period |
| 110 | `/api/reports/party-ledger` | GET | Yes | General | 200 | 400, 404 party not found |
| 111 | `/api/reports/stock-summary` | GET | Yes | General | 200 | 401 |

### 2.13 Payments Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 112 | `/api/payments/initiate` | POST | Yes | General | 200 | 400 invalid amount, 402 billing |
| 113 | `/api/payments/esewa/verify` | POST | Yes | General | 200 | 400 invalid reference |
| 114 | `/api/payments/khalti/verify` | POST | Yes | General | 200 | 400 invalid reference |

### 2.14 Mobile Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 115 | `/api/mobile/bootstrap` | GET | Yes | General | 200 | 401, 403 feature flag disabled |
| 116 | `/api/mobile/details/{resource}/{id}` | GET | Yes | General | 200 | 404 |
| 117 | `/api/mobile/sync/push` | POST | Yes | General | 200 | 400 conflict, 413 too large |
| 118 | `/api/mobile/sync/pull` | GET | Yes | General | 200 | 400 invalid since timestamp |

### 2.15 User Management Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 119 | `/api/users` | GET | Yes | General | 200 | 401, 403 |
| 120 | `/api/users` | POST | Yes | General | 200* | 400, 409 duplicate |
| 121 | `/api/users/{id}` | GET | Yes | General | 200 | 404 |
| 122 | `/api/users/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 123 | `/api/users/{id}` | DELETE | Yes | General | 204 | 404, 409 is owner |
| 124 | `/api/users/invite` | POST | Yes | General | 200 | 400, 409 |
| 125 | `/api/users/me` | GET | Yes | General | 200 | 401 |
| 126 | `/api/users/me` | PATCH | Yes | General | 200 | 400 |

### 2.16 Roles Module

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 127 | `/api/roles` | GET | Yes | General | 200 | 401, 403 |
| 128 | `/api/roles` | POST | Yes | General | 200* | 400 |
| 129 | `/api/roles/{id}` | GET | Yes | General | 200 | 404 |
| 130 | `/api/roles/{id}` | PATCH | Yes | General | 200 | 400, 404 |
| 131 | `/api/roles/{id}` | DELETE | Yes | General | 204 | 404, 409 has users |

### 2.17 Details & Records (Generic)

| # | Endpoint | Method | Auth | Rate Limited | Success | Common Errors |
|---|----------|--------|------|-------------|---------|---------------|
| 132 | `/api/details/{resource}/{id}` | GET | Yes | General | 200 | 404 resource not found |
| 133 | `/api/records/{kind}` | GET | Yes | General | 200 | 400 invalid kind |

---

## 3. API Test Scenarios (50+)

### 3.1 Authentication Flows (8 scenarios)

- **SCN-AUTH-01**: Complete registration → login → access protected resource → logout → refresh attempt (401)
  - Steps: POST /api/auth/register → POST /api/auth/login → GET /api/bootstrap → POST /api/auth/logout → POST /api/auth/refresh
  - Verify: All intermediate steps return expected codes, final refresh returns 401

- **SCN-AUTH-02**: Login → use access token to full TTL → token expires mid-session → refresh → continue
  - Verify: After expiry, first request returns 401, refresh returns 200, subsequent requests succeed

- **SCN-AUTH-03**: Concurrent sessions — login from two devices → logout from device 1 → device 2 still works
  - Verify: Device 2 refresh and API calls succeed after device 1 logout

- **SCN-AUTH-04**: Rate limit brute force — 10 failed logins → 11th returns 429 → wait Retry-After → 12th succeeds with valid creds
  - Verify: Retry-After header present and accurate

- **SCN-AUTH-05**: Register with all valid fields → verify user created → login as new user → access workspace
  - Verify: Bootstrap returns new workspace with default roles

- **SCN-AUTH-06**: Register with missing required field (no email) → 400 with validation error
  - Verify: Error message specifies which field is missing

- **SCN-AUTH-07**: Register with weak password (only lowercase) → 400 password policy error
  - Verify: Error message lists password requirements

- **SCN-AUTH-08**: Register with duplicate email → 409 conflict → login as original user still works
  - Verify: Original account unaffected

### 3.2 Authorization Scenarios (8 scenarios)

- **SCN-AUTHZ-01**: Owner creates custom role with `view_sales` only → assigns to user → user can GET /api/sales but not POST
  - Verify: POST returns 403, GET returns 200

- **SCN-AUTHZ-02**: Admin attempts to PATCH workspace settings (name, fiscal year) → 403
  - Verify: Only Owner can modify workspace settings

- **SCN-AUTHZ-03**: User from workspace A tries to GET /api/parties/{party-from-workspace-B} → 404
  - Verify: 404 (not 403) to hide existence

- **SCN-AUTHZ-04**: User tries to self-elevate role via PATCH /api/users/me with `role:"admin"` → 403
  - Verify: Only users with `manage_users` permission can change roles

- **SCN-AUTHZ-05**: Delete workspace Owner user → 400/403 (Owner cannot be deleted)
  - Verify: Error message indicates Owner cannot be removed

- **SCN-AUTHZ-06**: Create user with role that has `delete_product` → delete product → product removed → list no longer includes it
  - Verify: DELETE returns 204, subsequent GET returns 404

- **SCN-AUTHZ-07**: Feature flag `pf-mobile-api` disabled → GET /api/mobile/bootstrap returns 403
  - Verify: 403 with feature disabled error message

- **SCN-AUTHZ-08**: Platform admin logs in → accesses tenant workspace endpoint → data scoped correctly
  - Verify: PA can view any workspace but scoped to target

### 3.3 CRUD Scenarios (10 scenarios)

- **SCN-CRUD-01**: Create party → GET returns created party → PATCH name → GET shows updated name → DELETE → GET returns 404
  - Verify: Full lifecycle works across CRUD operations

- **SCN-CRUD-02**: Create product → create sale referencing product → try delete product → 409 conflict
  - Verify: Delete guard prevents deletion of referenced products

- **SCN-CRUD-03**: Create expense category → create expense in that category → try delete category → 409 conflict
  - Verify: Category delete guard with active expenses

- **SCN-CRUD-04**: Create sale → finalize → try PATCH sale line item → 409 finalized
  - Verify: Finalized documents are immutable

- **SCN-CRUD-05**: Create journal entry with unbalanced debits/credits → 400 validation
  - Verify: `sum(debits) == sum(credits)` enforced

- **SCN-CRUD-06**: Create batch → set expiry in future → product stock correctly tracks batch quantity
  - Verify: Batch FIFO/FEFO logic works

- **SCN-CRUD-07**: Create godown → create stock transfer between godowns → verify stock moved
  - Verify: Source godown stock decreased, target increased

- **SCN-CRUD-08**: Create purchase order → receive goods (GRN) → stock updated
  - Verify: PO status updates, stock increases

- **SCN-CRUD-09**: Create sale with credit customer (within limit) → verify party ledger updated
  - Verify: Running balance reflects the transaction

- **SCN-CRUD-10**: Create sale exceeding party credit limit → 400 or 402
  - Verify: Credit limit enforcement

### 3.4 Business Logic Scenarios (8 scenarios)

- **SCN-BIZ-01**: Create sale, then create sale return for same items → stock restored, party ledger reflects return
  - Verify: Return quantity ≤ original quantity

- **SCN-BIZ-02**: Create purchase, create purchase return → stock decreases, supplier balance adjusted
  - Verify: Purchase return correctly reduces stock

- **SCN-BIZ-03**: Close fiscal period → try post journal entry in closed period → 400
  - Verify: Period close enforcement

- **SCN-BIZ-04**: Run depreciation → fixed asset accumulated depreciation increases → journal entry created
  - Verify: Depreciation run creates correct accounting entries

- **SCN-BIZ-05**: Initiate payment via eSewa → verify callback → payment recorded
  - Verify: Payment status updates correctly

- **SCN-BIZ-06**: Workspace expired (billing past due) → POST /api/sales returns 402
  - Verify: Billing gate blocks transactions

- **SCN-BIZ-07**: Pay subscription → billing state updates → POST /api/sales now succeeds
  - Verify: Billing gate unblocks after payment

- **SCN-BIZ-08**: Run trial balance → P&L → balance sheet for a period — all three reports are internally consistent
  - Verify: net_income(P&L) == delta(retained_earnings, balance_sheet)

### 3.5 Validation & Edge Case Scenarios (8 scenarios)

- **SCN-VAL-01**: POST /api/parties with empty name → 400
- **SCN-VAL-02**: POST /api/inventory with negative price → 400
- **SCN-VAL-03**: GET /api/sales?page=-1 → 400 invalid page
- **SCN-VAL-04**: GET /api/sales?pageSize=9999 → 400 or capped at max (200)
- **SCN-VAL-05**: POST /api/sales with empty line items array → 400
- **SCN-VAL-06**: POST /api/auth/register with non-matching passwords → 400
- **SCN-VAL-07**: PATCH /api/parties/{id} with {} (empty body) → 200 (no-op) or 400
- **SCN-VAL-08**: POST /api/auth/register with email in invalid format → 400

### 3.6 Security Scenarios (6 scenarios)

- **SCN-SEC-01**: Send request without Authorization header → 401
- **SCN-SEC-02**: Send request with expired JWT → 401 with expired token message
- **SCN-SEC-03**: Send request with malformed JWT (random string) → 401
- **SCN-SEC-04**: Send request with JWT from different workspace → 404 resource hidden
- **SCN-SEC-05**: XSS attempt in party name → stored value is escaped in response
- **SCN-SEC-06**: NoSQL injection in query param `?name[$ne]=` → query returns empty or 400

### 3.7 Error Handling Scenarios (4 scenarios)

- **SCN-ERR-01**: GET /api/nonexistent-route → 404
- **SCN-ERR-02**: POST /api/health (method not allowed) → 405 with Allow header
- **SCN-ERR-03**: Request with invalid JSON body → 400 parse error
- **SCN-ERR-04**: Request with oversized payload (>10MB) → 413

---

## 4. Request/Response Schema Reference

### Common Request Headers
```
Authorization: Bearer <JWT>
Content-Type: application/json
X-Requested-With: XMLHttpRequest
X-Correlation-ID: <uuid-v4>
traceparent: <w3c-trace-context>
```

### Common Response Headers
```
Content-Type: application/json
X-Correlation-ID: <uuid-v4>
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 119
X-RateLimit-Reset: <epoch-seconds>
Access-Control-Allow-Origin: https://app.rhinokhata.com
```

### Generic Error Response
```json
{
  "error": "Human-readable error message"
}
```

### Paginated List Response
```json
{
  "data": [...],
  "page": 1,
  "pageSize": 20,
  "total": 150
}
```

---

**Prepared by**: QA Engineering
**Version**: 1.0
**Date**: 2026-06-27
