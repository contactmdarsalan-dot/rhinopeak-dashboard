"""Tests for the Plugin Registry."""
from ..registry import PluginRegistry
from ..models import PluginInfo, PluginManifest, PluginStatus


def make_plugin(plugin_id: str, **kwargs) -> PluginInfo:
    """Helper to create a test plugin."""
    manifest = PluginManifest(
        name=plugin_id,
        version=kwargs.pop("version", "1.0.0"),
        author="Test",
        category="utility",
        license="free",
    )
    return PluginInfo(
        id=plugin_id,
        name=plugin_id,
        version=manifest.version,
        manifest=manifest,
        path=f"/plugins/{plugin_id}",
        status=kwargs.pop("status", PluginStatus.DISCOVERED),
        **kwargs,
    )


class TestPluginRegistry:
    """Tests for the PluginRegistry class."""

    def setup_method(self):
        self.registry = PluginRegistry()

    def test_register_and_get(self):
        plugin = make_plugin("test")
        self.registry.register(plugin)
        assert self.registry.get("test").id == "test"

    def test_get_not_found(self):
        try:
            self.registry.get("nonexistent")
            assert False, "Should have raised PluginNotFoundError"
        except Exception as e:
            from ..exceptions import PluginNotFoundError
            assert isinstance(e, PluginNotFoundError)

    def test_list_all(self):
        self.registry.register(make_plugin("a"))
        self.registry.register(make_plugin("b"))
        self.registry.register(make_plugin("c"))
        assert len(self.registry.list_all()) == 3

    def test_get_by_status(self):
        self.registry.register(make_plugin("a", status=PluginStatus.ENABLED))
        self.registry.register(make_plugin("b", status=PluginStatus.DISABLED))
        self.registry.register(make_plugin("c", status=PluginStatus.ENABLED))
        enabled = self.registry.get_by_status(PluginStatus.ENABLED)
        assert len(enabled) == 2
        assert all(p.status == PluginStatus.ENABLED for p in enabled)

    def test_remove(self):
        self.registry.register(make_plugin("a"))
        self.registry.remove("a")
        assert len(self.registry.list_all()) == 0

    def test_update_status(self):
        self.registry.register(make_plugin("a"))
        self.registry.update_status("a", PluginStatus.ENABLED)
        assert self.registry.get("a").status == PluginStatus.ENABLED

    # ── Route Registration ──────────────────────────────────

    def test_register_and_find_routes(self):
        self.registry.register_route({
            "method": "GET",
            "path": "/api/{ws}/products",
            "handler": "handler_func",
            "plugin_id": "test",
        })
        routes = self.registry.find_routes("GET", "/api/ws1/products")
        assert len(routes) == 1
        assert routes[0]["handler"] == "handler_func"

    def test_unregister_routes(self):
        self.registry.register_route({"method": "GET", "path": "/test", "plugin_id": "p1"})
        self.registry.register_route({"method": "GET", "path": "/test2", "plugin_id": "p2"})
        self.registry.unregister_routes("p1")
        assert len(self.registry.get_routes()) == 1

    # ── Permission Registration ─────────────────────────────

    def test_register_permissions(self):
        self.registry.register_permissions("test", ["test.view", "test.edit"])
        assert self.registry.has_permission("test.view")
        assert self.registry.has_permission("test.edit")
        assert not self.registry.has_permission("test.delete")

    def test_unregister_permissions(self):
        self.registry.register_permissions("test", ["test.view"])
        self.registry.unregister_permissions("test")
        assert not self.registry.has_permission("test.view")

    # ── Menu Registration ───────────────────────────────────

    def test_register_menu(self):
        self.registry.register_menu({"id": "home", "title": "Home", "plugin_id": "test"})
        assert len(self.registry.get_menu()) == 1

    def test_menu_tree(self):
        self.registry.register_menu({"id": "root", "title": "Root", "plugin_id": "test", "order": 1})
        self.registry.register_menu({"id": "child", "title": "Child", "parent": "root", "plugin_id": "test", "order": 2})
        tree = self.registry.get_menu_tree()
        assert len(tree) == 1
        assert tree[0]["id"] == "root"
        assert len(tree[0]["children"]) == 1

    # ── Events ──────────────────────────────────────────────

    def test_register_and_get_subscribers(self):
        handler = {"handler": lambda x: x, "plugin_id": "test"}
        self.registry.register_event_subscriber("sale.created", handler)
        subs = self.registry.get_subscribers("sale.created")
        assert len(subs) == 1
        assert subs[0]["plugin_id"] == "test"

    def test_unregister_events(self):
        self.registry.register_event_subscriber("e1", {"plugin_id": "p1"})
        self.registry.register_event_subscriber("e1", {"plugin_id": "p2"})
        self.registry.unregister_events("p1")
        assert len(self.registry.get_subscribers("e1")) == 1
