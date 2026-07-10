# Module 02: Multi-tenancy & Workspace Management

> **Volume 2:** Complete SRS  
> **Module:** 02 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** None (foundation module)

---

## 1. Description & Purpose

The Multi-tenancy module provides the organizational backbone of the RhinoKhata platform. Every user, record, and setting belongs to a workspace. Workspaces are isolated from each other at the database query layer, ensuring data security and compliance.

## 2. Functional Requirements

### 2.1 Workspace Lifecycle

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-TENANT-001 | Workspace is created automatically on user registration | P0 |
| RK-REQ-TENANT-002 | Workspace has a unique name (slug) | P0 |
| RK-REQ-TENANT-003 | Workspace can have a business category (retail, manufacturing, hospitality, etc.) | P0 |
| RK-REQ-TENANT-004 | Workspace has address, country, timezone, and locale settings | P0 |
| RK-REQ-TENANT-005 | Workspace has a plan type (Free, Starter, Professional, Enterprise) | P0 |
| RK-REQ-TENANT-006 | Workspace status: active, expired, suspended, deleted | P0 |
| RK-REQ-TENANT-007 | Expired workspaces receive HTTP 402 on transactional endpoints | P1 |
| RK-REQ-TENANT-008 | Workspace can be permanently deleted after 30-day grace period | P2 |

### 2.2 Business Profiles

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-TENANT-010 | Workspace can have multiple business profiles (multi-business) | P1 |
| RK-REQ-TENANT-011 | One business is designated as primary | P1 |
| RK-REQ-TENANT-012 | Multi-business is limited to Professional plan and above | P1 |
| RK-REQ-TENANT-013 | Each business has name, category, address, phone, email, tax ID, currency | P1 |
| RK-REQ-TENANT-014 | Switching between businesses changes all data scoping | P1 |

### 2.3 Plan & Billing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-TENANT-020 | Plan limits enforced per workspace (sales entries, customers, products, team seats, branches) | P0 |
| RK-REQ-TENANT-021 | Upgrade/downgrade processed immediately in-app | P0 |
| RK-REQ-TENANT-022 | Billing history recorded for all plan changes | P1 |
| RK-REQ-TENANT-023 | Payment via eSewa, Khalti, or Stripe | P1 |
| RK-REQ-TENANT-024 | Free plan has hard limits with upgrade prompts | P0 |
| RK-REQ-TENANT-025 | Trial period (14 days) for Starter/Professional plans | P1 |

### 2.4 Branches & Departments

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-TENANT-030 | Workspace can have multiple branches (locations) | P1 |
| RK-REQ-TENANT-031 | Workspace can have multiple departments | P1 |
| RK-REQ-TENANT-032 | Sales, purchases, and inventory can be filtered by branch | P1 |
| RK-REQ-TENANT-033 | Branch and department limits enforced per plan | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-TENANT-001 | Every database query must include workspaceId filter at middleware level |
| RK-BR-TENANT-002 | Cross-workspace data access is prohibited (no shared records) |
| RK-BR-TENANT-003 | Plan limits are checked before every record creation |
| RK-BR-TENANT-004 | Expired workspaces may view data but not create/edit records |
| RK-BR-TENANT-005 | Workspace deletion is soft-delete with 30-day hard-delete delay |
| RK-BR-TENANT-006 | Billing state is cached in workspace record for fast gate checks |

## 4. Data Requirements

### Workspace Entity

| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK |
| name | string | Required |
| slug | string | Unique, URL-safe |
| category | string | FK to business categories |
| address | object | Street, city, state, zip, country |
| timezone | string | Default Asia/Kathmandu |
| locale | string | ne or en |
| plan | enum | free, starter, professional, enterprise |
| billingCycle | enum | monthly, annual |
| status | enum | active, expired, suspended, deleted |
| trialEndsAt | datetime | Null for non-trial |
| planStartedAt | datetime | When current plan started |
| ownerUserId | string | FK to user |
| createdAt | datetime | Auto |

### Plan Limits

| Plan | Sales/mo | Customers | Products | Team Seats | Branches | Manufacturing |
|------|----------|-----------|----------|------------|----------|---------------|
| Free | 100 | 50 | 50 | 1 | 1 | ❌ |
| Starter | 500 | 200 | 200 | 3 | 1 | ❌ |
| Professional | Unlimited | Unlimited | Unlimited | 10 | 3 | ✅ |
| Enterprise | Unlimited | Unlimited | Unlimited | Unlimited | Unlimited | ✅ |

## 5. UI Requirements

### Pages

| Page | Route | Access |
|------|-------|--------|
| Business Settings | /settings | Owner, Admin |
| Billing & Plan | /billing | Owner, Admin |
| Branches | /org-structure | Owner, Admin |
| Departments | /org-structure | Owner, Admin |

### Plan Upgrade Modal

On reaching plan limit, user sees:
1. Current usage vs limit indicator
2. "Upgrade to unlock" CTA
3. Plan comparison table
4. Payment method selection (eSewa/Khalti/Stripe)
5. Confirmation with immediate access

## 6. Integration Points

| System | Integration |
|--------|-------------|
| All CRUD endpoints | Plan gate middleware (402 if expired, 403 if over limit) |
| Payment Gateways | eSewa initiate+verify, Khalti verify, Stripe webhook |
| Platform Admin | Workspace CRUD, MRR tracking, health monitoring |

---

## Related Documentation
- **API**: [Multi-Tenancy APIs](../../volume-05/03-workspace-settings-apis.md)
- **Database**: [Schema Reference](../../volume-04/01-core-collections-overview.md)
- **UI**: [Screen Designs](../../volume-06/10-settings-configuration-ui.md)
- **SRS**: [Module Multi-Tenancy](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Multi-Tenancy APIs](../../volume-05/03-workspace-settings-apis.md)
- **Database**: [Schema Reference](../../volume-04/01-core-collections-overview.md)
- **UI**: [Screen Designs](../../volume-06/10-settings-configuration-ui.md)
- **SRS**: [Module Multi-Tenancy](./README.md) (this document)

---

*End of Module 02: Multi-tenancy & Workspace Management*
