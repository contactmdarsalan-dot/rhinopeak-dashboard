"""
E-commerce — Event Handlers
=============================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.ecommerce.signals")


def register_handlers():
    """Register event subscribers for e-commerce events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("core.users.user.created", _on_user_created)
    logger.info("ecommerce: event handlers registered")


def _on_user_created(payload: dict):
    logger.info("ecommerce: user created — %s", payload.get("email"))
