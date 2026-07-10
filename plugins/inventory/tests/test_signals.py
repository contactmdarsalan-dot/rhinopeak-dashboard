"""Tests for inventory plugin event handlers."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.inventory.models import Product, StockMovement


class TestInventorySignals:
    """Test inventory event handlers (without actually subscribing to events)."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_purchase_received_increases_stock(self):
        product = Product.create(
            workspace_id="ws_1", name="Test Item",
            current_stock=10, min_stock_level=5,
        )
        from plugins.inventory.signals import on_purchase_received

        on_purchase_received({
            "workspace_id": "ws_1",
            "product_id": product._id,
            "quantity": 20,
            "grn_id": "GRN-001",
        })

        updated = Product.find_by_id(product._id)
        assert updated.current_stock == 30

        movements = StockMovement.find(workspace_id="ws_1")
        assert movements["total"] == 1
        assert movements["items"][0].type == "purchase_receipt"

    def test_invoice_confirmed_decreases_stock(self):
        product = Product.create(
            workspace_id="ws_1", name="Sale Item",
            current_stock=50, min_stock_level=5,
        )
        from plugins.inventory.signals import on_invoice_confirmed

        on_invoice_confirmed({
            "workspace_id": "ws_1",
            "product_id": product._id,
            "quantity": 10,
            "invoice_id": "INV-001",
        })

        updated = Product.find_by_id(product._id)
        assert updated.current_stock == 40

    def test_wo_completed_adds_finished_goods(self):
        finished = Product.create(
            workspace_id="ws_1", name="Finished Good",
            current_stock=0,
        )
        raw = Product.create(
            workspace_id="ws_1", name="Raw Material",
            current_stock=100,
        )
        from plugins.inventory.signals import on_wo_completed

        on_wo_completed({
            "workspace_id": "ws_1",
            "produced_item_id": finished._id,
            "produced_quantity": 10,
            "consumed_materials": [
                {"product_id": raw._id, "quantity": 25},
            ],
            "wo_id": "WO-001",
        })

        assert Product.find_by_id(finished._id).current_stock == 10
        assert Product.find_by_id(raw._id).current_stock == 75

    def test_event_publish_stock_updated(self):
        product = Product.create(
            workspace_id="ws_1", name="Event Test",
            current_stock=10,
        )
        from apps.rhinokhata.plugin_manager.sdk import event

        received = []
        def handler(data):
            received.append(data)

        event.subscribe("inventory.stock.updated", {
            "plugin_id": "test",
            "handler": handler,
        })

        event.publish("inventory.stock.updated", {
            "product_id": product._id,
            "new_stock": 15,
            "adjustment": 5,
        })

        assert len(received) == 1
        assert received[0]["new_stock"] == 15
