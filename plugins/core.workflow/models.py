"""
core.workflow — Data Models
============================
WorkflowTemplate:  Reusable workflow definition with states, transitions, roles
WorkflowInstance:  A running instance of a workflow template
ApprovalRequest:   An approval step within a workflow instance
EscalationRule:    Rules for auto-escalating stale approvals
SLAConfig:         SLA thresholds per workflow / state
"""

from datetime import datetime, timedelta, timezone
from typing import Optional

from apps.rhinokhata.plugin_manager.sdk import Field, Model
from apps.rhinokhata.services.approval_service import (
    approve_document as _approve_doc,
    list_pending_approvals as _list_pending,
    reject_document as _reject_doc,
    submit_for_approval as _submit_approval,
)


# ── WorkflowTemplate ─────────────────────────────────────

class WorkflowTemplate(Model):
    """Reusable workflow definition (state machine)."""

    __collection__ = "wf_templates"
    __search_fields__ = ["name", "description"]

    name: str = Field(str, required=True)
    description: str = Field(str, default="")
    category: str = Field(str, default="general")
    states: list = Field(list, default=[
        {"name": "draft", "label": "Draft", "initial": True},
        {"name": "pending_approval", "label": "Pending Approval"},
        {"name": "approved", "label": "Approved", "terminal": True},
        {"name": "rejected", "label": "Rejected", "terminal": True},
    ])
    transitions: list = Field(list, default=[
        {"from": "draft", "to": "pending_approval", "label": "Submit"},
        {"from": "pending_approval", "to": "approved", "label": "Approve"},
        {"from": "pending_approval", "to": "rejected", "label": "Reject"},
        {"from": "rejected", "to": "draft", "label": "Resubmit"},
    ])
    approval_levels: list = Field(list, default=[
        {"level": 1, "role": "manager", "label": "Manager Approval"},
    ])
    sla_minutes: int = Field(int, default=1440)
    escalation_levels: int = Field(int, default=0)
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── WorkflowInstance ──────────────────────────────────────

class WorkflowInstance(Model):
    """A running instance of a workflow template."""

    __collection__ = "wf_instances"
    __search_fields__ = ["title", "reference_type"]

    template_id: str = Field(str, required=True)
    title: str = Field(str, required=True)
    reference_type: str = Field(str, default="")
    reference_id: str = Field(str, default="")
    current_state: str = Field(str, default="draft")
    status: str = Field(str, default="active")
    initiator_id: str = Field(str, required=True)
    initiator_name: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    sla_deadline: Optional[str] = Field(default=None)
    sla_breached: bool = Field(bool, default=False)
    data: dict = Field(dict, default={})
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
    completed_at: Optional[str] = Field(default=None)

    def transition_to(self, new_state: str) -> bool:
        """Validate and apply a state transition."""
        return workflow_registry.transition(self, new_state)


# ── ApprovalRequest ───────────────────────────────────────

class ApprovalRequest(Model):
    """An approval step within a workflow instance."""

    __collection__ = "wf_approvals"
    __search_fields__ = ["request_title"]

    instance_id: str = Field(str, required=True)
    template_id: str = Field(str, required=True)
    level: int = Field(int, required=True)
    role: str = Field(str, required=True)
    label: str = Field(str, default="")
    request_title: str = Field(str, required=True)
    status: str = Field(str, default="pending")
    assigned_to_id: str = Field(str, default="")
    assigned_to_name: str = Field(str, default="")
    approved_by_id: Optional[str] = Field(default=None)
    approved_by_name: Optional[str] = Field(default=None)
    approved_at: Optional[str] = Field(default=None)
    comments: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    sla_minutes: int = Field(int, default=1440)
    sla_deadline: Optional[str] = Field(default=None)
    sla_breached: bool = Field(bool, default=False)
    escalation_count: int = Field(int, default=0)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

    def approve(self, user_id: str, user_name: str,
                comments: str = "") -> "ApprovalRequest":
        """Approve this request and advance the workflow instance."""
        from apps.rhinokhata.plugin_manager.sdk import event

        self.status = "approved"
        self.approved_by_id = user_id
        self.approved_by_name = user_name
        self.approved_at = datetime.now(timezone.utc).isoformat()
        self.comments = comments
        self.save()

        event.publish("core.workflow.approval.granted", {
            "workspace_id": self.workspace_id,
            "instance_id": self.instance_id,
            "request_id": self._id,
            "level": self.level,
            "approved_by": user_name,
            "comments": comments,
        })
        return self

    def reject(self, user_id: str, user_name: str,
               reason: str) -> "ApprovalRequest":
        """Reject this request and reject the entire workflow instance."""
        from apps.rhinokhata.plugin_manager.sdk import event

        self.status = "rejected"
        self.approved_by_id = user_id
        self.approved_by_name = user_name
        self.approved_at = datetime.now(timezone.utc).isoformat()
        self.comments = reason
        self.save()

        event.publish("core.workflow.approval.rejected", {
            "workspace_id": self.workspace_id,
            "instance_id": self.instance_id,
            "request_id": self._id,
            "level": self.level,
            "rejected_by": user_name,
            "reason": reason,
        })
        return self


# ── EscalationRule ─────────────────────────────────────────

class EscalationRule(Model):
    """Rule for auto-escalating stale approval requests."""

    __collection__ = "wf_escalation_rules"

    template_id: str = Field(str, required=True)
    level: int = Field(int, required=True)
    escalate_after_minutes: int = Field(int, default=1440)
    escalate_to_role: str = Field(str, default="")
    escalate_to_user_id: str = Field(str, default="")
    max_escalations: int = Field(int, default=3)
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── SLAConfig ──────────────────────────────────────────────

class SLAConfig(Model):
    """SLA thresholds per workflow or state."""

    __collection__ = "wf_sla_configs"

    template_id: str = Field(str, required=True)
    from_state: str = Field(str, default="")
    to_state: str = Field(str, default="")
    sla_minutes: int = Field(int, default=1440)
    notification_before_minutes: int = Field(int, default=60)
    breach_action: str = Field(str, default="escalate")
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)


# ── Workflow Registry ─────────────────────────────────────

class WorkflowRegistry:
    """In-memory registry of workflow templates and transitions."""

    def __init__(self):
        self._templates: dict[str, WorkflowTemplate] = {}

    def register(self, template: WorkflowTemplate) -> None:
        self._templates[template._id or template.name] = template

    def get(self, template_id: str) -> Optional[WorkflowTemplate]:
        return self._templates.get(template_id)

    def transition(self, instance: WorkflowInstance,
                   new_state: str) -> bool:
        template = self.get(instance.template_id)
        if not template:
            return False
        valid = any(
            t["from"] == instance.current_state and t["to"] == new_state
            for t in template.transitions
        )
        if not valid:
            return False
        instance.current_state = new_state
        if any(
            s.get("terminal") and s["name"] == new_state
            for s in template.states
        ):
            instance.status = "completed"
            instance.completed_at = datetime.now(timezone.utc).isoformat()

        from apps.rhinokhata.plugin_manager.sdk import event

        instance.save()
        event.publish("core.workflow.completed" if instance.status == "completed"
                       else "core.workflow.transition", {
            "workspace_id": instance.workspace_id,
            "instance_id": instance._id,
            "from": instance.current_state,
            "to": new_state,
            "status": instance.status,
        })
        return True


workflow_registry = WorkflowRegistry()
