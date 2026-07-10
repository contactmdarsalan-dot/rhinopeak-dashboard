"""Tests for core.settings plugin API route registration."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from apps.rhinokhata.plugin_manager.sdk import api


class TestSettingsAPIRoutes:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        from plugins.core.settings import api as settings_api  # noqa: F401

    def teardown_method(self):
        self.h.tearDown()

    def test_routes_are_registered(self):
        assert len(api.routes) > 0

    def test_settings_routes(self):
        paths = {r["path"] for r in api.routes}
        assert "/settings" in paths

    def test_feature_flag_routes(self):
        paths = {r["path"] for r in api.routes}
        assert any("feature-flags" in p for p in paths)

    def test_backup_routes(self):
        paths = {r["path"] for r in api.routes}
        assert any("backup" in p for p in paths)

    def test_localization_routes(self):
        paths = {r["path"] for r in api.routes}
        assert any("localization" in p for p in paths)

    def test_routes_have_handlers(self):
        for route in api.routes:
            assert route["handler"] is not None
