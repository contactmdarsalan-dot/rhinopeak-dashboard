"""Integration tests for core.settings plugin."""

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


_models = _load_plugin_module("plugins/core.settings/models.py")
WorkspaceSetting = _models.WorkspaceSetting
FeatureFlag = _models.FeatureFlag
Localization = _models.Localization
BrandingConfig = _models.BrandingConfig


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


class TestWorkspaceSetting:
    def test_create(self):
        s = WorkspaceSetting.create(
            key="company_name", value="Acme Corp",
            category="general", workspace_id="ws_1",
        )
        assert s.key == "company_name"
        assert s.value == "Acme Corp"

    def test_update(self):
        s = WorkspaceSetting.create(key="theme", value="dark", workspace_id="ws_1")
        s.value = "light"
        s.save()
        found = WorkspaceSetting.find_by_id(s._id)
        assert found.value == "light"

    def test_workspace_isolation(self):
        WorkspaceSetting.create(key="key1", value="v1", workspace_id="ws_1")
        WorkspaceSetting.create(key="key1", value="v2", workspace_id="ws_2")
        assert WorkspaceSetting.find(workspace_id="ws_1")["total"] == 1


class TestFeatureFlag:
    def test_create(self):
        f = FeatureFlag.create(
            key="new_dashboard", name="New Dashboard",
            enabled=False, workspace_id="ws_1",
        )
        assert not f.enabled
        assert f.key == "new_dashboard"

    def test_enable(self):
        f = FeatureFlag.create(key="beta", enabled=False, workspace_id="ws_1")
        f.enabled = True
        f.save()
        found = FeatureFlag.find_by_id(f._id)
        assert found.enabled


class TestLocalization:
    def test_create(self):
        l = Localization.create(
            locale="ne", date_format="YYYY-MM-DD",
            timezone="Asia/Kathmandu", currency="NPR",
            workspace_id="ws_1",
        )
        assert l.locale == "ne"
        assert l.currency == "NPR"

    def test_defaults(self):
        l = Localization.create(workspace_id="ws_1")
        assert l.locale == "en"
        assert l.timezone == "Asia/Kolkata"


class TestBrandingConfig:
    def test_create(self):
        b = BrandingConfig.create(
            company_name="RhinoKhata",
            primary_color="#2563eb",
            workspace_id="ws_1",
        )
        assert b.company_name == "RhinoKhata"
        assert b.primary_color == "#2563eb"

    def test_update_colors(self):
        b = BrandingConfig.create(workspace_id="ws_1")
        b.accent_color = "#ff0000"
        b.save()
        found = BrandingConfig.find_by_id(b._id)
        assert found.accent_color == "#ff0000"
