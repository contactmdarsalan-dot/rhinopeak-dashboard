"""Integration tests for core.users plugin."""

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


_models = _load_plugin_module("plugins/core.users/models.py")
UserProfile = _models.UserProfile
Role = _models.Role
Team = _models.Team


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── UserProfile ─────────────────────────────────────────

class TestUserProfile:
    def test_create(self):
        u = UserProfile.create(
            user_id="u1", email="alice@test.com",
            display_name="Alice", role_name="manager",
            workspace_id="ws_1",
        )
        assert u.email == "alice@test.com"
        assert u.role_name == "manager"
        assert u.is_active

    def test_find_by_workspace(self):
        UserProfile.create(user_id="u1", email="a@t.com",
                           workspace_id="ws_1")
        UserProfile.create(user_id="u2", email="b@t.com",
                           workspace_id="ws_2")
        result = UserProfile.find(workspace_id="ws_1")
        assert result["total"] == 1

    def test_find_by_role(self):
        UserProfile.create(user_id="u1", email="a@t.com",
                           role_name="manager", workspace_id="ws_1")
        UserProfile.create(user_id="u2", email="b@t.com",
                           role_name="viewer", workspace_id="ws_1")
        result = UserProfile.find(workspace_id="ws_1", role_name="manager")
        assert result["total"] == 1

    def test_search(self):
        UserProfile.create(user_id="u1", email="alice@test.com",
                           display_name="Alice", workspace_id="ws_1")
        result = UserProfile.find(workspace_id="ws_1", search="Alice")
        assert result["total"] == 1

    def test_deactivate(self):
        u = UserProfile.create(user_id="u1", email="a@t.com",
                               workspace_id="ws_1")
        u.is_active = False
        u.save()
        found = UserProfile.find_by_id(u._id)
        assert not found.is_active


# ── Role ─────────────────────────────────────────────────

class TestRole:
    def test_create(self):
        r = Role.create(
            name="editor", label="Editor",
            permissions=["inventory.edit", "sales.edit"],
            workspace_id="ws_1",
        )
        assert r.name == "editor"
        assert len(r.permissions) == 2
        assert not r.is_system_role

    def test_system_role(self):
        r = Role.create(
            name="admin", label="Admin",
            permissions=["*"], is_system_role=True,
            workspace_id="ws_1",
        )
        assert r.is_system_role

    def test_defaults(self):
        defaults = Role.get_defaults()
        names = [d["name"] for d in defaults]
        assert "owner" in names
        assert "admin" in names
        assert "manager" in names
        assert "accountant" in names
        assert "viewer" in names

    def test_workspace_isolation(self):
        Role.create(name="custom_role", workspace_id="ws_1")
        Role.create(name="custom_role", workspace_id="ws_2")
        assert Role.find(workspace_id="ws_1")["total"] == 1
        assert Role.find(workspace_id="ws_2")["total"] == 1


# ── Team ─────────────────────────────────────────────────

class TestTeam:
    def test_create(self):
        t = Team.create(
            name="Engineering",
            description="Engineering team",
            workspace_id="ws_1",
        )
        assert t.name == "Engineering"
        assert len(t.member_ids) == 0

    def test_add_member(self):
        t = Team.create(name="Sales", workspace_id="ws_1")
        assert t.add_member("u1")
        assert not t.add_member("u1")  # Duplicate
        assert len(t.member_ids) == 1

    def test_remove_member(self):
        t = Team.create(name="HR", workspace_id="ws_1")
        t.add_member("u1")
        t.add_member("u2")
        assert t.remove_member("u1")
        assert not t.remove_member("u1")  # Already removed
        assert len(t.member_ids) == 1

    def test_search(self):
        Team.create(name="Engineering", workspace_id="ws_1")
        result = Team.find(workspace_id="ws_1", search="Engineer")
        assert result["total"] == 1
