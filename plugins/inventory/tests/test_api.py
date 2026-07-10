"""Tests for inventory plugin API route registration."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from apps.rhinokhata.plugin_manager.sdk import api


class TestInventoryAPIRoutes:
    """Test that the inventory plugin registers API routes correctly."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        # Import the api module to trigger route registration
        from plugins.inventory import api as inventory_api  # noqa: F401

    def teardown_method(self):
        self.h.tearDown()

    def test_routes_are_registered(self):
        routes = api.routes
        assert len(routes) > 0

    def test_list_products_route(self):
        routes = [r for r in api.routes if r["path"] == "/products" and r["method"] == "GET"]
        assert len(routes) == 1
        assert routes[0]["permission"] == "inventory.product.view"

    def test_create_product_route(self):
        routes = [r for r in api.routes if r["path"] == "/products" and r["method"] == "POST"]
        assert len(routes) == 1
        assert routes[0]["permission"] == "inventory.product.create"

    def test_get_product_by_id_route(self):
        routes = [r for r in api.routes if r["path"] == "/products/{product_id}"]
        assert len(routes) == 2  # GET and PUT
        methods = {r["method"] for r in routes}
        assert methods == {"GET", "PUT"}

    def test_delete_product_route(self):
        routes = [r for r in api.routes if r["path"] == "/products/{product_id}" and r["method"] == "DELETE"]
        assert len(routes) == 1
        assert routes[0]["permission"] == "inventory.product.delete"

    def test_stock_routes(self):
        paths = {r["path"] for r in api.routes}
        assert "/stock" in paths
        assert "/stock/adjust" in paths
        assert "/stock/movements" in paths
        assert "/stock/low-stock" in paths

    def test_routes_have_handlers(self):
        for route in api.routes:
            assert route["handler"] is not None, f"Route {route['method']} {route['path']} has no handler"
