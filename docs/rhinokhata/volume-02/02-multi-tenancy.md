# Module 2: Multi-Tenancy & Workspace Management

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M02 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | None (foundational module) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

Multi-tenancy is the foundational architecture that isolates each customer organization (workspace) within the RhinoKhata platform. All data access is scoped by workspace ID, ensuring complete data isolation between tenants. The module also provides a SaaS owner portal (`/super-admin`) for platform-level administration.

---

## 2. Functional Requirements

### FR-01: Workspace Creation
Automatic workspace creation during user registration.

| Field | Type | Constraints |
|---|---|---|
| name | String | Required, 2–100 chars |
| subdomain | String | Auto-generated from name, unique |
| plan | Enum | "free" | "pro" | "pro_plus" |
| status | Enum | "active" | "suspended" | "cancelled" |

### FR-02: Plan Management
Workspaces are assigned a pricing plan that controls feature access and limits.

### FR-03: Data Isolation
Every database query MUST include `workspaceId` in the filter. Collection indexes enforce `(workspaceId, ...)` patterns.

### FR-04: Subscription & Billing
- Track subscription status (active, past_due, cancelled, trial)
- Grace period of 7 days after failed payment before suspension
- Auto-downgrade to Free plan after 30 days unpaid

### FR-05: Feature Flags
Per-workspace feature flags to enable/disable modules:
- Boolean flags stored in workspace document
- Platform-wide feature flags (global override)
- Feature flags checked at API layer before executing business logic

### FR-06: Usage Limits
Per-plan limits enforced at API level:

| Resource | Free | Pro | Pro+ |
|---|---|---|---|
| Users | 1 | 5 (base, expandable) | Unlimited |
| Customers | 100 | 10,000 | Unlimited |
| Products/SKUs | 50 | 5,000 | Unlimited |
| Monthly invoices | 25 | 500 | Unlimited |
| Storage | 100 MB | 5 GB | 50 GB |
| API rate limit | 10 req/min | 100 req/min | 500 req/min |

### FR-07: Deletion & Export
- Owner can request workspace deletion (30-day grace period before permanent deletion)
- Data export available in JSON/CSV format during grace period
- Platform admin can force-delete any workspace

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Workspace subdomain must be unique and cannot be changed. |
| BR-02 | A workspace cannot be deleted within 30 days of creation. |
| BR-03 | Downgrade from Pro → Free disables features and enforces Free plan limits. Data above limits is preserved (read-only) but new entries are blocked. |
| BR-04 | Suspended workspaces: all API requests return 402 Payment Required except auth and billing endpoints. |
| BR-05 | Platform admins can impersonate any workspace for support purposes (logged in audit log). |

---

## 4. Data Model

### `workspaces` Collection

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Auto-generated |
| `name` | String | Business/company name |
| `subdomain` | String (unique) | `<subdomain>.rhinokhata.com` |
| `plan` | String Enum | "free" | "pro" | "pro_plus" |
| `status` | String Enum | "active" | "suspended" | "cancelled" | "trial" |
| `ownerId` | ObjectId | Reference to the workspace owner user |
| `featureFlags` | Embedded Doc | Per-workspace feature toggles |
| `limits` | Embedded Doc | Usage limits (based on plan) |
| `usage` | Embedded Doc | Current usage counters |
| `subscription` | Embedded Doc | Stripe/eSewa subscription details |
| `settings` | Embedded Doc | Workspace-level preferences |
| `createdAt` | DateTime | |
| `updatedAt` | DateTime | |

### `platform_admins` Collection

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | |
| `email` | String (unique) | |
| `passwordHash` | String | bcrypt |
| `fullName` | String | |
| `isSuperAdmin` | Boolean | Full system access |
| `permissions` | Array<String> | Granular admin permissions |

### `platform_feature_flags` Collection

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | |
| `flag` | String (unique) | Flag identifier |
| `enabled` | Boolean | Global enable/disable |
| `description` | String | |
| `workspaceOverrides` | Array | Per-workspace exceptions |

---

## 5. User Interface Requirements

### UI-01: SaaS Owner Portal
- **Dashboard:** Active workspaces, MRR, ARR, churn rate, system health
- **Tenant List:** Search, filter (by plan, status), sort
- **Tenant Detail:** Overview, users, usage, billing history, audit log
- **Admin Management:** CRUD for platform admins
- **Feature Flags:** Toggle flags globally and per-workspace
- **Support Tickets:** View and manage platform-wide support tickets

### UI-02: Workspace Settings (Owner View)
- Plan details and upgrade/downgrade
- Usage statistics
- Subscription management
- Data export
- Workspace deletion

---

## 6. Permissions & Roles

| Action | Workspace Owner | Platform Admin |
|---|---|---|
| Change plan | ✅ (upgrade only) | ✅ |
| Suspend workspace | ❌ | ✅ |
| Delete workspace | ✅ (with 30-day grace) | ✅ (immediate) |
| View all workspaces | ❌ | ✅ |
| Impersonate workspace | ❌ | ✅ (audited) |
| Modify feature flags | ❌ | ✅ |

---

## 7. Integrations

| Integration | Purpose |
|---|---|
| [Module 1 — Auth] | User scoping by workspace |
| [Module 4 — Settings] | Workspace-level configuration |
| [Module 34 — API/Integrations] | API key scoping by workspace |
| Stripe / eSewa / Khalti | Subscription billing |

---

## 8. Error Handling

| Scenario | HTTP | Code |
|---|---|---|
| Plan limit exceeded | 403 | TENANT_001 |
| Workspace suspended | 402 | TENANT_002 |
| Feature not available on plan | 403 | TENANT_003 |
| Workspace not found | 404 | TENANT_004 |
| Subdomain taken | 409 | TENANT_005 |

---

## 9. Performance Requirements

All queries MUST include `workspaceId` index prefix. P95 query time with workspace filter: <50ms.

---

*End of Module 2 — Multi-Tenancy & Workspace Management*
