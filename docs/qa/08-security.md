# Security Testing Checklist — RhinoKhata Cloud ERP

> 100+ items covering authentication, authorization, input validation, API security, data protection, infrastructure, and business logic attack surfaces.

---

## Authentication (20 items)

### JWT Token Validation
- [ ] Missing Authorization header returns 401 — request without `Authorization: Bearer <token>` to a protected endpoint
- [ ] Expired JWT returns 401 with `{"code":"token_not_valid","detail":"Token is expired"}` — use a JWT past its `exp` claim
- [ ] Malformed JWT (random string) returns 401 — pass `Bearer abc123` garbled token
- [ ] JWT with wrong signature key returns 401 — sign token with a different RS256 private key
- [ ] JWT with `nbf` (not before) future timestamp returns 401 — token not yet valid
- [ ] JWT with `iat` (issued at) far in the past is rejected if greater than configured leeway — replay attack detection
- [ ] JWT with tampered header (alg=none) returns 401 — algorithm confusion attack
- [ ] JWT with alg=HS256 when server expects RS256 returns 401 — symmetric key confusion
- [ ] JWT payload modified in transit returns 401 — integrity verified by signature
- [ ] JWT missing required claims (`sub`, `exp`, `iat`) returns 401

### Brute Force Protection
- [ ] 10 consecutive failed login attempts from same IP returns 429 with `Retry-After` header
- [ ] Correct credentials on 11th attempt after lockout period returns 200 — lockout window observed
- [ ] Failed login attempts from different IPs for same user count independently — distributed brute force still hits limit
- [ ] Successful login resets failed attempt counter for that user+IP combination

### Session & Password
- [ ] Logout revokes refresh token — subsequent refresh attempt with same RT returns 401
- [ ] Password policy enforced: minimum 8 characters and at least one uppercase, lowercase, digit, special character
- [ ] Password `P@ssw0rd` (common pattern) is accepted if it meets all policy rules — policy is syntactic not dictionary-based
- [ ] Password hashes are NOT returned in any API response — check all user/party/account endpoints for `password_hash`, `password` fields
- [ ] Refresh token rotation: using a refresh token twice returns 401 — old RT invalidated on first use
- [ ] Platform admin bearer token grants superuser access to `/api/platform/*` endpoints

### Bearer Token Extraction
- [ ] `Authorization: Bearer` with no token value returns 401
- [ ] `Authorization: bearer` (lowercase) is handled correctly — case-insensitive scheme parsing
- [ ] `Authorization: Bearer <token>` with extra whitespace is trimmed correctly
- [ ] `Authorization: token <jwt>` (non-Bearer scheme) returns 401
- [ ] Duplicate `Authorization` headers — last header wins or request rejected

---

## Authorization (20 items)

### RBAC Enforcement
- [ ] Owner role can access all workspace resources — full CRUD on all modules
- [ ] Admin role cannot modify workspace settings (name, fiscal year, currency) — Owner-only write
- [ ] `Staff` (custom role) with only `view_sales` permission cannot create sales — POST /api/sales returns 403
- [ ] User with `edit_product` but not `delete_product` cannot delete a product — DELETE /api/inventory/{id} returns 403
- [ ] Platform admin token accessing tenant endpoints returns workspace-scoped data — PA can impersonate but still bounded
- [ ] `require_permission` decorator/check blocks requests missing the required permission string
- [ ] Role reassignment: user demoted from Admin to custom role loses previous capabilities immediately — no stale cache
- [ ] Workspace Owner cannot be deleted — DELETE /api/users/{owner-id} returns 400/403

### Workspace Isolation
- [ ] User A cannot list parties belonging to User B's workspace — workspace ID scoping enforced
- [ ] User A cannot view sale record owned by User B's workspace — direct IDOR attempt
- [ ] User A cannot modify inventory product owned by User B's workspace — PATCH with foreign workspaceId returns 404
- [ ] User A cannot delete a party owned by User B's workspace — IDOR on DELETE

