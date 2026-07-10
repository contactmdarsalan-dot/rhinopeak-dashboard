# Chapter 3: Plugin Structure

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH03 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Directory Layout

Every RhinoKhata plugin follows a standardized directory structure. The platform discovers and loads plugins based on this convention.

```
plugins/
└── {plugin_id}/
    ├── plugin.json                 # Required — Manifest
    ├── __init__.py                 # Required — Plugin class
    ├── api.py                      # Optional — REST API routes
    ├── models.py                   # Optional — Data models
    ├── signals.py                  # Optional — Event handlers
    ├── tasks.py                    # Optional — Celery tasks
    ├── permissions.py              # Optional — Permission definitions
    ├── reports.py                  # Optional — Report templates
    ├── dashboard.py                # Optional — Dashboard widgets
    ├── migrations/                 # Optional — Database migrations
    │   ├── 001_initial.py
    │   └── 002_add_batch_field.py
    ├── tests/
    │   ├── __init__.py
    │   ├── test_api.py
    │   ├── test_models.py
    │   └── test_handlers.py
    ├── templates/                  # Optional — Jinja2 templates
    │   └── reports/
    │       └── stock_report.html
    ├── static/                     # Optional — Static assets
    │   ├── css/
    │   ├── js/
    │   └── images/
    ├── ai/                         # Optional — AI skill definitions
    │   └── skills.py
    ├── locale/                     # Optional — i18n translations
    │   ├── en/LC_MESSAGES/plugin.po
    │   └── ne/LC_MESSAGES/plugin.po
    └── README.md                   # Recommended — Plugin documentation
```

### Required Files

Only two files are strictly required:

| File | Purpose |
|---|---|
| `plugin.json` | Manifest — declares identity, dependencies, permissions, and resources |
| `__init__.py` | Contains the `Plugin` class that extends `PluginBase` |

### Optional Files

Every other file is optional. The platform checks for them at install time and registers their contents if found.

---

## 2. The `__init__.py` Entry Point

Every plugin must expose a `Plugin` class that extends `PluginBase`:

```python
# plugins/inventory/__init__.py
from rhinokhata.plugin_manager.sdk import PluginBase

class Plugin(PluginBase):
    plugin_id = "inventory"
    version = "1.0.0"

    def on_install(self):
        """Called after plugin metadata is registered."""
        self._seed_default_categories()

    def on_enable(self):
        """Called when plugin is activated."""
        self._start_background_tasks()

    def on_disable(self):
        """Called when plugin is deactivated."""
        self._stop_background_tasks()

    def on_upgrade(self, from_version: str):
        """Called during version upgrade."""
        if from_version < "1.1.0":
            self._migrate_v1_1()

    def on_uninstall(self):
        """Called before removal."""
        self._cleanup_external_resources()
```

### Alternative: Plugin as a standalone Django app

For complex plugins, you can define a full Django app with models, views, and URLs:

```python
# plugin.json
{
  "name": "inventory",
  "django_app": true  // ← Load as a full Django app
}
```

When `django_app` is `true`, the platform:
1. Adds the plugin to `INSTALLED_APPS`
2. Runs `manage.py migrate` for the plugin's `models.py`
3. Includes the plugin's `urls.py` in the root URL configuration
4. Loads the plugin's `admin.py` for Django Admin integration

---

## 3. Plugin Module Loading Order

When a plugin is loaded, the platform imports modules in this order:

```
1. __init__.py    → Extract Plugin class, run on_load
2. permissions.py → Register permission definitions (if exists)
3. models.py      → Register model schemas (if exists)
4. signals.py     → Register event handlers (if exists)
5. api.py         → Register API routes (if exists)
6. tasks.py       → Register Celery tasks (if exists)
7. reports.py     → Register report templates (if exists)
8. dashboard.py   → Register dashboard widgets (if exists)
9. ai/skills.py   → Register AI skills (if exists)
```

Each step is isolated. If a module fails to load, the error is logged and the remaining steps continue, but the plugin is marked with a partial-load warning.

---

## 4. File Naming Conventions

| Pattern | Rule | Example |
|---|---|---|
| Plugin ID | Lowercase, dots for namespacing | `inventory`, `core.users`, `partner.pos` |
| Python files | snake_case | `api.py`, `permissions.py` |
| Collections | `{plugin_id}_{entity}` | `inventory_products`, `inventory_movements` |
| Permission codes | `{plugin_id}.{entity}.{action}` | `inventory.product.view` |
| Menu IDs | `{plugin_id}.{section}` | `inventory.products` |
| Event types | `{plugin_id}.{entity}.{action}` | `inventory.stock.updated` |
| AI skills | Natural language | `"Show low stock items"` |
| Dashboard widgets | `{plugin_id}-{widget}` | `inventory-low-stock` |

---

## 5. Plugin Size Guidelines

| Metric | Small Plugin | Medium Plugin | Large Plugin |
|---|---|---|---|
| **Files** | 3–5 | 8–15 | 20–50 |
| **API routes** | 1–5 | 6–20 | 20–100 |
| **Models** | 0–2 | 3–8 | 8–25 |
| **Permissions** | 1–5 | 5–15 | 15–40 |
| **Examples** | Hello World, Weather | CRM, Invoice | Manufacturing, Accounting |

---

*End of Chapter 3 — Plugin Structure*
