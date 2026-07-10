# Chapter 01: API Overview & Conventions

> **Volume 5:** API Documentation  
> **Chapter:** 01 of 20  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Base URL

```
Production:    https://api.rhinokhata.com/api/v1
Staging:       https://api-staging.rhinokhata.com/api/v1
Local:         http://localhost:8000/api/v1
```

## 2. Authentication

### 2.1 Bearer Token (User)

```
Authorization: Bearer <access_token>
```

Access tokens are JWT (RS256), valid for 15 minutes. Refresh with `POST /auth/refresh`.

### 2.2 API Key (Server-to-Server)

```
Authorization: Bearer <api_key>
X-API-Key: <api_key>
```

API keys never expire but can be revoked. Rate limit: 5000 req/min.

### 2.3 Workspace Header

```
X-Workspace-Id: wks-001
```

All endpoints require this header (except auth endpoints).

## 3. Request Format

### 3.1 Content-Type

```
Content-Type: application/json
Accept: application/json
```

### 3.2 Common Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | Bearer JWT or API key |
| `X-Workspace-Id` | Yes (auth'd) | Workspace UUID |
| `X-Request-Id` | Recommended | Idempotency key / tracing |
| `X-Idempotency-Key` | For mutations | Prevents duplicate writes |
| `Accept-Language` | No | `en`, `ne` (default: `en`) |

## 4. Response Format

### 4.1 Success Response

```json
{
  "data": { /* single object or array */ },
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 142,
    "totalPages": 8
  }
}
```

### 4.2 Error Response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": [
      {
        "field": "items[0].quantity",
        "code": "min_value",
        "message": "Quantity must be greater than 0"
      }
    ],
    "requestId": "req-abc-123"
  }
}
```

## 5. Pagination

Cursor-based pagination (preferred) and offset-based:

```
GET /api/v1/sales/orders?cursor=abc123&limit=20
GET /api/v1/sales/orders?page=1&pageSize=20
```

Response (cursor):
```json
{
  "data": [...],
  "meta": {
    "nextCursor": "def456",
    "hasMore": true
  }
}
```

## 6. Filtering & Sorting

```
# Filtering
GET /api/v1/sales/orders?status=confirmed&customerId=CUS-001

# Date range
GET /api/v1/sales/orders?createdAt[gte]=2026-01-01&createdAt[lte]=2026-12-31

# Sorting
GET /api/v1/sales/orders?sort=-createdAt    (descending)
GET /api/v1/sales/orders?sort=createdAt     (ascending)

# Field selection
GET /api/v1/sales/orders?fields=id,customerId,total,status
```

## 7. HTTP Status Codes

| Code | Meaning | When |
|------|---------|------|
| 200 | OK | Successful GET, PATCH |
| 201 | Created | Successful POST |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Validation error, malformed request |
| 401 | Unauthorized | Missing/invalid token |
| 403 | Forbidden | Valid token but insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate, state conflict |
| 422 | Unprocessable Entity | Business rule violation |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |
| 502 | Bad Gateway | Upstream service error |
| 503 | Service Unavailable | Temporary maintenance |

## 8. Idempotency

All mutation endpoints support idempotency via `X-Idempotency-Key` header:

```
POST /api/v1/sales/orders
X-Idempotency-Key: unique-key-123

→ If key is new: process request, store response, return 201
→ If key was used: return stored response (same as original) — no duplicate
→ Idempotency window: 24 hours
→ Key format: UUID v4
```

## 9. Rate Limiting

| Limit | Scope | Headers Returned |
|-------|-------|-----------------|
| 1000 req/min | Per user | `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` |
| 5000 req/min | Per API key | Same |

When exceeded, response is `429` with `Retry-After` header (seconds).

## 10. Versioning

API versioned via URL path: `/api/v1/`, `/api/v2/`

- Current version: `v1`
- Deprecation: announced 6 months before removal
- Deprecated versions return `Sunset` header with removal date
- Backward-compatible changes (new fields, new endpoints) allowed in same version
- Breaking changes (field removal, contract change) require new version

## 11. Common Error Codes

| Code | Description |
|------|-------------|
| `VALIDATION_ERROR` | Request body failed schema validation |
| `NOT_FOUND` | Resource not found |
| `UNAUTHORIZED` | Authentication required |
| `FORBIDDEN` | Insufficient permissions |
| `RATE_LIMITED` | Too many requests |
| `DUPLICATE_ENTRY` | Unique constraint violation |
| `BUSINESS_RULE_VIOLATION` | Operation violates business logic |
| `INVALID_STATE_TRANSITION` | Status change not allowed |
| `DEPENDENCY_FAILURE` | Required related resource missing |
| `INTERNAL_ERROR` | Unexpected server error |

---

*End of Chapter 01: API Overview & Conventions*
