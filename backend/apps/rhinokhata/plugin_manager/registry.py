"""
Plugin Registry — in-memory registry of all discovered plugins.

Maintains mappings for:
- Plugin info (id → PluginInfo)
- API routes
- Permissions
- Menu items
- Dashboard widgets
- Reports
- AI skills
- Events

TODO(W20): No workspace isolation — registry is global. Add workspace_id
filtering to all register/unregister/get methods for multi-tenant support.
"""
import logging
from typing import Optional

from .models import PluginInfo, PluginStatus
from .exceptions import PluginNotFoundError

logger = logging.getLogger(__name__)


class PluginRegistry:
    """Central registry for all plugin metadata.

    TODO(W20): Add workspace_id isolation — all register/unregister/get
    methods should accept an optional workspace_id parameter so that data
    from different workspaces does not leak across tenants.
    """

    def __init__(self, active_workspace_id: Optional[str] = None):
        self._plugins: dict[str, PluginInfo] = {}
        self._routes: list[dict] = []
        self._permissions: dict[str, set[str]] = {}
        self._menu: list[dict] = []
        self._widgets: list[dict] = []
        self._reports: list[dict] = []
        self._ai_skills: list[dict] = []
        self._event_subscribers: dict[str, list[dict]] = {}
        self.active_workspace_id: Optional[str] = active_workspace_id

    # ── Plugin CRUD ──────────────────────────────────────────

    def register(self, plugin: PluginInfo) -> None:
        self._plugins[plugin.id] = plugin

    def get(self, plugin_id: str) -> PluginInfo:
        plugin = self._plugins.get(plugin_id)
        if not plugin:
            raise PluginNotFoundError(f"Plugin '{plugin_id}' not found", plugin_id)
        return plugin

    def get_by_status(self, status: PluginStatus) -> list[PluginInfo]:
        return [p for p in self._plugins.values() if p.status == status]

    def list_all(self) -> list[PluginInfo]:
        return list(self._plugins.values())

    def remove(self, plugin_id: str) -> None:
        if plugin_id in self._plugins:
            self._unregister_all(plugin_id)
            del self._plugins[plugin_id]

    def update_status(self, plugin_id: str, status: PluginStatus) -> None:
        plugin = self.get(plugin_id)
        plugin.status = status

    # ── Duplicate Detection ──────────────────────────────────

    def _check_duplicate(self, kind: str, key: str, identifier: str) -> bool:
        """Log a warning if a duplicate is found. Returns True if duplicate exists."""
        logger.warning("Duplicate %s '%s' already registered for plugin %s", kind, identifier, key)
        return True

    # ── Route Registration ───────────────────────────────────

    def register_route(self, route: dict) -> None:
        for existing in self._routes:
            if existing.get("method") == route.get("method") and existing.get("path") == route.get("path"):
                self._check_duplicate("route", route.get("plugin_id", "?"), f"{route.get('method')} {route.get('path')}")
                return
        self._routes.append(route)

    def unregister_routes(self, plugin_id: str) -> None:
        self._routes = [r for r in self._routes if r.get("plugin_id") != plugin_id]

    def get_routes(self) -> list[dict]:
        return list(self._routes)

    def find_routes(self, method: str, path: str) -> list[dict]:
        return [
            r for r in self._routes
            if r["method"] == method and self._path_matches(r["path"], path)
        ]

    # ── Permission Registration ──────────────────────────────

    def register_permissions(self, plugin_id: str, permissions: list[str]) -> None:
        existing = self._permissions.get(plugin_id, set())
        for perm in permissions:
            if perm in existing:
                self._check_duplicate("permission", plugin_id, perm)
                return
        self._permissions.setdefault(plugin_id, set()).update(permissions)

    def unregister_permissions(self, plugin_id: str) -> None:
        self._permissions.pop(plugin_id, None)

    def get_all_permissions(self) -> set[str]:
        perms = set()
        for p in self._permissions.values():
            perms.update(p)
        return perms

    def has_permission(self, permission: str) -> bool:
        return permission in self.get_all_permissions()

    # ── Menu Registration ────────────────────────────────────

    def register_menu(self, item: dict) -> None:
        self._menu.append(item)

    def unregister_menu(self, plugin_id: str) -> None:
        self._menu = [m for m in self._menu if m.get("plugin_id") != plugin_id]

    def get_menu(self) -> list[dict]:
        return list(self._menu)

    def get_menu_tree(self) -> list[dict]:
        """Return hierarchical menu structure."""
        items = self._menu
        roots = [i for i in items if not i.get("parent")]
        for root in roots:
            root["children"] = [i for i in items if i.get("parent") == root["id"]]
            root["children"].sort(key=lambda x: x.get("order", 99))
        roots.sort(key=lambda x: x.get("order", 99))
        return roots

    # ── Widget Registration ──────────────────────────────────

    def register_widget(self, widget: dict) -> None:
        for existing in self._widgets:
            if existing.get("widget_id") == widget.get("widget_id"):
                self._check_duplicate("widget", widget.get("plugin_id", "?"), widget.get("widget_id", "?"))
                return
        self._widgets.append(widget)

    def unregister_widgets(self, plugin_id: str) -> None:
        self._widgets = [w for w in self._widgets if w.get("plugin_id") != plugin_id]

    def get_widgets(self) -> list[dict]:
        return list(self._widgets)

    # ── Report Registration ──────────────────────────────────

    def register_report(self, report: dict) -> None:
        self._reports.append(report)

    def unregister_reports(self, plugin_id: str) -> None:
        self._reports = [r for r in self._reports if r.get("plugin_id") != plugin_id]

    def get_reports(self) -> list[dict]:
        return list(self._reports)

    # ── AI Skill Registration ────────────────────────────────

    def register_ai_skill(self, skill: dict) -> None:
        self._ai_skills.append(skill)

    def unregister_ai_skills(self, plugin_id: str) -> None:
        self._ai_skills = [s for s in self._ai_skills if s.get("plugin_id") != plugin_id]

    def get_ai_skills(self) -> list[dict]:
        return list(self._ai_skills)

    # ── Event Subscription ──────────────────────────────────

    def register_event_subscriber(self, event_type: str, handler: dict) -> None:
        self._event_subscribers.setdefault(event_type, []).append(handler)

    def unregister_events(self, plugin_id: str) -> None:
        for event_type in list(self._event_subscribers.keys()):
            self._event_subscribers[event_type] = [
                h for h in self._event_subscribers[event_type]
                if h.get("plugin_id") != plugin_id
            ]
            if not self._event_subscribers[event_type]:
                del self._event_subscribers[event_type]

    def get_subscribers(self, event_type: str) -> list[dict]:
        return self._event_subscribers.get(event_type, [])

    # ── Internal Helpers ─────────────────────────────────────

    def _path_matches(self, pattern: str, path: str) -> bool:
        """Check if a path matches a route pattern (supports {param} placeholders)."""
        import re as regex
        pattern_regex = regex.sub(r"\{[^}]+\}", "[^/]+", pattern)
        return bool(regex.fullmatch(pattern_regex, path))

    def _unregister_all(self, plugin_id: str) -> None:
        self.unregister_routes(plugin_id)
        self.unregister_permissions(plugin_id)
        self.unregister_menu(plugin_id)
        self.unregister_widgets(plugin_id)
        self.unregister_reports(plugin_id)
        self.unregister_ai_skills(plugin_id)
        self.unregister_events(plugin_id)


# Global singleton
registry = PluginRegistry()
