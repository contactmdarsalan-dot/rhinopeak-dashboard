"""
Manufacturing — Event Handlers
================================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.manufacturing.signals")


def register_handlers():
    """Register event subscribers for manufacturing events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("inventory.stock.updated", _on_stock_updated)
    event.subscribe("purchasing.grn.created", _on_grn_created)
    logger.info("manufacturing: event handlers registered")


def _on_stock_updated(payload: dict):
    logger.info(
        "manufacturing: stock updated for product %s (qty: %s)",
        payload.get("product_id"), payload.get("new_stock"),
    )


def _on_grn_created(payload: dict):
    logger.info(
        "manufacturing: GRN created for PO %s",
        payload.get("po_id"),
    )
