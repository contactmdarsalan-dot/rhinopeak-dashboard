# Chapter 4: Plugin Architecture

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V3-CH04 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 4.1 Plugin Philosophy

RhinoKhata is not a fixed ERP. It is an **ERP Platform** where every business module is a **self-contained plugin** that can be installed, enabled, disabled, upgraded, and uninstalled without modifying the core.

```
                     RhinoKhata Platform
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
 Authentication      Plugin Manager      AI Platform
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
                Installed Business Plugins
                           │
 ┌────────────────────────────────────────────────────────────┐
 │ CRM │ Sales │ Purchase │ Inventory │ Accounting │    HR    │
 │ POS │ Payroll │ Mfg │ Projects │ Helpdesk │ Academy       │
 │ Hotel │ Restaurant │ Pharmacy │ Construction │ ...         │
 └────────────────────────────────────────────────────────────┘
```

### What the Core Provides

| Core Service | Responsibility |
|---|---|
| Plugin Manager | Discovery, lifecycle, dependency resolution |
| Authentication | User identity, OAuth, sessions |
| RBAC | Roles, permissions, feature-level access |
| Multi-Tenancy | Workspace isolation, plan limits |
| Workflow Engine | Configurable approval chains |
| Notification Service | In-app, email, push, SMS |
| Audit Logs | Immutable mutation records |
| API Gateway | Routing, rate limiting, CORS |
| AI Gateway | LLM proxy, skill registration |
| Settings | Workspace configuration |
| Theme Engine | Light/dark, custom branding |
| Dashboard Framework | Widget registry, KPI cards |
| Report Engine | PDF/CSV/Excel generation |
| File Manager | Upload, storage, thumbnails |
| Scheduler | Cron jobs, recurring tasks |
| Licensing | Plugin license validation |
| Billing | Subscription, invoicing |
| Localization | i18n, BS calendar, Nepal tax |

### What Plugins Provide

Each plugin provides its own:
- **Models** — MongoDB collections or polymorphic records
- **API Routes** — REST endpoints registered with the API Gateway
- **UI Pages** — Next.js components registered in the UI registry
- **Permissions** — Feature-level access controls
- **Reports** — Report templates and data sources
- **Dashboard Widgets** — KPI cards and charts
- **Menu Items** — Sidebar and navigation entries
- **AI Skills** — Natural language capabilities
- **Notification Events** — Event types and templates
- **Workflows** — Approval steps and triggers
- **Webhooks** — External event subscriptions
- **Migrations** — Database schema changes
- **Tests** — Unit and integration tests

---

## 4.2 Plugin Structure

Every plugin is a standard Django app with a `plugin.json` manifest:

```
plugins/
└── inventory/
    ├── plugin.json          # Manifest
    ├── models.py            # MongoDB/document models
    ├── api.py               # API route handlers
    ├── permissions.py       # Permission definitions
    ├── reports.py           # Report templates
    ├── dashboard.py         # Dashboard widgets
    ├── signals.py           # Event handlers
    ├── tasks.py             # Celery tasks
    ├── migrations/          # Data migrations
    ├── templates/           # Jinja2 templates (PDFs)
    ├── tests/               # Test suite
    ├── README.md            # Documentation
    └── static/              # Static assets
```

### plugin.json Manifest

