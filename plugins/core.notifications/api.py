"""
core.notifications — REST API
===============================
Notification CRUD, template management, channel config, delivery tracking.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response
from apps.rhinokhata.services.notification_service import send_notification as _send_notification

from .models import DeliveryLog, Notification, NotificationChannel, NotificationTemplate


# ── Notifications ────────────────────────────────────────

@api.get("/notifications", permission="core.notifications.view")
def list_notifications(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    result = Notification.find(**kwargs)
    return response.ok(
        [n.to_dict() for n in result.get("items", [])],
        meta={"page": result.get("page"), "limit": result.get("limit"),
              "total": result.get("total")},
    )


@api.get("/notifications/{notification_id}", permission="core.notifications.view")
def get_notification(request, notification_id):
    n = Notification.find_by_id(notification_id)
    if not n:
        return response.not_found("Notification not found")
    return response.ok(n.to_dict())


@api.post("/notifications/send", permission="core.notifications.send")
def send_notification_endpoint(request):
    """Create and send a notification."""
    data = json.loads(request.body)
    notif = Notification.create(**data)

    try:
        result = _send_notification(
            channel=data.get("channel", "email"),
            recipient=data.get("recipient_email", "") or data.get("recipient_phone", ""),
            subject=data.get("title", ""),
            message=data.get("body", ""),
            reference_id=notif._id,
        )
        notif.status = "sent" if result else "failed"
        notif.save()

        DeliveryLog.create(
            notification_id=notif._id,
            channel=data.get("channel", "email"),
            recipient=data.get("recipient_email", "") or data.get("recipient_phone", ""),
            status="sent" if result else "failed",
        )

        event.publish("core.notifications.sent", {
            "notification_id": notif._id,
            "channel": data.get("channel"),
            "workspace_id": data.get("workspace_id"),
        })
        return response.created(notif.to_dict())
    except Exception as e:
        notif.status = "failed"
        notif.error_message = str(e)
        notif.save()

        DeliveryLog.create(
            notification_id=notif._id,
            channel=data.get("channel", "email"),
            recipient=data.get("recipient_email", "") or data.get("recipient_phone", ""),
            status="failed",
            error_message=str(e),
        )

        event.publish("core.notifications.failed", {
            "notification_id": notif._id,
            "error": str(e),
        })
        return response.error(str(e), code="SEND_FAILED")


@api.post("/notifications/{notification_id}/read", permission="core.notifications.view")
def mark_read(request, notification_id):
    n = Notification.find_by_id(notification_id)
    if not n:
        return response.not_found("Notification not found")
    n.status = "read"
    from apps.rhinokhata.services.normalization_service import iso_now
    n.read_at = iso_now()
    n.save()
    return response.ok(n.to_dict())


# ── Templates ────────────────────────────────────────────

@api.get("/notifications/templates", permission="core.notifications.templates.manage")
def list_templates(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = NotificationTemplate.find(workspace_id=workspace_id, limit=100)
    return response.ok([t.to_dict() for t in result.get("items", [])])


@api.post("/notifications/templates", permission="core.notifications.templates.manage")
def create_template(request):
    data = json.loads(request.body)
    tpl = NotificationTemplate.create(**data)
    return response.created(tpl.to_dict())


@api.put("/notifications/templates/{template_id}", permission="core.notifications.templates.manage")
def update_template(request, template_id):
    data = json.loads(request.body)
    tpl = NotificationTemplate.find_by_id(template_id)
    if not tpl:
        return response.not_found("Template not found")
    for key in ("name", "subject", "body", "channel", "variables", "category", "is_active"):
        if key in data:
            setattr(tpl, key, data[key])
    tpl.save()
    return response.ok(tpl.to_dict())


@api.delete("/notifications/templates/{template_id}", permission="core.notifications.templates.manage")
def delete_template(request, template_id):
    tpl = NotificationTemplate.find_by_id(template_id)
    if not tpl:
        return response.not_found("Template not found")
    tpl.delete()
    return response.ok({"deleted": template_id})


@api.post("/notifications/templates/{template_id}/render", permission="core.notifications.templates.manage")
def render_template(request, template_id):
    data = json.loads(request.body)
    tpl = NotificationTemplate.find_by_id(template_id)
    if not tpl:
        return response.not_found("Template not found")
    rendered = tpl.render(data.get("data", {}))
    return response.ok(rendered)


# ── Channels ─────────────────────────────────────────────

@api.get("/notifications/channels", permission="core.notifications.channels.manage")
def list_channels(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = NotificationChannel.find(workspace_id=workspace_id, limit=50)
    return response.ok([c.to_dict() for c in result.get("items", [])])


@api.post("/notifications/channels", permission="core.notifications.channels.manage")
def create_channel(request):
    data = json.loads(request.body)
    channel = NotificationChannel.create(**data)
    return response.created(channel.to_dict())


@api.put("/notifications/channels/{channel_id}", permission="core.notifications.channels.manage")
def update_channel(request, channel_id):
    data = json.loads(request.body)
    channel = NotificationChannel.find_by_id(channel_id)
    if not channel:
        return response.not_found("Channel not found")
    for key in ("name", "is_enabled", "config", "provider"):
        if key in data:
            setattr(channel, key, data[key])
    channel.save()
    return response.ok(channel.to_dict())


@api.delete("/notifications/channels/{channel_id}", permission="core.notifications.channels.manage")
def delete_channel(request, channel_id):
    channel = NotificationChannel.find_by_id(channel_id)
    if not channel:
        return response.not_found("Channel not found")
    channel.delete()
    return response.ok({"deleted": channel_id})


# ── Delivery Log ─────────────────────────────────────────

@api.get("/notifications/delivery-log", permission="core.notifications.delivery.view")
def list_delivery_log(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    result = DeliveryLog.find(**kwargs)
    return response.ok(
        [d.to_dict() for d in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )
