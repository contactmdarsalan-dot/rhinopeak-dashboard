"""Tests for core.notifications plugin data models."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.core.notifications.models import DeliveryLog, Notification, NotificationChannel, NotificationTemplate


class TestNotificationModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_notification(self):
        n = Notification.create(
            title="Welcome", body="Hello!", channel="email",
            recipient_email="user@test.com", workspace_id="ws_1",
        )
        assert n._id is not None
        assert n.title == "Welcome"
        assert n.status == "pending"

    def test_mark_as_read(self):
        n = Notification.create(title="Alert", workspace_id="ws_1")
        n.status = "read"
        n.save()
        found = Notification.find_by_id(n._id)
        assert found.status == "read"

    def test_workspace_isolation(self):
        Notification.create(title="N1", workspace_id="ws_1")
        Notification.create(title="N2", workspace_id="ws_2")
        assert Notification.find(workspace_id="ws_1")["total"] == 1

    def test_find_by_status(self):
        Notification.create(title="P1", status="pending", workspace_id="ws_1")
        Notification.create(title="S1", status="sent", workspace_id="ws_1")
        pending = Notification.find(workspace_id="ws_1", status="pending")
        assert pending["total"] == 1


class TestNotificationTemplateModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_template(self):
        t = NotificationTemplate.create(
            name="Welcome Email", subject="Welcome {{name}}!",
            body="Hi {{name}}, welcome to our platform.",
            workspace_id="ws_1",
        )
        assert t._id is not None
        assert "{{name}}" in t.subject

    def test_render_template(self):
        t = NotificationTemplate.create(
            name="Test", subject="Hello {{name}}",
            body="Dear {{name}}, your order #{{order_id}}",
            workspace_id="ws_1",
        )
        rendered = t.render({"name": "Alice", "order_id": "123"})
        assert rendered["subject"] == "Hello Alice"
        assert "123" in rendered["body"]

    def test_deactivate_template(self):
        t = NotificationTemplate.create(name="Temp", workspace_id="ws_1")
        t.is_active = False
        t.save()
        assert NotificationTemplate.find_by_id(t._id).is_active is False


class TestNotificationChannelModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_channel(self):
        c = NotificationChannel.create(
            name="Email", channel_type="email",
            provider="sendgrid", workspace_id="ws_1",
        )
        assert c._id is not None
        assert c.is_enabled is True


class TestDeliveryLogModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_delivery_log(self):
        d = DeliveryLog.create(
            notification_id="n1", channel="email",
            recipient="user@test.com", status="sent",
            workspace_id="ws_1",
        )
        assert d._id is not None
        assert d.status == "sent"
