# User Permission Matrix — RhinoKhata Cloud ERP

## 1. Introduction

RhinoKhata uses a **Role-Based Access Control (RBAC)** model with three role tiers:

| Role | Description |
|------|-------------|
| **Owner** | Super-admin. Bypasses *all* permission checks. Full system access. |
| **Admin** | Elevated role. Has all permissions **except** `billing.manage` and `account.delete`. |
| **Custom Role** | User-defined role with an explicit array of permission strings. |

### How It Works

- Each role document stores permissions as an array of strings, e.g. `["dashboard.view", "parties.view"]`.
- The `require_permission(user, permission)` function checks whether the user's current role includes the required permission string.
- If the user's role is **Owner**, the function returns `True` immediately without checking the array.
- If the user's role is **Admin**, the function only denies `billing.manage` and `account.delete`; all other permissions are implicitly granted.
- For **Custom Roles**, the function performs an exact match against the stored permission array. A `403 Forbidden` response is returned when the permission is absent.

## 2. Permission Matrix

### Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Granted |
| ❌ | Denied |
| ✅* | Granted to Admin implicitly (except 2 explicit denies) |

### Matrix

| Module | Action | Permission String | Owner | Admin | Custom Role |
|--------|--------|-------------------|-------|-------|-------------|
| Dashboard | View | `dashboard.view` | ✅ | ✅* | Depends |
| Parties | View | `parties.view` | ✅ | ✅* | Depends |
| Parties | Create | `parties.create` | ✅ | ✅* | Depends |
| Parties | Update | `parties.update` | ✅ | ✅* | Depends |
| Parties | Delete | `parties.delete` | ✅ | ✅* | Depends |
| Parties | Manage | `parties.manage` | ✅ | ✅* | Depends |
| Sales | View | `sales.view` | ✅ | ✅* | Depends |
| Sales | Create | `sales.create` | ✅ | ✅* | Depends |
| Sales | Update | `sales.update` | ✅ | ✅* | Depends |
| Sales | Delete | `sales.delete` | ✅ | ✅* | Depends |
| Purchases | View | `purchases.view` | ✅ | ✅* | Depends |
| Purchases | Manage | `purchases.manage` | ✅ | ✅* | Depends |
| Expenses | View | `expenses.view` | ✅ | ✅* | Depends |
| Expenses | Manage | `expenses.manage` | ✅ | ✅* | Depends |
| Customers | View | `customers.view` | ✅ | ✅* | Depends |
| Customers | Manage | `customers.manage` | ✅ | ✅* | Depends |
| Inventory | View | `inventory.view` | ✅ | ✅* | Depends |
| Inventory | Manage | `inventory.manage` | ✅ | ✅* | Depends |
| Cash & Bank | View | `cashbank.view` | ✅ | ✅* | Depends |
| Cash & Bank | Manage | `cashbank.manage` | ✅ | ✅* | Depends |
| Accounting | View | `accounting.view` | ✅ | ✅* | Depends |
| Accounting | Manage | `accounting.manage` | ✅ | ✅* | Depends |
| Analytics | View | `analytics.view` | ✅ | ✅* | Depends |
| Reports | View | `reports.view` | ✅ | ✅* | Depends |
| Reports | Generate | `reports.generate` | ✅ | ✅* | Depends |
| Documents | View | `documents.view` | ✅ | ✅* | Depends |
| Documents | Manage | `documents.manage` | ✅ | ✅* | Depends |
| Reminders | Manage | `reminders.manage` | ✅ | ✅* | Depends |
| Sync | Manage | `sync.manage` | ✅ | ✅* | Depends |
| Team | View | `team.view` | ✅ | ✅* | Depends |
| Users | Invite | `users.invite` | ✅ | ✅* | Depends |
| Users | Manage | `users.manage` | ✅ | ✅* | Depends |
| Roles | Manage | `roles.manage` | ✅ | ✅* | Depends |
| Billing | Manage | `billing.manage` | ✅ | ❌ | Depends |
| Settings | Manage | `settings.manage` | ✅ | ✅* | Depends |
| Account | Delete | `account.delete` | ✅ | ❌ | Depends |
| Fixed Assets | View | `fixedassets.view` | ✅ | ✅* | Depends |
| Fixed Assets | Manage | `fixedassets.manage` | ✅ | ✅* | Depends |
| Payroll | View | `payroll.view` | ✅ | ✅* | Depends |
| Payroll | Manage | `payroll.manage` | ✅ | ✅* | Depends |
| FX | View | `fx.view` | ✅ | ✅* | Depends |
| FX | Manage | `fx.manage` | ✅ | ✅* | Depends |
| ECL | View | `ecl.view` | ✅ | ✅* | Depends |
| ECL | Manage | `ecl.manage` | ✅ | ✅* | Depends |
| Manufacturing | View | `manufacturing.view` | ✅ | ✅* | Depends |
| Manufacturing | Manage | `manufacturing.manage` | ✅ | ✅* | Depends |

