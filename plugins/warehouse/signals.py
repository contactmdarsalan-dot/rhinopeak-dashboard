"""
Warehouse & Logistics — Event Handlers
========================================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.warehouse.signals")


def register_handlers():
    """Register event subscribers for warehouse events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("core.users.user.created", _on_user_created)
    logger.info("warehouse: event handlers registered")


def _on_user_created(payload: dict):
    logger.info("warehouse: user created — %s", payload.get("email"))
