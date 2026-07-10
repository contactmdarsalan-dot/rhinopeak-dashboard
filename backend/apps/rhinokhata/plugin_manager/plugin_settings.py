"""
Plugin Settings Store — per-workspace settings for plugins.

Each plugin declares settings in its manifest:
    "settings": [
        {"id": "low_stock_threshold", "title": "...", "type": "number",
         "default": 10, "permission": "...", "category": "alerts"}
    ]

Usage from a plugin:
    from apps.rhinokhata.plugin_manager.plugin_settings import get_plugin_settings

    settings = get_plugin_settings("inventory", workspace_id="ws_1")
    threshold = settings.get("low_stock_threshold", default=10)
    settings.set("low_stock_threshold", 15)
"""

import json
import logging
from datetime import datetime
from typing import Any, Optional

from .registry import registry

logger = logging.getLogger("rhinokhata.plugins.settings")


class PluginSettings:
    """Per-workspace settings for a single plugin."""

    def __init__(self, plugin_id: str, workspace_id: str = None):
        self.plugin_id = plugin_id
        self.workspace_id = workspace_id
        self._cache: dict[str, Any] = {}
        self._loaded = False

    def _get_backend(self):
        try:
            from apps.rhinokhata.data.mongo import collection
            return collection("settings")
        except ImportError:
            return None

    def _ensure_loaded(self):
        if self._loaded:
            return
        backend = self._get_backend()
        if backend is not None:
            doc = backend.find_one({
                "plugin_id": self.plugin_id,
                "workspace_id": self.workspace_id or "__global__",
            })
            if doc:
                self._cache = doc.get("values", {})
            else:
                self._cache = dict(self._get_defaults())
        else:
            self._cache = dict(self._get_defaults())
        self._loaded = True

    def _get_defaults(self) -> dict:
        defaults = {}
        try:
            plugin = registry.get(self.plugin_id)
            if plugin and plugin.manifest:
                for setting in plugin.manifest.settings:
                    if "default" in setting:
                        defaults[setting["id"]] = setting["default"]
        except Exception:
            pass
        return defaults

    def _save(self):
        backend = self._get_backend()
        if backend is not None:
            backend.update_one(
                {
                    "plugin_id": self.plugin_id,
                    "workspace_id": self.workspace_id or "__global__",
                },
                {"$set": {
                    "values": self._cache,
                    "updated_at": datetime.now(),
                }},
                upsert=True,
            )

    def get(self, key: str, default: Any = None) -> Any:
        self._ensure_loaded()
        return self._cache.get(key, default)

    def set(self, key: str, value: Any) -> None:
        self._ensure_loaded()
        self._cache[key] = value
        self._save()

    def set_many(self, values: dict) -> None:
        self._ensure_loaded()
        self._cache.update(values)
        self._save()

    def delete(self, key: str) -> None:
        self._ensure_loaded()
        self._cache.pop(key, None)
        self._save()

    def all(self) -> dict:
        self._ensure_loaded()
        return dict(self._cache)

    def reset_to_defaults(self) -> None:
        self._cache = dict(self._get_defaults())
        self._save()


_settings_cache: dict[str, PluginSettings] = {}


def get_plugin_settings(plugin_id: str, workspace_id: str = None) -> PluginSettings:
    key = f"{plugin_id}:{workspace_id or '__global__'}"
    if key not in _settings_cache:
        _settings_cache[key] = PluginSettings(plugin_id, workspace_id)
    return _settings_cache[key]


def clear_settings_cache(plugin_id: str = None, workspace_id: str = None):
    global _settings_cache
    if plugin_id and workspace_id:
        _settings_cache.pop(f"{plugin_id}:{workspace_id}", None)
    elif plugin_id:
        _settings_cache = {
            k: v for k, v in _settings_cache.items()
            if not k.startswith(f"{plugin_id}:")
        }
    else:
        _settings_cache = {}
