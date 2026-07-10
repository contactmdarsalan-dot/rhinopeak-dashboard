"""Tests for inventory plugin data models."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.inventory.models import Product, StockMovement, ProductCategory, Batch


class TestProductModel:
    """Test Product model CRUD operations."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_product(self):
        product = Product.create(
            workspace_id="ws_1",
            name="Test Product",
            sku="SKU-001",
            selling_price=100,
            purchase_price=80,
            current_stock=50,
            min_stock_level=10,
        )
        assert product._id is not None
        assert product.name == "Test Product"
        assert product.current_stock == 50

    def test_find_by_id(self):
        created = Product.create(
            workspace_id="ws_1", name="Find Me", sku="SKU-FIND"
        )
        found = Product.find_by_id(created._id)
        assert found is not None
        assert found.name == "Find Me"
        assert found.sku == "SKU-FIND"

    def test_find_by_id_not_found(self):
        found = Product.find_by_id("nonexistent-id")
        assert found is None

    def test_save_updates(self):
        product = Product.create(
            workspace_id="ws_1", name="Update Me", selling_price=100
        )
        product.selling_price = 150
        product.save()
        fetched = Product.find_by_id(product._id)
        assert fetched.selling_price == 150

    def test_delete(self):
        product = Product.create(
            workspace_id="ws_1", name="Delete Me"
        )
        pid = product._id
        result = product.delete()
        assert result is True
        assert Product.find_by_id(pid) is None

    def test_find_with_workspace(self):
        Product.create(workspace_id="ws_1", name="Product A")
        Product.create(workspace_id="ws_1", name="Product B")
        Product.create(workspace_id="ws_2", name="Product C")

        result = Product.find(workspace_id="ws_1")
        assert result["total"] == 2
        assert len(result["items"]) == 2

    def test_find_with_search(self):
        Product.create(workspace_id="ws_1", name="Widget Alpha")
        Product.create(workspace_id="ws_1", name="Widget Beta")
        Product.create(workspace_id="ws_1", name="Gadget Gamma")

        result = Product.find(workspace_id="ws_1", search="Widget")
        assert result["total"] == 2

    def test_find_all_active(self):
        Product.create(workspace_id="ws_1", name="Active A", is_active=True)
        Product.create(workspace_id="ws_1", name="Active B", is_active=True)
        Product.create(workspace_id="ws_1", name="Inactive C", is_active=False)

        active = Product.find_all_active("ws_1")
        assert len(active) == 2

    def test_find_low_stock(self):
        Product.create(workspace_id="ws_1", name="Low A", current_stock=3, min_stock_level=10)
        Product.create(workspace_id="ws_1", name="Low B", current_stock=0, min_stock_level=5)
        Product.create(workspace_id="ws_1", name="Ok C", current_stock=50, min_stock_level=10)

        low = Product.find_low_stock("ws_1")
        assert len(low) == 2

    def test_soft_delete(self):
        product = Product.create(
            workspace_id="ws_1", name="Soft Delete", is_active=True
        )
        product.soft_delete()
        assert product.is_active is False

    def test_to_dict_extra_fields(self):
        product = Product.create(
            workspace_id="ws_1", name="Extra Fields",
            current_stock=10, purchase_price=50,
        )
        d = product.to_dict()
        assert d["name"] == "Extra Fields"
        assert d.get("current_stock") == 10


class TestStockMovementModel:
    """Test StockMovement model."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_movement(self):
        m = StockMovement.create(
            workspace_id="ws_1",
            product_id="prod_1",
            quantity=10,
            type="purchase",
            reason="Test purchase",
        )
        assert m._id is not None
        assert m.quantity == 10

    def test_list_movements(self):
        StockMovement.create(workspace_id="ws_1", product_id="p1", quantity=10, type="purchase")
        StockMovement.create(workspace_id="ws_1", product_id="p1", quantity=-5, type="sale")
        StockMovement.create(workspace_id="ws_2", product_id="p1", quantity=20, type="purchase")

        result = StockMovement.find(workspace_id="ws_1")
        assert result["total"] == 2


class TestProductCategoryModel:
    """Test ProductCategory model."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_category(self):
        cat = ProductCategory.create(
            workspace_id="ws_1", name="Raw Materials", is_active=True
        )
        assert cat._id is not None
        assert cat.name == "Raw Materials"


class TestBatchModel:
    """Test Batch model."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_batch(self):
        from datetime import datetime
        batch = Batch.create(
            workspace_id="ws_1",
            product_id="prod_1",
            batch_number="BATCH-001",
            initial_quantity=100,
            current_quantity=100,
            manufacture_date=datetime.now(),
        )
        assert batch._id is not None
        assert batch.batch_number == "BATCH-001"
