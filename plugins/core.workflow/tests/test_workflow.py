"""Comprehensive test suite for core.workflow plugin."""

import json
from datetime import datetime, timedelta, timezone

import pytest

from apps.rhinokhata.plugin_manager.sdk import (
    InMemoryStorageBackend,
    reset_storage_backend,
    set_storage_backend,
)
from apps.rhinokhata.plugin_manager.event_bus import reset_event_bus
from apps.rhinokhata.plugin_manager.cron import reset_scheduler
from apps.rhinokhata.plugin_manager.registry import registry

from plugins.core.workflow.models import (
    ApprovalRequest,
    EscalationRule,
    SLAConfig,
    WorkflowInstance,
    WorkflowRegistry,
    WorkflowTemplate,
    workflow_registry,
)


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    workflow_registry._templates.clear()
    yield


# ═══════════════════════════════════════════════════════════
# WorkflowTemplate Tests
# ═══════════════════════════════════════════════════════════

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
        assert t.sla_minutes == 1440

    def test_create_custom(self):
        t = WorkflowTemplate.create(
            name="Leave Request",
            description="Employee leave approval",
            category="hr",
            states=[
                {"name": "submitted", "label": "Submitted", "initial": True},
                {"name": "approved_by_manager", "label": "Manager Approved"},
                {"name": "approved", "label": "Approved", "terminal": True},
                {"name": "rejected", "label": "Rejected", "terminal": True},
            ],
            transitions=[
                {"from": "submitted", "to": "approved_by_manager", "label": "Manager Approve"},
                {"from": "approved_by_manager", "to": "approved", "label": "HR Approve"},
                {"from": "submitted", "to": "rejected", "label": "Reject"},
            ],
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

    def test_find_by_name(self):
        WorkflowTemplate.create(name="PO Approval", workspace_id="ws_1")
        results = WorkflowTemplate.find(workspace_id="ws_1", search="PO")
        assert results["total"] >= 1

    def test_update_template(self):
        t = WorkflowTemplate.create(name="Initial", workspace_id="ws_1")
        t.name = "Updated"
        t.save()
        found = WorkflowTemplate.find_by_id(t._id)
        assert found.name == "Updated"

    def test_delete_template(self):
        t = WorkflowTemplate.create(name="Temp", workspace_id="ws_1")
        t_id = t._id
        assert WorkflowTemplate.find_by_id(t_id) is not None
        t.delete()
        assert WorkflowTemplate.find_by_id(t_id) is None

    def test_workspace_isolation(self):
        WorkflowTemplate.create(name="WS1 Template", workspace_id="ws_1")
        WorkflowTemplate.create(name="WS2 Template", workspace_id="ws_2")
        r1 = WorkflowTemplate.find(workspace_id="ws_1")
        r2 = WorkflowTemplate.find(workspace_id="ws_2")
        assert r1["total"] == 1
        assert r2["total"] == 1


# ═══════════════════════════════════════════════════════════
# WorkflowInstance Tests
# ═══════════════════════════════════════════════════════════

class TestWorkflowInstance:
    def test_create_instance(self):
        inst = WorkflowInstance.create(
            template_id="tpl_1",
            title="PR-001 Approval",
            initiator_id="user_1",
            initiator_name="Alice",
            workspace_id="ws_1",
        )
        assert inst.current_state == "draft"
        assert inst.status == "active"

    def test_instance_search(self):
        WorkflowInstance.create(
            template_id="tpl_1", title="PR-001", initiator_id="u1",
            reference_type="purchase_request", reference_id="PR-001",
            workspace_id="ws_1",
        )
        results = WorkflowInstance.find(workspace_id="ws_1", search="PR-001")
        assert results["total"] >= 1

    def test_sla_deadline_assignment(self):
        now = datetime.now(timezone.utc)
        deadline = (now + timedelta(hours=24)).isoformat()
        inst = WorkflowInstance.create(
            template_id="tpl_1", title="SLA Test",
            initiator_id="u1", workspace_id="ws_1",
            sla_deadline=deadline,
        )
        assert inst.sla_deadline == deadline
        assert not inst.sla_breached

    def test_complete_instance(self):
        inst = WorkflowInstance.create(
            template_id="tpl_1", title="Complete Test",
            initiator_id="u1", workspace_id="ws_1",
        )
        assert inst.completed_at is None
        inst.status = "completed"
        inst.completed_at = datetime.now(timezone.utc).isoformat()
        inst.save()
        found = WorkflowInstance.find_by_id(inst._id)
        assert found.status == "completed"
        assert found.completed_at is not None


# ═══════════════════════════════════════════════════════════
# WorkflowRegistry & State Machine Tests
# ═══════════════════════════════════════════════════════════

class TestStateMachine:
    def test_register_template(self):
        t = WorkflowTemplate.create(name="Test SM", workspace_id="ws_1")
        workflow_registry.register(t)
        assert workflow_registry.get(t._id) is not None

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
            template_id=t._id, title="Bad Trans",
            initiator_id="u1", workspace_id="ws_1",
        )
        assert not inst.transition_to("nonexistent")

    def test_terminal_state_marks_completed(self):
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

    def test_rejected_transition(self):
        t = WorkflowTemplate.create(name="SM4", workspace_id="ws_1")
        workflow_registry.register(t)
        inst = WorkflowInstance.create(
            template_id=t._id, title="Reject Test",
            initiator_id="u1", workspace_id="ws_1",
        )
        inst.transition_to("pending_approval")
        inst.transition_to("rejected")
        found = WorkflowInstance.find_by_id(inst._id)
        assert found.status == "completed"


