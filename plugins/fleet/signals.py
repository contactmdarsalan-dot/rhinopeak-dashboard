"""
Fleet Management — Event Handlers
===================================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.fleet.signals")


def register_handlers():
    """Register event subscribers for fleet events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("core.users.user.created", _on_user_created)
    logger.info("fleet: event handlers registered")


def _on_user_created(payload: dict):
    logger.info("fleet: user created — %s", payload.get("email"))