## 3. Permission Enforcement in Code

### Backend Guard Pattern

```python
# apps/rhinopeak/permissions.py

def require_permission(user, permission):
    if user.role.name == "Owner":
        return True
    if user.role.name == "Admin":
        if permission in ("billing.manage", "account.delete"):
            raise PermissionDenied("Admin cannot perform this action")
        return True
    if permission not in user.role.permissions:
        raise PermissionDenied(
            f"Role '{user.role.name}' lacks permission: {permission}"
        )
    return True
```

### DRF View Usage

```python
from rest_framework.permissions import BasePermission
from apps.rhinokhata.permissions import require_permission

class HasPermission(BasePermission):
    def __init__(self, permission):
        self.permission = permission

    def has_permission(self, request, view):
        return require_permission(request.user, self.permission)

class InventoryViewSet(viewsets.ModelViewSet):
    permission_classes = [HasPermission("inventory.view")]
    ...
```

## 4. Permission Testing Scenarios

Below are 20+ test scenarios that verify correct permission enforcement across the system.

### Setup: Owner

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 1 | Owner creates a custom role with only `inventory.view` | `POST /api/roles` with `permissions: ["inventory.view"]` | 201 — role created |
| 2 | Owner deletes the tenant account | `DELETE /api/account` | 204 — account deleted |
| 3 | Owner accesses billing settings | `GET /api/billing` | 200 — full access |
| 4 | Owner invites a new user | `POST /api/users/invite` | 201 — user invited |

### Setup: Admin

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 5 | Admin accesses dashboard | `GET /api/dashboard` | 200 |
| 6 | Admin tries to delete tenant account | `DELETE /api/account` | 403 |
| 7 | Admin tries to manage billing | `POST /api/billing/upgrade` | 403 |
| 8 | Admin manages users | `POST /api/users/invite` | 201 |
| 9 | Admin views payroll | `GET /api/payroll` | 200 |

### Setup: Custom Role (permissions = `["inventory.view"]`)

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 10 | User views inventory list | `GET /api/inventory` | 200 |
| 11 | User tries to create inventory item | `POST /api/inventory` | 403 |
| 12 | User tries to update inventory item | `PATCH /api/inventory/1` | 403 |
| 13 | User tries to delete inventory item | `DELETE /api/inventory/1` | 403 |
| 14 | User views parties | `GET /api/parties` | 403 |
| 15 | User views sales | `GET /api/sales` | 403 |

### Setup: Custom Role (permissions = `["sales.create"]`)

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 16 | User creates a sale | `POST /api/sales` | 201 |
| 17 | User tries to delete a sale | `DELETE /api/sales/1` | 403 |
| 18 | User views sales list | `GET /api/sales` | 403 |

### Setup: Custom Role (permissions = `["parties.view", "parties.create", "parties.update", "parties.manage"]`)

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 19 | User views parties | `GET /api/parties` | 200 |
| 20 | User creates a party | `POST /api/parties` | 201 |
| 21 | User updates a party | `PUT /api/parties/1` | 200 |
| 22 | User deletes a party (via manage) | `DELETE /api/parties/1` | 204 |
| 23 | User tries to view inventory | `GET /api/inventory` | 403 |

### Setup: Custom Role (permissions = `["reports.view"]`)

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 24 | User views reports page | `GET /api/reports` | 200 |
| 25 | User tries to generate a report | `POST /api/reports/generate` | 403 |
| 26 | User tries to view analytics | `GET /api/analytics` | 403 |

### Setup: Custom Role (permissions = `["users.invite"]`)

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 27 | User invites a new team member | `POST /api/users/invite` | 201 |
| 28 | User tries to remove a team member | `DELETE /api/users/1` | 403 |

### Edge Cases

| # | Scenario | Action | Expected |
|---|----------|--------|----------|
| 29 | Empty permissions array — user tries any action | `GET /api/dashboard` | 403 |
| 30 | Unauthenticated request to any endpoint | `GET /api/parties` | 401 |
| 31 | Expired JWT token | `GET /api/inventory` | 401 |
| 32 | User with role that has `parties.manage` but not `parties.delete` tries to delete | `DELETE /api/parties/1` | 403 (manage ≠ delete) |

