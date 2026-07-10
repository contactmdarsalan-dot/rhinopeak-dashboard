"""
Phase 1 Infrastructure Tests — async event bus, cron scheduler, webhook engine,
plugin settings store, and audit bridge.
"""

from datetime import datetime

import pytest

from apps.rhinokhata.plugin_manager.audit import AuditBridge
from apps.rhinokhata.plugin_manager.cron import CronJob, CronScheduler, get_scheduler, reset_scheduler
from apps.rhinokhata.plugin_manager.event_bus import InProcessEventBus, reset_event_bus
from apps.rhinokhata.plugin_manager.plugin_settings import PluginSettings, clear_settings_cache
from apps.rhinokhata.plugin_manager.registry import registry
from apps.rhinokhata.plugin_manager.sdk import InMemoryStorageBackend, set_storage_backend, reset_storage_backend
from apps.rhinokhata.plugin_manager.webhooks import WebhookEngine, reset_webhook_engine


# ═══════════════════════════════════════════════════════════
# Event Bus Tests
# ═══════════════════════════════════════════════════════════

class TestInProcessEventBus:
    """Test the in-process (sync) event bus."""

    def setup_method(self):
        reset_event_bus()
        self.bus = InProcessEventBus()
        registry._event_subscribers.clear()

    def teardown_method(self):
        registry._event_subscribers.clear()

    def test_publish_no_subscribers(self):
        self.bus.publish("test.event", {"key": "value"})

    def test_publish_with_subscriber(self):
        received = []
        def handler(data):
            received.append(data)

        self.bus.subscribe("test.event", {"plugin_id": "test", "handler": handler})
        self.bus.publish("test.event", {"msg": "hello"})

        assert len(received) == 1
        assert received[0]["msg"] == "hello"

    def test_multiple_subscribers(self):
        results = []
        def handler_a(data):
            results.append("a")
        def handler_b(data):
            results.append("b")

        self.bus.subscribe("multi.event", {"plugin_id": "p1", "handler": handler_a})
        self.bus.subscribe("multi.event", {"plugin_id": "p2", "handler": handler_b})
        self.bus.publish("multi.event", {})

        assert "a" in results
        assert "b" in results

    def test_subscriber_error_does_not_break(self):
        def broken(data):
            raise ValueError("boom")
        def good(data):
            good.called = True
        good.called = False

        self.bus.subscribe("err.event", {"plugin_id": "p1", "handler": broken})
        self.bus.subscribe("err.event", {"plugin_id": "p2", "handler": good})
        self.bus.publish("err.event", {})

        assert good.called

    def test_different_event_types_isolated(self):
        results = []
        def handler(data):
            results.append(data)

        self.bus.subscribe("type.a", {"plugin_id": "test", "handler": handler})
        self.bus.publish("type.b", {"msg": "should not arrive"})

        assert len(results) == 0

    def test_subscribe_called_twice(self):
        results = []
        def handler(data):
            results.append(data)

        self.bus.subscribe("test.event", {"plugin_id": "test", "handler": handler})
        self.bus.subscribe("test.event", {"plugin_id": "test", "handler": handler})
        self.bus.publish("test.event", {"msg": "dup"})

        assert len(results) == 2  # Both registrations fire


# ═══════════════════════════════════════════════════════════
# Cron Scheduler Tests
# ═══════════════════════════════════════════════════════════

