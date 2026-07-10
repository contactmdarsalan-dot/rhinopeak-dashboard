"""Integration tests for E-commerce plugin."""

import importlib.util
import sys
from pathlib import Path

import pytest

from apps.rhinokhata.plugin_manager.sdk import (
    InMemoryStorageBackend,
    set_storage_backend,
    reset_storage_backend,
)
from apps.rhinokhata.plugin_manager.event_bus import reset_event_bus
from apps.rhinokhata.plugin_manager.cron import reset_scheduler
from apps.rhinokhata.plugin_manager.registry import registry


def _load_plugin_module(module_path: str):
    safe_name = module_path.replace("/", ".").replace("\\", ".").replace(".py", "")
    full_path = Path(__file__).resolve().parents[5] / module_path
    spec = importlib.util.spec_from_file_location(safe_name, str(full_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load module: {module_path}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = mod
    spec.loader.exec_module(mod)
    return mod


_models = _load_plugin_module("plugins/ecommerce/models.py")
Product = _models.Product
Customer = _models.Customer
ShoppingCart = _models.ShoppingCart
CartItem = _models.CartItem
Order = _models.Order
OrderItem = _models.OrderItem
Shipping = _models.Shipping
Payment = _models.Payment
Coupon = _models.Coupon
ProductReview = _models.ProductReview
Wishlist = _models.Wishlist


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Product ──────────────────────────────────────────────

class TestProduct:
    def test_create(self):
        p = Product.create(
            name="Classic T-Shirt", sku="TSH-001",
            category="Apparel", price=999, stock_quantity=100,
            is_active=True, is_featured=True,
            tags=["cotton", "summer"],
            workspace_id="ws_1",
        )
        assert p.name == "Classic T-Shirt"
        assert p.sku == "TSH-001"
        assert p.price == 999
        assert p.stock_quantity == 100
        assert p.is_active
        assert p.is_featured
        assert "cotton" in p.tags

    def test_find_by_category(self):
        Product.create(name="A", category="Apparel", workspace_id="ws_1")
        Product.create(name="B", category="Electronics", workspace_id="ws_1")
        result = Product.find(workspace_id="ws_1", category="Apparel")
        assert result["total"] == 1

    def test_search(self):
        Product.create(name="Classic T-Shirt", workspace_id="ws_1")
        result = Product.find(workspace_id="ws_1", search="T-Shirt")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Product.create(name="A", workspace_id="ws_1")
        Product.create(name="B", workspace_id="ws_2")
        assert Product.find(workspace_id="ws_1")["total"] == 1

    def test_update_price(self):
        p = Product.create(name="A", price=500, workspace_id="ws_1")
        p.price = 750
        p.save()
        found = Product.find_by_id(p._id)
        assert found.price == 750

    def test_low_stock_flag(self):
        p = Product.create(name="A", stock_quantity=3, low_stock_threshold=5, workspace_id="ws_1")
        assert p.stock_quantity <= p.low_stock_threshold


# ── Customer ─────────────────────────────────────────────

class TestCustomer:
    def test_create(self):
        c = Customer.create(
            name="Ravi Kumar", email="ravi@example.com", phone="+911234567890",
            city="Mumbai", state="Maharashtra", pincode="400001",
            workspace_id="ws_1",
        )
        assert c.name == "Ravi Kumar"
        assert c.email == "ravi@example.com"
        assert c.city == "Mumbai"

    def test_search(self):
        Customer.create(name="Ravi Kumar", workspace_id="ws_1")
        result = Customer.find(workspace_id="ws_1", search="Ravi")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Customer.create(name="A", workspace_id="ws_1")
        Customer.create(name="B", workspace_id="ws_2")
        assert Customer.find(workspace_id="ws_1")["total"] == 1


# ── Shopping Cart ────────────────────────────────────────

class TestShoppingCart:
    def test_create(self):
        cart = ShoppingCart.create(
            customer_id="c1", customer_name="Ravi",
            session_id="sess_abc123",
            workspace_id="ws_1",
        )
        assert cart.customer_name == "Ravi"
        assert cart.status == "active"

    def test_converted(self):
        cart = ShoppingCart.create(customer_id="c1", workspace_id="ws_1")
        cart.status = "converted"
        cart.save()
        found = ShoppingCart.find_by_id(cart._id)
        assert found.status == "converted"

    def test_abandoned(self):
        cart = ShoppingCart.create(customer_id="c1", workspace_id="ws_1")
        cart.status = "abandoned"
        cart.save()
        found = ShoppingCart.find_by_id(cart._id)
        assert found.status == "abandoned"


# ── Cart Item ────────────────────────────────────────────

class TestCartItem:
    def test_create(self):
        item = CartItem.create(
            cart_id="cart1", product_id="p1",
            product_name="Classic T-Shirt",
            quantity=2, unit_price=999, total_price=1998,
            workspace_id="ws_1",
        )
        assert item.quantity == 2
        assert item.total_price == 1998

    def test_find_by_cart(self):
        CartItem.create(cart_id="cart1", product_id="p1", workspace_id="ws_1")
        CartItem.create(cart_id="cart1", product_id="p2", workspace_id="ws_1")
        result = CartItem.find(cart_id="cart1")
        assert result["total"] == 2


# ── Order ────────────────────────────────────────────────

class TestOrder:
    def test_create(self):
        o = Order.create(
            order_number="ORD-001", customer_name="Ravi Kumar",
            subtotal=1998, tax_amount=260, shipping_amount=50,
            total_amount=2308,
            city="Mumbai", state="Maharashtra",
            workspace_id="ws_1",
        )
        assert o.order_number == "ORD-001"
        assert o.total_amount == 2308
        assert o.status == "pending"
        assert o.payment_status == "unpaid"

    def test_find_by_status(self):
        Order.create(order_number="O1", status="pending", workspace_id="ws_1")
        Order.create(order_number="O2", status="delivered", workspace_id="ws_1")
        result = Order.find(workspace_id="ws_1", status="pending")
        assert result["total"] == 1

    def test_search_by_order_number(self):
        Order.create(order_number="ORD-001", workspace_id="ws_1")
        result = Order.find(workspace_id="ws_1", search="ORD-001")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Order.create(order_number="O1", workspace_id="ws_1")
        Order.create(order_number="O2", workspace_id="ws_2")
        assert Order.find(workspace_id="ws_1")["total"] == 1

    def test_status_transitions(self):
        o = Order.create(order_number="O1", total_amount=1000, workspace_id="ws_1")
        o.status = "confirmed"
        o.save()
        assert Order.find_by_id(o._id).status == "confirmed"

        o.status = "shipped"
        o.save()
        assert Order.find_by_id(o._id).status == "shipped"

        o.status = "delivered"
        o.save()
        assert Order.find_by_id(o._id).status == "delivered"

    def test_balance_calculation(self):
        o = Order.create(order_number="O1", total_amount=1000,
                          amount_paid=0, balance_due=1000,
                          workspace_id="ws_1")
        o.amount_paid = 600
        o.balance_due = o.total_amount - o.amount_paid
        o.save()
        found = Order.find_by_id(o._id)
        assert found.balance_due == 400

    def test_cancelled(self):
        o = Order.create(order_number="O1", workspace_id="ws_1")
        o.status = "cancelled"
        o.save()
        assert Order.find_by_id(o._id).status == "cancelled"


# ── Order Item ───────────────────────────────────────────

class TestOrderItem:
    def test_create(self):
        item = OrderItem.create(
            order_id="o1", product_id="p1",
            product_name="Classic T-Shirt",
            quantity=2, unit_price=999, total_price=1998,
            workspace_id="ws_1",
        )
        assert item.quantity == 2
        assert item.total_price == 1998

    def test_find_by_order(self):
        OrderItem.create(order_id="o1", product_id="p1", workspace_id="ws_1")
        OrderItem.create(order_id="o1", product_id="p2", workspace_id="ws_1")
        result = OrderItem.find(order_id="o1")
        assert result["total"] == 2


# ── Shipping ─────────────────────────────────────────────

class TestShipping:
    def test_create(self):
        s = Shipping.create(
            order_id="o1", order_number="ORD-001",
            carrier="delhivery", shipping_method="standard",
            shipping_cost=50,
            city="Mumbai", state="Maharashtra", pincode="400001",
            workspace_id="ws_1",
        )
        assert s.carrier == "delhivery"
        assert s.status == "pending"

    def test_status_transitions(self):
        s = Shipping.create(order_id="o1", workspace_id="ws_1")
        s.status = "shipped"
        s.tracking_number = "TRK123"
        s.save()
        found = Shipping.find_by_id(s._id)
        assert found.status == "shipped"
        assert found.tracking_number == "TRK123"

        s.status = "delivered"
        s.actual_delivery_date = "2025-06-20"
        s.save()
        found = Shipping.find_by_id(s._id)
        assert found.status == "delivered"


# ── Payment ──────────────────────────────────────────────

class TestPayment:
    def test_create(self):
        p = Payment.create(
            order_id="o1", order_number="ORD-001",
            transaction_id="TXN123456",
            payment_method="upi", amount=2308,
            status="completed",
            workspace_id="ws_1",
        )
        assert p.amount == 2308
        assert p.payment_method == "upi"
        assert p.status == "completed"

    def test_find_by_order(self):
        Payment.create(order_id="o1", amount=500, workspace_id="ws_1")
        Payment.create(order_id="o1", amount=300, workspace_id="ws_1")
        result = Payment.find(order_id="o1")
        assert result["total"] == 2

    def test_refunded(self):
        p = Payment.create(order_id="o1", amount=1000, status="completed", workspace_id="ws_1")
        p.status = "refunded"
        p.save()
        found = Payment.find_by_id(p._id)
        assert found.status == "refunded"


# ── Coupon ───────────────────────────────────────────────

class TestCoupon:
    def test_create(self):
        c = Coupon.create(
            code="SUMMER25", description="25% off summer sale",
            discount_type="percentage", discount_value=25,
            minimum_order_amount=500, maximum_discount=500,
            usage_limit=100, is_active=True,
            valid_from="2025-06-01", valid_to="2025-08-31",
            workspace_id="ws_1",
        )
        assert c.code == "SUMMER25"
        assert c.discount_value == 25
        assert c.is_active

    def test_search_by_code(self):
        Coupon.create(code="SUMMER25", workspace_id="ws_1")
        result = Coupon.find(workspace_id="ws_1", search="SUMMER")
        assert result["total"] == 1

    def test_usage_tracking(self):
        c = Coupon.create(code="WELCOME", usage_limit=10, workspace_id="ws_1")
        c.used_count = 5
        c.save()
        found = Coupon.find_by_id(c._id)
        assert found.used_count == 5

    def test_inactive(self):
        c = Coupon.create(code="EXPIRED", is_active=False, workspace_id="ws_1")
        assert not c.is_active


# ── Product Review ───────────────────────────────────────

class TestProductReview:
    def test_create(self):
        r = ProductReview.create(
            product_id="p1", product_name="Classic T-Shirt",
            customer_name="Ravi", rating=5,
            review_text="Excellent quality!",
            is_verified_purchase=True,
            workspace_id="ws_1",
        )
        assert r.rating == 5
        assert r.is_verified_purchase
        assert r.review_text == "Excellent quality!"

    def test_find_by_product(self):
        ProductReview.create(product_id="p1", customer_name="A", workspace_id="ws_1")
        ProductReview.create(product_id="p1", customer_name="B", workspace_id="ws_1")
        result = ProductReview.find(product_id="p1")
        assert result["total"] == 2

    def test_approval(self):
        r = ProductReview.create(product_id="p1", customer_name="A", workspace_id="ws_1")
        r.is_approved = True
        r.save()
        found = ProductReview.find_by_id(r._id)
        assert found.is_approved


# ── Wishlist ─────────────────────────────────────────────

class TestWishlist:
    def test_create(self):
        w = Wishlist.create(
            customer_id="c1", customer_name="Ravi",
            product_id="p1", product_name="Classic T-Shirt",
            product_sku="TSH-001", price=999,
            workspace_id="ws_1",
        )
        assert w.customer_name == "Ravi"
        assert w.product_name == "Classic T-Shirt"
        assert w.price == 999

    def test_find_by_customer(self):
        Wishlist.create(customer_id="c1", product_id="p1", workspace_id="ws_1")
        Wishlist.create(customer_id="c1", product_id="p2", workspace_id="ws_1")
        result = Wishlist.find(customer_id="c1")
        assert result["total"] == 2

    def test_duplicate_product(self):
        Wishlist.create(customer_id="c1", product_id="p1", workspace_id="ws_1")
        Wishlist.create(customer_id="c1", product_id="p1", workspace_id="ws_1")
        result = Wishlist.find(customer_id="c1", product_id="p1")
        assert result["total"] == 2

    def test_workspace_isolation(self):
        Wishlist.create(customer_id="c1", product_id="p1", workspace_id="ws_1")
        Wishlist.create(customer_id="c1", product_id="p2", workspace_id="ws_2")
        assert Wishlist.find(workspace_id="ws_1")["total"] == 1
