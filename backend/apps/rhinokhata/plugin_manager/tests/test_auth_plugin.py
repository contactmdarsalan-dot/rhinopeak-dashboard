"""Integration tests for core.auth plugin."""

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


_models = _load_plugin_module("plugins/core.auth/models.py")
AuthSession = _models.AuthSession
MFAConfig = _models.MFAConfig
SSOProvider = _models.SSOProvider
LoginAttempt = _models.LoginAttempt


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── AuthSession ─────────────────────────────────────────

class TestAuthSession:
    def test_create(self):
        s = AuthSession.create(
            user_id="u1", email="alice@test.com",
            user_agent="Mozilla/5.0", ip_address="192.168.1.1",
            workspace_id="ws_1", is_active=True,
        )
        assert s.user_id == "u1"
        assert s.email == "alice@test.com"
        assert s.is_active

    def test_find_by_user(self):
        AuthSession.create(user_id="u1", workspace_id="ws_1")
        AuthSession.create(user_id="u2", workspace_id="ws_1")
        result = AuthSession.find(user_id="u1")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        AuthSession.create(user_id="u1", workspace_id="ws_1")
        AuthSession.create(user_id="u2", workspace_id="ws_2")
        assert AuthSession.find(workspace_id="ws_1")["total"] == 1
        assert AuthSession.find(workspace_id="ws_2")["total"] == 1

    def test_deactivate_session(self):
        s = AuthSession.create(user_id="u1", workspace_id="ws_1")
        s.is_active = False
        s.save()
        found = AuthSession.find_by_id(s._id)
        assert not found.is_active


# ── MFAConfig ───────────────────────────────────────────

class TestMFAConfig:
    def test_create(self):
        c = MFAConfig.create(
            user_id="u1", email="alice@test.com",
            method="totp", is_enabled=True,
            workspace_id="ws_1",
        )
        assert c.method == "totp"
        assert c.is_enabled

    def test_find_by_user(self):
        MFAConfig.create(user_id="u1", workspace_id="ws_1")
        MFAConfig.create(user_id="u2", workspace_id="ws_1")
        result = MFAConfig.find(user_id="u1")
        assert result["total"] == 1

    def test_disable(self):
        c = MFAConfig.create(
            user_id="u1", method="totp",
            is_enabled=True, workspace_id="ws_1",
        )
        c.is_enabled = False
        c.save()
        found = MFAConfig.find_by_id(c._id)
        assert not found.is_enabled

    def test_multiple_methods(self):
        MFAConfig.create(user_id="u1", method="totp", workspace_id="ws_1")
        MFAConfig.create(user_id="u1", method="sms", workspace_id="ws_1")
        result = MFAConfig.find(user_id="u1")
        assert result["total"] == 2


# ── SSOProvider ────────────────────────────────────────

class TestSSOProvider:
    def test_create(self):
        p = SSOProvider.create(
            provider="google", label="Google Workspace",
            client_id="cli-123", client_secret="sec-456",
            workspace_id="ws_1",
        )
        assert p.provider == "google"
        assert p.is_enabled

    def test_find_by_provider(self):
        SSOProvider.create(provider="google", workspace_id="ws_1")
        result = SSOProvider.find(provider="google")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        SSOProvider.create(provider="google", workspace_id="ws_1")
        SSOProvider.create(provider="microsoft", workspace_id="ws_2")
        assert SSOProvider.find(workspace_id="ws_1")["total"] == 1
        assert SSOProvider.find(workspace_id="ws_2")["total"] == 1

    def test_allowed_domains(self):
        p = SSOProvider.create(
            provider="google",
            allowed_domains=["rhinokhata.com", "example.com"],
            workspace_id="ws_1",
        )
        assert "rhinokhata.com" in p.allowed_domains
        assert len(p.allowed_domains) == 2

    def test_disable_provider(self):
        p = SSOProvider.create(provider="google", workspace_id="ws_1")
        p.is_enabled = False
        p.save()
        found = SSOProvider.find_by_id(p._id)
        assert not found.is_enabled

    def test_search(self):
        SSOProvider.create(
            provider="google", label="Google Workspace",
            workspace_id="ws_1",
        )
        result = SSOProvider.find(workspace_id="ws_1", search="Google")
        assert result["total"] == 1


# ── LoginAttempt ────────────────────────────────────────

class TestLoginAttempt:
    def test_create_success(self):
        a = LoginAttempt.create(
            email="alice@test.com", ip_address="192.168.1.1",
            user_agent="Mozilla/5.0", success=True,
            workspace_id="ws_1",
        )
        assert a.email == "alice@test.com"
        assert a.success

    def test_create_failure(self):
        a = LoginAttempt.create(
            email="alice@test.com", ip_address="192.168.1.1",
            success=False, failure_reason="Invalid password",
            workspace_id="ws_1",
        )
        assert not a.success
        assert a.failure_reason == "Invalid password"

    def test_mfa_required(self):
        a = LoginAttempt.create(
            email="alice@test.com", success=True,
            mfa_required=True, workspace_id="ws_1",
        )
        assert a.mfa_required
        assert a.mfa_success is None

    def test_filter_by_success(self):
        LoginAttempt.create(email="a@t.com", success=True, workspace_id="ws_1")
        LoginAttempt.create(email="b@t.com", success=False, workspace_id="ws_1")
        all_attempts = LoginAttempt.find(workspace_id="ws_1")
        assert all_attempts["total"] == 2

    def test_workspace_isolation(self):
        LoginAttempt.create(email="a@t.com", success=True, workspace_id="ws_1")
        LoginAttempt.create(email="b@t.com", success=False, workspace_id="ws_2")
        assert LoginAttempt.find(workspace_id="ws_1")["total"] == 1
        assert LoginAttempt.find(workspace_id="ws_2")["total"] == 1

    def test_search_by_email(self):
        LoginAttempt.create(
            email="alice@test.com", ip_address="10.0.0.1",
            success=False, workspace_id="ws_1",
        )
        result = LoginAttempt.find(workspace_id="ws_1", search="alice")
        assert result["total"] == 1
