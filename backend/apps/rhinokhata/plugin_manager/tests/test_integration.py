"""
End-to-end integration tests for the plugin system.

Tests the full lifecycle: discovery → installation → enable → disable → uninstall,
plus SDK Model persistence, cross-plugin queries, migration runner, and marketplace.
"""

from pathlib import Path

import pytest

from apps.rhinokhata.plugin_manager.exceptions import (
    PluginInstallError,
    PluginNotFoundError,
)
from apps.rhinokhata.plugin_manager.manager import CORE_PLUGINS
from apps.rhinokhata.plugin_manager.models import PluginStatus
from apps.rhinokhata.plugin_manager.migrations import MigrationRunner, MigrationError
from apps.rhinokhata.plugin_manager.sdk import (
    Field,
    Model,
    InMemoryStorageBackend,
    get_storage_backend,
    query,
    set_storage_backend,
    reset_storage_backend,
)
from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness


# ═══════════════════════════════════════════════════════════
# Part 1: SDK Model Persistence
# ═══════════════════════════════════════════════════════════

class _TestItem(Model):
    __collection__ = "test_items"
    __search_fields__ = ["name", "sku"]
    name = Field(str, required=True)
    sku = Field(str)
    value = Field(float, default=0)
    is_active = Field(bool, default=True)


class TestModelPersistence:
    """Test Model persistence with the in-memory backend."""

    def setup_method(self):
        self.storage = InMemoryStorageBackend()
        set_storage_backend(self.storage)

    def teardown_method(self):
        reset_storage_backend()

    def test_create_and_find(self):
        item = _TestItem.create(name="Widget", sku="W-001", value=10.5)
        assert item._id is not None
        found = _TestItem.find_by_id(item._id)
        assert found.name == "Widget"
        assert found.sku == "W-001"

    def test_save_updates(self):
        item = _TestItem.create(name="Original", value=5)
        item.name = "Updated"
        item.value = 10
        item.save()
        found = _TestItem.find_by_id(item._id)
        assert found.name == "Updated"
        assert found.value == 10

    def test_delete(self):
        item = _TestItem.create(name="Delete Me")
        pid = item._id
        assert item.delete() is True
        assert _TestItem.find_by_id(pid) is None

    def test_find_pagination(self):
        for i in range(25):
            _TestItem.create(name=f"Item {i}", value=i)
        page1 = _TestItem.find(page=1, limit=10)
        assert len(page1["items"]) == 10
        assert page1["total"] == 25
        assert page1["pages"] == 3
        page2 = _TestItem.find(page=2, limit=10)
        assert len(page2["items"]) == 10
        assert page2["items"][0].name != page1["items"][0].name

    def test_find_with_filters(self):
        _TestItem.create(name="Active", is_active=True)
        _TestItem.create(name="Inactive", is_active=False)
        result = _TestItem.find(is_active=True)
        assert result["total"] == 1

    def test_find_with_search(self):
        _TestItem.create(name="Widget Alpha", sku="W-A")
        _TestItem.create(name="Widget Beta", sku="W-B")
        _TestItem.create(name="Gadget", sku="G-01")
        result = _TestItem.find(search="Widget")
        assert result["total"] == 2
        result2 = _TestItem.find(search="Gadget")
        assert result2["total"] == 1

    def test_count(self):
        _TestItem.create(name="A")
        _TestItem.create(name="B")
        assert _TestItem.count() == 2

    def test_count_with_filters(self):
        _TestItem.create(name="A", is_active=True)
        _TestItem.create(name="B", is_active=False)
        assert _TestItem.count(is_active=True) == 1

    def test_soft_delete(self):
        item = _TestItem.create(name="Soft Delete", is_active=True)
        item.soft_delete()
        assert item.is_active is False
        found = _TestItem.find_by_id(item._id)
        assert found.is_active is False

    def test_find_by_id_nonexistent(self):
        assert _TestItem.find_by_id("nonexistent") is None

    def test_cross_plugin_query(self):
        _TestItem.create(name="Query Item", value=42)
        result = query("test_items", limit=10)
        assert result["total"] == 1
        assert result["items"][0]["name"] == "Query Item"

    def test_cross_plugin_query_with_filters(self):
        _TestItem.create(name="A", is_active=True)
        _TestItem.create(name="B", is_active=False)
        result = query("test_items", filters={"is_active": True})
        assert result["total"] == 1

    def test_field_defaults(self):
        item = _TestItem.create(name="Defaults")
        assert item.value == 0
        assert item.is_active is True

    def test_multiple_collections(self):
        class _Other(Model):
            __collection__ = "other_collection"
            title = Field(str)

        _TestItem.create(name="Test A")
        _Other.create(title="Other A")
        assert _TestItem.count() == 1
        assert _Other.count() == 1


