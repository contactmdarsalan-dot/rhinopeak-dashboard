# Chapter 7: UI Registration

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH07 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

Plugins register their UI components (menu items, pages, sidebar entries) declaratively in `plugin.json`. The platform discovers these registrations and dynamically renders the UI without core code changes.

---

## 2. Menu Registration

Menu items are declared in `plugin.json`:

```json
{
  "menu": [
    {
      "id": "inventory",
      "title": "Inventory",
      "icon": "package",
      "path": "/inventory",
      "parent": null,
      "permission": "inventory.product.view",
      "order": 30,
      "badge": "count"      
    },
    {
      "id": "inventory.products",
      "title": "Products",
      "path": "/inventory/products",
      "parent": "inventory",
      "permission": "inventory.product.view",
      "order": 1
    },
    {
      "id": "inventory.stock",
      "title": "Stock Movements",
      "path": "/inventory/stock",
      "parent": "inventory",
      "permission": "inventory.stock.view",
      "order": 2
    }
  ]
}
```

### Field Reference

| Field | Required | Description |
|---|---|---|
| `id` | Yes | Unique menu ID (`{plugin}.{section}`) |
| `title` | Yes | Display text |
| `icon` | No | Lucide icon name |
| `path` | Yes | Frontend route path |
| `parent` | No | Parent menu ID for nested menus |
| `permission` | No | Required permission to see this item |
| `order` | No | Display position (default 99) |
| `badge` | No | Badge text: `"count"` for dynamic count, or static text |

### Menu Hierarchy Rules

- Items without `parent` appear as top-level sidebar items
- Items with `parent` appear as sub-items under the parent
- Maximum nesting depth: 3 levels
- Items are sorted by `order` (ascending) within each level

---

## 3. Page Registration

Plugin pages are automatically available at the path specified in the menu. The platform's Next.js app router dynamically renders page components based on plugin registration.

### Dynamic Page Resolution

When a user navigates to `/inventory/products`, the platform:

1. Looks up the route in the menu registry
2. Finds which plugin registered it (`inventory`)
3. Loads the plugin's page component from `plugins/inventory/pages/products.tsx`
4. Renders the component with workspace context

### Page Component Convention

```
plugins/inventory/
└── pages/
    ├── index.tsx              # /inventory (plugin home)
    ├── products.tsx           # /inventory/products
    ├── products/[id].tsx      # /inventory/products/{id}
    ├── stock.tsx              # /inventory/stock
    └── reports.tsx            # /inventory/reports
```

### Page Component Template

```tsx
// plugins/inventory/pages/products.tsx
import { usePlugin, useWorkspace } from '@rhinokhata/sdk';

export default function ProductsPage() {
  const { workspaceId } = useWorkspace();
  const { data, loading } = usePlugin('/inventory/products');
  
  if (loading) return <Loading />;
  
  return (
    <PluginPage title="Products" plugin="inventory">
      <ProductTable products={data} />
    </PluginPage>
  );
}
```

---

## 4. Sidebar Icon Registration

Icons use the Lucide icon library. The icon field is the kebab-case name:

```
package       → <Package />
shopping-cart → <ShoppingCart />
users         → <Users />
building      → <Building2 />
dollar-sign   → <DollarSign />
file-text     → <FileText />
settings      → <Settings />
bar-chart     → <BarChart3 />
```

Custom SVGs can be provided via the plugin's `static/` directory.

---

## 5. Navigation Guards

Plugins can register navigation guards to prevent users from accessing pages without the correct permissions:

```json
{
  "menu": [
    {
      "id": "inventory.admin",
      "title": "Inventory Admin",
      "path": "/inventory/admin",
      "permission": "inventory.admin"
    }
  ]
}
```

If a user lacks `inventory.admin`:
- The menu item is hidden
- Direct navigation to `/inventory/admin` redirects to a "permission denied" page
- API calls to admin endpoints return 403

---

## 6. Quick Actions

Plugins can register actions in the global "Quick Add" menu (`Cmd+K`):

```json
{
  "quickActions": [
    {
      "id": "inventory.add-product",
      "title": "Add Product",
      "icon": "package-plus",
      "path": "/inventory/products/new",
      "permission": "inventory.product.create",
      "hotkey": "p"
    },
    {
      "id": "inventory.adjust-stock",
      "title": "Adjust Stock",
      "icon": "plus-minus",
      "path": "/inventory/stock/adjust",
      "permission": "inventory.stock.adjust"
    }
  ]
}
```

---

*End of Chapter 7 — UI Registration*
