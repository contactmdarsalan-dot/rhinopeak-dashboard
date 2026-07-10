"""
core.notifications — Event Handlers
=====================================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.notifications.signals")


def register_handlers():
    """Register event subscribers for notification events."""
    from apps.rhinokhata.plugin_manager.sdk import event

    event.subscribe("core.workflow.approval.needed", _on_approval_needed)
    event.subscribe("inventory.low_stock", _on_low_stock)
    logger.info("core.notifications: event handlers registered")


def _on_approval_needed(payload: dict):
    """Send notification when an approval is needed."""
    from .models import Notification
    workspace_id = payload.get("workspace_id", "")
    assignee = payload.get("assignee_id", "")
    request_id = payload.get("request_id", "")
    title = payload.get("title", "Approval Needed")

    if workspace_id and assignee:
        Notification.create(
            title=title,
            body=f"Action required: {title}",
            recipient_user_id=assignee,
            channel="in_app",
            category="approval",
            reference_type="approval_request",
            reference_id=request_id,
            workspace_id=workspace_id,
        )
        logger.info("Created approval notification for user %s", assignee)


def _on_low_stock(payload: dict):
    """Send notification when inventory is low."""
    from .models import Notification
    workspace_id = payload.get("workspace_id", "")
    product_name = payload.get("product_name", "Item")
    quantity = payload.get("quantity", 0)

    if workspace_id:
        Notification.create(
            title=f"Low Stock: {product_name}",
            body=f"{product_name} is low on stock (Qty: {quantity})",
            channel="in_app",
            category="inventory",
            reference_type="low_stock",
            workspace_id=workspace_id,
        )
        logger.info("Created low stock notification for %s", product_name)
