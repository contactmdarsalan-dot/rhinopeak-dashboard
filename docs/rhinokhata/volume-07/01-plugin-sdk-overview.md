# Volume 7: Plugin SDK Specification

## Document Control

| Metadata | Value |
|---|---|
| **Volume ID** | RHD-V7 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |
| **Target Audience** | Plugin Developers, Platform Engineers |

---

## Chapter Index

| # | Chapter | Description |
|---|---|---|
| 1 | SDK Overview & Philosophy | This chapter — core concepts |
| 2 | Manifest Format (`plugin.json`) | Full manifest schema specification |
| 3 | Plugin Structure | Directory layout, conventions, naming |
| 4 | Plugin Lifecycle Hooks | `on_install`, `on_enable`, `on_disable`, `on_upgrade`, `on_uninstall` |
| 5 | API Registration | Registering REST endpoints with the API Gateway |
| 6 | Permission Registration | Declaring and checking feature-level permissions |
| 7 | UI Registration | Registering menu items, pages, components |
| 8 | Dashboard & Reports | Widget registration, report templates |
| 9 | Event System | Publishing and subscribing to domain events |
| 10 | AI Skill Registration | Exposing AI capabilities to the AI Gateway |
| 11 | Data & Models | Models, migrations, polymorphic records |
| 12 | Testing Plugins | Unit tests, integration tests, mock platform |
| 13 | Publishing to Marketplace | Packaging, versioning, distribution |

---

## 1. SDK Philosophy

The RhinoKhata Plugin SDK enables anyone to build business modules that integrate seamlessly with the platform. The SDK follows these principles:

### Principles

1. **Zero core modifications** — A plugin never needs to modify core code. Everything is done through registration APIs.
2. **Self-contained** — A plugin includes everything it needs: models, API, UI, tests, documentation.
3. **Isolated** — Plugins cannot access other plugins' data except through published APIs and events.
4. **Versioned** — Every plugin declares its version and core compatibility range.
5. **Testable** — Plugins include tests that run in an isolated test harness.

### What You Get

When you build a plugin, the platform automatically provides:

- **Multi-tenancy** — Data isolation per workspace
- **Authentication** — User identity and sessions
- **RBAC** — Permission checks on every operation
- **Audit logging** — Automatic mutation logging
- **Rate limiting** — Per-workspace API rate limits
- **File storage** — S3-compatible file uploads
- **Event bus** — Pub/sub for inter-plugin communication
- **AI Gateway** — Natural language query support
- **Localization** — i18n framework, BS calendar, Nepali dates

---

## 2. Quick Start

```bash
# Generate a new plugin
rhino-cli plugin create inventory \
  --author "Your Name" \
  --category operations \
  --dependencies "core.users,core.reports"

# Output:
# Created plugins/inventory/
# ├── plugin.json
# ├── models.py
# ├── api.py
# ├── permissions.py
# ├── tests/
# └── README.md

# Install the plugin
rhino-cli plugin install inventory

# Enable the plugin
rhino-cli plugin enable inventory
```

### Minimal Plugin

**plugin.json:**
```json
{
  "name": "hello_world",
  "version": "1.0.0",
  "author": "Developer",
  "category": "utility",
  "dependencies": ["core.users"],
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

**api.py:**
```python
from rhinokhata.sdk import api, response

@api.get("/hello")
def hello(request):
    name = request.user.full_name
    return response.ok({"message": f"Hello, {name}!"})
```

---

## 3. SDK Package Overview

```python
# Install the SDK
pip install rhinokhata-sdk

# Import from SDK
from rhinokhata.sdk import (
    # Core
    PluginBase,
    manifest,
    
    # API
    api,          # Route decorators
    response,     # Response helpers
    request,      # Request context
    
    # Models
    Model,
    Record,       # Polymorphic record helper
    Field,
    
    # Permissions
    permission,
    has_permission,
    
    # Events
    event,
    subscribe,
    
    # AI
    ai_skill,
    
    # Reports
    report,
    ReportTemplate,
    
    # Dashboard
    widget,
    WidgetDefinition,
    
    # Utilities
    get_workspace_id,
    get_current_user,
    validate_pan,
    validate_phone,
    format_npr,
    bs_date,
)
```

---

## 4. Plugin Discovery & Loading

The platform discovers plugins by scanning `plugins/`, `marketplace/`, and `custom/` directories for `plugin.json` manifests. Each plugin is loaded as a Python package:

```python
# The platform does:
plugin_module = importlib.import_module(f"plugins.{plugin_id}")
plugin_class = getattr(plugin_module, "Plugin")
plugin_instance = plugin_class()

# plugin.py inside the plugin:
from rhinokhata.sdk import PluginBase

class Plugin(PluginBase):
    plugin_id = "inventory"
    version = "1.0.0"
    
    def on_install(self):
        self.create_default_data()
```

---

## 5. SDK Reference (Common Patterns)

### API Routes

```python
# All standard HTTP methods
@api.get("/products")
@api.post("/products")
@api.put("/products/{id}")
@api.delete("/products/{id}")

# Route parameters
@api.get("/products/{product_id}/movements")

# Permission-protected routes
@api.get("/products", permission="inventory.product.view")

# Pagination
@api.get("/products")
def list_products(request):
    page = request.query.get("page", 1)
    limit = min(int(request.query.get("limit", 50)), 100)
    products = Product.find(workspace_id=request.workspace_id)
    return response.paginated(products, page, limit)
```

### Models

```python
from rhinokhata.sdk import Model, Field

class Product(Model):
    __collection__ = "inventory_products"
    
    name = Field(str, required=True)
    sku = Field(str, unique=True, index=True)
    barcode = Field(str, index=True, sparse=True)
    category = Field(str)
    selling_price = Field(float, default=0)
    purchase_price = Field(float, default=0)
    current_stock = Field(float, default=0)
    min_stock_level = Field(float, default=0)
    unit = Field(str, default="pcs")
    is_active = Field(bool, default=True)
    created_at = Field(datetime, auto_now=True)
    updated_at = Field(datetime, auto_now_add=True)
```

### Events

```python
# Publish event
event.publish("inventory.stock.updated", {
    "product_id": str(product.id),
    "new_stock": product.current_stock,
    "warehouse_id": warehouse_id,
})

# Subscribe to event
@subscribe("sales.invoice.confirmed")
def on_sale_confirmed(data):
    product_id = data["product_id"]
    quantity = data["quantity"]
    Product.deduct_stock(product_id, quantity)
```

---

*End of Chapter 1 — SDK Overview & Philosophy*
