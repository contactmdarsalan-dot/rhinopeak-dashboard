# Chapter 4: Plugin Lifecycle Hooks

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH04 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Hook Overview

Plugins can implement lifecycle hooks by overriding methods on the `PluginBase` class. These hooks are called automatically by the Plugin Manager at each stage of the plugin lifecycle.

```
                    ┌─────────────┐
                    │  DISCOVERED │
                    └──────┬──────┘
                           │ install()
                    ┌──────┴──────┐
                    │  on_install │  ← Hook
                    └──────┬──────┘
                           │
                    ┌──────┴──────┐
                    │   ENABLED   │
                    └──────┬──────┘
                           │ enable() / disable()
                    ┌──────┴──────┐
                    │ on_enable() │ on_disable()  ← Hooks
                    └──────┬──────┘
                           │
                    ┌──────┴──────┐
                    │  upgrade()  │
                    └──────┬──────┘
                           │ on_upgrade(from_version)  ← Hook
                    ┌──────┴──────┐
                    │ uninstall() │
                    └──────┬──────┘
                           │ on_uninstall()  ← Hook
                    ┌──────┴──────┐
                    │   REMOVED   │
                    └─────────────┘
```

---

## 2. `on_install()`

Called immediately after the plugin manifest is validated, dependencies are resolved, and all plugin resources are registered in the registry.

**Use Cases:**
- Seed default data (categories, templates, settings)
- Create initial configuration records
- Set up external resources (API keys, webhook subscriptions)
- Log installation telemetry

**Example:**
```python
def on_install(self):
    # Create default product categories
    categories = ["Raw Materials", "Finished Goods", "Packing Materials"]
    for name in categories:
        Category.create(name=name, workspace_id="__platform__")

    # Set default settings
    Setting.set("low_stock_threshold", 10, plugin=self.plugin_id)

    # Register webhook
    Webhook.register("inventory.low_stock", "https://hooks.example.com/alert")
```

**Error handling:** If `on_install` raises an exception, the installation is rolled back. The plugin is marked `ERROR` with the exception message. The rollback includes:
- Removing registered API routes
- Removing registered permissions
- Removing menu items
- Dropping created collections (if any)

---

## 3. `on_enable()`

Called when a plugin transitions from `INSTALLED` or `DISABLED` to `ENABLED`.

**Use Cases:**
- Start background monitoring tasks
- Register cron jobs
- Subscribe to events
- Warm up caches

**Example:**
```python
def on_enable(self):
    # Schedule daily low-stock check
    CronJob.register(
        id="check-low-stock",
        schedule="0 8 * * *",
        handler="inventory.tasks.check_low_stock",
    )

    # Subscribe to sales events
    Event.subscribe("sales.invoice.confirmed", self.on_sale_confirmed)
```

**Error handling:** If `on_enable` fails, the plugin is marked `ERROR`. The previous state is preserved. The administrator can retry the enable operation.

---

## 4. `on_disable()`

Called when a plugin transitions from `ENABLED` to `DISABLED`.

**Use Cases:**
- Stop background tasks
- Unregister cron jobs
- Unsubscribe from events
- Clear caches

**Example:**
```python
def on_disable(self):
    # Remove cron jobs
    CronJob.unregister("check-low-stock")

    # Unsubscribe from events
    Event.unsubscribe("sales.invoice.confirmed", self.on_sale_confirmed)
```

**Important:** `on_disable` should NOT delete data. Disabling a plugin hides it from the UI and stops background processing, but all data is preserved for when the plugin is re-enabled.

---

## 5. `on_upgrade(from_version: str)`

Called when a plugin is upgraded from a previous version to a newer version.

**Use Cases:**
- Run data migrations
- Transform existing data to new schema
- Update default settings
- Deprecate old features

**Example:**
```python
def on_upgrade(self, from_version: str):
    if from_version < "1.1.0":
        # Add barcode field to existing products
        for product in Product.find_all():
            if not product.barcode:
                product.barcode = generate_barcode()
                product.save()

    if from_version < "1.2.0":
        # Migrate from single warehouse to multi-warehouse
        self._migrate_to_multi_warehouse()
```

**Version format:** Versions are compared as semver (MAJOR.MINOR.PATCH). The `from_version` parameter is the version before the upgrade.

**Chained upgrades:** If a plugin jumps multiple versions (e.g., 1.0.0 → 1.3.0), all intermediate migrations are run in sequence:
```
1.0.0 → 1.1.0 migration
1.1.0 → 1.2.0 migration
1.2.0 → 1.3.0 migration
```

---

## 6. `on_uninstall()`

Called immediately before a plugin is permanently removed.

**Use Cases:**
- Clean up external resources (API keys, webhooks)
- Send goodbye notifications
- Archive audit data
- Remove background tasks

**Example:**
```python
def on_uninstall(self):
    # Remove all scheduled tasks
    for cron in CronJob.list(plugin=self.plugin_id):
        CronJob.unregister(cron.id)

    # Clean up external webhook subscriptions
    Webhook.unregister_all(plugin=self.plugin_id)

    # Archive audit data
    AuditLog.archive(plugin=self.plugin_id)
```

**Important:** Database collections owned by this plugin are dropped automatically by the Plugin Manager after `on_uninstall` returns. The hook should NOT attempt to drop collections manually.

**Permanent action:** Unlike `on_disable`, `on_uninstall` is permanent. Data cannot be recovered after uninstall unless a backup is restored.

---

## 7. Hook Execution Context

Each hook receives context about the current execution:

```python
class PluginBase:
    plugin_id: str          # "inventory"
    version: str            # "1.0.0"

    # Available during all hooks:
    self.logger             # Plugin-scoped logger
    self.cache              # Plugin-scoped cache client

    # Available during on_upgrade:
    self.previous_version   # Version before upgrade (string)
    self.migration_plan     # List of migration versions to run
```

### Plugin Logger

```python
def on_install(self):
    self.logger.info("Creating default categories...")
    self.logger.warning("No default warehouse configured")
    self.logger.error("Failed to create barcode template")
```

The plugin logger automatically adds `[plugin:inventory]` prefix to all log messages for easy filtering.

---

## 8. Hook Error Reference

| Hook | Error Behavior | Rollback? |
|---|---|---|
| `on_install` | Plugin marked ERROR, resources rolled back | ✅ Yes |
| `on_enable` | Plugin marked ERROR, stays DISABLED | ❌ No |
| `on_disable` | Plugin marked ERROR, stays ENABLED | ❌ No |
| `on_upgrade` | Plugin marked ERROR, stays on previous version | ✅ Yes |
| `on_uninstall` | Plugin marked ERROR, stays INSTALLED | ❌ No |

---

*End of Chapter 4 — Plugin Lifecycle Hooks*