## 5. How to Test Permissions via the API

### Step 1 — Create a Custom Role

```bash
curl -X POST https://api.rhinokhata.com/api/roles \
  -H "Authorization: Bearer {owner_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Inventory Viewer",
    "permissions": ["inventory.view"]
  }'
```

Expected: `201 Created` — role is created with an array of permission strings.

### Step 2 — Invite a User to That Role

```bash
curl -X POST https://api.rhinokhata.com/api/users/invite \
  -H "Authorization: Bearer {owner_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "viewer@example.com",
    "role": "Inventory Viewer"
  }'
```

Expected: `201 Created` — invite email is sent. User registers and is assigned the "Inventory Viewer" role.

### Step 3 — Login as the New User

```bash
curl -X POST https://api.rhinokhata.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "viewer@example.com",
    "password": "temporary_password"
  }'
```

Expected: `200 OK` — response includes an access token and refresh token.

### Step 4 — Attempt Permitted Operation

```bash
curl -X GET https://api.rhinokhata.com/api/inventory \
  -H "Authorization: Bearer {viewer_token}"
```

Expected: `200 OK` — inventory list is returned.

### Step 5 — Attempt Denied Operation

```bash
curl -X POST https://api.rhinokhata.com/api/inventory \
  -H "Authorization: Bearer {viewer_token}" \
  -H "Content-Type: application/json" \
  -d '{"name": "New Item", "quantity": 10}'
```

Expected: `403 Forbidden` — response body includes error detail:
```json
{
  "detail": "Role 'Inventory Viewer' lacks permission: inventory.manage"
}
```

### Step 6 — Verify Admin Restrictions

Login as an Admin user:

```bash
curl -X DELETE https://api.rhinokhata.com/api/account \
  -H "Authorization: Bearer {admin_token}"
```

Expected: `403 Forbidden` — Admin cannot delete the account.

```bash
curl -X GET https://api.rhinokhata.com/api/billing \
  -H "Authorization: Bearer {admin_token}"
```

Expected: `403 Forbidden` — Admin cannot access billing.

## 6. Automation with Test Script

```python
import requests

BASE = "https://api.rhinokhata.com"

def test_permission_matrix():
    owner_token = login("owner@demo.com", "owner_pass")
    viewer_token = None

    # Create role
    r = requests.post(f"{BASE}/api/roles", headers={
        "Authorization": f"Bearer {owner_token}"
    }, json={
        "name": "Inventory Only",
        "permissions": ["inventory.view"]
    })
    assert r.status_code == 201
    role_id = r.json()["_id"]

    # Invite user
    r = requests.post(f"{BASE}/api/users/invite", headers={
        "Authorization": f"Bearer {owner_token}"
    }, json={
        "email": "inv-only@test.com",
        "role": "Inventory Only"
    })
    assert r.status_code == 201

    # Login as invited user
    r = requests.post(f"{BASE}/api/auth/login", json={
        "email": "inv-only@test.com",
        "password": "temp123"
    })
    assert r.status_code == 200
    viewer_token = r.json()["access"]

    # Permitted
    assert requests.get(f"{BASE}/api/inventory",
        headers={"Authorization": f"Bearer {viewer_token}"}).status_code == 200

    # Denied
    assert requests.post(f"{BASE}/api/inventory",
        headers={"Authorization": f"Bearer {viewer_token}"},
        json={"name": "X", "quantity": 1}).status_code == 403

    assert requests.get(f"{BASE}/api/parties",
        headers={"Authorization": f"Bearer {viewer_token}"}).status_code == 403

    print("All permission tests passed.")
```

## 7. Troubleshooting

| Symptom | Likely Cause | Fix |
|---------|-------------|-----|
| 401 on all endpoints | Missing/invalid JWT | Re-login; check `Authorization: Bearer` header |
| 403 for Owner | `require_permission` not checking role name | Ensure `user.role.name == "Owner"` is checked first |
| Admin can delete account | `account.delete` not in deny list | Add `"account.delete"` to the Admin deny tuple |
| Custom role sees 403 with correct permission | Permission string mismatch (e.g. `inventory.View` vs `inventory.view`) | Verify case sensitivity — all permissions are lowercase |
| Empty role can still access dashboard | Missing `dashboard.view` guard on dashboard endpoint | Add `require_permission(user, "dashboard.view")` to dashboard view |

---

*Document version: 1.0 | Last updated: June 2026*
