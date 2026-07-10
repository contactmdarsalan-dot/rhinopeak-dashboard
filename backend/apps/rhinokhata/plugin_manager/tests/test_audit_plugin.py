"""Integration tests for core.audit plugin."""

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


_models = _load_plugin_module("plugins/core.audit/models.py")
AuditLog = _models.AuditLog
AuditRetentionPolicy = _models.AuditRetentionPolicy


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


class TestAuditLog:
    def test_create(self):
        log = AuditLog.create(
            action="created", actor_name="Alice",
            entity_type="sale", entity_id="s1",
            description="Created sale #S001",
            workspace_id="ws_1",
        )
        assert log.action == "created"
        assert log.entity_type == "sale"
        assert log.severity == "info"

    def test_find_by_entity(self):
        AuditLog.create(action="created", entity_type="sale",
                        entity_id="s1", workspace_id="ws_1")
        AuditLog.create(action="updated", entity_type="sale",
                        entity_id="s1", workspace_id="ws_1")
        result = AuditLog.find(workspace_id="ws_1", entity_type="sale")
        assert result["total"] == 2

    def test_find_by_action(self):
        AuditLog.create(action="created", workspace_id="ws_1")
        AuditLog.create(action="deleted", workspace_id="ws_1")
        result = AuditLog.find(workspace_id="ws_1", action="created")
        assert result["total"] == 1

    def test_search(self):
        AuditLog.create(
            action="logged_in", actor_name="Alice",
            description="User logged in", workspace_id="ws_1",
        )
        result = AuditLog.find(workspace_id="ws_1", search="logged")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        AuditLog.create(action="created", workspace_id="ws_1")
        AuditLog.create(action="created", workspace_id="ws_2")
        assert AuditLog.find(workspace_id="ws_1")["total"] == 1


class TestAuditRetentionPolicy:
    def test_create(self):
        p = AuditRetentionPolicy.create(
            retention_days=365, auto_purge_enabled=True,
            workspace_id="ws_1",
        )
        assert p.retention_days == 365
        assert p.auto_purge_enabled

    def test_update(self):
        p = AuditRetentionPolicy.create(
            retention_days=180, workspace_id="ws_1",
        )
        p.retention_days = 365
        p.save()
        found = AuditRetentionPolicy.find_by_id(p._id)
        assert found.retention_days == 365
