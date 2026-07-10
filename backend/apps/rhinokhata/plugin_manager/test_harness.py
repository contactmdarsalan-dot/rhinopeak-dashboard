"""
Plugin Integration Test Harness.

Provides a mock platform context for testing plugins in isolation.
"""

import json
import tempfile
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

from .exceptions import PluginError
from .manager import CORE_PLUGINS, PluginManager
from .manifest import MANIFEST_FILENAME, validate_manifest
from .models import PluginInfo, PluginStatus
from .registry import registry
from .sdk import InMemoryStorageBackend, set_storage_backend, reset_storage_backend
from .storage import store as plugin_store
from .event_bus import reset_event_bus
from .cron import reset_scheduler
from .webhooks import reset_webhook_engine
from .audit import audit_bridge


class PluginTestHarness:
    """
    Test harness for plugin integration testing.

    Provides:
    - A temporary filesystem with plugin directories
    - A PluginManager instance pre-configured for testing
    - Helpers to create test plugins, inspect state, and assert behavior
    """

    def __init__(self):
        self._tmpdir = tempfile.TemporaryDirectory(prefix="rhino_plugin_test_")
        self.root = Path(self._tmpdir.name)

        # Create standard plugin directories
        self.plugins_dir = self.root / "plugins"
        self.marketplace_dir = self.root / "marketplace"
        self.custom_dir = self.root / "custom"
        for d in [self.plugins_dir, self.marketplace_dir, self.custom_dir]:
            d.mkdir(parents=True, exist_ok=True)

        self.manager = PluginManager(search_paths=[
            self.plugins_dir, self.marketplace_dir, self.custom_dir,
        ])

        self._plugin_dirs: dict[str, Path] = {}

    # ── Lifecycle ─────────────────────────────────────────────

    def setUp(self):
        """Reset registry, store, SDK storage, event bus, cron, webhooks, audit, and create fresh temp directory."""
        self._reset_registry()
        plugin_store.reset()
        reset_storage_backend()
        reset_event_bus()
        reset_scheduler()
        reset_webhook_engine()
        audit_bridge.disable()  # No audit service in tests
        self._storage = InMemoryStorageBackend()
        set_storage_backend(self._storage)
        self._plugin_dirs.clear()

    def tearDown(self):
        """Clean up temp directory."""
        try:
            self._tmpdir.cleanup()
        except Exception:
            pass

    @staticmethod
    def _reset_registry():
        registry._plugins.clear()
        registry._routes.clear()
        registry._permissions.clear()
        registry._menu.clear()
        registry._widgets.clear()
        registry._reports.clear()
        registry._ai_skills.clear()
        registry._event_subscribers.clear()

    # ── Plugin Creation ───────────────────────────────────────

    def create_plugin(
        self,
        plugin_id: str,
        version: str = "1.0.0",
        title: str = "",
        author: str = "Test Author",
        category: str = "utility",
        license_type: str = "free",
        dependencies: list[str] = None,
        permissions: list[str] = None,
        menu: list[dict] = None,
        widgets: list[dict] = None,
        reports: list[dict] = None,
        events: dict = None,
        ai_skills: list[dict] = None,
        settings: list[dict] = None,
        cron: list[dict] = None,
        min_core_version: str = None,
        max_core_version: str = None,
        with_module: bool = True,
        target_dir: str = "plugins",
    ) -> Path:
        """
        Create a plugin directory with manifest and optional __init__.py.

        Returns the path to the plugin directory.
        """
        base = {
            "plugins": self.plugins_dir,
            "marketplace": self.marketplace_dir,
            "custom": self.custom_dir,
        }[target_dir]

        plugin_dir = base / plugin_id
        plugin_dir.mkdir(parents=True, exist_ok=True)

        manifest = {
            "name": plugin_id,
            "version": version,
            "title": title or plugin_id.replace("_", " ").title(),
            "description": f"{title or plugin_id} plugin for testing",
            "author": author,
            "category": category,
            "license": license_type,
            "dependencies": dependencies or [],
            "optionalDependencies": [],
            "conflicts": [],
            "permissions": permissions or [],
            "menu": menu or [],
            "dashboardWidgets": widgets or [],
            "reports": reports or [],
            "events": events or {"publishes": [], "subscribes": []},
            "ai": ai_skills or [],
            "settings": settings or [],
            "cron": cron or [],
            "assets": {},
        }

        if min_core_version:
            manifest["minCoreVersion"] = min_core_version
        if max_core_version:
            manifest["maxCoreVersion"] = max_core_version

        (plugin_dir / MANIFEST_FILENAME).write_text(json.dumps(manifest, indent=2))

        if with_module:
            safe_id = plugin_id.replace(".", "_")
        (plugin_dir / "__init__.py").write_text(
            f'"""\n{safe_id} - Test Plugin\n"""\n'
            f'from apps.rhinokhata.plugin_manager.sdk import PluginBase\n\n\n'
            f'class Plugin(PluginBase):\n'
            f'    plugin_id = "{plugin_id}"\n'
            f'    version = "{version}"\n\n'
            f'    lifecycle_calls = []\n\n'
            f'    def on_install(self):\n'
            f'        self.lifecycle_calls.append("on_install")\n\n'
            f'    def on_enable(self):\n'
            f'        self.lifecycle_calls.append("on_enable")\n\n'
            f'    def on_disable(self):\n'
            f'        self.lifecycle_calls.append("on_disable")\n\n'
            f'    def on_upgrade(self, from_version):\n'
            f'        self.lifecycle_calls.append(("on_upgrade", from_version))\n\n'
            f'    def on_uninstall(self):\n'
            f'        self.lifecycle_calls.append("on_uninstall")\n',
            encoding="utf-8",
        )

        self._plugin_dirs[plugin_id] = plugin_dir
        return plugin_dir

    def create_core_plugin(self, plugin_id: str) -> Path:
        """Create a core plugin (will be in CORE_PLUGINS set)."""
        if plugin_id not in CORE_PLUGINS:
            raise ValueError(f"'{plugin_id}' is not a valid core plugin ID. "
                             f"Valid: {sorted(CORE_PLUGINS)}")
        return self.create_plugin(
            plugin_id=plugin_id,
            title=plugin_id.split(".")[-1].title(),
            author="RhinoKhata",
            category="platform",
            license_type="core",
        )

    # ── Discovery & Installation ──────────────────────────────

    def discover(self) -> dict[str, PluginInfo]:
        """Run plugin discovery."""
        return self.manager.discover()

    def install(self, plugin_id: str) -> PluginInfo:
        """Install a discovered plugin."""
        return self.manager.install(plugin_id)

    def enable(self, plugin_id: str) -> PluginInfo:
        """Enable a plugin."""
        return self.manager.enable(plugin_id)

    def disable(self, plugin_id: str) -> PluginInfo:
        """Disable a plugin."""
        return self.manager.disable(plugin_id)

    def uninstall(self, plugin_id: str) -> None:
        """Uninstall a plugin."""
        return self.manager.uninstall(plugin_id)

    # ── Inspection ────────────────────────────────────────────

    def get_plugin(self, plugin_id: str) -> PluginInfo:
        """Get plugin info from registry."""
        return registry.get(plugin_id)

    def list_plugins(self) -> list[PluginInfo]:
        """List all registered plugins."""
        return registry.list_all()

    def get_plugins_by_status(self, status: PluginStatus) -> list[PluginInfo]:
        """List plugins by status."""
        return registry.get_by_status(status)

    def get_routes(self) -> list[dict]:
        """Get all registered routes."""
        return registry.get_routes()

    def get_permissions(self) -> set[str]:
        """Get all registered permissions."""
        return registry.get_all_permissions()

    def get_menu(self) -> list[dict]:
        """Get registered menu items."""
        return registry.get_menu()

    def get_widgets(self) -> list[dict]:
        """Get registered dashboard widgets."""
        return registry.get_widgets()

    def get_reports(self) -> list[dict]:
        """Get registered reports."""
        return registry.get_reports()

    def get_ai_skills(self) -> list[dict]:
        """Get registered AI skills."""
        return registry.get_ai_skills()

    def get_subscribers(self, event_type: str) -> list[dict]:
        """Get event subscribers."""
        return registry.get_subscribers(event_type)

    # ── Assertions ────────────────────────────────────────────

    def assert_plugin_status(self, plugin_id: str, expected: PluginStatus):
        """Assert a plugin has a specific status."""
        plugin = self.get_plugin(plugin_id)
        assert plugin.status == expected, (
            f"Plugin '{plugin_id}' expected status {expected.value}, "
            f"got {plugin.status.value}"
        )

    def assert_plugin_registered(self, plugin_id: str):
        """Assert a plugin is registered."""
        try:
            self.get_plugin(plugin_id)
        except PluginError:
            assert False, f"Plugin '{plugin_id}' is not registered"

    def assert_plugin_not_registered(self, plugin_id: str):
        """Assert a plugin is NOT registered."""
        try:
            self.get_plugin(plugin_id)
            assert False, f"Plugin '{plugin_id}' should not be registered"
        except PluginError:
            pass

    def assert_permission_registered(self, permission: str):
        """Assert a permission is registered."""
        assert registry.has_permission(permission), (
            f"Permission '{permission}' is not registered"
        )

    def assert_permission_not_registered(self, permission: str):
        """Assert a permission is NOT registered."""
        assert not registry.has_permission(permission), (
            f"Permission '{permission}' should not be registered"
        )

    def assert_route_registered(self, method: str, path: str):
        """Assert a route is registered."""
        routes = registry.find_routes(method, path)
        assert routes, f"Route {method} {path} is not registered"

    def assert_menu_item_exists(self, menu_id: str):
        """Assert a menu item is registered."""
        items = [m for m in registry.get_menu() if m["id"] == menu_id]
        assert items, f"Menu item '{menu_id}' not found"

    def assert_event_subscriber(self, event_type: str, plugin_id: str):
        """Assert a plugin is subscribed to an event type."""
        subscribers = registry.get_subscribers(event_type)
        matched = [s for s in subscribers if s.get("plugin_id") == plugin_id]
        assert matched, (
            f"Plugin '{plugin_id}' is not subscribed to '{event_type}'"
        )

    def assert_has_error(self, plugin_id: str):
        """Assert a plugin is in error state."""
        plugin = self.get_plugin(plugin_id)
        assert plugin.status == PluginStatus.ERROR, (
            f"Plugin '{plugin_id}' expected ERROR status, got {plugin.status.value}"
        )
        assert plugin.error, f"Plugin '{plugin_id}' has no error message"

    # ── Dependency Setup ──────────────────────────────────────

    def create_plugin_with_deps(
        self,
        plugin_id: str,
        dependency_ids: list[str],
        **kwargs,
    ) -> Path:
        """Create a plugin that depends on other plugins."""
        # Create dependencies first if they don't exist
        for dep_id in dependency_ids:
            if dep_id not in self._plugin_dirs:
                self.create_plugin(plugin_id=dep_id)

        return self.create_plugin(
            plugin_id=plugin_id,
            dependencies=dependency_ids,
            **kwargs,
        )

    def install_with_deps(self, plugin_id: str) -> list[PluginInfo]:
        """
        Install a plugin and all its dependencies.

        Returns list of installed plugins in dependency order.
        """
        self.discover()
        installed = []

        def _install_with_deps(pid, chain):
            if pid in chain:
                return
            plugin = self.get_plugin(pid)
            for dep in plugin.dependencies:
                _install_with_deps(dep, chain + [pid])
            if plugin.status == PluginStatus.DISCOVERED:
                self.install(pid)
                installed.append(self.get_plugin(pid))

        _install_with_deps(plugin_id, [])
        return installed


    # ── Model Persistence Helpers ─────────────────────────────

    def persist_model(self, model_class: type, **data) -> object:
        """Create and save a model instance, returning it."""
        instance = model_class(**data)
        instance.save()
        return instance

    def find_model(self, model_class: type, id: str) -> object:
        """Find a model instance by _id."""
        return model_class.find_by_id(id)

    def assert_model_exists(self, model_class: type, id: str):
        """Assert a model instance exists by _id."""
        instance = model_class.find_by_id(id)
        assert instance is not None, f"{model_class.__name__} with _id '{id}' not found"

    def assert_model_not_exists(self, model_class: type, id: str):
        """Assert a model instance does NOT exist by _id."""
        instance = model_class.find_by_id(id)
        assert instance is None, f"{model_class.__name__} with _id '{id}' should not exist"

    def assert_model_count(self, model_class: type, expected: int, **filters):
        """Assert the count of model instances matching filters."""
        actual = model_class.count(**filters)
        assert actual == expected, (
            f"Expected {expected} {model_class.__name__} instances, got {actual}"
        )

    def get_storage_backend(self):
        """Get the current in-memory storage backend."""
        return self._storage


# Module-level convenience instance
harness = PluginTestHarness()