```json
{
  "name": "inventory",
  "version": "1.0.0",
  "author": "RhinoPeak Labs",
  "category": "operations",
  "icon": "package",
  "description": "Product catalog, stock management, batch tracking",
  "dependencies": ["core.users", "core.reports"],
  "optionalDependencies": ["purchasing", "sales"],
  "minCoreVersion": "1.0.0",
  "maxCoreVersion": "2.0.0",
  "license": "core",
  "permissions": [
    "inventory.product.view",
    "inventory.product.create",
    "inventory.product.edit",
    "inventory.product.delete",
    "inventory.stock.view",
    "inventory.stock.adjust",
    "inventory.stock.transfer",
    "inventory.report.view"
  ],
  "menu": [
    {
      "id": "inventory",
      "title": "Inventory",
      "icon": "package",
      "path": "/inventory",
      "parent": null,
      "permission": "inventory.product.view",
      "order": 30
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
  ],
  "dashboardWidgets": [
    {
      "id": "low-stock-alerts",
      "title": "Low Stock Alerts",
      "size": "medium",
      "permission": "inventory.stock.view"
    },
    {
      "id": "stock-value",
      "title": "Stock Valuation",
      "size": "small",
      "permission": "inventory.stock.view"
    }
  ],
  "reports": [
    {
      "id": "stock-valuation",
      "title": "Stock Valuation Report",
      "type": "financial"
    },
    {
      "id": "movement-summary",
      "title": "Movement Summary",
      "type": "operational"
    }
  ],
  "events": {
    "publishes": [
      "inventory.stock.updated",
      "inventory.product.created",
      "inventory.low_stock"
    ],
    "subscribes": [
      "purchasing.grn.confirmed",
      "sales.invoice.confirmed"
    ]
  },
  "ai": [
    {
      "skill": "Show low stock items",
      "description": "List products below minimum stock level",
      "permission": "inventory.stock.view"
    },
    {
      "skill": "Predict stock requirement for {product}",
      "description": "AI-based stock demand prediction",
      "permission": "inventory.stock.view"
    }
  ]
}
```

---

## 4.3 Plugin Lifecycle

```
Install → Load Manifest → Check Dependencies → Run Migrations
    → Register APIs → Register Permissions → Register Menu
    → Register Widgets → Register Reports → Register AI Skills
    → Enable Plugin
                │
         ┌──────┴──────┐
         │             │
     Disable        Upgrade
         │             │
     (hides)      Run Migrations
         │         Re-register
      Enable          │
         │         Rollback
     Uninstall     (revert)
         │
     Drop Data
     Cleanup
```

### Lifecycle Hooks

Each plugin can implement these hooks in `plugin.py`:

```python
class InventoryPlugin(PluginBase):
    plugin_id = "inventory"
    version = "1.0.0"

    def on_install(self):
        """Called after manifest validated and deps checked."""
        self.create_default_categories()
        self.create_demo_products()

    def on_enable(self):
        """Called when plugin is enabled."""
        self.start_low_stock_monitor()

    def on_disable(self):
        """Called when plugin is disabled. Data preserved."""
        self.stop_low_stock_monitor()

    def on_upgrade(self, from_version):
        """Called on version upgrade."""
        if from_version < "1.1.0":
            self.migrate_to_v1_1()

    def on_uninstall(self):
        """Called on uninstall. Clean up external resources."""
        self.remove_scheduled_tasks()
```

---

## 4.4 Plugin Discovery & Registration

### Discovery

On platform startup, the Plugin Manager scans:

```
PLUGIN_PATHS = [
    "plugins/",                    # Built-in + installed plugins
    "marketplace/",                # Downloaded from marketplace
    "custom/",                     # Customer-specific plugins
]
```

Each directory is scanned for `plugin.json` files. Manifest is validated against the schema.

### Registration Flow

```python
class PluginManager:
    def __init__(self):
        self.registry = {}  # plugin_id → PluginInfo
    
    def discover_plugins(self):
        for path in PLUGIN_PATHS:
            for manifest_file in glob(f"{path}/*/plugin.json"):
                plugin = self.load_plugin(manifest_file)
                self.registry[plugin.id] = plugin
    
    def install_plugin(self, plugin_id):
        plugin = self.download_from_marketplace(plugin_id)
        self.check_dependencies(plugin)
        self.run_migrations(plugin)
        self.register_apis(plugin)
        self.register_permissions(plugin)
        self.register_menu(plugin)
        self.register_widgets(plugin)
        self.register_reports(plugin)
        self.register_ai_skills(plugin)
        plugin.on_install()
        plugin.status = "enabled"
        
    def disable_plugin(self, plugin_id):
        plugin = self.registry[plugin_id]
        plugin.on_disable()
        self.unregister_menu(plugin)
        self.unregister_widgets(plugin)
        plugin.status = "disabled"
        
    def uninstall_plugin(self, plugin_id):
        plugin = self.registry[plugin_id]
        self.check_no_dependents(plugin)
        plugin.on_uninstall()
        self.drop_collections(plugin)
        self.remove_from_disk(plugin)
        del self.registry[plugin_id]
```

