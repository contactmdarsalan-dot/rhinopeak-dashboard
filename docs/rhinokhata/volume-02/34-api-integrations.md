# Module 34: API & Integrations

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M34 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | All modules (API surface covers the entire platform) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The API & Integrations module provides the external-facing REST API, webhook system, API key management, and integration framework for third-party applications to connect to RhinoKhata.

---

## 2. Functional Requirements

### FR-01: REST API
- Full CRUD for all business entities
- RESTful conventions: `GET /api/{workspaceId}/{resource}`
- Standard query parameters: `?filter=`, `?sort=`, `?page=`, `?limit=`, `?fields=`
- Cursor-based pagination for large datasets
- Response envelope:

```json
{
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 1234,
    "hasMore": true,
    "nextCursor": "abc123"
  }
}
```

### FR-02: Authentication for API
- Bearer token authentication (same as web app)
- Dedicated API keys for programmatic access
- API key scoped to workspace with configurable permissions

### FR-03: API Keys
| Field | Type | Description |
|---|---|---|
| name | String | Key identifier |
| key | String | Auto-generated (sk-xxxx) |
| permissions | Array<String> | Specific endpoint groups |
| allowedIPs | Array<String> | IP whitelist (optional) |
| expiresAt | DateTime (optional) | Key expiry |
| lastUsed | DateTime | |
| isActive | Boolean | |

### FR-04: Rate Limiting
| Tier | Limit |
|---|---|
| Free | 10 requests/min |
| Pro | 100 requests/min |
| Pro+ | 500 requests/min |
| API Key | 1,000 requests/min |

### FR-05: Webhooks
- Event-based HTTP callbacks to external URLs
- Supported events: `sale.created`, `sale.updated`, `payment.received`, `purchase.received`, `work_order.completed`, `inventory.low_stock`, `ncr.created`
- Retry policy: 3 retries with exponential backoff (1min, 5min, 30min)
- Webhook signature (HMAC-SHA256) for verification

### FR-06: Integration Framework
- OAuth 2.0 flow for third-party app authorization
- Pre-built connectors for:
  - **Banking:** NMB, Global IME, NIC Asia (via API)
  - **Payments:** Stripe, eSewa, Khalti
  - **eCommerce:** Shopify, WooCommerce (future)
  - **Communication:** Twilio (SMS), SendGrid (email)
  - **Shipping:** Nepal post, private couriers (future)

### FR-07: API Documentation
- OpenAPI 3.0 specification served at `/api/docs`
- Interactive Swagger UI
- Postman collection export

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | API keys inherit workspace plan rate limits. |
| BR-02 | Webhook delivery timeout: 5 seconds. Slow responses are retried. |
| BR-03 | Failed webhook delivery after 3 retries is logged; no further retries. |
| BR-04 | API requests without valid authentication return 401, not 403. |

---

## 4. Data Model

### `api_keys` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `keyHash` | String (SHA-256 of key) |
| `keyPrefix` | String (first 8 chars for identification) |
| `permissions` | Array<String> |
| `allowedIPs` | Array<String> |
| `expiresAt` | DateTime |
| `lastUsed` | DateTime |
| `isActive` | Boolean |
| `createdAt` | DateTime |

### `webhook_subscriptions` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `event` | String |
| `targetUrl` | String |
| `secret` | String (HMAC signing secret) |
| `isActive` | Boolean |
| `lastDelivery` | DateTime |
| `lastDeliveryStatus` | "success" | "failed" |
| `failureCount` | Number |

---

## 5. Endpoint Groups

| Group | Prefix | Examples |
|---|---|---|
| Auth | `/api/auth/` | login, register, refresh, logout |
| Customers | `/api/customers/` | CRUD, search, import |
| Products | `/api/products/` | CRUD, stock, movements |
| Sales | `/api/sales/` | Invoices, credit notes, payments |
| Purchases | `/api/purchases/` | POs, GRNs, supplier bills |
| Manufacturing | `/api/manufacturing/` | BOMs, WOs, routings, batch records |
| Accounting | `/api/accounting/` | Journal entries, accounts, reports |
| Banking | `/api/banking/` | Accounts, transactions, reconciliation |
| Inventory | `/api/inventory/` | Stock, movements, adjustments, transfers |
| WMS | `/api/wms/` | Warehouses, zones, bins, putaway, picking |
| QMS | `/api/qms/` | QC tickets, NCR, CAPA, inspection plans |
| HR | `/api/hr/` | Employees, attendance, leave |
| Reports | `/api/reports/` | Generate, schedule, download |
| Notifications | `/api/notifications/` | List, mark read, preferences |
| Settings | `/api/settings/` | Business profile, tax config |
| Platform | `/api/platform/` | Tenant mgmt, feature flags (SaaS admin) |
| Mobile | `/api/mobile/` | Bootstrap, sync, device registration |

---

*End of Module 34 — API & Integrations*
