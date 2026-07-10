"""
core.workflow — Event Handlers
===============================
Listens for events that trigger workflow actions:
- inventory.stock.updated  → initiate QA workflow
- Escalation timeouts      → auto-escalate stale approvals
"""

import logging
from datetime import datetime, timedelta, timezone

from apps.rhinokhata.plugin_manager.sdk import event

from .models import ApprovalRequest, EscalationRule, WorkflowInstance

logger = logging.getLogger("rhinokhata.plugins.workflow.signals")


def on_stock_updated(data: dict):
    """When stock is updated, trigger a workflow if configured."""
    workspace_id = data.get("workspace_id")
    product_id = data.get("product_id")
    if not workspace_id or not product_id:
        return
    logger.info(f"Stock updated for {product_id}, checking workflow triggers")


def on_approval_needed(data: dict):
    """Create approval requests when a workflow instance needs approval."""
    workspace_id = data.get("workspace_id")
    instance_id = data.get("instance_id")
    if not workspace_id or not instance_id:
        return

    inst = WorkflowInstance.find_by_id(instance_id)
    if not inst:
        logger.warning(f"Workflow instance {instance_id} not found")
        return

    from .models import WorkflowTemplate

    tmpl = WorkflowTemplate.find_by_id(inst.template_id)
    if not tmpl:
        logger.warning(f"Template for instance {instance_id} not found")
        return

    for level in tmpl.approval_levels:
        sla_minutes = level.get("sla_minutes", tmpl.sla_minutes)
        now = datetime.now(timezone.utc)
        sla_deadline = (now + timedelta(minutes=sla_minutes)).isoformat()

        ApprovalRequest.create(
            instance_id=instance_id,
            template_id=inst.template_id,
            level=level["level"],
            role=level["role"],
            label=level.get("label", f"Level {level['level']} Approval"),
            request_title=f"{tmpl.name}: {inst.title}",
            status="pending",
            workspace_id=workspace_id,
            sla_minutes=sla_minutes,
            sla_deadline=sla_deadline,
        )


def on_sla_breach(data: dict):
    """Handle SLA breach — escalate or notify."""
    workspace_id = data.get("workspace_id")
    approval_id = data.get("approval_id")
    if not approval_id:
        return

    req = ApprovalRequest.find_by_id(approval_id)
    if not req:
        return

    req.sla_breached = True
    req.save()

    rules = EscalationRule.find(
        template_id=req.template_id,
        level=req.level,
        workspace_id=workspace_id,
        limit=10,
    )
    if rules["total"] > 0:
        rule = rules["items"][0]
        if req.escalation_count < rule.max_escalations:
            req.escalation_count += 1
            req.assigned_to_id = rule.escalate_to_user_id
            req.assigned_to_name = ""
            req.save()

            event.publish("core.workflow.escalated", {
                "workspace_id": workspace_id,
                "instance_id": req.instance_id,
                "approval_id": approval_id,
                "level": req.level,
                "escalation_count": req.escalation_count,
            })


def register_handlers():
    """Register event subscribers."""
    event.subscribe("inventory.stock.updated", {
        "plugin_id": "core.workflow",
        "handler": on_stock_updated,
    })
    event.subscribe("core.workflow.approval.needed", {
        "plugin_id": "core.workflow",
        "handler": on_approval_needed,
    })
