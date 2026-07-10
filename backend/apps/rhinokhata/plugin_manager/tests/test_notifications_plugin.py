"""Integration tests for core.notifications plugin."""

import importlib.util
import sys
from pathlib import Path

import pytest

from apps.rhinokhata.plugin_manager.sdk import (
    InMemoryStorageBackend,
    set_storage_backend,
    reset_storage_backend,
)
from apps.rhinokhata.plugin_manager.event_bus import reset_event_bus
from apps.rhinokhata.plugin_manager.cron import reset_scheduler
from apps.rhinokhata.plugin_manager.registry import registry


def _load_plugin_module(module_path: str):
    safe_name = module_path.replace("/", ".").replace("\\", ".").replace(".py", "")
    full_path = Path(__file__).resolve().parents[5] / module_path
    spec = importlib.util.spec_from_file_location(safe_name, str(full_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load module: {module_path}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = mod
    spec.loader.exec_module(mod)
    return mod


_models = _load_plugin_module("plugins/core.notifications/models.py")
Notification = _models.Notification
NotificationTemplate = _models.NotificationTemplate
NotificationChannel = _models.NotificationChannel
DeliveryLog = _models.DeliveryLog


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


class TestNotification:
    def test_create(self):
        n = Notification.create(
            title="Test Alert", body="This is a test",
            recipient_email="user@test.com", channel="email",
            workspace_id="ws_1",
        )
        assert n.title == "Test Alert"
        assert n.status == "pending"

    def test_find_by_status(self):
        Notification.create(title="A", status="pending", workspace_id="ws_1")
        Notification.create(title="B", status="sent", workspace_id="ws_1")
        result = Notification.find(workspace_id="ws_1", status="pending")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Notification.create(title="A", workspace_id="ws_1")
        Notification.create(title="B", workspace_id="ws_2")
        assert Notification.find(workspace_id="ws_1")["total"] == 1

    def test_mark_read(self):
        n = Notification.create(title="Test", workspace_id="ws_1")
        n.status = "read"
        n.save()
        found = Notification.find_by_id(n._id)
        assert found.status == "read"


class TestNotificationTemplate:
    def test_create(self):
        t = NotificationTemplate.create(
            name="welcome_email", subject="Welcome {{name}}",
            body="Hello {{name}}, welcome!",
            channel="email", workspace_id="ws_1",
        )
        assert t.name == "welcome_email"

    def test_render(self):
        t = NotificationTemplate.create(
            name="test", subject="Hi {{name}}",
            body="Hello {{name}}, your code is {{code}}",
            workspace_id="ws_1",
        )
        rendered = t.render({"name": "Alice", "code": "1234"})
        assert rendered["subject"] == "Hi Alice"
        assert rendered["body"] == "Hello Alice, your code is 1234"

    def test_search(self):
        NotificationTemplate.create(name="welcome", workspace_id="ws_1")
        result = NotificationTemplate.find(workspace_id="ws_1", search="welcome")
        assert result["total"] == 1


class TestNotificationChannel:
    def test_create(self):
        c = NotificationChannel.create(
            name="Primary Email", channel_type="email",
            config={"host": "smtp.example.com"}, workspace_id="ws_1",
        )
        assert c.channel_type == "email"
        assert c.is_enabled

    def test_disable(self):
        c = NotificationChannel.create(name="SMS", channel_type="sms", workspace_id="ws_1")
        c.is_enabled = False
        c.save()
        found = NotificationChannel.find_by_id(c._id)
        assert not found.is_enabled


class TestDeliveryLog:
    def test_create(self):
        d = DeliveryLog.create(
            notification_id="n1", channel="email",
            recipient="user@test.com", status="sent",
            workspace_id="ws_1",
        )
        assert d.status == "sent"
        assert d.attempt == 1

    def test_failed_delivery(self):
        d = DeliveryLog.create(
            notification_id="n1", channel="email",
            recipient="bad@test.com", status="failed",
            error_message="Connection refused",
            workspace_id="ws_1",
        )
        assert d.error_message == "Connection refused"
