"""Inventory Management Plugin — RhinoKhata."""

PLUGIN_ID = "inventory"
PLUGIN_VERSION = "1.0.0"

from apps.rhinokhata.plugin_manager.sdk import PluginBase


class Plugin(PluginBase):
    """Inventory plugin lifecycle hooks."""

    plugin_id = PLUGIN_ID
    version = PLUGIN_VERSION

    def on_install(self):
        """Create default data for new installations."""
        self._create_default_categories()

    def on_enable(self):
        """Register event handlers and start low stock monitoring."""
        from .signals import register_handlers
        register_handlers()

        from .tasks import start_low_stock_monitor
        start_low_stock_monitor()

    def on_disable(self):
        """Stop low stock monitoring."""
        from .tasks import stop_low_stock_monitor
        stop_low_stock_monitor()

    def on_upgrade(self, from_version: str):
        """Handle version upgrades."""
        if from_version < "1.1.0":
            self._migrate_to_v1_1()

    def on_uninstall(self):
        """Cleanup on uninstall."""
        from .tasks import stop_low_stock_monitor
        stop_low_stock_monitor()

    def _create_default_categories(self):
        """Seed default product categories."""
        from .models import ProductCategory

        defaults = [
            "Raw Materials", "Finished Goods", "Work in Progress",
            "Packing Materials", "Consumables", "Spare Parts",
            "Services", "Digital Products",
        ]
        for name in defaults:
            ProductCategory.create(name=name, is_active=True)

    def _migrate_to_v1_1(self):
        """Migrate data schema for v1.1."""
        print("  [Inventory] Running v1.1 migration...")
