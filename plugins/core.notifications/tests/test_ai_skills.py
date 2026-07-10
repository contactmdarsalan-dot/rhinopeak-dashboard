"""Tests for core.notifications plugin AI skills."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.core.notifications.models import Notification


class TestNotificationsAISkills:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_list_unread_notifications(self):
        Notification.create(title="Alert", status="pending",
                            recipient_user_id="user_1",
                            workspace_id="ws_1")
        from plugins.core.notifications.ai.skills import list_unread_notifications
        result = list_unread_notifications({}, {"user_id": "user_1", "workspace_id": "ws_1"})
        assert result["success"] is True
        assert len(result["data"]) == 1

    def test_list_unread_no_user(self):
        from plugins.core.notifications.ai.skills import list_unread_notifications
        result = list_unread_notifications({}, {})
        assert result["success"] is False

    def test_list_notification_stats(self):
        Notification.create(title="S1", status="sent", workspace_id="ws_1")
        Notification.create(title="F1", status="failed", workspace_id="ws_1")
        from plugins.core.notifications.ai.skills import list_notification_stats
        result = list_notification_stats({}, {"workspace_id": "ws_1"})
        assert result["success"] is True
        assert result["data"]["total"] >= 2

    def test_skill_registry(self):
        from plugins.core.notifications.ai.skills import skills
        assert "list_unread_notifications" in skills
        assert "list_notification_stats" in skills