### IDOR (In Direct Object Reference)
- [ ] Access other workspace's sale by ID: GET /api/sales/{sale-owned-by-other-workspace} returns 404 (not 403 — data hiding)
- [ ] Access other workspace's product by ID: GET /api/inventory/{product-owned-by-other-workspace} returns 404
- [ ] Access other workspace's party by ID: GET /api/parties/{party-owned-by-other-workspace} returns 404
- [ ] Access other workspace's journal entry: GET /api/accounting/journal-entries/{entry-owned-by-other-workspace} returns 404
- [ ] Access other workspace's expense: GET /api/expenses/{expense-owned-by-other-workspace} returns 404
- [ ] Numeric/sequential ID enumeration — ensure IDs are not predictable or do not leak existence data

### Role Escalation
- [ ] Low-privilege user attempts to elevate own role via PATCH /api/users/self — returns 403
- [ ] Low-privilege user attempts to create user with higher role — POST /api/users with `role: "admin"` returns 403
- [ ] Low-privilege user attempts to modify permissions of existing user — PATCH /api/users/{id}/role returns 403
- [ ] Feature flag bypass: endpoint behind `pf-mobile-api` flag returns 403 when flag is disabled

---

## Input Validation (15 items)

### XSS (Cross-Site Scripting)
- [ ] Party name `"><script>alert(1)</script>` is sanitized — stored and returned as escaped text, not executed
- [ ] Product name `<img src=x onerror=alert(1)>` is sanitized in create and update responses
- [ ] Description field `<svg onload=alert(1)>` is sanitized — HTML/JS stripped or encoded
- [ ] XSS via query parameter `?name=<script>alert(1)</script>` reflected in error message — must be encoded
- [ ] XSS via `X-Correlation-ID` or custom header reflected in response or logs — must be sanitized

### Injection Attacks
- [ ] SQL/NoSQL injection in `?name[$regex]=.*` — MongoDB `$regex` operator blocked or escaped
- [ ] SQL/NoSQL injection in `?page[$ne]=1` — MongoDB `$ne`, `$gt` operators blocked in pagination params
- [ ] SQL/NoSQL injection in `?name[$where]=1` — `$where` operator rejected server-side
- [ ] JSON injection via `{"__proto__": {"admin": true}}` — prototype pollution prevented
- [ ] Parameter pollution: `?page=1&page=2` — last value used or request rejected

### File Upload & Payload
- [ ] Path traversal in file upload: `../../etc/passwd` as filename is rejected or sanitized
- [ ] Content-Type validation: upload with `Content-Type: text/html` when `image/*` expected — rejected
- [ ] Payload size limits: POST with >10MB JSON body returns 413 Payload Too Large
- [ ] JSON parser limits: deeply nested JSON (>20 levels) returns 400
- [ ] BOM (Byte Order Mark) prefix in JSON body is handled gracefully — 200 or explicit 400, not server error

---

## API Security (15 items)

