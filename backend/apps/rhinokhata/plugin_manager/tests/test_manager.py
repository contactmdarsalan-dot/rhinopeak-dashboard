"""Tests for the Plugin Manager lifecycle."""
import json
import tempfile
from pathlib import Path
from ..manager import PluginManager, CORE_PLUGINS
from ..models import PluginStatus
from ..exceptions import (
    PluginCircularDependencyError,
    PluginDependencyError,
    PluginInstallError,
)
from ..registry import registry
from ..storage import store as plugin_store


class TestPluginManager:
    """Tests for the PluginManager class."""

    def setup_method(self):
        # Clear registry and store between tests
        for p in list(registry.list_all()):
            registry.remove(p.id)
        plugin_store.reset()

    def _create_test_plugin(self, base_path: Path, name: str, **kwargs):
        """Create a test plugin directory with manifest."""
        pdir = base_path / name
        pdir.mkdir(exist_ok=True)
        manifest = {
            "name": name,
            "version": kwargs.get("version", "1.0.0"),
            "author": "Test",
            "category": kwargs.get("category", "utility"),
            "license": "free",
            "dependencies": kwargs.get("dependencies", []),
            "permissions": kwargs.get("permissions", []),
            "minCoreVersion": kwargs.get("min_core", None),
            "maxCoreVersion": kwargs.get("max_core", None),
        }
        (pdir / "plugin.json").write_text(json.dumps(manifest))

        # Create minimal __init__.py
        init_py = pdir / "__init__.py"
        if not init_py.exists():
            init_py.write_text("")
        return pdir

    def test_discover_empty(self):
        """No plugins found in empty directory."""
        with tempfile.TemporaryDirectory() as tmpdir:
            mgr = PluginManager([Path(tmpdir)])
            plugins = mgr.discover()
            assert len(plugins) == 0

    def test_discover_single_plugin(self):
        """Single plugin discovered."""
        with tempfile.TemporaryDirectory() as tmpdir:
            self._create_test_plugin(Path(tmpdir), "test_plugin")
            mgr = PluginManager([Path(tmpdir)])
            plugins = mgr.discover()
            assert len(plugins) == 1
            assert "test_plugin" in plugins

    def test_discover_multiple_plugins(self):
        """Multiple plugins discovered."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            for name in ["plugin_a", "plugin_b", "plugin_c"]:
                self._create_test_plugin(base, name)
            mgr = PluginManager([base])
            plugins = mgr.discover()
            assert len(plugins) == 3

    def test_circular_dependency_detected(self):
        """Circular dependencies should raise an error."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "plugin_a", dependencies=["plugin_b"])
            self._create_test_plugin(base, "plugin_b", dependencies=["plugin_a"])

            mgr = PluginManager([base])
            try:
                mgr.discover()
                assert False, "Should have raised PluginCircularDependencyError"
            except PluginCircularDependencyError:
                pass

    def test_dependency_graph_built(self):
        """Dependents list should be populated after discovery."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "core",)
            self._create_test_plugin(base, "plugin_a", dependencies=["core"])
            self._create_test_plugin(base, "plugin_b", dependencies=["core"])

            mgr = PluginManager([base])
            mgr.discover()
            core = registry.get("core")
            assert "plugin_a" in core.dependents
            assert "plugin_b" in core.dependents

    def test_install_plugin(self):
        """Plugin should be installed and enabled."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "test_plugin")
            self._create_test_plugin(base, "core",
                permissions=["core.users.view"],
                category="platform",
            )

            mgr = PluginManager([base])
            mgr.discover()

            # Install core first (dependency)
            mgr.install("core")
            assert registry.get("core").status == PluginStatus.ENABLED

            mgr.install("test_plugin")
            assert registry.get("test_plugin").status == PluginStatus.ENABLED

    def test_disable_plugin(self):
        """Plugin should be disabled but stay registered."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "test_plugin")
            self._create_test_plugin(base, "core", category="platform")

            mgr = PluginManager([base])
            mgr.discover()
            mgr.install("core")
            mgr.install("test_plugin")

            mgr.disable("test_plugin")
            p = registry.get("test_plugin")
            assert p.status == PluginStatus.DISABLED

    def test_cannot_disable_core_plugin(self):
        """Core plugins should not be disablable."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "core.auth", category="platform")

            mgr = PluginManager([base])
            mgr.discover()
            try:
                mgr.disable("core.auth")
                assert False, "Should have raised"
            except PluginInstallError:
                pass

    def test_cannot_uninstall_with_dependents(self):
        """Plugin with dependents should not be uninstallable."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "core", category="platform")
            self._create_test_plugin(base, "dependent", dependencies=["core"])

            mgr = PluginManager([base])
            mgr.discover()
            mgr.install("core")
            mgr.install("dependent")

            try:
                mgr.uninstall("core")
                assert False, "Should have raised"
            except PluginInstallError as e:
                assert "dependent" in str(e)

    def test_version_compatibility(self):
        """Plugin with incompatible core version should fail."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "new_plugin", min_core="2.0.0")

            mgr = PluginManager([base])
            mgr.core_version = "1.0.0"
            mgr.discover()
            try:
                mgr.install("new_plugin")
                assert False, "Should have raised CoreVersionError"
            except Exception as e:
                assert "core" in str(e).lower()

    def test_missing_dependency(self):
        """Installing plugin with missing dependency should fail."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "dependent", dependencies=["missing_dep"])

            mgr = PluginManager([base])
            mgr.discover()
            try:
                mgr.install("dependent")
                assert False, "Should have raised PluginInstallError"
            except PluginInstallError:
                pass

    def test_plugin_lifecycle_tracked(self):
        """Plugin installation time should be tracked."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)
            self._create_test_plugin(base, "test_plugin")

            mgr = PluginManager([base])
            mgr.discover()
            mgr.install("test_plugin")

            p = registry.get("test_plugin")
            assert p.installed_at is not None
            assert p.enabled_at is not None
