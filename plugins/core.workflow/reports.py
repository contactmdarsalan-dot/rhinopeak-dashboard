"""
core.workflow — Reports
========================
"""

from datetime import datetime, timezone

from apps.rhinokhata.plugin_manager.sdk import response

from .models import ApprovalRequest, WorkflowInstance


def pending_approvals_report(request):
    """Report: all pending approvals grouped by role."""
    workspace_id = request.GET.get("workspace_id")
    results = ApprovalRequest.find(
        workspace_id=workspace_id,
        status="pending",
        page=1,
        limit=500,
    )
    by_role = {}
    for req in results["items"]:
        role = req.role or "unassigned"
        by_role.setdefault(role, [])
        by_role[role].append(req.to_dict())
    return response.ok({
        "total_pending": results["total"],
        "by_role": by_role,
    })


def sla_breach_report(request):
    """Report: SLA breached approvals."""
    workspace_id = request.GET.get("workspace_id")
    results = ApprovalRequest.find(
        workspace_id=workspace_id,
        sla_breached=True,
        page=1,
        limit=500,
    )
    return response.ok({
        "total_breaches": results["total"],
        "breaches": [r.to_dict() for r in results["items"]],
    })


def workflow_activity_report(request):
    """Report: workflow instances grouped by status."""
    workspace_id = request.GET.get("workspace_id")
    instances = WorkflowInstance.find(
        workspace_id=workspace_id,
        page=1,
        limit=500,
    )
    by_status = {}
    for inst in instances["items"]:
        by_status.setdefault(inst.status, 0)
        by_status[inst.status] += 1
    return response.ok({
        "total": instances["total"],
        "by_status": by_status,
    })
