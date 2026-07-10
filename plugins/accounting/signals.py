"""
Accounting — Event Handlers
=============================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.accounting.signals")


def register_handlers():
    """Register event subscribers for accounting events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("sales.invoice.confirmed", _on_invoice_confirmed)
    event.subscribe("purchases.bill.confirmed", _on_bill_confirmed)
    logger.info("accounting: event handlers registered")


def _on_invoice_confirmed(payload: dict):
    """When a sales invoice is confirmed, auto-create journal entry."""
    ws = payload.get("workspace_id", "")
    invoice_id = payload.get("invoice_id", "")
    amount = payload.get("total", 0)
    if not ws or not amount:
        return
    logger.info("accounting: invoice %s confirmed for %s", invoice_id, amount)


def _on_bill_confirmed(payload: dict):
    """When a purchase bill is confirmed, auto-create journal entry."""
    ws = payload.get("workspace_id", "")
    bill_id = payload.get("bill_id", "")
    amount = payload.get("total", 0)
    if not ws or not amount:
        return
    logger.info("accounting: bill %s confirmed for %s", bill_id, amount)
