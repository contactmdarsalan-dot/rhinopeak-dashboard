# Chapter 03: Multi-tenant Architecture

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 03 of 13  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Overview

RhinoKhata is a multi-tenant SaaS platform where each tenant (called a **Workspace**) operates in an isolated data environment. This chapter details the tenancy model, data isolation strategy, workspace provisioning, and cross-tenant considerations.

## 2. Tenancy Model

**Model: Shared Database with Document-Level Isolation**  
MongoDB's document model makes this the natural choice — every document includes a `workspaceId` field, and all queries are scoped by workspace.

| Model | Chosen? | Rationale |
|-------|---------|-----------|
| Database per Tenant | No | Connection overhead, cross-tenant admin impossible, expensive at scale |
| Collection per Tenant | No | Hard to manage at scale; collection limits in shared clusters |
| Document-Level Isolation (Shared DB) | **Yes** | Simple, low overhead, supports cross-tenant admin (owner/msp roles), elastic scaling |

### 2.1 Isolation Guarantees

| Property | Implementation |
|----------|---------------|
| **Data Isolation** | Every query includes `workspaceId` filter via middleware; no tenant can see another's data |
| **Storage Isolation** | Each workspace's data tagged with `workspaceId`; MongoDB shard key = workspaceId |
| **Performance Isolation** | Rate limiting per workspace; resource quotas per subscription tier |
| **Authentication Isolation** | Login scoped to workspace; user cannot authenticate against wrong workspace |
| **Deletion Isolation** | Workspace deletion removes all documents with that workspaceId (cascade) |

## 3. Workspace Data Model

### Workspace Document

```json
{
  "_id": "wks-001",
  "name": "Ram Steel Industries",
  "slug": "ram-steel",
  "domain": "ramsteel.rhinokhata.com",
  "customDomain": "erp.ramsteel.com.np",
  "plan": "enterprise",
  "status": "active",
  "ownerId": "usr-001",
  "settings": {
    "currency": "NPR",
    "fiscalYearStart": "Shrawan",
    "dateFormat": "BS",
    "timezone": "Asia/Kathmandu",
    "language": "ne"
  },
  "subscription": {
    "stripeCustomerId": "cus_xxx",
    "plan": "enterprise",
    "startedAt": "2026-01-01T00:00:00Z",
    "renewalDate": "2027-01-01T00:00:00Z",
    "status": "active"
  },
  "limits": {
    "maxUsers": 50,
    "maxStorageGB": 100,
    "maxApiRequestsPerMin": 5000
  },
  "createdAt": "2026-01-01T00:00:00Z"
}
```

### WorkspaceMember Document

```json
{
  "_id": "wkm-001",
  "workspaceId": "wks-001",
  "userId": "usr-001",
  "role": "owner",
  "permissions": ["*"],
  "joinedAt": "2026-01-01T00:00:00Z",
  "status": "active"
}
```

## 4. Workspace Scoping Middleware

Every API request is workspace-scoped. The flow is:

```
Request → API Gateway
    │
    ├── Extract JWT → decode workspaceId from token claims
    ├── Validate: user is active member of workspaceId
    │
    ▼
Service Layer → DRF ViewSet
    │
    ├── BaseViewSet.get_queryset():
    │       return Model.objects.filter(workspaceId=request.workspaceId)
    │
    ├── BaseViewSet.perform_create():
    │       serializer.save(workspaceId=request.workspaceId)
    │
    └── All queries: workspaceId filter applied automatically
```

### Django Middleware Implementation

```python
# Simplified middleware pattern
class WorkspaceMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Extract from JWT
        workspace_id = request.jwt_payload.get('workspace_id')
        
        # Validate membership
        if not WorkspaceMember.objects.filter(
            workspace_id=workspace_id,
            user_id=request.user.id,
            status='active'
        ).exists():
            raise PermissionDenied('Not a member of this workspace')
        
        request.workspace_id = workspace_id
        return self.get_response(request)
```

## 5. Subscription & Provisioning

### Workspace Lifecycle

```
Trial Created (30-day free trial)
    │
    ▼
Active (subscription paid)
    │
    ├── Suspended (payment failed — read-only access)
    │       │
    │       └── Reactivated (payment received)
    │
    ├── Expired (30+ days unpaid — deleted after 90-day grace)
    │
    └── Deleted (workspace owner requested deletion)

Provisioning steps on workspace creation:
1. Create workspace document in Workspace Service
2. Create owner WorkspaceMember with role "owner"
3. Create default system user accounts (admin@workspace)
4. Initialize Chart of Accounts (Nepal-compliant seed data)
5. Set default settings (currency NPR, Nepal tz, BS date)
6. Provision file storage bucket in S3/MinIO
7. Send welcome email with setup instructions
```

### Subscription Tiers

| Tier | Max Users | Storage | API Rate | Features |
|------|-----------|---------|----------|----------|
| **Starter** | 3 | 5 GB | 500/min | Sales, Purchasing, Inventory, Basic Accounting |
| **Growth** | 15 | 50 GB | 2000/min | All Starter + Manufacturing, Payroll, Projects |
| **Enterprise** | Unlimited | 500 GB | 10000/min | All features, custom integrations, dedicated support |
| **MSP (Multi-workspace)** | Per workspace | Per workspace | Custom | Channel partner management, tenant management UI |

## 6. Cross-Tenant Operations

### MSP / Owner-Level Admin

Workspace Owner and MSP admin roles can perform cross-tenant operations:
- View workspace list and status
- Access workspace logs and metrics
- Perform impersonation (audit-logged)
- Transfer data between workspaces (owner-initiated)
- Apply global configuration updates

### Data Migration Between Workspaces

```
1. Export: Source workspace data extracted to JSON
2. Transform: workspaceId re-mapped to target
3. Import: Bulk insert into target workspace
4. Verify: Row count and checksum validation
```

## 7. Performance Isolation

| Mechanism | Implementation |
|-----------|---------------|
| Rate Limiting | Per-workspace rate limits at API Gateway (Redis-backed sliding window) |
| Query Timeouts | MongoDB maxTimeMS per query (default 30s) |
| Collection Indexes | workspaceId as compound index prefix on all collections |
| MongoDB Sharding | Shard key = {workspaceId: 1, _id: 1} for even distribution |
| Resource Quotas | Per-workspace storage limit enforced at File Service and MongoDB document size monitoring |

## 8. Tenant Deletion & Data Retention

```
Delete Request → 30-day soft delete (workspace.status = 'deleted')
    │
    ├── All documents remain with workspaceId
    ├── Login blocked; API returns 410 Gone
    │
    ▼
30 days → Hard delete (cron job):
    ├── Drop all documents with workspaceId
    ├── Remove workspace members
    ├── Delete file storage bucket
    ├── Remove search index entries
    └── Log deletion in audit trail
```

---

*End of Chapter 03: Multi-tenant Architecture*
