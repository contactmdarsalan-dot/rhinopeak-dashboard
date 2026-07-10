"""
Plugin Manager — orchestrates the full plugin lifecycle.

Responsibilities:
- Discover plugins from filesystem
- Install, enable, disable, upgrade, uninstall
- Resolve dependencies (topological sort)
- Run migrations
- Register plugin resources with the registry
"""
import importlib
import json
import shutil
import sys
from pathlib import Path
from typing import Optional

from .exceptions import (
    PluginCircularDependencyError,
    PluginDependencyError,
    PluginInstallError,
    PluginNotFoundError,
)
from .manifest import find_manifests, load_manifest
from .models import PluginInfo, PluginManifest, PluginStatus
from .registry import registry
from .storage import store as plugin_store
from .audit import audit_bridge
from .webhooks import get_webhook_engine

# Default search paths for plugins
DEFAULT_PLUGIN_PATHS = [
    Path("plugins"),
    Path("marketplace"),
    Path("custom"),
]

# Core plugins that ship with the platform and cannot be uninstalled
CORE_PLUGINS = {
    "core.auth", "core.users", "core.settings",
    "core.reports", "core.dashboard", "core.notifications",
    "core.audit", "core.workflow",
}


class PluginManager:
    """Main plugin lifecycle orchestrator."""

    def __init__(self, search_paths: list[Path] = None):
        self.search_paths = search_paths or DEFAULT_PLUGIN_PATHS
        self.core_version = "1.0.0"  # Should come from platform version

    # ── Discovery ───────────────────────────────────────────

    def discover(self) -> dict[str, PluginInfo]:
        """Scan plugin directories and register all found plugins."""
        found = find_manifests(self.search_paths)
        plugins = {}

        for plugin_path, manifest in found:
            # Restore persistent status from store if available
            saved_status = plugin_store.get_status(manifest.name)
            status = saved_status or PluginStatus.DISCOVERED

            plugin = PluginInfo(
                id=manifest.name,
                name=manifest.title or manifest.name,
                version=manifest.version,
                manifest=manifest,
                path=str(plugin_path),
                status=status,
                dependencies=manifest.dependencies,
            )
            plugins[plugin.id] = plugin
            registry.register(plugin)

        self._build_dependency_graph()
        return plugins

    def _build_dependency_graph(self) -> None:
        """Build the dependency graph and detect cycles."""
        all_plugins = registry.list_all()
        graph = {p.id: set(p.dependencies) for p in all_plugins}

        # Detect circular dependencies using DFS
        visited = set()
        in_stack = set()

        def dfs(plugin_id, path):
            if plugin_id in in_stack:
                cycle = " → ".join(path + [plugin_id])
                raise PluginCircularDependencyError(
                    f"Circular dependency detected: {cycle}", plugin_id
                )
            if plugin_id in visited:
                return
            visited.add(plugin_id)
            in_stack.add(plugin_id)
            for dep in graph.get(plugin_id, set()):
                if dep in graph:
                    dfs(dep, path + [plugin_id])
            in_stack.remove(plugin_id)

        for pid in graph:
            if pid not in visited:
                dfs(pid, [])

        # Set dependents (reverse of dependencies)
        for plugin in all_plugins:
            for dep_id in plugin.dependencies:
                dep = registry._plugins.get(dep_id)
                if dep:
                    dep.dependents.append(plugin.id)

    # ── Installation ────────────────────────────────────────

    def install(self, plugin_id: str, source_path: Optional[Path] = None) -> PluginInfo:
        """Install a plugin from marketplace or local path."""
        plugin = registry.get(plugin_id)

        if plugin.status != PluginStatus.DISCOVERED:
            raise PluginInstallError(
                f"Cannot install plugin '{plugin_id}' in status '{plugin.status.value}'",
                plugin_id,
            )

        plugin.status = PluginStatus.INSTALLING

        try:
            # Check core version compatibility
            self._check_core_compatibility(plugin)

            # Resolve and validate dependencies
            self._validate_dependencies(plugin)

            # Import plugin module
            self._import_plugin_module(plugin)

            # Register plugin resources
            self._register_plugin_resources(plugin)

            # Run install lifecycle hook
            if hasattr(plugin.module, "on_install"):
                plugin.module.on_install()

            plugin.status = PluginStatus.ENABLED
            plugin.installed_at = __import__("datetime").datetime.now()
            plugin.enabled_at = plugin.installed_at
            plugin_store.set_status(plugin_id, PluginStatus.ENABLED, plugin.manifest.version)
            audit_bridge.log_lifecycle("install", plugin_id, plugin.manifest.version)

            # Register plugin webhooks
            try:
                get_webhook_engine().discover_plugin_webhooks()
            except Exception:
                pass

        except Exception as e:
            plugin.status = PluginStatus.ERROR
            plugin.error = str(e)
            plugin_store.set_error(plugin_id, str(e))
            raise PluginInstallError(f"Installation failed: {e}", plugin_id) from e

        return plugin

    def _check_core_compatibility(self, plugin: PluginInfo) -> None:
        """Verify plugin is compatible with current core version."""
        manifest = plugin.manifest
        if manifest.minCoreVersion:
            if not self._version_gte(self.core_version, manifest.minCoreVersion):
                from .exceptions import CoreVersionError
                raise CoreVersionError(
                    f"Plugin '{plugin.id}' requires core >= {manifest.minCoreVersion}, "
                    f"current core is {self.core_version}",
                    plugin.id,
                )
        if manifest.maxCoreVersion:
            if not self._version_lte(self.core_version, manifest.maxCoreVersion):
                from .exceptions import CoreVersionError
                raise CoreVersionError(
                    f"Plugin '{plugin.id}' requires core <= {manifest.maxCoreVersion}, "
                    f"current core is {self.core_version}",
                    plugin.id,
                )

    def _validate_dependencies(self, plugin: PluginInfo) -> None:
        """Ensure all required dependencies are installed and enabled."""
        for dep in plugin.dependencies:
            try:
                dep_plugin = registry.get(dep)
            except PluginNotFoundError:
                raise PluginDependencyError(
                    f"Missing dependency '{dep}' required by '{plugin.id}'",
                    plugin.id,
                )

            if dep_plugin.status not in (PluginStatus.ENABLED, PluginStatus.INSTALLED):
                # Auto-install dependency
                self.install(dep)

            if dep_plugin.status == PluginStatus.ERROR:
                raise PluginDependencyError(
                    f"Dependency '{dep}' is in error state for plugin '{plugin.id}'",
                    plugin.id,
                )

    def _import_plugin_module(self, plugin: PluginInfo) -> None:
        """Import the plugin's Python module."""
        plugin_path = Path(plugin.path)
        init_file = plugin_path / "__init__.py"

        if not init_file.exists():
            plugin.module = None
            return

        # Add plugin directory to sys.path so internal imports resolve
        if str(plugin_path.parent) not in sys.path:
            sys.path.insert(0, str(plugin_path.parent))

        # Use a safe module name (dots -> underscores) and load from file
        safe_name = plugin.id.replace(".", "_")

        try:
            spec = importlib.util.spec_from_file_location(safe_name, str(init_file))
            if spec is None or spec.loader is None:
                raise PluginInstallError(
                    f"Could not create module spec for '{plugin.id}'",
                    plugin.id,
                )
            module = importlib.util.module_from_spec(spec)
            sys.modules[safe_name] = module
            spec.loader.exec_module(module)
            plugin.module = module
        except Exception as e:
            if not isinstance(e, PluginInstallError):
                raise PluginInstallError(
                    f"Failed to import plugin module '{plugin.id}': {e}",
                    plugin.id,
                ) from e
            raise

    def _register_plugin_resources(self, plugin: PluginInfo) -> None:
        """Register all resources declared in the plugin manifest."""
        manifest = plugin.manifest
        pid = plugin.id

        # Register permissions
        if manifest.permissions:
            registry.register_permissions(pid, manifest.permissions)

        # Register menu items
        for item in manifest.menu:
            item["plugin_id"] = pid
            registry.register_menu(item)

        # Register dashboard widgets
        for widget in manifest.dashboardWidgets:
            widget["plugin_id"] = pid
            registry.register_widget(widget)

        # Register reports
        for report in manifest.reports:
            report["plugin_id"] = pid
            registry.register_report(report)

        # Register AI skills
        for skill in manifest.ai:
            skill["plugin_id"] = pid
            registry.register_ai_skill(skill)

    # ── Lifecycle Operations ────────────────────────────────

    def enable(self, plugin_id: str) -> PluginInfo:
        """Enable a plugin."""
        plugin = registry.get(plugin_id)
        if plugin.status != PluginStatus.INSTALLED and plugin.status != PluginStatus.DISABLED:
            raise PluginInstallError(
                f"Cannot enable plugin '{plugin_id}' in status '{plugin.status.value}'",
                plugin_id,
            )

        plugin.status = PluginStatus.ENABLING

        try:
            self._check_core_compatibility(plugin)
            self._validate_dependencies(plugin)
            self._register_plugin_resources(plugin)

            if hasattr(plugin.module, "on_enable"):
                plugin.module.on_enable()

            plugin.status = PluginStatus.ENABLED
            plugin.enabled_at = __import__("datetime").datetime.now()
            plugin.error = None
            plugin_store.set_status(plugin_id, PluginStatus.ENABLED)
            audit_bridge.log_lifecycle("enable", plugin_id, plugin.manifest.version)

        except Exception as e:
            plugin.status = PluginStatus.ERROR
            plugin.error = str(e)
            plugin_store.set_error(plugin_id, str(e))
            raise

        return plugin

    def disable(self, plugin_id: str) -> PluginInfo:
        """Disable a plugin (hides it, preserves data)."""
        plugin = registry.get(plugin_id)

        if plugin.id in CORE_PLUGINS:
            raise PluginInstallError(f"Cannot disable core plugin '{plugin_id}'", plugin_id)

        if plugin.status != PluginStatus.ENABLED:
            raise PluginInstallError(
                f"Cannot disable plugin '{plugin_id}' in status '{plugin.status.value}'",
                plugin_id,
            )

        if plugin.dependents:
            deps = ", ".join(plugin.dependents)
            raise PluginInstallError(
                f"Cannot disable '{plugin_id}'. Dependent plugins: {deps}", plugin_id
            )

        plugin.status = PluginStatus.DISABLING

        try:
            if hasattr(plugin.module, "on_disable"):
                plugin.module.on_disable()

            plugin.status = PluginStatus.DISABLED
            plugin_store.set_status(plugin_id, PluginStatus.DISABLED)
            audit_bridge.log_lifecycle("disable", plugin_id)

        except Exception as e:
            plugin.status = PluginStatus.ERROR
            plugin.error = str(e)
            plugin_store.set_error(plugin_id, str(e))
            raise

        return plugin

    def uninstall(self, plugin_id: str) -> None:
        """Uninstall a plugin (removes data)."""
        plugin = registry.get(plugin_id)

        if plugin.id in CORE_PLUGINS:
            raise PluginInstallError(f"Cannot uninstall core plugin '{plugin_id}'", plugin_id)

        if plugin.dependents:
            deps = ", ".join(plugin.dependents)
            raise PluginInstallError(
                f"Cannot uninstall '{plugin_id}'. Dependent plugins: {deps}", plugin_id
            )

        plugin.status = PluginStatus.UNINSTALLING

        try:
            if hasattr(plugin.module, "on_uninstall"):
                plugin.module.on_uninstall()

            # Remove from registry and persistent store
            registry.remove(plugin_id)
            plugin_store.remove(plugin_id)

        except Exception as e:
            plugin.status = PluginStatus.ERROR
            plugin.error = str(e)
            plugin_store.set_error(plugin_id, str(e))
            raise

    # ── Marketplace ─────────────────────────────────────────

    def search_marketplace(self, query: str) -> list[dict]:
        """Search the Rhino Marketplace for available plugins."""
        # TODO: Implement marketplace API call
        return []

    def download_from_marketplace(self, plugin_id: str, version: str) -> Path:
        """Download a plugin package from the marketplace."""
        # TODO: Implement marketplace download
        raise NotImplementedError("Marketplace integration pending")

    # ── Utilities ───────────────────────────────────────────

    @staticmethod
    def _version_gte(v1: str, v2: str) -> bool:
        """Check if v1 >= v2 using semver comparison."""
        parts1 = [int(x) for x in v1.split(".")]
        parts2 = [int(x) for x in v2.split(".")]
        return parts1 >= parts2

    @staticmethod
    def _version_lte(v1: str, v2: str) -> bool:
        """Check if v1 <= v2 using semver comparison."""
        parts1 = [int(x) for x in v1.split(".")]
        parts2 = [int(x) for x in v2.split(".")]
        return parts1 <= parts2


# Global singleton manager
manager = PluginManager()
