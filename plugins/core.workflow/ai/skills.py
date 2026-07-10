"""
core.workflow — AI Skills
==========================

Skills registered in the AI gateway:
1. "What needs my approval?"  — list pending approvals for a user
2. "Approve {request_id}"     — approve a specific request by ID
"""

from apps.rhinokhata.plugin_manager.sdk import response

from ..models import ApprovalRequest


def what_needs_my_approval(params: dict, user_context: dict) -> dict:
    """AI skill: list pending approval requests for the current user."""
    workspace_id = user_context.get("workspace_id")
    user_id = user_context.get("user_id")
    role = user_context.get("role")

    kwargs = {"workspace_id": workspace_id, "status": "pending", "page": 1,
              "limit": 50}
    if role:
        kwargs["role"] = role
    elif user_id:
        kwargs["assigned_to_id"] = user_id

    result = ApprovalRequest.find(**kwargs)
    items = result["items"]

    if not items:
        return {
            "success": True,
            "message": "You have no pending approval requests.",
            "data": [],
        }

    lines = [f"You have {len(items)} pending approval(s):"]
    for req in items[:10]:
        lines.append(
            f"  • {req.request_title} "
            f"(ID: {req._id}, Level: {req.level}, "
            f"Role: {req.role})"
        )
    if len(items) > 10:
        lines.append(f"  ... and {len(items) - 10} more")

    return {
        "success": True,
        "message": "\n".join(lines),
        "data": [req.to_dict() for req in items],
    }


def approve_request(params: dict, user_context: dict) -> dict:
    """AI skill: approve a specific approval request by ID."""
    request_id = params.get("request_id")
    if not request_id:
        return {
            "success": False,
            "message": "Please provide a request_id parameter.",
        }

    req = ApprovalRequest.find_by_id(request_id)
    if not req:
        return {
            "success": False,
            "message": f"Approval request '{request_id}' not found.",
        }

    if req.status != "pending":
        return {
            "success": False,
            "message": f"Cannot approve; status is '{req.status}'.",
        }

    user_name = user_context.get("name", "AI Assistant")
    req.approve(
        user_id=user_context.get("user_id", "ai"),
        user_name=user_name,
        comments="Approved via AI assistant",
    )

    return {
        "success": True,
        "message": f"Approval request '{request_id}' has been approved by {user_name}.",
        "data": req.to_dict(),
    }


skills = {
    "what_needs_my_approval": {
        "handler": what_needs_my_approval,
        "description": "Lists all pending approval requests for the current user",
    },
    "approve_request": {
        "handler": approve_request,
        "description": "Approve a pending approval request by ID",
    },
}
