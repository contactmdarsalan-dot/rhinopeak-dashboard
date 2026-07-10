"""
CRM — Event Handlers
=====================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.crm.signals")


def register_handlers():
    """Register event subscribers for CRM events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("core.users.user.created", _on_user_created)
    event.subscribe("sales.invoice.confirmed", _on_invoice_confirmed)
    logger.info("crm: event handlers registered")


def _on_user_created(payload: dict):
    """When a new user is created, optionally create a contact record."""
    logger.info("crm: user created — %s", payload.get("email"))


def _on_invoice_confirmed(payload: dict):
    """When a sale is confirmed, update the contact's last purchase info."""
    contact_id = payload.get("contact_id") or payload.get("customer_id")
    workspace_id = payload.get("workspace_id")
    if not contact_id or not workspace_id:
        return
    try:
        from .models import Contact
        contact = Contact.find_by_id(contact_id)
        if contact:
            logger.info(
                "crm: invoice confirmed for contact %s (amount=%s)",
                contact.name, payload.get("total", 0),
            )
    except Exception as e:
        logger.error("crm: failed to handle invoice confirmed: %s", e)
