from __future__ import annotations

import json
import logging
import time
from typing import Any

from django.http import HttpRequest, StreamingHttpResponse

from apps.rhinokhata.controllers.shared import bearer_or_cookie_token
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.services.mongo_service import authenticate_access_token
from apps.rhinokhata.services.notification_service import unread_count, list_notifications
from . import get

logger = logging.getLogger(__name__)

SSE_KEEPALIVE_INTERVAL = 30
SSE_POLL_INTERVAL = 3


def _format_sse(event: str, data: Any) -> str:
    return f"event: {event}\ndata: {json.dumps(data, default=str)}\n\n"


@get(["events"])
def events_stream(request: HttpRequest, body: dict[str, Any], **kw: Any) -> StreamingHttpResponse:
    token = request.GET.get("token") or bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    workspace_id = user["workspaceId"]
    user_id = user["id"]

    def event_generator():
        last_count = 0
        while True:
            try:
                current_count = unread_count(workspace_id, user_id)
                if current_count != last_count:
                    last_count = current_count
                    new_notifications = list_notifications(workspace_id, user_id, limit=current_count)
                    unread = [n for n in new_notifications if n.get("readAt") is None]
                    if unread:
                        yield _format_sse("notification", unread[0])
                    yield _format_sse("unread_count", {"count": current_count})
                yield f": keepalive {int(time.time())}\n\n"
                time.sleep(SSE_POLL_INTERVAL)
            except GeneratorExit:
                break
            except Exception:
                logger.exception("SSE generator error")
                time.sleep(SSE_KEEPALIVE_INTERVAL)

    response = StreamingHttpResponse(
        streaming_content=event_generator(),
        content_type="text/event-stream",
    )
    response["Cache-Control"] = "no-cache"
    response["X-Accel-Buffering"] = "no"
    return response
