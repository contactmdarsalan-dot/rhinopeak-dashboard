"""Tests for inventory plugin AI skills."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.inventory.models import Product


class TestInventoryAISkills:
    """Test inventory AI skill handlers."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_show_low_stock(self):
        Product.create(workspace_id="ws_1", name="Low Item", current_stock=3, min_stock_level=10)
        Product.create(workspace_id="ws_1", name="Ok Item", current_stock=50, min_stock_level=10)

        from plugins.inventory.ai.skills import handle_show_low_stock
        result = handle_show_low_stock({"workspace_id": "ws_1"})

        assert result["intent"] == "show_low_stock"
        assert result["count"] == 1
        assert result["items"][0]["name"] == "Low Item"

    def test_show_low_stock_no_workspace(self):
        from plugins.inventory.ai.skills import handle_show_low_stock
        result = handle_show_low_stock({})
        assert "error" in result

    def test_find_product_by_name(self):
        Product.create(workspace_id="ws_1", name="Widget Alpha", sku="W-001")
        Product.create(workspace_id="ws_1", name="Widget Beta", sku="W-002")
        Product.create(workspace_id="ws_1", name="Gadget", sku="G-001")

        from plugins.inventory.ai.skills import handle_find_product
        result = handle_find_product({"product_name": "Widget"})

        assert result["intent"] == "find_product"
        assert result["count"] == 2

    def test_find_product_no_query(self):
        from plugins.inventory.ai.skills import handle_find_product
        result = handle_find_product({})
        assert "error" in result

    def test_total_stock_value(self):
        Product.create(workspace_id="ws_1", name="Item A", current_stock=10, purchase_price=50, selling_price=80)
        Product.create(workspace_id="ws_1", name="Item B", current_stock=5, purchase_price=100, selling_price=150)

        from plugins.inventory.ai.skills import handle_total_stock_value
        result = handle_total_stock_value({"workspace_id": "ws_1"})

        assert result["intent"] == "total_stock_value"
        assert result["total_products"] == 2
        assert result["value_at_cost"] == (10 * 50) + (5 * 100)
        assert result["value_at_selling"] == (10 * 80) + (5 * 150)

    def test_total_stock_value_no_workspace(self):
        from plugins.inventory.ai.skills import handle_total_stock_value
        result = handle_total_stock_value({})
        assert "error" in result

    def test_skill_registry_has_all_skills(self):
        from plugins.inventory.ai.skills import SKILL_REGISTRY
        assert "Show low stock items" in SKILL_REGISTRY
        assert "Find product" in SKILL_REGISTRY
        assert "What's the total stock value?" in SKILL_REGISTRY
        assert callable(SKILL_REGISTRY["Show low stock items"])