class TestCronScheduler:
    """Test the cron scheduler (without APScheduler)."""

    def setup_method(self):
        reset_scheduler()
        self.scheduler = CronScheduler()

    def teardown_method(self):
        reset_scheduler()

    def test_register_job(self):
        job = self.scheduler.register_job("test_plugin", {
            "id": "my-job",
            "schedule": "0 8 * * *",
            "description": "Daily test",
        })
        assert job.job_id == "test_plugin.my-job"
        assert job.schedule == "0 8 * * *"
        assert job.description == "Daily test"

    def test_register_and_run(self):
        results = []
        def handler():
            results.append("ran")

        job = self.scheduler.register_job("test", {
            "id": "handler-job",
            "schedule": "* * * * *",
        }, handler=handler)

        job.run()
        assert len(results) == 1

    def test_unregister_job(self):
        self.scheduler.register_job("test", {"id": "to-remove", "schedule": "0 0 * * *"})
        self.scheduler.unregister_job("test.to-remove")
        assert self.scheduler.get_job("test.to-remove") is None

    def test_unregister_plugin_jobs(self):
        self.scheduler.register_job("plugin_a", {"id": "job1", "schedule": "* * * * *"})
        self.scheduler.register_job("plugin_a", {"id": "job2", "schedule": "* * * * *"})
        self.scheduler.register_job("plugin_b", {"id": "job3", "schedule": "* * * * *"})
        self.scheduler.unregister_plugin_jobs("plugin_a")

        assert self.scheduler.get_job("plugin_a.job1") is None
        assert self.scheduler.get_job("plugin_a.job2") is None
        assert self.scheduler.get_job("plugin_b.job3") is not None

    def test_list_jobs(self):
        self.scheduler.register_job("test", {"id": "a", "schedule": "* * * * *"})
        self.scheduler.register_job("test", {"id": "b", "schedule": "* * * * *"})
        jobs = self.scheduler.list_jobs()
        assert len(jobs) == 2

    def test_run_job_by_id(self):
        results = []
        def handler():
            results.append("ran")

        self.scheduler.register_job("test", {"id": "by-id", "schedule": "* * * * *"}, handler)
        self.scheduler.run_job("test.by-id")
        assert len(results) == 1

    def test_run_all_jobs(self):
        count = [0]
        def handler():
            count[0] += 1

        self.scheduler.register_job("test", {"id": "j1", "schedule": "* * * * *"}, handler)
        self.scheduler.register_job("test", {"id": "j2", "schedule": "* * * * *"}, handler)
        self.scheduler.run_all()
        assert count[0] == 2

    def test_job_tracks_run_count(self):
        job = self.scheduler.register_job("test", {"id": "counter", "schedule": "* * * * *"})
        assert job.run_count == 0
        job.run()
        assert job.run_count == 1
        job.run()
        assert job.run_count == 2

    def test_job_tracks_last_run(self):
        job = self.scheduler.register_job("test", {"id": "time-track", "schedule": "* * * * *"})
        assert job.last_run is None
        job.run()
        assert job.last_run is not None

    def test_job_tracks_errors(self):
        def failing():
            raise ValueError("fail")
        job = self.scheduler.register_job("test", {"id": "failing", "schedule": "* * * * *"}, failing)
        job.run()
        assert job.last_error == "fail"

    def test_parse_cron(self):
        result = self.scheduler._parse_cron("0 8 * * 1-5")
        assert result["minute"] == "0"
        assert result["hour"] == "8"
        assert result["day_of_week"] == "1-5"


# ═══════════════════════════════════════════════════════════
# Webhook Engine Tests
# ═══════════════════════════════════════════════════════════

class TestWebhookEngine:
    """Test webhook registration and dispatch."""

    def setup_method(self):
        reset_webhook_engine()
        self.engine = WebhookEngine()

    def teardown_method(self):
        reset_webhook_engine()

    def test_register_webhook(self):
        reg = self.engine.register(
            plugin_id="test",
            event_type="test.event",
            url="https://example.com/hook",
            secret="mysecret",
            workspace_id="ws_1",
        )
        assert reg.id is not None
        assert reg.event_type == "test.event"
        assert reg.url == "https://example.com/hook"
        assert reg.secret == "mysecret"

    def test_register_duplicate_url(self):
        self.engine.register("test", "test.event", "https://example.com/hook")
        reg2 = self.engine.register("test", "test.event", "https://example.com/hook")
        assert len(self.engine.list_all()) == 1  # Deduplicated

    def test_unregister(self):
        reg = self.engine.register("test", "test.event", "https://example.com/hook")
        assert self.engine.unregister(reg.id) is True
        assert len(self.engine.list_all()) == 0

    def test_find_by_url(self):
        self.engine.register("test", "event.a", "https://example.com/a")
        found = self.engine.find_by_url("event.a", "https://example.com/a")
        assert found is not None
        not_found = self.engine.find_by_url("event.b", "https://example.com/a")
        assert not_found is None

    def test_get_for_event(self):
        self.engine.register("test", "event.a", "https://example.com/a", workspace_id="ws_1")
        self.engine.register("test", "event.b", "https://example.com/b", workspace_id="ws_1")

        results = self.engine.get_for_event("event.a", workspace_id="ws_1")
        assert len(results) == 1

        results = self.engine.get_for_event("event.c")
        assert len(results) == 0

    def test_get_for_event_different_workspace(self):
        self.engine.register("test", "event.a", "https://example.com/a", workspace_id="ws_1")
        results = self.engine.get_for_event("event.a", workspace_id="ws_2")
        assert len(results) == 0

    def test_inactive_webhook_excluded(self):
        reg = self.engine.register("test", "event.a", "https://example.com/a")
        reg.is_active = False
        results = self.engine.get_for_event("event.a")
        assert len(results) == 0

    def test_sign_payload(self):
        sig = self.engine._sign_payload(b'{"key":"value"}', "secret123")
        assert len(sig) == 64  # SHA256 hex digest
        assert isinstance(sig, str)

    def test_sign_payload_empty_secret(self):
        sig = self.engine._sign_payload(b'{}', "")
        assert sig == ""

    def test_list_all(self):
        self.engine.register("test", "e1", "https://example.com/1")
        self.engine.register("test", "e2", "https://example.com/2")
        assert len(self.engine.list_all()) == 2

    def test_delivery_log(self):
        from unittest.mock import patch
        self.engine._max_retries = 1
        self.engine._retry_delay = 0
        with patch("requests.post") as mock_post:
            mock_post.side_effect = Exception("mock failure")
            self.engine.register("test", "test.event", "https://example.com/hook")
            self.engine.dispatch("test.event", {"msg": "hello"})
            assert mock_post.called
            log = self.engine.get_deliveries()
            assert len(log) == 1
            assert log[0]["status"] == "failed"

    def test_get_deliveries(self):
        log = self.engine.get_deliveries()
        assert isinstance(log, list)


