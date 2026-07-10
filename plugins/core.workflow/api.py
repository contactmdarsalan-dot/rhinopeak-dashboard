"""
core.workflow — REST API
=========================
CRUD for workflow templates, instances, approval requests.
Exposes approve/reject/escalate operations.
"""

from datetime import datetime, timezone

from apps.rhinokhata.plugin_manager.sdk import api, event, response
from apps.rhinokhata.services.approval_service import (
    approve_document as mfg_approve,
    get_approval_status as mfg_status,
    list_pending_approvals as mfg_pending,
    reject_document as mfg_reject,
    submit_for_approval as mfg_submit,
)

from .models import ApprovalRequest, WorkflowInstance


# ── Workflow Templates ────────────────────────────────────

@api.get("/wf/templates", permission="core.workflow.view")
def list_templates(request):
    from .models import WorkflowTemplate

    workspace_id = request.GET.get("workspace_id")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    result = WorkflowTemplate.find(
        workspace_id=workspace_id, page=page, limit=limit
    )
    return response.ok(
        [t.to_dict() for t in result["items"]],
        meta={"page": result["page"], "limit": result["limit"],
              "total": result["total"], "pages": result["pages"]},
    )


@api.post("/wf/templates", permission="core.workflow.create")
def create_template(request):
    import json

    from .models import WorkflowTemplate, workflow_registry

    data = json.loads(request.body)
    tmpl = WorkflowTemplate.create(**data)
    workflow_registry.register(tmpl)
    return response.created(tmpl.to_dict())


@api.get("/wf/templates/{template_id}", permission="core.workflow.view")
def get_template(request, template_id):
    from .models import WorkflowTemplate

    tmpl = WorkflowTemplate.find_by_id(template_id)
    if not tmpl:
        return response.not_found("Workflow template not found")
    return response.ok(tmpl.to_dict())


@api.put("/wf/templates/{template_id}", permission="core.workflow.edit")
def update_template(request, template_id):
    import json

    from .models import WorkflowTemplate, workflow_registry

    tmpl = WorkflowTemplate.find_by_id(template_id)
    if not tmpl:
        return response.not_found("Workflow template not found")
    data = json.loads(request.body)
    for key, value in data.items():
        if hasattr(tmpl, key) and key not in ("_id", "created_at"):
            setattr(tmpl, key, value)
    tmpl.save()
    workflow_registry.register(tmpl)
    return response.ok(tmpl.to_dict())


@api.delete("/wf/templates/{template_id}", permission="core.workflow.delete")
def delete_template(request, template_id):
    from .models import WorkflowTemplate

    tmpl = WorkflowTemplate.find_by_id(template_id)
    if not tmpl:
        return response.not_found("Workflow template not found")
    tmpl.delete()
    return response.ok({"deleted": template_id})


# ── Workflow Instances ────────────────────────────────────

@api.get("/wf/instances", permission="core.workflow.view")
def list_instances(request):
    workspace_id = request.GET.get("workspace_id")
    status = request.GET.get("status")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    result = WorkflowInstance.find(**kwargs)
    return response.ok(
        [i.to_dict() for i in result["items"]],
        meta={"page": result["page"], "limit": result["limit"],
              "total": result["total"], "pages": result["pages"]},
    )


@api.post("/wf/instances", permission="core.workflow.create")
def create_instance(request):
    import json

    data = json.loads(request.body)
    inst = WorkflowInstance.create(**data)

    event.publish("core.workflow.approval.needed", {
        "workspace_id": data.get("workspace_id"),
        "instance_id": inst._id,
        "title": data.get("title", ""),
        "reference_type": data.get("reference_type", ""),
        "reference_id": data.get("reference_id", ""),
    })
    return response.created(inst.to_dict())


@api.get("/wf/instances/{instance_id}", permission="core.workflow.view")
def get_instance(request, instance_id):
    inst = WorkflowInstance.find_by_id(instance_id)
    if not inst:
        return response.not_found("Workflow instance not found")
    return response.ok(inst.to_dict())


@api.post("/wf/instances/{instance_id}/transition",
          permission="core.workflow.edit")
