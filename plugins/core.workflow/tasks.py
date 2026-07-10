"""
core.workflow — Background Tasks
=================================
- SLA breach checker (runs every 5 min via cron)
- Auto-escalation of stale approvals
"""

import logging
from datetime import datetime, timezone

from apps.rhinokhata.plugin_manager.sdk import event

from .models import ApprovalRequest

logger = logging.getLogger("rhinokhata.plugins.workflow.tasks")


def check_sla_breaches():
    """Check all pending approvals for SLA deadline breaches."""
    now = datetime.now(timezone.utc)
    breached = ApprovalRequest.find(
        status="pending",
        sla_breached=False,
        page=1,
        limit=500,
    )
    for req in breached["items"]:
        if req.sla_deadline and req.sla_deadline <= now.isoformat():
            req.sla_breached = True
            req.save()

            event.publish("core.workflow.sla.breached", {
                "workspace_id": req.workspace_id,
                "instance_id": req.instance_id,
                "approval_id": req._id,
                "level": req.level,
                "sla_deadline": req.sla_deadline,
            })
            logger.info(f"SLA breached for approval {req._id}")


def process_escalations():
    """Run escalation rules for breached approvals."""
    breached = ApprovalRequest.find(
        status="pending",
        sla_breached=True,
        page=1,
        limit=500,
    )
    for req in breached["items"]:
        event.publish("core.workflow.sla.breached", {
            "workspace_id": req.workspace_id,
            "instance_id": req.instance_id,
            "approval_id": req._id,
            "level": req.level,
        })