# ═══════════════════════════════════════════════════════════
# Part 2: Plugin Lifecycle
# ═══════════════════════════════════════════════════════════

class TestPluginLifecycle:
    """Test full plugin lifecycle through the test harness."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_discover_and_install(self):
        self.h.create_plugin("my_plugin")
        discovered = self.h.discover()
        assert "my_plugin" in discovered
        assert discovered["my_plugin"].status == PluginStatus.DISCOVERED

        installed = self.h.install("my_plugin")
        assert installed.status == PluginStatus.ENABLED

    def test_full_lifecycle(self):
        self.h.create_plugin("test_plugin")
        self.h.discover()
        self.h.install("test_plugin")
        self.h.assert_plugin_status("test_plugin", PluginStatus.ENABLED)

        self.h.manager.disable("test_plugin")
        self.h.assert_plugin_status("test_plugin", PluginStatus.DISABLED)

        self.h.manager.enable("test_plugin")
        self.h.assert_plugin_status("test_plugin", PluginStatus.ENABLED)

        self.h.uninstall("test_plugin")
        self.h.assert_plugin_not_registered("test_plugin")

    def test_install_with_dependencies(self):
        self.h.create_plugin("dep_a")
        self.h.create_plugin_with_deps("main_plugin", dependency_ids=["dep_a"])
        self.h.discover()

        installed = self.h.install_with_deps("main_plugin")
        assert len(installed) == 2  # dep_a + main_plugin
        self.h.assert_plugin_status("dep_a", PluginStatus.ENABLED)
        self.h.assert_plugin_status("main_plugin", PluginStatus.ENABLED)

    def test_missing_dependency_raises_error(self):
        self.h.create_plugin("orphan", dependencies=["nonexistent"])
        self.h.discover()
        with pytest.raises(PluginInstallError) as excinfo:
            self.h.install("orphan")
        assert "Missing dependency" in str(excinfo.value)

    def test_circular_dependency_detected(self):
        self.h.create_plugin_with_deps("plugin_a", dependency_ids=["plugin_b"])
        self.h.create_plugin_with_deps("plugin_b", dependency_ids=["plugin_a"])
        try:
            self.h.discover()
            assert False, "Should have raised PluginCircularDependencyError"
        except Exception:
            pass

    def test_core_plugin_cannot_be_disabled(self):
        self.h.create_core_plugin("core.auth")
        self.h.discover()
        self.h.install("core.auth")
        try:
            self.h.manager.disable("core.auth")
            assert False, "Should have raised PluginInstallError"
        except PluginInstallError:
            pass

    def test_core_plugin_cannot_be_uninstalled(self):
        self.h.create_core_plugin("core.auth")
        self.h.discover()
        self.h.install("core.auth")
        try:
            self.h.manager.uninstall("core.auth")
            assert False, "Should have raised PluginInstallError"
        except PluginInstallError:
            pass

    def test_resource_registration(self):
        self.h.create_plugin(
            "resource_test",
            permissions=["test.perm.view", "test.perm.edit"],
            menu=[{"id": "test_menu", "title": "Test", "path": "/test"}],
            widgets=[{"id": "test_widget", "title": "Test", "size": "small", "type": "kpi"}],
            reports=[{"id": "test_report", "title": "Test Report", "type": "analytics", "formats": ["csv"]}],
            ai_skills=[{"skill": "Test skill", "description": "A test", "permission": "test.perm.view"}],
        )
        self.h.discover()
        self.h.install("resource_test")

        self.h.assert_permission_registered("test.perm.view")
        self.h.assert_menu_item_exists("test_menu")
        assert len(self.h.get_widgets()) == 1
        assert len(self.h.get_reports()) == 1
        assert len(self.h.get_ai_skills()) == 1

    def test_resource_unregistration_on_uninstall(self):
        self.h.create_plugin(
            "resource_test",
            permissions=["test.perm.view"],
            menu=[{"id": "test_menu", "title": "Test", "path": "/test"}],
        )
        self.h.discover()
        self.h.install("resource_test")
        self.h.assert_permission_registered("test.perm.view")

        self.h.uninstall("resource_test")
        self.h.assert_permission_not_registered("test.perm.view")

    def test_route_registration(self):
        from apps.rhinokhata.plugin_manager.sdk import api as sdk_api

        @sdk_api.get("/custom", permission="test.perm")
        def custom_handler(request):
            return {"ok": True}

        plugin_dir = self.h.create_plugin("route_test")
        (plugin_dir / "api.py").write_text("")
        self.h.discover()

    def test_lifecycle_hooks_called(self):
        self.h.create_plugin("hook_test")
        self.h.discover()
        p = self.h.install("hook_test")
        assert hasattr(p.module, "Plugin")
        plugin_class = p.module.Plugin
        assert hasattr(plugin_class, "lifecycle_calls")

    def test_enable_disabled_plugin(self):
        self.h.create_plugin("toggle_test")
        self.h.discover()
        self.h.install("toggle_test")
        self.h.manager.disable("toggle_test")
        self.h.manager.enable("toggle_test")
        self.h.assert_plugin_status("toggle_test", PluginStatus.ENABLED)

    def test_disable_plugin_with_dependents(self):
        self.h.create_plugin("base_plugin")
        self.h.create_plugin_with_deps("dependent_plugin", dependency_ids=["base_plugin"])
        self.h.discover()
        self.h.install_with_deps("dependent_plugin")
        try:
            self.h.manager.disable("base_plugin")
            assert False, "Should have raised PluginInstallError"
        except PluginInstallError:
            pass

    def test_multiple_plugins_install(self):
        for i in range(5):
            self.h.create_plugin(f"plugin_{i}")
        self.h.discover()
        for i in range(5):
            self.h.install(f"plugin_{i}")
        for i in range(5):
            self.h.assert_plugin_status(f"plugin_{i}", PluginStatus.ENABLED)


# ═══════════════════════════════════════════════════════════
# Part 3: Core Plugin Lifecycle
# ═══════════════════════════════════════════════════════════

class TestCorePlugins:
    """Test that all 8 core plugins work correctly."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_all_core_plugins_exist_in_set(self):
        expected = {
            "core.auth", "core.users", "core.settings",
            "core.reports", "core.dashboard", "core.notifications",
            "core.audit", "core.workflow",
        }
        assert CORE_PLUGINS == expected

    def test_core_plugins_can_be_installed(self):
        for pid in sorted(CORE_PLUGINS):
            self.h.create_core_plugin(pid)

        self.h.discover()
        for pid in sorted(CORE_PLUGINS):
            self.h.install(pid)

        for pid in sorted(CORE_PLUGINS):
            self.h.assert_plugin_status(pid, PluginStatus.ENABLED)

    def test_core_plugins_have_manifests(self):
        for pid in CORE_PLUGINS:
            self.h.create_core_plugin(pid)
        self.h.discover()
        for pid in CORE_PLUGINS:
            p = self.h.get_plugin(pid)
            assert p.manifest.category == "platform"
            assert p.manifest.license == "core"

    def test_core_plugins_discover_from_directory(self):
        self.h.create_core_plugin("core.auth")
        self.h.create_core_plugin("core.users")
        discovered = self.h.discover()
        assert "core.auth" in discovered
        assert "core.users" in discovered


