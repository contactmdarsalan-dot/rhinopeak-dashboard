# Chapter 6: Permission Registration

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH06 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Permission Model

RhinoKhata uses a flat permission model where each permission is a string code in the format `{plugin}.{entity}.{action}`. Permissions are declared in the plugin manifest and checked before every protected operation.

### Permission Code Format

```
{plugin_id}.{entity}.{action}
```

| Part | Description | Examples |
|---|---|---|
| `plugin_id` | Plugin identifier | `inventory`, `sales`, `accounting` |
| `entity` | Resource or domain | `product`, `stock`, `invoice` |
| `action` | Operation | `view`, `create`, `edit`, `delete`, `approve`, `export` |

### Standard Actions

| Action | Meaning |
|---|---|
| `view` | Read/list access |
| `create` | Create new records |
| `edit` | Modify existing records |
| `delete` | Remove records |
| `approve` | Approve workflows |
| `export` | Export data |
| `import` | Import data |
| `adjust` | Special operations (e.g., stock adjustments) |
| `admin` | Full administrative access |

---

## 2. Declaring Permissions

Permissions are declared in the `permissions` array of `plugin.json`:

```json
{
  "name": "inventory",
  "permissions": [
    "inventory.product.view",
    "inventory.product.create",
    "inventory.product.edit",
    "inventory.product.delete",
    "inventory.stock.view",
    "inventory.stock.adjust",
    "inventory.stock.transfer",
    "inventory.batch.view",
    "inventory.report.view"
  ]
}
```

### Convention: Group Related Permissions

```json
{
  "permissions": [
    "sales.quotation.view", "sales.quotation.create", "sales.quotation.edit",
    "sales.order.view", "sales.order.create", "sales.order.edit",
    "sales.invoice.view", "sales.invoice.create", "sales.invoice.edit",
    "sales.payment.view", "sales.payment.create",
    "sales.report.view"
  ]
}
```

---

## 3. Checking Permissions

### In API Routes

```python
# Declarative (via decorator)
@api.get("/products", permission="inventory.product.view")
def list_products(request):
    pass

# Programmatic (within handler)
@api.post("/products/adjust")
def adjust_stock(request):
    if not has_permission(request.user.permissions, "inventory.stock.adjust"):
        return response.error("Permission denied", code="FORBIDDEN", status=403)
```

### In Frontend (UI)

```javascript
// Hide UI elements based on permissions
{hasPermission(user, 'inventory.product.create') && (
  <Button>Add Product</Button>
)}

// Disable actions
<Button
  disabled={!hasPermission(user, 'inventory.stock.adjust')}
  onClick={handleAdjust}
>
  Adjust Stock
</Button>
```

### Permission Helper

```javascript
// lib/permissions.js
export function hasPermission(userPermissions, required) {
  if (!required) return true;
  if (userPermissions.includes('*')) return true; // Super admin
  if (userPermissions.includes('admin')) return true; // Workspace admin
  return userPermissions.includes(required);
}
```

---

## 4. Role-Based Access Control

Permissions are assigned to roles. Workspaces can create custom roles with specific permission sets.

### Default Roles

| Role | Inherited Permissions |
|---|---|
| **Owner** | All permissions (full access) |
| **Admin** | All permissions except billing/plan changes |
| **Member** | No permissions (must be explicitly granted) |

### Creating Custom Roles

```json
{
  "name": "Inventory Manager",
  "permissions": [
    "inventory.product.view",
    "inventory.product.create",
    "inventory.product.edit",
    "inventory.stock.view",
    "inventory.stock.adjust",
    "inventory.stock.transfer",
    "inventory.report.view"
  ]
}
```

### Checking Role Assignments

```python
@api.get("/users/{user_id}/permissions")
def get_user_permissions(request, user_id):
    user = User.find_by_id(request.workspace_id, user_id)
    role = Role.find_by_id(request.workspace_id, user.role_id)
    return response.ok({
        "user_id": user_id,
        "role": role.name,
        "permissions": role.permissions,
    })
```

---

## 5. Permission Registration Flow

```
1. Plugin installed → manifest parsed
2. Permissions extracted from manifest.permissions
3. Permissions stored in permission_registry collection:
   {
     plugin_id: "inventory",
     code: "inventory.product.view",
     name: "View Products",
     category: "Inventory",
     created_at: ...
   }
4. Permissions available for role assignment in UI
5. Workspace admin assigns permissions to roles
6. Role assigned to users
7. Permission checked on every protected operation
```

### Permission Visibility in UI

When a plugin is installed, its permissions automatically appear in the Role Editor:

```
Role Editor: "Warehouse Manager"
─────────────────────────────────
Inventory ─┬─ ☑ View Products
            ├─ ☑ Create Products
            ├─ ☑ Edit Products
            ├─ ☐ Delete Products
            ├─ ☑ View Stock
            ├─ ☑ Adjust Stock
            ├─ ☐ Transfer Stock
            └─ ☐ View Reports
Sales ─────┬─ ☐ View Invoices
           └─ ☐ Create Invoices
```

---

## 6. Permission Categories in UI

Permissions are grouped by plugin for display in the Role Editor:

```json
{
  "name": "inventory",
  "title": "Inventory",
  "icon": "package",
  "permissions": [
    {"code": "inventory.product.view", "name": "View Products", "group": "Products"},
    {"code": "inventory.product.create", "name": "Create Products", "group": "Products"},
    {"code": "inventory.stock.view", "name": "View Stock Levels", "group": "Stock"},
    {"code": "inventory.stock.adjust", "name": "Adjust Stock", "group": "Stock"}
  ]
}
```

The platform groups permissions by the second segment (`product`, `stock`) for a clean UI:

```
Products
  ☑ View Products
  ☑ Create Products
Stock
  ☑ View Stock Levels
  ☐ Adjust Stock
```

---

## 7. Best Practices

| Do | Don't |
|---|---|
| Use `{plugin}.{entity}.{action}` format | Use ambiguous names like `admin`, `full_access` |
| Provide granular permissions (view/create/edit/delete) | Combine multiple concepts into one permission |
| Use `view` as read-only, `create`/`edit`/`delete` for mutations | Check permissions at the last responsible moment |
| Check permissions in API handlers and UI | Expose internal IDs in permission codes |
| Keep permission count reasonable (5–30 per plugin) | Create thousands of permissions per plugin |

---

*End of Chapter 6 — Permission Registration*