def transition_instance(request, instance_id):
    import json

    inst = WorkflowInstance.find_by_id(instance_id)
    if not inst:
        return response.not_found("Workflow instance not found")
    data = json.loads(request.body)
    new_state = data.get("to_state", "")
    if not inst.transition_to(new_state):
        return response.error(
            f"Cannot transition from '{inst.current_state}' to '{new_state}'",
            code="INVALID_TRANSITION",
        )
    return response.ok(inst.to_dict())


# ── Approval Requests ─────────────────────────────────────

@api.get("/wf/approvals", permission="core.workflow.view")
def list_approvals(request):
    workspace_id = request.GET.get("workspace_id")
    status = request.GET.get("status")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    result = ApprovalRequest.find(**kwargs)
    return response.ok(
        [a.to_dict() for a in result["items"]],
        meta={"page": result["page"], "limit": result["limit"],
              "total": result["total"], "pages": result["pages"]},
    )


@api.post("/wf/approvals/{approval_id}/approve",
          permission="core.workflow.approve")
def approve_request(request, approval_id):
    import json

    req = ApprovalRequest.find_by_id(approval_id)
    if not req:
        return response.not_found("Approval request not found")
    if req.status != "pending":
        return response.error(
            f"Cannot approve; status is '{req.status}'",
            code="INVALID_STATUS",
        )
    data = json.loads(request.body)
    req.approve(
        user_id=data.get("user_id", ""),
        user_name=data.get("user_name", ""),
        comments=data.get("comments", ""),
    )

    # Advance the workflow instance
    inst = WorkflowInstance.find_by_id(req.instance_id)
    if inst:
        next_level_remaining = ApprovalRequest.find(
            instance_id=req.instance_id,
            status="pending",
            page=1,
            limit=1,
        )
        if next_level_remaining["total"] == 0:
            inst.transition_to("approved")

    return response.ok(req.to_dict())


@api.post("/wf/approvals/{approval_id}/reject",
          permission="core.workflow.reject")
def reject_request(request, approval_id):
    import json

    req = ApprovalRequest.find_by_id(approval_id)
    if not req:
        return response.not_found("Approval request not found")
    if req.status != "pending":
        return response.error(
            f"Cannot reject; status is '{req.status}'",
            code="INVALID_STATUS",
        )
    data = json.loads(request.body)
    if not data.get("reason"):
        return response.error("Rejection reason is required", code="REASON_REQUIRED")
    req.reject(
        user_id=data.get("user_id", ""),
        user_name=data.get("user_name", ""),
        reason=data["reason"],
    )

    inst = WorkflowInstance.find_by_id(req.instance_id)
    if inst:
        inst.transition_to("rejected")

    return response.ok(req.to_dict())


# ── Pending Approvals (AI skill endpoint) ─────────────────

@api.get("/wf/approvals/pending/mine", permission="core.workflow.approve")
def my_pending_approvals(request):
    user_id = request.GET.get("user_id")
    role = request.GET.get("role")
    workspace_id = request.GET.get("workspace_id")

    if role:
        result = ApprovalRequest.find(
            workspace_id=workspace_id,
            role=role,
            status="pending",
            page=1,
            limit=100,
        )
    elif user_id:
        result = ApprovalRequest.find(
            workspace_id=workspace_id,
            assigned_to_id=user_id,
            status="pending",
            page=1,
            limit=100,
        )
    else:
        result = ApprovalRequest.find(
            workspace_id=workspace_id,
            status="pending",
            page=1,
            limit=100,
        )
    return response.ok([a.to_dict() for a in result["items"]])


# ── Escalation Rules ──────────────────────────────────────

@api.get("/wf/escalation-rules", permission="core.workflow.sla.manage")
def list_escalation_rules(request):
    from .models import EscalationRule

    workspace_id = request.GET.get("workspace_id")
    rules = EscalationRule.find(workspace_id=workspace_id, limit=200)
    return response.ok([r.to_dict() for r in rules["items"]])


@api.post("/wf/escalation-rules", permission="core.workflow.sla.manage")
def create_escalation_rule(request):
    import json

    from .models import EscalationRule

    data = json.loads(request.body)
    rule = EscalationRule.create(**data)
    return response.created(rule.to_dict())
