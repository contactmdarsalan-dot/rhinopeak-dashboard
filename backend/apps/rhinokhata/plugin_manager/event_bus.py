"""
Async Event Bus — Redis pub/sub with in-process fallback.

Plugin events can be dispatched:
- In-process (synchronous) — for testing and environments without Redis
- Redis pub/sub (asynchronous) — for production with multiple workers

Usage:
    from apps.rhinokhata.plugin_manager.event_bus import get_event_bus

    bus = get_event_bus()
    bus.publish("inventory.stock.updated", {"product_id": "..."})
    bus.subscribe("inventory.stock.updated", handler)
"""

import json
import logging
import threading
from datetime import datetime
from typing import Callable, Optional

from .registry import registry

logger = logging.getLogger("rhinokhata.plugins.event_bus")


class InProcessEventBus:
    """Synchronous in-process event dispatch — default for testing."""

    def publish(self, event_type: str, data: dict) -> None:
        subscribers = registry.get_subscribers(event_type)
        for subscriber in subscribers:
            handler = subscriber.get("handler")
            if handler:
                try:
                    handler(data)
                except Exception as e:
                    logger.error(f"Event handler error for {event_type}: {e}")

    def subscribe(self, event_type: str, handler: dict) -> None:
        registry.register_event_subscriber(event_type, handler)

    def close(self) -> None:
        pass


class RedisEventBus:
    """Asynchronous event dispatch via Redis pub/sub."""

    def __init__(self):
        self._redis_client = None
        self._pubsub = None
        self._listener_thread = None
        self._running = False
        self._channel_prefix = "rhino:event:"

    def _get_redis(self):
        if self._redis_client is None:
            try:
                from django.conf import settings as django_settings
                import redis as redis_lib

                redis_url = getattr(django_settings, "REDIS_URL", "redis://localhost:6379/0")
                self._redis_client = redis_lib.from_url(redis_url)
                self._redis_client.ping()
            except Exception as e:
                logger.warning(f"Redis unavailable, falling back to in-process: {e}")
                return None
        return self._redis_client

    def publish(self, event_type: str, data: dict) -> None:
        client = self._get_redis()
        payload = json.dumps({
            "type": event_type,
            "data": data,
            "timestamp": datetime.now().isoformat(),
        })
        if client:
            try:
                client.publish(f"{self._channel_prefix}{event_type}", payload)
            except Exception as e:
                logger.error(f"Redis publish failed for {event_type}: {e}")
        # Also dispatch locally for subscribers in this process
        self._dispatch_local(event_type, data)

    def _dispatch_local(self, event_type: str, data: dict) -> None:
        subscribers = registry.get_subscribers(event_type)
        for subscriber in subscribers:
            handler = subscriber.get("handler")
            if handler:
                try:
                    handler(data)
                except Exception as e:
                    logger.error(f"Local event handler error for {event_type}: {e}")

    def subscribe(self, event_type: str, handler: dict) -> None:
        registry.register_event_subscriber(event_type, handler)

    def start_listener(self):
        """Start background thread to listen for Redis messages."""
        client = self._get_redis()
        if not client:
            return

        self._pubsub = client.pubsub()
        # Subscribe to all rhino:event:* channels
        self._pubsub.psubscribe(f"{self._channel_prefix}*")
        self._running = True
        self._listener_thread = threading.Thread(target=self._listen, daemon=True)
        self._listener_thread.start()

    def _listen(self):
        while self._running:
            try:
                message = self._pubsub.get_message(timeout=1.0)
                if message and message["type"] == "pmessage":
                    channel = message["channel"].decode()
                    event_type = channel.replace(self._channel_prefix, "")
                    try:
                        data = json.loads(message["data"])
                        self._dispatch_local(event_type, data.get("data", {}))
                    except (json.JSONDecodeError, Exception) as e:
                        logger.error(f"Error processing Redis message: {e}")
            except Exception as e:
                logger.error(f"Redis listener error: {e}")

    def close(self) -> None:
        self._running = False
        if self._pubsub:
            try:
                self._pubsub.close()
            except Exception:
                pass


_event_bus_instance = None


def get_event_bus():
    global _event_bus_instance
    if _event_bus_instance is None:
        try:
            _event_bus_instance = RedisEventBus()
            _event_bus_instance.start_listener()
        except Exception:
            _event_bus_instance = InProcessEventBus()
    return _event_bus_instance


def reset_event_bus():
    global _event_bus_instance
    if _event_bus_instance:
        _event_bus_instance.close()
    _event_bus_instance = InProcessEventBus()
