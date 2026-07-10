"""
core.audit — Event Handlers
=============================
"""

import logging

logger = logging.getLogger("rhinokhata.plugins.audit.signals")


def register_handlers():
    """Register event subscribers for audit events."""
    from apps.rhinokhata.plugin_manager.sdk import event

    event.subscribe("core.auth.user.login", _on_user_login)
    event.subscribe("core.auth.user.logout", _on_user_logout)
    event.subscribe("core.users.user.created", _on_user_created)
    event.subscribe("core.users.user.updated", _on_user_updated)
    event.subscribe("core.users.user.deactivated", _on_user_deactivated)
    event.subscribe("core.settings.updated", _on_settings_updated)
    logger.info("core.audit: event handlers registered")


def _log(workspace_id, action, actor_name, entity_type, entity_id, description, severity="info"):
    """Helper to create an AuditLog entry."""
    try:
        from .models import AuditLog
        AuditLog.create(
            action=action,
            actor_name=actor_name or "system",
            entity_type=entity_type,
            entity_id=entity_id or "",
            description=description,
            severity=severity,
            workspace_id=workspace_id or "",
        )
    except Exception as e:
        logger.error("core.audit: failed to log action %s: %s", action, e)


def _on_user_login(payload: dict):
    _log(
        payload.get("workspace_id"),
        "logged_in",
        payload.get("email", "unknown"),
        "user",
        payload.get("user_id", payload.get("email")),
        f"User logged in from {payload.get('ip', 'unknown')}",
    )


def _on_user_logout(payload: dict):
    _log(
        payload.get("workspace_id"),
        "logged_out",
        "system",
        "user",
        payload.get("user_id"),
        f"User logged out ({payload.get('reason', 'manual')})",
    )


def _on_user_created(payload: dict):
    _log(
        payload.get("workspace_id"),
        "created",
        "system",
        "user",
        payload.get("email"),
        f"User created: {payload.get('email', '')}",
        "info",
    )


def _on_user_updated(payload: dict):
    _log(
        payload.get("workspace_id"),
        "updated",
        "system",
        "user",
        payload.get("user_id"),
        "User profile updated",
        "info",
    )


def _on_user_deactivated(payload: dict):
    _log(
        payload.get("workspace_id"),
        "deactivated",
        "system",
        "user",
        payload.get("user_id"),
        f"User deactivated: {payload.get('user_id', '')}",
        "warning",
    )


def _on_settings_updated(payload: dict):
    _log(
        payload.get("workspace_id"),
        "settings_updated",
        "system",
        "settings",
        "",
        f"Settings updated: {payload.get('settings', '')}",
        "info",
    )
