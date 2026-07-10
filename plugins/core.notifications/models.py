"""
core.notifications — Data Models
==================================
Notification:     A notification to be sent
NotificationTemplate: Reusable notification templates
NotificationChannel: Channel configuration (email/SMS/push)
DeliveryLog:      Delivery tracking record
"""

from typing import Optional

from apps.rhinokhata.plugin_manager.sdk import Field, Model


class Notification(Model):
    """A notification to be sent through one or more channels."""

    __collection__ = "notifications"
    __search_fields__ = ["title", "recipient_email", "recipient_phone"]

    title: str = Field(str, required=True)
    body: str = Field(str, default="")
    recipient_email: str = Field(str, default="")
    recipient_phone: str = Field(str, default="")
    recipient_user_id: str = Field(str, default="")
    channel: str = Field(str, default="email")  # email, sms, push, in_app
    template_id: str = Field(str, default="")
    template_data: dict = Field(dict, default={})
    priority: str = Field(str, default="normal")  # low, normal, high, urgent
    status: str = Field(str, default="pending")  # pending, sent, delivered, failed, read
    category: str = Field(str, default="general")
    reference_type: str = Field(str, default="")
    reference_id: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    sent_at: Optional[str] = Field(default=None)
    delivered_at: Optional[str] = Field(default=None)
    read_at: Optional[str] = Field(default=None)
    error_message: str = Field(str, default="")
    retry_count: int = Field(int, default=0)
    created_at: str = Field(str, auto_now_add=True)


class NotificationTemplate(Model):
    """Reusable notification template with variable substitution."""

    __collection__ = "notification_templates"
    __search_fields__ = ["name", "subject"]

    name: str = Field(str, required=True)
    subject: str = Field(str, default="")
    body: str = Field(str, required=True)
    channel: str = Field(str, default="email")
    variables: list = Field(list, default=[])
    category: str = Field(str, default="general")
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

    def render(self, data: dict) -> dict:
        """Render template with variable substitution."""
        subject = self.subject
        body = self.body
        for key, value in data.items():
            placeholder = "{{" + key + "}}"
            subject = subject.replace(placeholder, str(value))
            body = body.replace(placeholder, str(value))
        return {"subject": subject, "body": body}


class NotificationChannel(Model):
    """Channel configuration for sending notifications."""

    __collection__ = "notification_channels"
    __search_fields__ = ["name", "channel_type"]

    name: str = Field(str, required=True)
    channel_type: str = Field(str, required=True)  # email, sms, push, webhook
    is_enabled: bool = Field(bool, default=True)
    config: dict = Field(dict, default={})
    provider: str = Field(str, default="default")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class DeliveryLog(Model):
    """Delivery tracking record for each notification attempt."""

    __collection__ = "notification_delivery_logs"

    notification_id: str = Field(str, required=True)
    channel: str = Field(str, required=True)
    recipient: str = Field(str, required=True)
    status: str = Field(str, default="pending")  # pending, sent, delivered, failed, bounced
    attempt: int = Field(int, default=1)
    response_code: str = Field(str, default="")
    response_body: str = Field(str, default="")
    error_message: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
