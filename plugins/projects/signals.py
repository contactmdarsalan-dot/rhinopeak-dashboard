"""
Projects & Tasks — Event Handlers
====================================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.projects.signals")


def register_handlers():
    """Register event subscribers for project events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("core.users.user.created", _on_user_created)
    logger.info("projects: event handlers registered")


def _on_user_created(payload: dict):
    logger.info("projects: user created — %s", payload.get("email"))