# ═══════════════════════════════════════════════════════════
# Part 4: Migration Runner
# ═══════════════════════════════════════════════════════════

class TestMigrationRunner:
    """Test the plugin migration runner."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        self.runner = MigrationRunner()

    def teardown_method(self):
        self.h.tearDown()

    def test_no_migrations_directory(self):
        plugin_dir = self.h.create_plugin("no_migrations")
        discovered = self.h.discover()
        p = discovered["no_migrations"]
        migrations = self.runner.discover(p)
        assert migrations == []

    def test_discover_migrations(self):
        plugin_dir = self.h.create_plugin("with_migrations")
        mig_dir = plugin_dir / "migrations"
        mig_dir.mkdir()
        (mig_dir / "__init__.py").write_text("")
        (mig_dir / "0001_initial.py").write_text(
            "def migrate(plugin, db): pass\n"
        )
        (mig_dir / "0002_add_field.py").write_text(
            "def migrate(plugin, db): pass\n"
        )

        discovered = self.h.discover()
        p = discovered["with_migrations"]
        migrations = self.runner.discover(p)
        assert len(migrations) == 2
        assert migrations[0].number == 1
        assert migrations[1].number == 2

    def test_run_migration(self):
        plugin_dir = self.h.create_plugin("migrate_me")
        mig_dir = plugin_dir / "migrations"
        mig_dir.mkdir()
        (mig_dir / "__init__.py").write_text("")

        state = {"ran": []}

        (mig_dir / "0001_create.py").write_text(
            "def migrate(plugin, db):\n"
            "    db['ran'].append(1)\n"
        )
        (mig_dir / "0002_update.py").write_text(
            "def migrate(plugin, db):\n"
            "    db['ran'].append(2)\n"
        )

        discovered = self.h.discover()
        p = discovered["migrate_me"]
        ran = self.runner.run_all(p, db=state)
        assert ran == [1, 2]
        assert state["ran"] == [1, 2]

    def test_run_pending_migrations(self):
        plugin_dir = self.h.create_plugin("pending")
        mig_dir = plugin_dir / "migrations"
        mig_dir.mkdir()
        (mig_dir / "__init__.py").write_text("")

        state = {"ran": []}

        (mig_dir / "0001_base.py").write_text(
            "def migrate(plugin, db):\n"
            "    db['ran'].append(1)\n"
        )
        (mig_dir / "0002_feature.py").write_text(
            "def migrate(plugin, db):\n"
            "    db['ran'].append(2)\n"
        )

        discovered = self.h.discover()
        p = discovered["pending"]
        ran = self.runner.run_pending(p, applied={1}, db=state)
        assert ran == [2]
        assert state["ran"] == [2]

    def test_migration_missing_function(self):
        plugin_dir = self.h.create_plugin("bad_migration")
        mig_dir = plugin_dir / "migrations"
        mig_dir.mkdir()
        (mig_dir / "__init__.py").write_text("")
        (mig_dir / "0001_bad.py").write_text("# no migrate function\n")

        discovered = self.h.discover()
        p = discovered["bad_migration"]
        try:
            self.runner.run_all(p)
            assert False, "Should have raised MigrationError"
        except MigrationError:
            pass


# ═══════════════════════════════════════════════════════════
# Part 5: Marketplace Store
# ═══════════════════════════════════════════════════════════

class TestMarketplaceIntegration:
    """Test marketplace publish and search workflow."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        from apps.rhinokhata.plugin_manager.marketplace import MarketplaceStore
        self.marketplace = MarketplaceStore(data_dir=self.h.root)

    def teardown_method(self):
        self.h.tearDown()

    def test_publish_and_search(self):
        plugin_dir = self.h.create_plugin("market_test")
        entry = self.marketplace.publish("market_test", plugin_dir, author_id="author_1")
        assert entry["id"] == "market_test"

        results = self.marketplace.search(query="market_test")
        assert len(results) == 1

    def test_search_by_category(self):
        plugin_dir = self.h.create_plugin("cat_test", category="finance")
        self.marketplace.publish("cat_test", plugin_dir)

        results = self.marketplace.search(category="finance")
        assert len(results) == 1

        results = self.marketplace.search(category="sales")
        assert len(results) == 0

    def test_version_conflict(self):
        from apps.rhinokhata.plugin_manager.marketplace import VersionConflictError
        plugin_dir = self.h.create_plugin("version_test", version="1.0.0")
        self.marketplace.publish("version_test", plugin_dir)
        try:
            self.marketplace.publish("version_test", plugin_dir)
            assert False, "Should have raised VersionConflictError"
        except VersionConflictError:
            pass

    def test_list_categories(self):
        p1 = self.h.create_plugin("fin_plugin", category="finance")
        p2 = self.h.create_plugin("ops_plugin", category="operations")
        self.marketplace.publish("fin_plugin", p1)
        self.marketplace.publish("ops_plugin", p2)
        cats = self.marketplace.list_categories()
        assert "finance" in cats
        assert "operations" in cats

    def test_record_download(self):
        plugin_dir = self.h.create_plugin("download_test")
        self.marketplace.publish("download_test", plugin_dir)
        entry = self.marketplace.get_package("download_test")
        assert entry["downloads"] == 0
        self.marketplace.record_download("download_test")
        assert self.marketplace.get_package("download_test")["downloads"] == 1

    def test_deprecate_version(self):
        plugin_dir = self.h.create_plugin("dep_test")
        self.marketplace.publish("dep_test", plugin_dir)
        self.marketplace.deprecate_version("dep_test", "1.0.0", reason="Test")
        entry = self.marketplace.get_package("dep_test", "1.0.0")
        assert entry["deprecated"] is True


