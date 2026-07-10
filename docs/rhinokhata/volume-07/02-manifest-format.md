# Chapter 2: Manifest Format (plugin.json)

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH02 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Full Schema

```json
{
  "$schema": "https://rhinokhata.com/schemas/plugin.json",
  
  "name": "string (required) — Plugin identifier, lowercase, no spaces, e.g. 'inventory'",
  "version": "string (required) — SemVer e.g. '1.0.0'",
  "title": "string — Display name, e.g. 'Inventory Management' (defaults to name)",
  "description": "string — Short description (max 200 chars)",
  "author": "string (required) — Developer or organization name",
  "authorEmail": "string — Contact email",
  "authorWebsite": "string — Author's website",
  "category": "string (required) — One of: platform | sales | operations | finance | manufacturing | quality | people | compliance | ai | utility | industry",
  "icon": "string — Lucide icon name, e.g. 'package', 'shopping-cart'",
  
  "minCoreVersion": "string — Minimum platform version required, e.g. '1.0.0'",
  "maxCoreVersion": "string — Maximum platform version compatible, e.g. '2.0.0'",
  
  "license": "string (required) — One of: core | free | premium | enterprise | partner",
  "price": "number — Monthly price in NPR for premium plugins (0 = free)",
  
  "dependencies": ["string — Required plugin IDs"],
  "optionalDependencies": ["string — Optional plugin IDs (enhanced features if present)"],
  "conflicts": ["string — Plugin IDs that cannot be installed alongside"],
  
  "permissions": [
    "string — Permission codes, e.g. 'inventory.product.view'"
  ],
  
  "menu": [
    {
      "id": "string (required) — Unique menu identifier",
      "title": "string (required) — Display text",
      "icon": "string — Lucide icon name",
      "path": "string (required) — Frontend route path",
      "parent": "string — Parent menu ID for nested menus",
      "permission": "string — Permission required to see this menu item",
      "order": "number — Display order (default 99)",
      "badge": "string — Optional badge text (e.g. 'New', count)"
    }
  ],
  
  "dashboardWidgets": [
    {
      "id": "string (required) — Widget identifier",
      "title": "string (required) — Widget display title",
      "description": "string — Widget description",
      "size": "string — 'small' | 'medium' | 'large' (default 'medium')",
      "type": "string — 'kpi' | 'chart' | 'table' | 'list'",
      "permission": "string — Permission required to view",
      "refreshInterval": "number — Auto-refresh in seconds (0 = no refresh)",
      "defaultOrder": "number — Default position on dashboard"
    }
  ],
  
  "reports": [
    {
      "id": "string (required) — Report identifier",
      "title": "string (required) — Report display name",
      "description": "string — Report description",
      "type": "string — 'financial' | 'operational' | 'custom'",
      "formats": ["string — 'pdf' | 'csv' | 'xlsx' | 'html'"],
      "permission": "string — Permission required to generate"
    }
  ],
  
  "events": {
    "publishes": [
      "string — Event types this plugin publishes, e.g. 'inventory.stock.updated'"
    ],
    "subscribes": [
      "string — Event types this plugin subscribes to"
    ]
  },
  
  "ai": [
    {
      "skill": "string (required) — Natural language trigger, e.g. 'Show low stock items'",
      "description": "string — What this skill does",
      "permission": "string — Permission required to use",
      "parameters": [
        {
          "name": "string — Parameter name",
          "type": "string — 'text' | 'number' | 'date' | 'entity'",
          "required": "boolean",
          "description": "string"
        }
      ]
    }
  ],
  
  "webhooks": [
    {
      "event": "string — Event type to expose as webhook",
      "description": "string"
    }
  ],
  
  "settings": [
    {
      "id": "string (required) — Setting key",
      "title": "string (required) — Display label",
      "type": "string — 'text' | 'number' | 'boolean' | 'select' | 'image'",
      "default": "any — Default value",
      "options": ["array — For 'select' type"],
      "permission": "string — Permission to edit",
      "category": "string — Settings group/category"
    }
  ],
  
  "cron": [
    {
      "id": "string (required) — Task identifier",
      "schedule": "string — Crontab expression, e.g. '0 6 * * *'",
      "description": "string — What the task does",
      "permission": "string — Permission requirement"
    }
  ],
  
  "assets": {
    "css": ["string — CSS file paths relative to plugin root"],
    "js": ["string — JS file paths relative to plugin root"],
    "images": ["string — Image paths"]
  }
}
```

---

## 2. Manifest Validation

Every manifest is validated against a JSON Schema on discovery:

