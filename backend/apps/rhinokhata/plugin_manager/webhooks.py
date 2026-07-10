"""
Plugin Webhook Engine — generic webhook registration and dispatch.

Plugins declare webhooks in manifest:
    "webhooks": [
        {"event": "inventory.stock.updated", "url": "...", "secret": "..."}
    ]

The engine:
- Validates HMAC-SHA256 signatures on outgoing webhooks
- Queues delivery with 3 retries (exponential backoff)
- Logs delivery status
- Supports per-workspace webhook registration via API

Usage:
    from apps.rhinokhata.plugin_manager.webhooks import get_webhook_engine

    engine = get_webhook_engine()
    engine.dispatch("inventory.stock.updated", {"product_id": "..."})
"""

import hashlib
import hmac
import json
import logging
import time
import uuid
from datetime import datetime
from typing import Any, Optional

from .registry import registry

logger = logging.getLogger("rhinokhata.plugins.webhooks")

DEFAULT_MAX_RETRIES = 3
DEFAULT_RETRY_DELAY = 60  # seconds
WEBHOOK_TIMEOUT = 10  # seconds


class WebhookDelivery:
    """Tracks a single webhook delivery attempt."""

    def __init__(self, webhook_id: str, event_type: str, url: str,
                 payload: dict, attempt: int = 1):
        self.id = str(uuid.uuid4())
        self.webhook_id = webhook_id
        self.event_type = event_type
        self.url = url
        self.payload = payload
        self.attempt = attempt
        self.status = "pending"
        self.status_code: Optional[int] = None
        self.error: Optional[str] = None
        self.created_at = datetime.now()
        self.completed_at: Optional[datetime] = None

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "webhook_id": self.webhook_id,
            "event_type": self.event_type,
            "url": self.url,
            "attempt": self.attempt,
            "status": self.status,
            "status_code": self.status_code,
            "error": self.error,
            "created_at": self.created_at.isoformat(),
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }


class WebhookRegistration:
    """A registered webhook endpoint."""

    def __init__(self, plugin_id: str, event_type: str, url: str,
                 secret: str = "", workspace_id: str = None):
        self.id = str(uuid.uuid4())
        self.plugin_id = plugin_id
        self.event_type = event_type
        self.url = url
        self.secret = secret
        self.workspace_id = workspace_id
        self.is_active = True
        self.created_at = datetime.now()

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "plugin_id": self.plugin_id,
            "event_type": self.event_type,
            "url": self.url,
            "workspace_id": self.workspace_id,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat(),
        }


class WebhookEngine:
    """Manages webhook registration, signing, and delivery."""

    def __init__(self):
        self._registrations: dict[str, WebhookRegistration] = {}
        self._deliveries: list[WebhookDelivery] = []
        self._max_retries = DEFAULT_MAX_RETRIES
        self._retry_delay = DEFAULT_RETRY_DELAY

    def register(self, plugin_id: str, event_type: str, url: str,
                 secret: str = "", workspace_id: str = None) -> WebhookRegistration:
        existing = self.find_by_url(event_type, url)
        if existing:
            return existing
        reg = WebhookRegistration(plugin_id, event_type, url, secret, workspace_id)
        self._registrations[reg.id] = reg
        logger.info(f"Registered webhook {reg.id} for {event_type} → {url}")
        return reg

    def unregister(self, webhook_id: str) -> bool:
        if webhook_id in self._registrations:
            del self._registrations[webhook_id]
            return True
        return False

    def find_by_url(self, event_type: str, url: str) -> Optional[WebhookRegistration]:
        for reg in self._registrations.values():
            if reg.event_type == event_type and reg.url == url:
                return reg
        return None

    def get_for_event(self, event_type: str, workspace_id: str = None) -> list[WebhookRegistration]:
        results = []
        for reg in self._registrations.values():
            if reg.event_type != event_type or not reg.is_active:
                continue
            if reg.workspace_id and workspace_id and reg.workspace_id != workspace_id:
                continue
            results.append(reg)
        return results

    def list_all(self) -> list[WebhookRegistration]:
        return list(self._registrations.values())

    def dispatch(self, event_type: str, data: dict,
                 workspace_id: str = None) -> list[WebhookDelivery]:
        registrations = self.get_for_event(event_type, workspace_id)
        deliveries = []

        for reg in registrations:
            delivery = self._send(reg, event_type, data)
            deliveries.append(delivery)
            self._deliveries.append(delivery)

        return deliveries

    def _sign_payload(self, payload: bytes, secret: str) -> str:
        if not secret:
            return ""
        return hmac.new(
            secret.encode(),
            payload,
            hashlib.sha256,
        ).hexdigest()

    def _send(self, reg: WebhookRegistration, event_type: str,
              data: dict) -> WebhookDelivery:
        import requests as http

        delivery = WebhookDelivery(reg.id, event_type, reg.url, data)
        payload_bytes = json.dumps(data).encode()
        signature = self._sign_payload(payload_bytes, reg.secret)

        headers = {
            "Content-Type": "application/json",
            "X-Rhino-Event": event_type,
            "X-Rhino-Signature": signature,
            "X-Rhino-Delivery-Id": delivery.id,
            "User-Agent": "RhinoKhata-Webhook/1.0",
        }

        for attempt in range(1, self._max_retries + 1):
            delivery.attempt = attempt
            try:
                resp = http.post(
                    reg.url,
                    data=payload_bytes,
                    headers=headers,
                    timeout=WEBHOOK_TIMEOUT,
                )
                delivery.status_code = resp.status_code
                if 200 <= resp.status_code < 300:
                    delivery.status = "delivered"
                    delivery.completed_at = datetime.now()
                    logger.info(f"Webhook {delivery.id} delivered to {reg.url}")
                    return delivery
                else:
                    delivery.status = "failed"
                    delivery.error = f"HTTP {resp.status_code}"
                    logger.warning(f"Webhook {delivery.id} got {resp.status_code}")
            except Exception as e:
                delivery.status = "failed"
                delivery.error = str(e)
                logger.warning(f"Webhook {delivery.id} attempt {attempt} failed: {e}")

            if attempt < self._max_retries:
                time.sleep(self._retry_delay * (2 ** (attempt - 1)))

        delivery.completed_at = datetime.now()
        delivery.status = "failed"
        logger.error(f"Webhook {delivery.id} failed after {self._max_retries} attempts")
        return delivery

    def get_deliveries(self, limit: int = 50) -> list[dict]:
        return [d.to_dict() for d in self._deliveries[-limit:]]

    def discover_plugin_webhooks(self) -> None:
        """Register webhooks declared in plugin manifests."""
        from .models import PluginStatus
        for plugin in registry.list_all():
            if plugin.status != PluginStatus.ENABLED:
                continue
            if not plugin.manifest or not plugin.manifest.webhooks:
                continue
            for wh in plugin.manifest.webhooks:
                self.register(
                    plugin_id=plugin.id,
                    event_type=wh.get("event", ""),
                    url=wh.get("url", ""),
                    secret=wh.get("secret", ""),
                )


_webhook_engine_instance = None


def get_webhook_engine():
    global _webhook_engine_instance
    if _webhook_engine_instance is None:
        _webhook_engine_instance = WebhookEngine()
    return _webhook_engine_instance


def reset_webhook_engine():
    global _webhook_engine_instance
    _webhook_engine_instance = None