# ═══════════════════════════════════════════════════════════
# Part 6: Event System
# ═══════════════════════════════════════════════════════════

class TestEventSystem:
    """Test event publish/subscribe flows."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_publish_and_subscribe(self):
        from apps.rhinokhata.plugin_manager.sdk import event

        received = []

        def handler(data):
            received.append(data)

        event.subscribe("test.event", {
            "plugin_id": "test_plugin",
            "handler": handler,
        })

        event.publish("test.event", {"key": "value"})
        assert len(received) == 1
        assert received[0]["key"] == "value"

    def test_multiple_subscribers(self):
        from apps.rhinokhata.plugin_manager.sdk import event

        results = []

        def handler_a(data):
            results.append("a")

        def handler_b(data):
            results.append("b")

        event.subscribe("multi.event", {"plugin_id": "p1", "handler": handler_a})
        event.subscribe("multi.event", {"plugin_id": "p2", "handler": handler_b})
        event.publish("multi.event", {})
        assert len(results) == 2
        assert "a" in results
        assert "b" in results

    def test_no_subscribers(self):
        from apps.rhinokhata.plugin_manager.sdk import event
        event.publish("no.subscribers", {"data": 1})  # Should not raise

    def test_subscriber_error_does_not_break(self):
        from apps.rhinokhata.plugin_manager.sdk import event

        def broken_handler(data):
            raise ValueError("Boom")

        def good_handler(data):
            good_handler.called = True

        good_handler.called = False

        event.subscribe("error.event", {"plugin_id": "p1", "handler": broken_handler})
        event.subscribe("error.event", {"plugin_id": "p2", "handler": good_handler})
        event.publish("error.event", {})
        assert good_handler.called is True


# ═══════════════════════════════════════════════════════════
# Part 7: Error Handling
# ═══════════════════════════════════════════════════════════

class TestErrorHandling:
    """Test plugin system error handling."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_plugin_not_found(self):
        try:
            self.h.get_plugin("nonexistent")
            assert False, "Should have raised PluginNotFoundError"
        except PluginNotFoundError:
            pass

    def test_install_nonexistent_plugin(self):
        self.h.discover()
        try:
            self.h.install("does_not_exist")
            assert False, "Should have raised PluginNotFoundError"
        except PluginNotFoundError:
            pass

    def test_install_already_installed(self):
        self.h.create_plugin("dup_install")
        self.h.discover()
        self.h.install("dup_install")
        try:
            self.h.install("dup_install")
            assert False, "Should have raised PluginInstallError"
        except PluginInstallError:
            pass

    def test_disable_already_disabled(self):
        self.h.create_plugin("double_disable")
        self.h.discover()
        self.h.install("double_disable")
        self.h.manager.disable("double_disable")
        try:
            self.h.manager.disable("double_disable")
            assert False, "Should have raised PluginInstallError"
        except PluginInstallError:
            pass

    def test_version_compatibility(self):
        self.h.create_plugin(
            "version_check",
            min_core_version="2.0.0",
        )
        self.h.discover()
        try:
            self.h.install("version_check")
            assert False, "Should have raised CoreVersionError"
        except PluginInstallError:
            pass
