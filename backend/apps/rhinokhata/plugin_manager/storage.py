"""
Plugin Storage — persistent state for plugin installations.

Uses a JSON file in the data directory for cross-environment compatibility.
"""

import json
from datetime import datetime
from pathlib import Path
from typing import Optional

from .models import PluginStatus


PLUGIN_STATE_FILE = "plugin_state.json"


class PluginStateStore:
    """
    Stores plugin installation state persistently.

    Tracks:
    - Which plugins are installed, enabled, or disabled
    - Installation and enable timestamps
    - Version history (for rollback support)
    """

    def __init__(self, data_dir: Path | None = None):
        if data_dir is None:
            from django.conf import settings
            data_dir = getattr(settings, "DATA_DIR", Path("data"))
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self._state_path = self.data_dir / PLUGIN_STATE_FILE
        self._state: dict = {}
        self._load()

    # ── Internal ──────────────────────────────────────────

    def _load(self):
        if self._state_path.exists():
            try:
                raw = self._state_path.read_text(encoding="utf-8")
                self._state = json.loads(raw)
            except (json.JSONDecodeError, OSError):
                self._state = {}
        else:
            self._state = {}

    def _save(self):
        self._state_path.write_text(
            json.dumps(self._state, indent=2, default=str),
            encoding="utf-8",
        )

    def _ensure_plugin(self, plugin_id: str) -> dict:
        if plugin_id not in self._state:
            self._state[plugin_id] = {
                "id": plugin_id,
                "status": PluginStatus.DISCOVERED.value,
                "installed_at": None,
                "enabled_at": None,
                "version": "0.0.0",
                "error": None,
                "history": [],
            }
        return self._state[plugin_id]

    # ── Queries ───────────────────────────────────────────

    def get_status(self, plugin_id: str) -> PluginStatus | None:
        entry = self._state.get(plugin_id)
        if entry:
            return PluginStatus(entry["status"])
        return None

    def get_all_statuses(self) -> dict[str, PluginStatus]:
        return {
            pid: PluginStatus(e["status"])
            for pid, e in self._state.items()
        }

    def get_installed_ids(self) -> list[str]:
        return [
            pid for pid, e in self._state.items()
            if e["status"] != PluginStatus.DISCOVERED.value
        ]

    def get_enabled_ids(self) -> list[str]:
        return [
            pid for pid, e in self._state.items()
            if e["status"] == PluginStatus.ENABLED.value
        ]

    def get_version(self, plugin_id: str) -> str | None:
        entry = self._state.get(plugin_id)
        return entry.get("version") if entry else None

    # ── Mutations ─────────────────────────────────────────

    def set_status(self, plugin_id: str, status: PluginStatus, version: str = None):
        entry = self._ensure_plugin(plugin_id)
        old_status = entry["status"]
        entry["status"] = status.value

        if version:
            entry["version"] = version

        if status == PluginStatus.ENABLED:
            if entry.get("enabled_at") is None:
                entry["enabled_at"] = datetime.now().isoformat()
            if entry.get("installed_at") is None:
                entry["installed_at"] = datetime.now().isoformat()

        if status in (PluginStatus.INSTALLING, PluginStatus.INSTALLED, PluginStatus.ENABLED):
            if entry.get("installed_at") is None:
                entry["installed_at"] = datetime.now().isoformat()

        if status == PluginStatus.ERROR:
            pass  # error set via set_error

        # Record status transition if it changed
        if old_status != status.value:
            entry.setdefault("history", []).append({
                "from": old_status,
                "to": status.value,
                "timestamp": datetime.now().isoformat(),
            })

        entry["error"] = None
        self._save()

    def set_error(self, plugin_id: str, error_message: str):
        entry = self._ensure_plugin(plugin_id)
        entry["status"] = PluginStatus.ERROR.value
        entry["error"] = error_message
        self._save()

    def remove(self, plugin_id: str):
        if plugin_id in self._state:
            # Keep a tombstone entry for audit purposes
            entry = self._state[plugin_id]
            entry["status"] = PluginStatus.DISCOVERED.value
            entry["history"].append({
                "from": entry["status"],
                "to": "removed",
                "timestamp": datetime.now().isoformat(),
            })
            self._save()

    def reset(self):
        """Clear all plugin state (used in testing)."""
        self._state = {}
        if self._state_path.exists():
            self._state_path.unlink()

    def plugin_exists(self, plugin_id: str) -> bool:
        return plugin_id in self._state


# Global singleton
store = PluginStateStore()
