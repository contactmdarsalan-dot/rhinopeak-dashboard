"""Tests for inventory plugin report generators."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.inventory.models import Product, StockMovement


class TestInventoryReports:
    """Test inventory report generation."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_stock_valuation_report(self):
        Product.create(workspace_id="ws_1", name="Item A", current_stock=10, purchase_price=50)
        Product.create(workspace_id="ws_1", name="Item B", current_stock=5, purchase_price=100)
        Product.create(workspace_id="ws_2", name="Item C", current_stock=20, purchase_price=30)

        from plugins.inventory.reports import stock_valuation_report
        report = stock_valuation_report("ws_1")

        assert report["summary"]["total_products"] == 2
        assert report["summary"]["total_stock_value"] == (10 * 50) + (5 * 100)
        assert len(report["by_category"]) >= 1

    def test_movement_summary_report(self):
        StockMovement.create(workspace_id="ws_1", product_id="p1", quantity=50, type="purchase")
        StockMovement.create(workspace_id="ws_1", product_id="p1", quantity=-10, type="sale")
        StockMovement.create(workspace_id="ws_1", product_id="p1", quantity=-5, type="sale")
        StockMovement.create(workspace_id="ws_2", product_id="p1", quantity=100, type="purchase")

        from plugins.inventory.reports import movement_summary_report
        report = movement_summary_report("ws_1", days=30)

        assert report["summary"]["total_movements"] == 3
        assert report["summary"]["total_in"] == 50
        assert report["summary"]["total_out"] == 15
        assert report["summary"]["net_change"] == 35
