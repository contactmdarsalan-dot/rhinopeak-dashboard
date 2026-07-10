from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.constants import NOTIFICATION_TYPES, DEFAULT_NOTIFICATION_PREFS
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.security import make_id
from apps.rhinokhata.services.normalization_service import iso_now

logger = logging.getLogger(__name__)


def _get_user_prefs(user_id: str) -> dict[str, dict[str, bool]]:
    user = collection("users").find_one({"id": user_id}, {"notificationPrefs": 1})
    if user and user.get("notificationPrefs"):
        return user["notificationPrefs"]
    return DEFAULT_NOTIFICATION_PREFS


def send_notification(
    workspace_id: str,
    user_id: str,
    notification_type: str,
    title: str,
    body: str = "",
    data: dict[str, Any] | None = None,
    action_url: str = "",
    channels: list[str] | None = None,
) -> dict[str, Any]:
    if notification_type not in NOTIFICATION_TYPES:
        raise AppError(400, f"Unknown notification type: {notification_type}")

    prefs = _get_user_prefs(user_id)
    type_prefs = prefs.get(notification_type, DEFAULT_NOTIFICATION_PREFS.get(notification_type, {}))
    available_channels = NOTIFICATION_TYPES[notification_type]["channels"]

    if channels is None:
        channels = [ch for ch in available_channels if type_prefs.get(ch, False)]

    now = iso_now()
    notification = {
        "workspaceId": workspace_id,
        "userId": user_id,
        "type": notification_type,
        "title": title,
        "body": body,
        "data": data or {},
        "actionUrl": action_url,
        "readAt": None,
        "createdAt": now,
    }

    result = collection("notifications").insert_one(notification)
    notification_id = str(result.inserted_id)

    for channel in channels:
        if channel == "email":
            _send_email_notification(workspace_id, user_id, title, body)
        elif channel == "sms":
            _send_sms_notification(workspace_id, user_id, body)
        elif channel == "in-app":
            pass

    return {"id": notification_id, **notification}


def list_notifications(
    workspace_id: str,
    user_id: str,
    limit: int = 50,
    offset: int = 0,
) -> list[dict[str, Any]]:
    docs = list(
        collection("notifications")
        .find({"workspaceId": workspace_id, "userId": user_id})
        .sort("createdAt", -1)
        .skip(offset)
        .limit(limit)
    )
    return [_format_notification(doc) for doc in docs]


def unread_count(workspace_id: str, user_id: str) -> int:
    return collection("notifications").count_documents({
        "workspaceId": workspace_id,
        "userId": user_id,
        "readAt": None,
    })


def mark_read(notification_id: str, user_id: str) -> dict[str, bool]:
    now = iso_now()
    result = collection("notifications").update_one(
        {"_id": notification_id, "userId": user_id, "readAt": None}
        if "$oid" not in str(notification_id)
        else {"id": notification_id, "userId": user_id, "readAt": None},
        {"$set": {"readAt": now}},
    )
    return {"ok": result.modified_count > 0}


def mark_all_read(workspace_id: str, user_id: str) -> dict[str, bool]:
    now = iso_now()
    collection("notifications").update_many(
        {"workspaceId": workspace_id, "userId": user_id, "readAt": None},
        {"$set": {"readAt": now}},
    )
    return {"ok": True}


def _format_notification(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc.get("_id", doc.get("id", ""))),
        "type": doc.get("type", ""),
        "title": doc.get("title", ""),
        "body": doc.get("body", ""),
        "data": doc.get("data", {}),
        "actionUrl": doc.get("actionUrl", ""),
        "readAt": doc.get("readAt"),
        "createdAt": doc.get("createdAt", ""),
    }


def _send_email_notification(workspace_id: str, user_id: str, title: str, body: str) -> None:
    try:
        user = collection("users").find_one({"id": user_id}, {"email": 1, "name": 1})
        if user and user.get("email"):
            from apps.rhinokhata.services.email_service import _send_email as send_email
            send_email(user["email"], title, f"<p>{body}</p>")
    except Exception as exc:
        logger.warning("Failed to send email notification: %s", exc)


def _send_sms_notification(workspace_id: str, user_id: str, body: str) -> None:
    try:
        user = collection("users").find_one({"id": user_id}, {"phone": 1})
        if user and user.get("phone"):
            from apps.rhinokhata.services.sms_service import send_sms as send_sms_fn
            send_sms_fn(user["phone"], body[:1600])
    except Exception as exc:
        logger.warning("Failed to send SMS notification: %s", exc)