```python
MANIFEST_SCHEMA = {
    "type": "object",
    "required": ["name", "version", "author", "category", "license"],
    "properties": {
        "name": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9_]*$",
            "maxLength": 50
        },
        "version": {
            "type": "string",
            "pattern": "^\\d+\\.\\d+\\.\\d+$"
        },
        "dependencies": {
            "type": "array",
            "items": {"type": "string"}
        },
        "permissions": {
            "type": "array",
            "items": {
                "type": "string",
                "pattern": "^[a-z_]+\\.[a-z_]+(\\.[a-z_]+)*$"
            }
        }
    }
}
```

### Validation Errors

| Error | Message |
|---|---|
| Missing required field | `"plugin.json: missing required field 'name'"` |
| Invalid name format | `"plugin.json: 'name' must be lowercase alphanumeric + underscores"` |
| Invalid version | `"plugin.json: 'version' must be semver format (x.y.z)"` |
| Duplicate permission | `"plugin.json: duplicate permission 'inventory.product.view'"` |
| Invalid icon | `"plugin.json: 'icon' must be a valid Lucide icon name"` |
| Circular dependency | `"Circular dependency detected: inventory → purchasing → inventory"` |

---

## 3. Manifest Examples

### Minimal Plugin
```json
{
  "name": "hello_world",
  "version": "1.0.0",
  "author": "RhinoPeak Labs",
  "category": "utility",
  "license": "free",
  "permissions": ["hello_world.view"],
  "menu": [
    {
      "id": "hello_world",
      "title": "Hello World",
      "icon": "globe",
      "path": "/hello-world",
      "permission": "hello_world.view"
    }
  ]
}
```

### Full Plugin (Inventory)
```json
{
  "name": "inventory",
  "version": "1.0.0",
  "title": "Inventory Management",
  "description": "Complete product catalog, stock management, and batch tracking",
  "author": "RhinoPeak Labs",
  "authorEmail": "dev@rhinopeak.com",
  "category": "operations",
  "icon": "package",
  "minCoreVersion": "1.0.0",
  "maxCoreVersion": "2.0.0",
  "license": "free",
  "price": 0,
  "dependencies": ["core.users", "core.reports"],
  "optionalDependencies": ["purchasing", "sales"],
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
  ],
  "menu": [
    {"id": "inventory", "title": "Inventory", "icon": "package", "path": "/inventory", "order": 30},
    {"id": "inventory.products", "title": "Products", "path": "/inventory/products", "parent": "inventory", "permission": "inventory.product.view", "order": 1},
    {"id": "inventory.stock", "title": "Stock Movements", "path": "/inventory/stock", "parent": "inventory", "permission": "inventory.stock.view", "order": 2},
    {"id": "inventory.batches", "title": "Batches & Expiry", "path": "/inventory/batches", "parent": "inventory", "permission": "inventory.batch.view", "order": 3},
    {"id": "inventory.reports", "title": "Reports", "path": "/inventory/reports", "parent": "inventory", "permission": "inventory.report.view", "order": 4}
  ],
  "dashboardWidgets": [
    {"id": "low-stock", "title": "Low Stock Alerts", "size": "medium", "type": "list", "permission": "inventory.stock.view"},
    {"id": "stock-value", "title": "Total Stock Value", "size": "small", "type": "kpi", "permission": "inventory.stock.view"}
  ],
  "reports": [
    {"id": "stock-valuation", "title": "Stock Valuation", "type": "financial", "formats": ["pdf", "csv", "xlsx"]},
    {"id": "movement-summary", "title": "Movement Summary", "type": "operational", "formats": ["pdf", "csv"]}
  ],
  "events": {
    "publishes": ["inventory.stock.updated", "inventory.product.created", "inventory.low_stock"],
    "subscribes": ["purchasing.grn.confirmed", "sales.invoice.confirmed", "manufacturing.wo.completed"]
  },
  "ai": [
    {"skill": "Show low stock items", "description": "Lists products below minimum stock", "permission": "inventory.stock.view"},
    {"skill": "Find product {product_name}", "description": "Search for a product by name", "permission": "inventory.product.view", "parameters": [{"name": "product_name", "type": "text", "required": true}]},
    {"skill": "What's the stock value?", "description": "Total inventory valuation", "permission": "inventory.stock.view"}
  ],
  "settings": [
    {"id": "low_stock_threshold", "title": "Low Stock Alert Threshold", "type": "number", "default": 10, "permission": "inventory.stock.adjust", "category": "alerts"},
    {"id": "default_warehouse", "title": "Default Warehouse", "type": "select", "options": [], "permission": "inventory.stock.adjust", "category": "defaults"}
  ],
  "cron": [
    {"id": "check-low-stock", "schedule": "0 8 * * *", "description": "Daily low stock check and notification", "permission": "inventory.stock.view"},
    {"id": "purge-old-movements", "schedule": "0 3 1 * *", "description": "Archive movements older than 12 months"}
  ]
}
```

---

*End of Chapter 2 — Manifest Format*
