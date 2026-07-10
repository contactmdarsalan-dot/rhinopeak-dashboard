"""
Plugin Audit Bridge — connects plugin events to the monolith audit service.

Every plugin event is automatically logged as an audit entry.
Plugin lifecycle operations (install/enable/disable/uninstall) are
also recorded.

Usage:
    from apps.rhinokhata.plugin_manager.audit import audit_bridge

    # Auto-logged via event_bus hook
    audit_bridge.log_event("inventory.stock.updated", {
        "product_id": "...", "workspace_id": "..."
    })
"""

import logging
from datetime import datetime
from typing import Any, Optional

logger = logging.getLogger("rhinokhata.plugins.audit")


class AuditBridge:
    """Logs plugin events and lifecycle operations to the audit service."""

    def __init__(self):
        self._enabled = True

    def _get_audit_service(self):
        try:
            from apps.rhinokhata.services.audit_service import log_action
            return log_action
        except ImportError:
            return None

    def log_event(self, event_type: str, data: dict) -> None:
        if not self._enabled:
            return
        log_action = self._get_audit_service()
        if log_action:
            try:
                log_action(
                    action=f"plugin.event.{event_type}",
                    entity_type="plugin_event",
                    entity_id=data.get("_id") or data.get("id") or event_type,
                    workspace_id=data.get("workspace_id"),
                    user_id=data.get("user_id"),
                    details={"event_type": event_type, "data": data},
                )
            except Exception as e:
                logger.warning(f"Audit log failed for {event_type}: {e}")

    def log_lifecycle(self, action: str, plugin_id: str, version: str = None,
                      workspace_id: str = None, user_id: str = None,
                      details: dict = None) -> None:
        if not self._enabled:
            return
        log_action = self._get_audit_service()
        if log_action:
            try:
                log_action(
                    action=f"plugin.lifecycle.{action}",
                    entity_type="plugin",
                    entity_id=plugin_id,
                    workspace_id=workspace_id,
                    user_id=user_id,
                    details={
                        "plugin_id": plugin_id,
                        "version": version,
                        **(details or {}),
                    },
                )
            except Exception as e:
                logger.warning(f"Audit lifecycle log failed: {e}")

    def enable(self) -> None:
        self._enabled = True

    def disable(self) -> None:
        self._enabled = False


audit_bridge = AuditBridge()