# ═══════════════════════════════════════════════════════════
# Plugin Settings Store Tests
# ═══════════════════════════════════════════════════════════

class TestPluginSettings:
    """Test per-plugin settings store."""

    def setup_method(self):
        clear_settings_cache()

    def teardown_method(self):
        clear_settings_cache()

    def test_get_default_when_not_set(self):
        ps = PluginSettings("test_plugin", workspace_id="ws_1")
        val = ps.get("nonexistent", default=42)
        assert val == 42

    def test_set_and_get(self):
        ps = PluginSettings("test_plugin", workspace_id="ws_1")
        ps.set("threshold", 15)
        assert ps.get("threshold") == 15

    def test_set_many(self):
        ps = PluginSettings("test_plugin", workspace_id="ws_1")
        ps.set_many({"a": 1, "b": 2, "c": 3})
        assert ps.get("a") == 1
        assert ps.get("b") == 2
        assert ps.get("c") == 3

    def test_delete(self):
        ps = PluginSettings("test_plugin", workspace_id="ws_1")
        ps.set("key", "value")
        ps.delete("key")
        assert ps.get("key") is None

    def test_all(self):
        ps = PluginSettings("test_plugin", workspace_id="ws_1")
        ps.set_many({"x": 10, "y": 20})
        all_settings = ps.all()
        assert all_settings["x"] == 10
        assert all_settings["y"] == 20

    def test_workspace_isolation(self):
        ps1 = PluginSettings("test", workspace_id="ws_1")
        ps2 = PluginSettings("test", workspace_id="ws_2")
        ps1.set("key", "from_ws1")
        ps2.set("key", "from_ws2")
        assert ps1.get("key") == "from_ws1"
        assert ps2.get("key") == "from_ws2"

    def test_plugin_isolation(self):
        ps1 = PluginSettings("plugin_a", workspace_id="ws_1")
        ps2 = PluginSettings("plugin_b", workspace_id="ws_1")
        ps1.set("key", "from_a")
        ps2.set("key", "from_b")
        assert ps1.get("key") == "from_a"
        assert ps2.get("key") == "from_b"

    def test_cache_key_uniqueness(self):
        from apps.rhinokhata.plugin_manager.plugin_settings import get_plugin_settings
        ps1 = get_plugin_settings("test", "ws_1")
        ps2 = get_plugin_settings("test", "ws_1")
        assert ps1 is ps2
        assert ps1.get("new_key") is None


# ═══════════════════════════════════════════════════════════
# Audit Bridge Tests
# ═══════════════════════════════════════════════════════════

class TestAuditBridge:
    """Test the plugin audit bridge."""

    def setup_method(self):
        self.bridge = AuditBridge()
        self.logged = []
        # Mock the audit service
        def mock_log_action(**kwargs):
            self.logged.append(kwargs)
        self.bridge._get_audit_service = lambda: mock_log_action
        self.bridge.enable()

    def test_log_event(self):
        self.bridge.log_event("test.event", {"workspace_id": "ws_1", "id": "123"})
        assert len(self.logged) == 1
        entry = self.logged[0]
        assert entry["action"] == "plugin.event.test.event"
        assert entry["entity_id"] == "123"

    def test_log_event_without_id(self):
        self.bridge.log_event("test.event", {"workspace_id": "ws_1"})
        assert self.logged[0]["entity_id"] == "test.event"

    def test_log_lifecycle(self):
        self.bridge.log_lifecycle("install", "inventory", version="1.0.0")
        assert len(self.logged) == 1
        entry = self.logged[0]
        assert entry["action"] == "plugin.lifecycle.install"
        assert entry["entity_id"] == "inventory"

    def test_log_lifecycle_with_details(self):
        self.bridge.log_lifecycle("enable", "core.auth", details={"reason": "manual"})
        assert self.logged[0]["details"]["reason"] == "manual"

    def test_disable_prevents_logging(self):
        self.bridge.disable()
        self.bridge.log_event("test.event", {"workspace_id": "ws_1"})
        assert len(self.logged) == 0

    def test_enable_restores_logging(self):
        self.bridge.disable()
        self.bridge.enable()
        self.bridge.log_event("test.event", {"workspace_id": "ws_1"})
        assert len(self.logged) == 1
