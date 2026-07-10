"""
HR & Payroll — Event Handlers
===============================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.hr.signals")


def register_handlers():
    """Register event subscribers for HR events."""
    from apps.rhinokhata.plugin_manager.sdk import event
    event.subscribe("core.users.user.created", _on_user_created)
    logger.info("hr: event handlers registered")


def _on_user_created(payload: dict):
    logger.info("hr: user created — %s", payload.get("email"))
