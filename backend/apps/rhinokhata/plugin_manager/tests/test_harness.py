"""Tests for the Plugin Integration Test Harness."""

import pytest

from apps.rhinokhata.plugin_manager.models import PluginStatus
from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness


class TestPluginTestHarness:
    """Test that the test harness itself works correctly."""

    @pytest.fixture(autouse=True)
    def harness(self):
        h = PluginTestHarness()
        h.setUp()
        yield h
        h.tearDown()

    # ── Basic Plugin Creation ─────────────────────────────────

    def test_create_plugin(self, harness):
        harness.create_plugin("test_inventory")
        plugin_dir = harness._plugin_dirs["test_inventory"]
        assert plugin_dir.exists()
        assert (plugin_dir / "plugin.json").exists()
        assert (plugin_dir / "__init__.py").exists()

    def test_create_plugin_in_custom_dir(self, harness):
        harness.create_plugin("my_plugin", target_dir="custom")
        assert harness._plugin_dirs["my_plugin"].parent == harness.custom_dir

    def test_create_core_plugin(self, harness):
        harness.create_core_plugin("core.auth")
        plugin_dir = harness._plugin_dirs["core.auth"]
        assert (plugin_dir / "plugin.json").exists()

    def test_create_core_plugin_rejects_invalid(self, harness):
        with pytest.raises(ValueError):
            harness.create_core_plugin("not_a_core_plugin")

    # ── Discovery ─────────────────────────────────────────────

    def test_discover_empty(self, harness):
        result = harness.discover()
        assert result == {}

    def test_discover_single_plugin(self, harness):
        harness.create_plugin("test_payments")
        result = harness.discover()
        assert "test_payments" in result
        assert result["test_payments"].status == PluginStatus.DISCOVERED

    def test_discover_multiple(self, harness):
        harness.create_plugin("alpha")
        harness.create_plugin("beta")
        result = harness.discover()
        assert len(result) == 2

    def test_discover_in_all_dirs(self, harness):
        harness.create_plugin("p1", target_dir="plugins")
        harness.create_plugin("p2", target_dir="marketplace")
        harness.create_plugin("p3", target_dir="custom")
        result = harness.discover()
        assert len(result) == 3

    # ── Plugin Lifecycle via Harness ──────────────────────────

    def test_full_lifecycle(self, harness):
        harness.create_plugin("full_cycle")
        harness.discover()
        harness.assert_plugin_status("full_cycle", PluginStatus.DISCOVERED)

        harness.install("full_cycle")
        harness.assert_plugin_status("full_cycle", PluginStatus.ENABLED)

        harness.disable("full_cycle")
        harness.assert_plugin_status("full_cycle", PluginStatus.DISABLED)

        harness.enable("full_cycle")
        harness.assert_plugin_status("full_cycle", PluginStatus.ENABLED)

        harness.uninstall("full_cycle")
        harness.assert_plugin_not_registered("full_cycle")

    def test_install_with_permissions(self, harness):
        harness.create_plugin(
            "perm_plugin",
            permissions=[
                "perm_plugin.view",
                "perm_plugin.create",
                "perm_plugin.delete",
            ],
        )
        harness.discover()
        harness.install("perm_plugin")

        perms = harness.get_permissions()
        assert "perm_plugin.view" in perms
        assert "perm_plugin.create" in perms
        assert "perm_plugin.delete" in perms

    def test_install_with_menu(self, harness):
        harness.create_plugin(
            "menu_plugin",
            menu=[
                {"id": "menu_plugin", "title": "Menu Plugin",
                 "path": "/menu-plugin", "order": 10},
                {"id": "menu_plugin.sub", "title": "Sub Item",
                 "path": "/menu-plugin/sub", "parent": "menu_plugin", "order": 1},
            ],
        )
        harness.discover()
        harness.install("menu_plugin")

        menu = harness.get_menu()
        assert len(menu) == 2
        harness.assert_menu_item_exists("menu_plugin")
        harness.assert_menu_item_exists("menu_plugin.sub")

    def test_install_with_widgets_and_reports(self, harness):
        harness.create_plugin(
            "report_plugin",
            widgets=[
                {"id": "rp_kpi", "title": "KPI", "size": "small", "type": "kpi"},
                {"id": "rp_chart", "title": "Chart", "size": "large", "type": "chart"},
            ],
            reports=[
                {"id": "rp_summary", "title": "Summary", "type": "financial",
                 "formats": ["pdf", "csv"]},
            ],
        )
        harness.discover()
        harness.install("report_plugin")

        assert len(harness.get_widgets()) == 2
        assert len(harness.get_reports()) == 1

    # ── Event Registration ───────────────────────────────────

    def test_event_subscriber_registration(self, harness):
        """Plugins can subscribe to events and get notified."""
        from apps.rhinokhata.plugin_manager.sdk import event

        captured = []

        def test_handler(data):
            captured.append(data)

        harness.create_plugin("event_source")
        harness.discover()
        harness.install("event_source")

        registry = harness.get_plugin("event_source").module
        from apps.rhinokhata.plugin_manager.registry import registry as reg
        reg.register_event_subscriber("test.event", {
            "plugin_id": "event_source",
            "handler": test_handler,
        })

        event.publish("test.event", {"hello": "world"})
        assert len(captured) == 1
        assert captured[0]["hello"] == "world"

    # ── Dependency Management ─────────────────────────────────

    def test_install_with_dependencies(self, harness):
        harness.create_plugin_with_deps(
            "child", dependency_ids=["parent"],
        )
        harness.discover()
        installed = harness.install_with_deps("child")

        assert len(installed) == 2
        assert installed[0].id == "parent"
        assert installed[1].id == "child"

    def test_missing_dependency_raises_error(self, harness):
        harness.create_plugin(
            "orphan", dependencies=["nonexistent"],
        )
        harness.discover()
        with pytest.raises(Exception):
            harness.install("orphan")

    def test_circular_dependency_detected(self, harness):
        harness.create_plugin("a", dependencies=["b"])
        harness.create_plugin("b", dependencies=["a"])
        with pytest.raises(Exception):
            harness.discover()

    # ── Disable/Uninstall Protection ──────────────────────────

    def test_cannot_disable_core_plugin(self, harness):
        harness.create_core_plugin("core.auth")
        harness.discover()
        harness.install("core.auth")
        with pytest.raises(Exception):
            harness.disable("core.auth")

    def test_cannot_uninstall_with_dependents(self, harness):
        harness.create_plugin("base")
        harness.create_plugin("dependent", dependencies=["base"])
        harness.discover()
        harness.install_with_deps("dependent")

        with pytest.raises(Exception):
            harness.uninstall("base")

    # ── Resource Cleanup ──────────────────────────────────────

    def test_uninstall_removes_resources(self, harness):
        harness.create_plugin(
            "cleanup_test",
            permissions=["cleanup_test.view"],
            menu=[{"id": "cleanup_test", "title": "Cleanup",
                   "path": "/cleanup", "order": 1}],
        )
        harness.discover()
        harness.install("cleanup_test")
        assert "cleanup_test.view" in harness.get_permissions()

        harness.uninstall("cleanup_test")
        assert "cleanup_test.view" not in harness.get_permissions()

    def test_plugin_in_error_state_tracks_error(self, harness):
        harness.create_plugin("bad_plugin")
        harness.discover()

        harness.get_plugin("bad_plugin").status = PluginStatus.ERROR
        harness.get_plugin("bad_plugin").error = "Something went wrong"

        harness.assert_has_error("bad_plugin")

    # ── Version Compatibility ─────────────────────────────────

    def test_min_core_version_check(self, harness):
        harness.create_plugin("new_plugin", min_core_version="2.0.0")
        harness.discover()
        with pytest.raises(Exception):
            harness.install("new_plugin")

    def test_max_core_version_check(self, harness):
        harness.create_plugin("old_plugin", max_core_version="0.9.0")
        harness.discover()
        with pytest.raises(Exception):
            harness.install("old_plugin")