---

## 4.5 Plugin Types

| Type | Description | Examples |
|---|---|---|
| **Core Plugin** | Ships with platform, cannot be uninstalled | Users, Settings, Reports, Dashboard |
| **Free Plugin** | Available to all workspaces for free | CRM, Sales, Inventory |
| **Premium Plugin** | Requires paid subscription | Manufacturing, QMS, Payroll |
| **Enterprise Plugin** | Enterprise-tier only | Advanced MRP, IoT |
| **Partner Plugin** | Built by third-party developers | Industry-specific solutions |
| **Custom Plugin** | Built for a specific workspace | Internal tools |

---

## 4.6 Plugin Dependency Resolution

Plugins declare dependencies. The Plugin Manager resolves a DAG and prevents:

- **Circular dependencies:** A → B → A (blocked)
- **Missing dependencies:** Plugin requires X but X is not installed
- **Version conflicts:** Plugin requires X ≥ 2.0 but installed version is 1.5
- **Breaking changes:** Plugins using deprecated APIs (deprecation warnings)

```python
def resolve_dependencies(plugin, all_plugins):
    """Topological sort of plugin dependency graph."""
    graph = {}
    for p in all_plugins:
        graph[p.id] = p.dependencies
    return topological_sort(graph)
```

---

## 4.7 Data Isolation Per Plugin

| Scope | Storage | Isolation |
|---|---|---|
| **Plugin-specific collections** | MongoDB (dedicated) | `{pluginId}_{collection}` naming |
| **Polymorphic records** | `records` collection with `kind: "{pluginId}_{entity}"` | workspaceId + kind prefix |
| **Plugin settings** | `plugin_settings` collection | workspaceId + pluginId |
| **Plugin files** | S3 `plugins/{pluginId}/` prefix | Workspace isolation |

---

## 4.8 Current Plugin Catalog

The following 35 business modules will be refactored as plugins:

| Plugin | Category | Status | Type |
|---|---|---|---|
| **Core Auth** | Platform | ✅ Built | Core |
| **Core Users** | Platform | ✅ Built | Core |
| **Core Settings** | Platform | ✅ Built | Core |
| **Core Reports** | Platform | ✅ Built | Core |
| **Core Dashboard** | Platform | ✅ Built | Core |
| **CRM** | Sales | ✅ Built | Free |
| **Sales** | Sales | ✅ Built | Free |
| **POS** | Sales | ✅ Built | Premium |
| **eCommerce** | Sales | ⚠️ MVP | Premium |
| **Purchasing** | Operations | ✅ Built | Free |
| **Inventory** | Operations | ✅ Built | Free |
| **WMS** | Operations | ✅ Built | Premium |
| **Barcode** | Operations | ✅ Built | Free |
| **Manufacturing** | Manufacturing | ✅ Built | Premium |
| **MRP** | Manufacturing | ⚠️ Planned | Premium |
| **QMS** | Quality | ✅ Built | Premium |
| **Accounting** | Finance | ✅ Built | Free |
| **Banking** | Finance | ✅ Built | Premium |
| **Payroll** | Finance | ⚠️ Partial | Premium |
| **Fixed Assets** | Finance | ✅ Built | Premium |
| **Budgeting** | Finance | ✅ Built | Premium |
| **HR** | People | ✅ Built | Premium |
| **Leave** | People | ✅ Built | Premium |
| **Recruitment** | People | ⚠️ Partial | Premium |
| **Projects** | Operations | ⚠️ Basic | Premium |
| **Helpdesk** | Operations | ⚠️ Basic | Premium |
| **Approvals** | Platform | ✅ Built | Free |
| **Marketing** | Sales | ⚠️ Basic | Premium |
| **Reminders** | Platform | ✅ Built | Free |
| **Mobile Sync** | Platform | ✅ Built | Free |
| **API Keys** | Platform | ✅ Built | Free |
| **Nepal Compliance** | Compliance | ✅ Built | Free |
| **Audit** | Platform | ✅ Built | Core |
| **AI Assistant** | AI | ✅ Built | Premium |
| **Workflow Engine** | Platform | ⚠️ Planned | Core |

---

*End of Chapter 4 — Plugin Architecture*