### Rate Limiting
- [ ] General endpoint returns 429 after 121 requests within 1 minute — limit is 120 req/min per IP
- [ ] Auth endpoint (login) returns 429 after 11 requests within 5 minutes — limit is 10 req/5min per IP
- [ ] `Retry-After` header present in 429 responses with seconds until reset
- [ ] Rate limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`) present on all responses
- [ ] Different endpoints share the same rate limit counter as per configuration

### CORS & CSRF
- [ ] `OPTIONS /api/health` returns 204 with `Access-Control-Allow-Origin`, `Allow: GET, OPTIONS` headers
- [ ] `OPTIONS /api/auth/login` returns 204 with CORS headers
- [ ] CORS preflight for custom headers (X-Correlation-ID, X-Requested-With) returns correct `Access-Control-Allow-Headers`
- [ ] Request without `X-Requested-With: XMLHttpRequest` to non-exempt endpoint returns 403 — CSRF protection
- [ ] `X-Requested-With: XMLHttpRequest` present but value misspelled (`XMLHttpRequessst`) returns 403

### HTTP Methods & Headers
- [ ] `GET /api/auth/login` returns 405 Method Not Allowed (POST only)
- [ ] `DELETE /api/health` returns 405 Method Not Allowed
- [ ] `PATCH /api/auth/logout` returns 405 — POST only
- [ ] `TRACE /api/health` returns 405 — TRACE disabled
- [ ] Custom `X-Correlation-ID` header injection — server generates CID if missing, preserves if provided
- [ ] `traceparent` header spoofing — server validates W3C format and generates new if malformed

---

## Data Protection (10 items)

- [ ] Workspace ID is NOT leaked in error messages — `{"error":"Not found"}` instead of `{"error":"Workspace 507f... not found"}`
- [ ] Password hashes are never serialized in any API response — check all user endpoints
- [ ] Refresh token values are never returned except at issuance — only `access_token` and `refresh_token` on login/refresh
- [ ] JWT payload contains minimal data: `sub`, `workspace_id`, `role`, `exp`, `iat` — no PII or internal fields
- [ ] Audit trail created for every mutation (create, update, delete) — check audit collection for each module
- [ ] Audit record includes: actor, action, resource, timestamp, diff/changes — completeness verified
- [ ] Session tokens hashed (SHA-256) in database — verify tokens_stored collection shows hash not plaintext
- [ ] Refresh token entropy >= 128 bits — verify generation source
- [ ] Sensitive fields (credit card, bank account) are masked in API responses — `****1234` format
- [ ] Email addresses in JWT payload avoided — email is PII, only `sub` (user ID) present

---

## Infrastructure (10 items)

- [ ] CORS `Access-Control-Allow-Origin` matches configured allowed origins (not `*` in production)
- [ ] TLS enforced: HTTP requests to API return 301/308 redirect or 426 Upgrade Required
- [ ] `Strict-Transport-Security` header present in responses (min 1 year)
- [ ] `X-Content-Type-Options: nosniff` header present
- [ ] `X-Frame-Options: DENY` or `SAMEORIGIN` header present
- [ ] API version (`/api/v1/`) routes work identically to unversioned `/api/` routes
- [ ] Error messages in production do not include stack traces or tracebacks
- [ ] MongoDB injection via `$where` operator blocked — custom query parser rejects dangerous operators
- [ ] MongoDB injection via `$regex` with ReDoS payload blocked — timeout or pattern limits enforced
- [ ] `Content-Security-Policy` header set on any HTML-rendering endpoints

---

## Business Logic (15 items)

### Credit & Pricing
- [ ] Credit limit bypass: set sale total > party credit limit — returns 402 or 400 with credit exceeded error
- [ ] Negative pricing: POST sale with negative unit price — rejected or floored to 0
- [ ] Zero-quantity sale: POST sale with `quantity: 0` — rejected or treated as valid (confirm business rule)
- [ ] Negative quantity stock movement: POST inventory movement with `quantity: -100` when stock = 50 — prevented or allowed if configured
- [ ] Price manipulation: PATCH sale line item price after invoice finalized — rejected (locked state)
- [ ] Discount abuse: set discount > 100% — capped at 100% or rejected

### Billing & Subscription
- [ ] Expired workspace (past due) blocked from creating transactions — POST /api/sales returns 402
- [ ] Billing automation bypass: delete billing record to avoid charge — server enforces billing state independent of billing records
- [ ] Trial reset attack: re-register same email/company to extend trial — detects email reuse or blocks within grace period
- [ ] Plan downgrade data loss: downgrade from Enterprise to Basic — only non-available module data is quarantined not deleted
- [ ] Credit limit bypass via split orders — cumulative check across open orders

### Stock & Inventory Manipulation
- [ ] Stock manipulation: set stock quantity directly via PATCH /api/inventory/{id} with `stock: 999999` — field is read-only, stock only via movements
- [ ] Double-spending stock: concurrent sale creation for same product exceeding available stock — second request rejected or queued
- [ ] Batch expiry manipulation: set batch expiry date to past date on creation — accepted or rejected based on business rule
- [ ] Free stock via returns: create sale, then return more quantity than sold — return quantity capped at original sale quantity

---

**Prepared by**: QA Engineering
**Version**: 1.0
**Date**: 2026-06-27
