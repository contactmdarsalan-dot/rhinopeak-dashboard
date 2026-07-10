"""Tests for core.notifications plugin event handlers."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.core.notifications.models import Notification


class TestNotificationsSignals:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_approval_needed_creates_notification(self):
        from plugins.core.notifications.signals import _on_approval_needed
        _on_approval_needed({
            "workspace_id": "ws_1",
            "assignee_id": "user_1",
            "request_id": "req_1",
            "title": "Purchase Order Approval",
        })
        notifs = Notification.find(workspace_id="ws_1")
        assert notifs["total"] >= 1
        assert notifs["items"][0].category == "approval"

    def test_low_stock_creates_notification(self):
        from plugins.core.notifications.signals import _on_low_stock
        _on_low_stock({
            "workspace_id": "ws_1",
            "product_name": "Widget",
            "quantity": 5,
        })
        notifs = Notification.find(workspace_id="ws_1")
        assert notifs["total"] >= 1
        assert "Low Stock" in notifs["items"][0].title

    def test_approval_needed_no_assignee(self):
        from plugins.core.notifications.signals import _on_approval_needed
        _on_approval_needed({
            "workspace_id": "ws_1",
            "request_id": "req_1",
        })
        assert Notification.find(workspace_id="ws_1")["total"] == 0