# ═══════════════════════════════════════════════════════════
# ApprovalRequest Tests
# ═══════════════════════════════════════════════════════════

class TestApprovalRequest:
    def test_create_approval(self):
        req = ApprovalRequest.create(
            instance_id="inst_1",
            template_id="tpl_1",
            level=1,
            role="manager",
            label="Manager Approval",
            request_title="Test Approval",
            workspace_id="ws_1",
        )
        assert req.status == "pending"
        assert req.level == 1
        assert req.escalation_count == 0

    def test_approve_request(self):
        req = ApprovalRequest.create(
            instance_id="inst_1", template_id="tpl_1",
            level=1, role="manager", request_title="App Me",
            workspace_id="ws_1",
        )
        req.approve(user_id="u1", user_name="Bob")
        assert req.status == "approved"
        assert req.approved_by_id == "u1"
        assert req.approved_at is not None

    def test_reject_request(self):
        req = ApprovalRequest.create(
            instance_id="inst_1", template_id="tpl_1",
            level=1, role="manager", request_title="Rej Me",
            workspace_id="ws_1",
        )
        req.reject(user_id="u1", user_name="Bob", reason="Not needed")
        assert req.status == "rejected"
        assert req.comments == "Not needed"

    def test_sla_breach_flag(self):
        req = ApprovalRequest.create(
            instance_id="inst_1", template_id="tpl_1",
            level=1, role="manager", request_title="SLA Test",
            workspace_id="ws_1",
        )
        assert not req.sla_breached
        req.sla_breached = True
        req.save()
        found = ApprovalRequest.find_by_id(req._id)
        assert found.sla_breached

    def test_escalation_count(self):
        req = ApprovalRequest.create(
            instance_id="inst_1", template_id="tpl_1",
            level=1, role="manager", request_title="Esc Test",
            workspace_id="ws_1",
        )
        assert req.escalation_count == 0
        req.escalation_count = 2
        req.save()
        found = ApprovalRequest.find_by_id(req._id)
        assert found.escalation_count == 2

    def test_multiple_levels(self):
        for level in [1, 2]:
            ApprovalRequest.create(
                instance_id="inst_multi", template_id="tpl_1",
                level=level, role="manager" if level == 1 else "hr",
                request_title=f"Level {level}",
                workspace_id="ws_1",
            )
        results = ApprovalRequest.find(instance_id="inst_multi")
        assert results["total"] == 2

    def test_pending_only_query(self):
        ApprovalRequest.create(
            instance_id="i1", template_id="t1",
            level=1, role="manager", request_title="P1",
            workspace_id="ws_1",
        )
        req = ApprovalRequest.find(instance_id="i1")["items"][0]
        req.approve(user_id="u1", user_name="U1")
        ApprovalRequest.create(
            instance_id="i2", template_id="t1",
            level=1, role="manager", request_title="P2",
            workspace_id="ws_1",
        )
        pending = ApprovalRequest.find(status="pending")
        assert pending["total"] == 1
        assert pending["items"][0].request_title == "P2"


# ═══════════════════════════════════════════════════════════
# EscalationRule Tests
# ═══════════════════════════════════════════════════════════

class TestEscalationRule:
    def test_create_rule(self):
        r = EscalationRule.create(
            template_id="tpl_1",
            level=1,
            escalate_after_minutes=60,
            escalate_to_role="senior_manager",
            max_escalations=3,
            workspace_id="ws_1",
        )
        assert r.escalate_after_minutes == 60
        assert r.max_escalations == 3
        assert r.is_active

    def test_rule_workspace_isolation(self):
        EscalationRule.create(template_id="t1", level=1,
                              workspace_id="ws_1")
        EscalationRule.create(template_id="t1", level=1,
                              workspace_id="ws_2")
        r1 = EscalationRule.find(workspace_id="ws_1")
        r2 = EscalationRule.find(workspace_id="ws_2")
        assert r1["total"] == 1
        assert r2["total"] == 1


# ═══════════════════════════════════════════════════════════
# SLAConfig Tests
# ═══════════════════════════════════════════════════════════

class TestSLAConfig:
    def test_create_sla(self):
        s = SLAConfig.create(
            template_id="tpl_1",
            from_state="pending_approval",
            to_state="approved",
            sla_minutes=240,
            breach_action="notify",
            workspace_id="ws_1",
        )
        assert s.sla_minutes == 240
        assert s.breach_action == "notify"

    def test_notification_before(self):
        s = SLAConfig.create(
            template_id="tpl_1",
            notification_before_minutes=30,
            workspace_id="ws_1",
        )
        assert s.notification_before_minutes == 30
