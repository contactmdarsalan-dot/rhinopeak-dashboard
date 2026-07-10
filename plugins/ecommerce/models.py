"""
E-commerce — Data Models
==========================
Product:         Catalog product listing
Customer:        E-commerce customer/shopper
ShoppingCart:    Active shopping cart
CartItem:        Item within a shopping cart
Order:           Customer order with status workflow
OrderItem:       Line item within an order
Shipping:        Shipping/delivery details for an order
Payment:         Payment transaction for an order
Coupon:          Discount coupon/promotion code
ProductReview:   Customer review/rating for a product
Wishlist:        Customer wishlist item
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Product ──────────────────────────────────────────────

class Product(Model):
    """Catalog product listing for the e-commerce store."""

    __collection__ = "ecommerce_products"
    __search_fields__ = ["name", "sku", "category", "tags"]

    name: str = Field(str, required=True)
    sku: str = Field(str, default="")
    slug: str = Field(str, default="")
    description: str = Field(str, default="")
    short_description: str = Field(str, default="")
    category: str = Field(str, default="")
    subcategory: str = Field(str, default="")
    brand: str = Field(str, default="")
    price: float = Field(float, default=0.0)
    compare_at_price: float = Field(float, default=0.0)
    cost_price: float = Field(float, default=0.0)
    tax_rate: float = Field(float, default=13.0)
    stock_quantity: int = Field(int, default=0)
    low_stock_threshold: int = Field(int, default=5)
    is_active: bool = Field(bool, default=True)
    is_featured: bool = Field(bool, default=False)
    is_taxable: bool = Field(bool, default=True)
    weight: float = Field(float, default=0.0)
    weight_unit: str = Field(str, default="kg")
    image_url: str = Field(str, default="")
    image_urls: list = Field(list, default=[])
    tags: list = Field(list, default=[])
    attributes: dict = Field(dict, default={})
    average_rating: float = Field(float, default=0.0)
    review_count: int = Field(int, default=0)
    total_sold: int = Field(int, default=0)
    seo_title: str = Field(str, default="")
    seo_description: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Customer ─────────────────────────────────────────────

class Customer(Model):
    """E-commerce customer / shopper profile."""

    __collection__ = "ecommerce_customers"
    __search_fields__ = ["name", "email", "phone"]

    name: str = Field(str, required=True)
    email: str = Field(str, default="")
    phone: str = Field(str, default="")
    user_id: str = Field(str, default="")
    shipping_address: str = Field(str, default="")
    billing_address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    pincode: str = Field(str, default="")
    country: str = Field(str, default="")
    notes: str = Field(str, default="")
    total_orders: int = Field(int, default=0)
    total_spent: float = Field(float, default=0.0)
    is_active: bool = Field(bool, default=True)
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Shopping Cart ────────────────────────────────────────

class ShoppingCart(Model):
    """Active shopping cart for a customer/session."""

    __collection__ = "ecommerce_carts"
    __search_fields__ = ["customer_name", "customer_email"]

    customer_id: str = Field(str, default="")
    customer_name: str = Field(str, default="")
    session_id: str = Field(str, default="")
    items_count: int = Field(int, default=0)
    subtotal: float = Field(float, default=0.0)
    discount_amount: float = Field(float, default=0.0)
    coupon_code: str = Field(str, default="")
    tax_amount: float = Field(float, default=0.0)
    shipping_amount: float = Field(float, default=0.0)
    total_amount: float = Field(float, default=0.0)
    status: str = Field(str, default="active")  # active, abandoned, converted
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class CartItem(Model):
    """Individual item within a shopping cart."""

    __collection__ = "ecommerce_cart_items"

    cart_id: str = Field(str, required=True)
    product_id: str = Field(str, required=True)
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    quantity: int = Field(int, default=1)
    unit_price: float = Field(float, default=0.0)
    total_price: float = Field(float, default=0.0)
    image_url: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)


# ── Order ────────────────────────────────────────────────

class Order(Model):
    """Customer order.

    Status workflow: pending → confirmed → processing → shipped → delivered → cancelled
    """

    __collection__ = "ecommerce_orders"
    __search_fields__ = ["order_number", "customer_name", "customer_email"]

    order_number: str = Field(str, default="")
    customer_id: str = Field(str, default="")
    customer_name: str = Field(str, default="")
    customer_email: str = Field(str, default="")
    customer_phone: str = Field(str, default="")
    status: str = Field(str, default="pending")
    order_date: str = Field(str, default="")
    items_count: int = Field(int, default=0)
    subtotal: float = Field(float, default=0.0)
    discount_amount: float = Field(float, default=0.0)
    coupon_code: str = Field(str, default="")
    tax_amount: float = Field(float, default=0.0)
    shipping_amount: float = Field(float, default=0.0)
    total_amount: float = Field(float, default=0.0)
    amount_paid: float = Field(float, default=0.0)
    balance_due: float = Field(float, default=0.0)
    payment_status: str = Field(str, default="unpaid")  # unpaid, partial, paid, refunded
    notes: str = Field(str, default="")
    shipping_address: str = Field(str, default="")
    billing_address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    pincode: str = Field(str, default="")
    cart_id: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class OrderItem(Model):
    """Line item within a customer order."""

    __collection__ = "ecommerce_order_items"

    order_id: str = Field(str, required=True)
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    quantity: int = Field(int, default=1)
    unit_price: float = Field(float, default=0.0)
    total_price: float = Field(float, default=0.0)
    tax_amount: float = Field(float, default=0.0)
    discount_amount: float = Field(float, default=0.0)
    image_url: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)


# ── Shipping ─────────────────────────────────────────────

class Shipping(Model):
    """Shipping/delivery details for an order."""

    __collection__ = "ecommerce_shipping"

    order_id: str = Field(str, required=True)
    order_number: str = Field(str, default="")
    carrier: str = Field(str, default="")  # fedex, dhl, delhivery, etc.
    tracking_number: str = Field(str, default="")
    tracking_url: str = Field(str, default="")
    shipping_method: str = Field(str, default="standard")  # standard, express, overnight
    estimated_delivery_date: str = Field(str, default="")
    actual_delivery_date: str = Field(str, default="")
    status: str = Field(str, default="pending")  # pending, picked, shipped, in_transit, delivered, failed
    shipping_cost: float = Field(float, default=0.0)
    address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    pincode: str = Field(str, default="")
    country: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Payment ──────────────────────────────────────────────

class Payment(Model):
    """Payment transaction for an order."""

    __collection__ = "ecommerce_payments"

    order_id: str = Field(str, required=True)
    order_number: str = Field(str, default="")
    transaction_id: str = Field(str, default="")
    payment_method: str = Field(str, default="")  # credit_card, debit_card, upi, net_banking, cod, wallet
    amount: float = Field(float, default=0.0)
    currency: str = Field(str, default="INR")
    status: str = Field(str, default="pending")  # pending, completed, failed, refunded
    payment_date: str = Field(str, default="")
    gateway_response: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Coupon ───────────────────────────────────────────────

class Coupon(Model):
    """Discount coupon / promotion code."""

    __collection__ = "ecommerce_coupons"
    __search_fields__ = ["code", "description"]

    code: str = Field(str, required=True)
    description: str = Field(str, default="")
    discount_type: str = Field(str, default="percentage")  # percentage, fixed_amount
    discount_value: float = Field(float, default=0.0)
    minimum_order_amount: float = Field(float, default=0.0)
    maximum_discount: float = Field(float, default=0.0)
    usage_limit: int = Field(int, default=0)
    used_count: int = Field(int, default=0)
    per_user_limit: int = Field(int, default=1)
    is_active: bool = Field(bool, default=True)
    valid_from: str = Field(str, default="")
    valid_to: str = Field(str, default="")
    applicable_products: list = Field(list, default=[])  # product IDs or empty for all
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Product Review ───────────────────────────────────────

class ProductReview(Model):
    """Customer review/rating for a product."""

    __collection__ = "ecommerce_reviews"
    __search_fields__ = ["customer_name", "review_text"]

    product_id: str = Field(str, required=True)
    product_name: str = Field(str, default="")
    order_id: str = Field(str, default="")
    customer_id: str = Field(str, default="")
    customer_name: str = Field(str, default="")
    rating: int = Field(int, default=5)
    review_text: str = Field(str, default="")
    is_verified_purchase: bool = Field(bool, default=False)
    is_approved: bool = Field(bool, default=False)
    helpful_count: int = Field(int, default=0)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Wishlist ─────────────────────────────────────────────

class Wishlist(Model):
    """Customer wishlist item."""

    __collection__ = "ecommerce_wishlists"

    customer_id: str = Field(str, required=True)
    customer_name: str = Field(str, default="")
    product_id: str = Field(str, required=True)
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    price: float = Field(float, default=0.0)
    image_url: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
