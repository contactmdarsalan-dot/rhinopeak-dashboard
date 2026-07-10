from __future__ import annotations

from typing import Any

from django.http import StreamingHttpResponse
import json

from . import get, post
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.services.onboarding_service import (
    detect_business_context,
    preview_blueprint_install,
    start_workspace_creation,
    get_progress,
)


@get(["onboarding", "detect"])
def onboarding_detect(request, body, user, **params):
    """Auto-detect business context (timezone, currency, country, etc.)."""
    context = detect_business_context(request)
    return {"detected": context}


@post(["onboarding", "blueprint-preview"])
def onboarding_blueprint_preview(request, body, user, **params):
    """Preview what will be installed for a given blueprint + business size."""
    payload = body or {}
    blueprint_slug = payload.get("blueprint_slug")
    if not blueprint_slug:
        raise AppError(400, "blueprint_slug is required.")
    business_size = payload.get("business_size")

    preview = preview_blueprint_install(blueprint_slug, business_size)
    return {"preview": preview}


@post(["onboarding", "install"])
def onboarding_install(request, body, user, **params):
    """Start async workspace creation with blueprint installation.

    Body:
      {
        "blueprint_slug": "hotel",
        "org": { "businessName": "...", "email": "...", ... },
        "business_size": "small",
        "goals": ["track_sales", "manage_inventory"]
      }

    Returns a task_id for SSE progress polling.
    """
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found.")

    payload = body or {}
    blueprint_slug = payload.get("blueprint_slug")
    if not blueprint_slug:
        raise AppError(400, "blueprint_slug is required.")
    org_data = payload.get("org", {})
    business_size = payload.get("business_size")
    goals = payload.get("goals")

    task_id = start_workspace_creation(
        workspace_id=workspace_id,
        blueprint_slug=blueprint_slug,
        org_data=org_data,
        business_size=business_size,
        goals=goals,
        user_name=user.get("name", "Owner"),
    )

    return {
        "taskId": task_id,
        "status": "started",
        "progressUrl": f"/api/onboarding/progress/{task_id}",
        "sseUrl": f"/api/onboarding/progress/{task_id}/sse",
    }


@get(["onboarding", "progress", ":task_id"])
def onboarding_progress(request, body, user, task_id, **params):
    """Poll progress of an onboarding task."""
    progress = get_progress(task_id)
    if not progress:
        raise AppError(404, "Task not found.")
    return {"progress": progress}


@get(["onboarding", "progress", ":task_id", "sse"])
def onboarding_progress_sse(request, body, user, task_id, **params):
    """SSE stream for real-time onboarding progress."""
    progress = get_progress(task_id)
    if not progress:
        raise AppError(404, "Task not found.")

    def event_stream():
        last_step_count = 0
        while True:
            try:
                current = get_progress(task_id)
                if not current:
                    yield f"event: error\ndata: {json.dumps({'message': 'Task not found'})}\n\n"
                    break

                steps = current.get("steps", [])
                if len(steps) > last_step_count:
                    for step in steps[last_step_count:]:
                        yield f"event: step\ndata: {json.dumps(step)}\n\n"
                    last_step_count = len(steps)

                yield f"event: progress\ndata: {json.dumps({'progress': current.get('progress', 0), 'currentStep': current.get('currentStep', '')})}\n\n"

                if current.get("status") in ("completed", "error"):
                    yield f"event: done\ndata: {json.dumps({'status': current['status'], 'progress': current.get('progress', 100)})}\n\n"
                    break

                import time
                time.sleep(1)
            except GeneratorExit:
                break

    response = StreamingHttpResponse(
        streaming_content=event_stream(),
        content_type="text/event-stream",
    )
    response["Cache-Control"] = "no-cache"
    response["X-Accel-Buffering"] = "no"
    return response
