"""
Asset Management — Event Handlers
===================================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.assets.signals")


def register_handlers():
    """Register event subscribers for asset events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("core.users.user.created", _on_user_created)
    logger.info("assets: event handlers registered")


def _on_user_created(payload: dict):
    logger.info("assets: user created — %s", payload.get("email"))
