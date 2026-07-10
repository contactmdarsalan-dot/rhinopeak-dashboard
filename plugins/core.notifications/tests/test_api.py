"""Tests for core.notifications plugin API route registration."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from apps.rhinokhata.plugin_manager.sdk import api


class TestNotificationsAPIRoutes:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        from plugins.core.notifications import api as notif_api  # noqa: F401

    def teardown_method(self):
        self.h.tearDown()

    def test_routes_are_registered(self):
        assert len(api.routes) > 0

    def test_notification_routes(self):
        paths = {r["path"] for r in api.routes}
        assert "/notifications" in paths
        assert "/notifications/send" in paths

    def test_template_routes(self):
        paths = {r["path"] for r in api.routes}
        assert "/notifications/templates" in paths
        assert any("templates/" in p for p in paths)

    def test_channel_routes(self):
        assert any("/notifications/channels" in r["path"] for r in api.routes)

    def test_delivery_log_route(self):
        assert any("delivery-log" in r["path"] for r in api.routes)

    def test_routes_have_handlers(self):
        for route in api.routes:
            assert route["handler"] is not None
