"""
Purchasing — Event Handlers
=============================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.purchasing.signals")


def register_handlers():
    """Register event subscribers for purchasing events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("inventory.stock.updated", _on_stock_updated)
    event.subscribe("crm.contact.created", _on_contact_created)
    logger.info("purchasing: event handlers registered")


def _on_stock_updated(payload: dict):
    logger.info(
        "purchasing: stock updated for product %s (qty: %s)",
        payload.get("product_id"), payload.get("new_stock"),
    )


def _on_contact_created(payload: dict):
    logger.info("purchasing: contact created — %s", payload.get("name"))
