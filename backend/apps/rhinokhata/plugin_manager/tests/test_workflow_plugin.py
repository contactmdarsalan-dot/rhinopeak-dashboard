"""Integration tests for core.workflow plugin.

Uses importlib to load plugin modules (dots in directory names like
core.workflow prevent normal Python imports).
"""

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
    """Load a plugin module by filesystem path (handles dotted directory names)."""
    safe_name = module_path.replace("/", ".").replace("\\", ".").replace(".py", "")
    full_path = Path(__file__).resolve().parents[5] / module_path
    spec = importlib.util.spec_from_file_location(safe_name, str(full_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load module: {module_path}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = mod
    spec.loader.exec_module(mod)
    return mod


_models = _load_plugin_module("plugins/core.workflow/models.py")
WorkflowTemplate = _models.WorkflowTemplate
WorkflowInstance = _models.WorkflowInstance
ApprovalRequest = _models.ApprovalRequest
EscalationRule = _models.EscalationRule
SLAConfig = _models.SLAConfig
workflow_registry = _models.workflow_registry


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── WorkflowTemplate ─────────────────────────────────────

class TestWorkflowTemplate:
    def test_create_default(self):
        t = WorkflowTemplate.create(
            name="Expense Approval",
            workspace_id="ws_1",
        )
        assert t.name == "Expense Approval"
        assert len(t.states) == 4
        assert t.states[0]["initial"]
        assert t.approval_levels[0]["role"] == "manager"

    def test_create_custom(self):
        t = WorkflowTemplate.create(
            name="Leave",
            category="hr",
            approval_levels=[
                {"level": 1, "role": "manager", "label": "Manager"},
                {"level": 2, "role": "hr", "label": "HR"},
            ],
            sla_minutes=480,
            workspace_id="ws_1",
        )
        assert t.category == "hr"
        assert len(t.approval_levels) == 2
        assert t.sla_minutes == 480

    def test_workspace_isolation(self):
        WorkflowTemplate.create(name="WS1", workspace_id="ws_1")
        WorkflowTemplate.create(name="WS2", workspace_id="ws_2")
        assert WorkflowTemplate.find(workspace_id="ws_1")["total"] == 1
        assert WorkflowTemplate.find(workspace_id="ws_2")["total"] == 1


# ── WorkflowInstance ─────────────────────────────────────

class TestWorkflowInstance:
    def test_create(self):
        inst = WorkflowInstance.create(
            template_id="tpl_1",
            title="PR-001",
            initiator_id="user_1",
            initiator_name="Alice",
            workspace_id="ws_1",
        )
        assert inst.current_state == "draft"
        assert inst.status == "active"


# ── ApprovalRequest ──────────────────────────────────────

class TestApprovalRequest:
    def test_create(self):
        req = ApprovalRequest.create(
            instance_id="inst_1", template_id="tpl_1",
            level=1, role="manager", request_title="Test",
            workspace_id="ws_1",
        )
        assert req.status == "pending"

    def test_approve(self):
        req = ApprovalRequest.create(
            instance_id="i1", template_id="t1",
            level=1, role="manager", request_title="App Me",
            workspace_id="ws_1",
        )
        req.approve(user_id="u1", user_name="Bob")
        assert req.status == "approved"
        assert req.approved_by_id == "u1"

    def test_reject(self):
        req = ApprovalRequest.create(
            instance_id="i1", template_id="t1",
            level=1, role="manager", request_title="Rej Me",
            workspace_id="ws_1",
        )
        req.reject(user_id="u1", user_name="Bob", reason="Not needed")
        assert req.status == "rejected"
        assert req.comments == "Not needed"

    def test_pending_filter(self):
        req = ApprovalRequest.create(
            instance_id="i1", template_id="t1",
            level=1, role="manager", request_title="P1",
            workspace_id="ws_1",
        )
        req.approve(user_id="u1", user_name="U1")
        ApprovalRequest.create(
            instance_id="i2", template_id="t1",
            level=1, role="manager", request_title="P2",
            workspace_id="ws_1",
        )
        pending = ApprovalRequest.find(status="pending")
        assert pending["total"] == 1
        assert pending["items"][0].request_title == "P2"


# ── State Machine ────────────────────────────────────────

class TestStateMachine:
    def test_valid_transition(self):
        t = WorkflowTemplate.create(name="SM", workspace_id="ws_1")
        workflow_registry.register(t)
        inst = WorkflowInstance.create(
            template_id=t._id, title="SM Test",
            initiator_id="u1", workspace_id="ws_1",
        )
        assert inst.transition_to("pending_approval")

    def test_invalid_transition(self):
        t = WorkflowTemplate.create(name="SM2", workspace_id="ws_1")
        workflow_registry.register(t)
        inst = WorkflowInstance.create(
            template_id=t._id, title="Bad",
            initiator_id="u1", workspace_id="ws_1",
        )
        assert not inst.transition_to("nonexistent")

    def test_terminal_state(self):
        t = WorkflowTemplate.create(name="SM3", workspace_id="ws_1")
        workflow_registry.register(t)
        inst = WorkflowInstance.create(
            template_id=t._id, title="Terminal",
            initiator_id="u1", workspace_id="ws_1",
        )
        inst.transition_to("pending_approval")
        inst.transition_to("approved")
        found = WorkflowInstance.find_by_id(inst._id)
        assert found.status == "completed"
        assert found.completed_at is not None


# ── EscalationRule ──────────────────────────────────────

class TestEscalationRule:
    def test_create(self):
        r = EscalationRule.create(
            template_id="t1", level=1,
            escalate_after_minutes=60,
            escalate_to_role="senior_manager",
            max_escalations=3,
            workspace_id="ws_1",
        )
        assert r.escalate_after_minutes == 60
        assert r.max_escalations == 3


# ── SLAConfig ────────────────────────────────────────────

class TestSLAConfig:
    def test_create(self):
        s = SLAConfig.create(
            template_id="t1",
            from_state="pending_approval",
            to_state="approved",
            sla_minutes=240,
            breach_action="notify",
            workspace_id="ws_1",
        )
        assert s.sla_minutes == 240
