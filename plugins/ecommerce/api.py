"""
E-commerce — REST API
======================
Products, customers, cart/checkout, orders, shipping, payments,
coupons, reviews, and wishlist management.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import (
    CartItem,
    Coupon,
    Customer,
    Order,
    OrderItem,
    Payment,
    Product,
    ProductReview,
    Shipping,
    ShoppingCart,
    Wishlist,
)


# ═══════════════════════════════════════════════════════════
# Products
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/products", permission="ecommerce.product.view")
def list_products(request):
    workspace_id = request.GET.get("workspace_id", "")
    category = request.GET.get("category")
    search = request.GET.get("search", "")
    is_active = request.GET.get("is_active")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if category:
        kwargs["category"] = category
    if search:
        kwargs["search"] = search
    if is_active is not None:
        kwargs["is_active"] = is_active.lower() in ("true", "1")
    result = Product.find(**kwargs)
    return response.ok(
        [p.to_dict() for p in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/ecommerce/products/{product_id}", permission="ecommerce.product.view")
def get_product(request, product_id):
    product = Product.find_by_id(product_id)
    if not product:
        return response.not_found("Product not found")
    return response.ok(product.to_dict())


@api.post("/ecommerce/products", permission="ecommerce.product.create")
def create_product(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    product = Product.create(
        name=data.get("name", ""),
        sku=data.get("sku", ""),
        slug=data.get("slug", ""),
        description=data.get("description", ""),
        short_description=data.get("short_description", ""),
        category=data.get("category", ""),
        subcategory=data.get("subcategory", ""),
        brand=data.get("brand", ""),
        price=data.get("price", 0),
        compare_at_price=data.get("compare_at_price", 0),
        cost_price=data.get("cost_price", 0),
        tax_rate=data.get("tax_rate", 13.0),
        stock_quantity=data.get("stock_quantity", 0),
        low_stock_threshold=data.get("low_stock_threshold", 5),
        is_active=data.get("is_active", True),
        is_featured=data.get("is_featured", False),
        is_taxable=data.get("is_taxable", True),
        weight=data.get("weight", 0),
        weight_unit=data.get("weight_unit", "kg"),
        image_url=data.get("image_url", ""),
        image_urls=data.get("image_urls", []),
        tags=data.get("tags", []),
        attributes=data.get("attributes", {}),
        seo_title=data.get("seo_title", ""),
        seo_description=data.get("seo_description", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("ecommerce.product.created", {
        "product_id": product._id, "name": product.name, "sku": product.sku,
        "workspace_id": ws,
    })
    return response.created(product.to_dict())


@api.put("/ecommerce/products/{product_id}", permission="ecommerce.product.edit")
def update_product(request, product_id):
    data = json.loads(request.body)
    product = Product.find_by_id(product_id)
    if not product:
        return response.not_found("Product not found")

    for key in ("name", "sku", "slug", "description", "short_description",
                 "category", "subcategory", "brand", "price", "compare_at_price",
                 "cost_price", "tax_rate", "stock_quantity", "low_stock_threshold",
                 "is_active", "is_featured", "is_taxable", "weight", "weight_unit",
                 "image_url", "image_urls", "tags", "attributes",
                 "seo_title", "seo_description"):
        if key in data:
            setattr(product, key, data[key])
    product.save()
    return response.ok(product.to_dict())


@api.delete("/ecommerce/products/{product_id}", permission="ecommerce.product.delete")
def delete_product(request, product_id):
    product = Product.find_by_id(product_id)
    if not product:
        return response.not_found("Product not found")
    product.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Customers
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/customers", permission="ecommerce.customer.view")
def list_customers(request):
    workspace_id = request.GET.get("workspace_id", "")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if search:
        kwargs["search"] = search
    result = Customer.find(**kwargs)
    return response.ok(
        [c.to_dict() for c in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/ecommerce/customers/{customer_id}", permission="ecommerce.customer.view")
def get_customer(request, customer_id):
    customer = Customer.find_by_id(customer_id)
    if not customer:
        return response.not_found("Customer not found")
    return response.ok(customer.to_dict())


@api.post("/ecommerce/customers", permission="ecommerce.customer.create")
def create_customer(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    customer = Customer.create(
        name=data.get("name", ""),
        email=data.get("email", ""),
        phone=data.get("phone", ""),
        user_id=data.get("user_id", ""),
        shipping_address=data.get("shipping_address", ""),
        billing_address=data.get("billing_address", ""),
        city=data.get("city", ""),
        state=data.get("state", ""),
        pincode=data.get("pincode", ""),
        country=data.get("country", ""),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(customer.to_dict())


@api.put("/ecommerce/customers/{customer_id}", permission="ecommerce.customer.edit")
def update_customer(request, customer_id):
    data = json.loads(request.body)
    customer = Customer.find_by_id(customer_id)
    if not customer:
        return response.not_found("Customer not found")

    for key in ("name", "email", "phone", "shipping_address", "billing_address",
                 "city", "state", "pincode", "country", "notes", "tags", "is_active"):
        if key in data:
            setattr(customer, key, data[key])
    customer.save()
    return response.ok(customer.to_dict())


# ═══════════════════════════════════════════════════════════
# Shopping Cart
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/carts", permission="ecommerce.cart.view")
def list_carts(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    customer_id = request.GET.get("customer_id")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if customer_id:
        kwargs["customer_id"] = customer_id
    result = ShoppingCart.find(**kwargs)
    return response.ok(
        [c.to_dict() for c in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/ecommerce/carts/{cart_id}", permission="ecommerce.cart.view")
def get_cart(request, cart_id):
    cart = ShoppingCart.find_by_id(cart_id)
    if not cart:
        return response.not_found("Cart not found")
    items = CartItem.find(cart_id=cart_id, limit=9999).get("items", [])
    data = cart.to_dict()
    data["items"] = [i.to_dict() for i in items]
    return response.ok(data)


@api.post("/ecommerce/carts", permission="ecommerce.cart.edit")
def create_cart(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    cart = ShoppingCart.create(
        customer_id=data.get("customer_id", ""),
        customer_name=data.get("customer_name", ""),
        session_id=data.get("session_id", ""),
        workspace_id=ws,
    )
    return response.created(cart.to_dict())


@api.post("/ecommerce/carts/{cart_id}/items", permission="ecommerce.cart.edit")
def add_cart_item(request, cart_id):
    data = json.loads(request.body)
    cart = ShoppingCart.find_by_id(cart_id)
    if not cart:
        return response.not_found("Cart not found")

    ws = cart.workspace_id
    product_id = data.get("product_id", "")
    quantity = int(data.get("quantity", 1))
    unit_price = float(data.get("unit_price", 0))

    # Check if item already exists in cart
    existing = CartItem.find(cart_id=cart_id, product_id=product_id, limit=1)
    existing_items = existing.get("items", [])
    if existing_items:
        item = existing_items[0]
        item.quantity = (item.quantity or 0) + quantity
        item.total_price = item.quantity * item.unit_price
        item.save()
    else:
        item = CartItem.create(
            cart_id=cart_id,
            product_id=product_id,
            product_name=data.get("product_name", ""),
            product_sku=data.get("product_sku", ""),
            quantity=quantity,
            unit_price=unit_price,
            total_price=quantity * unit_price,
            image_url=data.get("image_url", ""),
            workspace_id=ws,
        )

    # Recalculate cart totals
    all_items = CartItem.find(cart_id=cart_id, limit=9999).get("items", [])
    cart.items_count = len(all_items)
    cart.subtotal = sum(i.total_price or 0 for i in all_items)
    cart.total_amount = cart.subtotal - cart.discount_amount + cart.tax_amount + cart.shipping_amount
    cart.save()

    return response.created(item.to_dict())


@api.delete("/ecommerce/carts/{cart_id}/items/{item_id}", permission="ecommerce.cart.edit")
def remove_cart_item(request, cart_id, item_id):
    item = CartItem.find_by_id(item_id)
    if not item:
        return response.not_found("Cart item not found")
    item.delete()

    cart = ShoppingCart.find_by_id(cart_id)
    if cart:
        remaining = CartItem.find(cart_id=cart_id, limit=9999).get("items", [])
        cart.items_count = len(remaining)
        cart.subtotal = sum(i.total_price or 0 for i in remaining)
        cart.total_amount = cart.subtotal - cart.discount_amount + cart.tax_amount + cart.shipping_amount
        cart.save()

    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Orders
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/orders", permission="ecommerce.order.view")
def list_orders(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    customer_id = request.GET.get("customer_id")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if customer_id:
        kwargs["customer_id"] = customer_id
    if search:
        kwargs["search"] = search
    result = Order.find(**kwargs)
    return response.ok(
        [o.to_dict() for o in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/ecommerce/orders/{order_id}", permission="ecommerce.order.view")
def get_order(request, order_id):
    order = Order.find_by_id(order_id)
    if not order:
        return response.not_found("Order not found")
    items = OrderItem.find(order_id=order_id, limit=9999).get("items", [])
    data = order.to_dict()
    data["items"] = [i.to_dict() for i in items]
    return response.ok(data)


@api.post("/ecommerce/orders", permission="ecommerce.order.create")
def create_order(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    order = Order.create(
        order_number=data.get("order_number", ""),
        customer_id=data.get("customer_id", ""),
        customer_name=data.get("customer_name", ""),
        customer_email=data.get("customer_email", ""),
        customer_phone=data.get("customer_phone", ""),
        order_date=data.get("order_date", ""),
        subtotal=data.get("subtotal", 0),
        discount_amount=data.get("discount_amount", 0),
        coupon_code=data.get("coupon_code", ""),
        tax_amount=data.get("tax_amount", 0),
        shipping_amount=data.get("shipping_amount", 0),
        total_amount=data.get("total_amount", 0),
        shipping_address=data.get("shipping_address", ""),
        billing_address=data.get("billing_address", ""),
        city=data.get("city", ""),
        state=data.get("state", ""),
        pincode=data.get("pincode", ""),
        cart_id=data.get("cart_id", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Create order items from cart
    cart_id = data.get("cart_id", "")
    if cart_id:
        cart_items = CartItem.find(cart_id=cart_id, limit=9999).get("items", [])
        for ci in cart_items:
            OrderItem.create(
                order_id=order._id,
                product_id=ci.product_id,
                product_name=ci.product_name,
                product_sku=ci.product_sku,
                quantity=ci.quantity,
                unit_price=ci.unit_price,
                total_price=ci.total_price,
                workspace_id=ws,
            )
        # Mark cart as converted
        cart = ShoppingCart.find_by_id(cart_id)
        if cart:
            cart.status = "converted"
            cart.save()

    event.publish("ecommerce.order.created", {
        "order_id": order._id, "order_number": order.order_number,
        "customer_id": data.get("customer_id"), "workspace_id": ws,
        "total_amount": order.total_amount,
    })

    # Update customer stats
    customer_id = data.get("customer_id", "")
    if customer_id:
        customer = Customer.find_by_id(customer_id)
        if customer:
            customer.total_orders = (customer.total_orders or 0) + 1
            customer.total_spent = (customer.total_spent or 0) + (order.total_amount or 0)
            customer.save()

    return response.created(order.to_dict())


@api.put("/ecommerce/orders/{order_id}", permission="ecommerce.order.edit")
def update_order(request, order_id):
    data = json.loads(request.body)
    order = Order.find_by_id(order_id)
    if not order:
        return response.not_found("Order not found")

    for key in ("status", "payment_status", "notes", "subtotal", "discount_amount",
                 "tax_amount", "shipping_amount", "total_amount", "amount_paid",
                 "balance_due", "shipping_address", "billing_address",
                 "city", "state", "pincode"):
        if key in data:
            setattr(order, key, data[key])

    # Auto-calculate balance
    if "amount_paid" in data or "total_amount" in data:
        order.balance_due = (order.total_amount or 0) - (order.amount_paid or 0)
        if order.balance_due <= 0:
            order.payment_status = "paid"

    order.save()

    # Publish status transition events
    if order.status == "confirmed":
        event.publish("ecommerce.order.confirmed", {
            "order_id": order_id, "workspace_id": order.workspace_id,
        })
    elif order.status == "cancelled":
        event.publish("ecommerce.order.cancelled", {
            "order_id": order_id, "workspace_id": order.workspace_id,
        })

    return response.ok(order.to_dict())


# ═══════════════════════════════════════════════════════════
# Shipping
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/orders/{order_id}/shipping", permission="ecommerce.shipping.view")
def list_shipping(request, order_id):
    result = Shipping.find(order_id=order_id, limit=9999)
    return response.ok([s.to_dict() for s in result.get("items", [])])


@api.post("/ecommerce/orders/{order_id}/shipping", permission="ecommerce.shipping.edit")
def create_shipping(request, order_id):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    shipping = Shipping.create(
        order_id=order_id,
        order_number=data.get("order_number", ""),
        carrier=data.get("carrier", ""),
        tracking_number=data.get("tracking_number", ""),
        tracking_url=data.get("tracking_url", ""),
        shipping_method=data.get("shipping_method", "standard"),
        estimated_delivery_date=data.get("estimated_delivery_date", ""),
        shipping_cost=data.get("shipping_cost", 0),
        address=data.get("address", ""),
        city=data.get("city", ""),
        state=data.get("state", ""),
        pincode=data.get("pincode", ""),
        country=data.get("country", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
    )
    return response.created(shipping.to_dict())


@api.post("/ecommerce/orders/{order_id}/shipping/{ship_id}/ship", permission="ecommerce.shipping.edit")
def mark_shipped(request, order_id, ship_id):
    data = json.loads(request.body)
    shipping = Shipping.find_by_id(ship_id)
    if not shipping:
        return response.not_found("Shipping not found")

    shipping.status = "shipped"
    shipping.tracking_number = data.get("tracking_number", shipping.tracking_number)
    shipping.tracking_url = data.get("tracking_url", shipping.tracking_url)
    shipping.save()

    # Update order status
    order = Order.find_by_id(order_id)
    if order and order.status != "shipped":
        old_status = order.status
        order.status = "shipped"
        order.save()
        if old_status != "shipped":
            event.publish("ecommerce.order.shipped", {
                "order_id": order_id, "workspace_id": order.workspace_id,
                "tracking_number": shipping.tracking_number,
            })

    return response.ok(shipping.to_dict())


@api.post("/ecommerce/orders/{order_id}/shipping/{ship_id}/deliver", permission="ecommerce.shipping.edit")
def mark_delivered(request, order_id, ship_id):
    data = json.loads(request.body)
    shipping = Shipping.find_by_id(ship_id)
    if not shipping:
        return response.not_found("Shipping not found")

    shipping.status = "delivered"
    shipping.actual_delivery_date = data.get("actual_delivery_date", "")
    shipping.save()

    # Update order status
    order = Order.find_by_id(order_id)
    if order and order.status != "delivered":
        old_status = order.status
        order.status = "delivered"
        order.save()
        if old_status != "delivered":
            event.publish("ecommerce.order.delivered", {
                "order_id": order_id, "workspace_id": order.workspace_id,
            })

    return response.ok(shipping.to_dict())


# ═══════════════════════════════════════════════════════════
# Payments
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/orders/{order_id}/payments", permission="ecommerce.payment.view")
def list_payments(request, order_id):
    result = Payment.find(order_id=order_id, limit=9999)
    return response.ok([p.to_dict() for p in result.get("items", [])])


@api.post("/ecommerce/orders/{order_id}/payments", permission="ecommerce.payment.edit")
def record_payment(request, order_id):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    payment = Payment.create(
        order_id=order_id,
        order_number=data.get("order_number", ""),
        transaction_id=data.get("transaction_id", ""),
        payment_method=data.get("payment_method", ""),
        amount=data.get("amount", 0),
        currency=data.get("currency", "INR"),
        payment_date=data.get("payment_date", ""),
        gateway_response=data.get("gateway_response", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
    )

    # Update order payment status
    order = Order.find_by_id(order_id)
    if order:
        total_paid = sum(
            p.amount or 0 for p in
            Payment.find(order_id=order_id).get("items", [])
        )
        order.amount_paid = total_paid
        order.balance_due = (order.total_amount or 0) - total_paid
        if order.balance_due <= 0:
            order.payment_status = "paid"
        elif total_paid > 0:
            order.payment_status = "partial"
        order.save()

        event.publish("ecommerce.payment.received", {
            "order_id": order_id, "payment_id": payment._id,
            "amount": payment.amount, "workspace_id": ws,
        })

    return response.created(payment.to_dict())


# ═══════════════════════════════════════════════════════════
# Coupons
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/coupons", permission="ecommerce.coupon.view")
def list_coupons(request):
    workspace_id = request.GET.get("workspace_id", "")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if search:
        kwargs["search"] = search
    result = Coupon.find(**kwargs)
    return response.ok(
        [c.to_dict() for c in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/ecommerce/coupons", permission="ecommerce.coupon.create")
def create_coupon(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    coupon = Coupon.create(
        code=data.get("code", ""),
        description=data.get("description", ""),
        discount_type=data.get("discount_type", "percentage"),
        discount_value=data.get("discount_value", 0),
        minimum_order_amount=data.get("minimum_order_amount", 0),
        maximum_discount=data.get("maximum_discount", 0),
        usage_limit=data.get("usage_limit", 0),
        per_user_limit=data.get("per_user_limit", 1),
        is_active=data.get("is_active", True),
        valid_from=data.get("valid_from", ""),
        valid_to=data.get("valid_to", ""),
        applicable_products=data.get("applicable_products", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(coupon.to_dict())


@api.put("/ecommerce/coupons/{coupon_id}", permission="ecommerce.coupon.edit")
def update_coupon(request, coupon_id):
    data = json.loads(request.body)
    coupon = Coupon.find_by_id(coupon_id)
    if not coupon:
        return response.not_found("Coupon not found")

    for key in ("code", "description", "discount_type", "discount_value",
                 "minimum_order_amount", "maximum_discount", "usage_limit",
                 "per_user_limit", "is_active", "valid_from", "valid_to",
                 "applicable_products"):
        if key in data:
            setattr(coupon, key, data[key])
    coupon.save()
    return response.ok(coupon.to_dict())


@api.post("/ecommerce/coupons/validate", permission="ecommerce.coupon.view")
def validate_coupon(request):
    """Validate a coupon code and return discount info."""
    data = json.loads(request.body)
    code = data.get("code", "")
    order_total = data.get("order_total", 0)

    coupons = Coupon.find(code=code, limit=1)
    items = coupons.get("items", [])
    if not items:
        return response.not_found("Coupon not found")

    coupon = items[0]
    if not coupon.is_active:
        return response.bad_request("Coupon is inactive")

    if coupon.usage_limit > 0 and coupon.used_count >= coupon.usage_limit:
        return response.bad_request("Coupon usage limit exceeded")

    if order_total < coupon.minimum_order_amount:
        return response.bad_request(
            f"Minimum order amount of {coupon.minimum_order_amount} not met"
        )

    if coupon.discount_type == "percentage":
        discount = round(order_total * coupon.discount_value / 100, 2)
        if coupon.maximum_discount > 0:
            discount = min(discount, coupon.maximum_discount)
    else:
        discount = coupon.discount_value

    return response.ok({
        "valid": True,
        "coupon_code": coupon.code,
        "discount_type": coupon.discount_type,
        "discount_value": coupon.discount_value,
        "discount_amount": discount,
        "description": coupon.description,
    })


# ═══════════════════════════════════════════════════════════
# Product Reviews
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/reviews", permission="ecommerce.review.view")
def list_reviews(request):
    workspace_id = request.GET.get("workspace_id", "")
    product_id = request.GET.get("product_id")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if product_id:
        kwargs["product_id"] = product_id
    result = ProductReview.find(**kwargs)
    return response.ok(
        [r.to_dict() for r in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/ecommerce/reviews", permission="ecommerce.review.create")
def create_review(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    product_id = data.get("product_id", "")

    review = ProductReview.create(
        product_id=product_id,
        product_name=data.get("product_name", ""),
        order_id=data.get("order_id", ""),
        customer_id=data.get("customer_id", ""),
        customer_name=data.get("customer_name", ""),
        rating=data.get("rating", 5),
        review_text=data.get("review_text", ""),
        is_verified_purchase=data.get("is_verified_purchase", False),
        workspace_id=ws,
    )

    # Update product average rating
    if product_id:
        product = Product.find_by_id(product_id)
        if product:
            all_reviews = ProductReview.find(product_id=product_id, limit=9999).get("items", [])
            total = len(all_reviews)
            avg = sum(r.rating or 0 for r in all_reviews) / total if total > 0 else 0
            product.average_rating = round(avg, 1)
            product.review_count = total
            product.save()

    event.publish("ecommerce.review.created", {
        "review_id": review._id, "product_id": product_id,
        "rating": review.rating, "workspace_id": ws,
    })
    return response.created(review.to_dict())


# ═══════════════════════════════════════════════════════════
# Wishlist
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/wishlist", permission="ecommerce.product.view")
def list_wishlist(request):
    workspace_id = request.GET.get("workspace_id", "")
    customer_id = request.GET.get("customer_id", "")
    kwargs = {"workspace_id": workspace_id, "limit": 9999}
    if customer_id:
        kwargs["customer_id"] = customer_id
    result = Wishlist.find(**kwargs)
    return response.ok([w.to_dict() for w in result.get("items", [])])


@api.post("/ecommerce/wishlist", permission="ecommerce.product.view")
def add_to_wishlist(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    wish = Wishlist.create(
        customer_id=data.get("customer_id", ""),
        customer_name=data.get("customer_name", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        product_sku=data.get("product_sku", ""),
        price=data.get("price", 0),
        image_url=data.get("image_url", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
    )
    return response.created(wish.to_dict())


@api.delete("/ecommerce/wishlist/{wish_id}", permission="ecommerce.product.view")
def remove_from_wishlist(request, wish_id):
    wish = Wishlist.find_by_id(wish_id)
    if not wish:
        return response.not_found("Wishlist item not found")
    wish.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/ecommerce/summary", permission="ecommerce.product.view")
def ecommerce_summary(request):
    workspace_id = request.GET.get("workspace_id", "")

    total_products = Product.find(workspace_id=workspace_id, limit=1).get("total", 0)
    total_orders = Order.find(workspace_id=workspace_id, limit=1).get("total", 0)
    total_customers = Customer.find(workspace_id=workspace_id, limit=1).get("total", 0)

    pending_orders = Order.find(workspace_id=workspace_id, status="pending", limit=1).get("total", 0)
    shipped_orders = Order.find(workspace_id=workspace_id, status="shipped", limit=1).get("total", 0)
    delivered_orders = Order.find(workspace_id=workspace_id, status="delivered", limit=1).get("total", 0)
    cancelled_orders = Order.find(workspace_id=workspace_id, status="cancelled", limit=1).get("total", 0)

    orders = Order.find(workspace_id=workspace_id, limit=9999).get("items", [])
    total_revenue = sum(o.total_amount or 0 for o in orders)
    total_paid = sum(o.amount_paid or 0 for o in orders)

    return response.ok({
        "total_products": total_products,
        "total_orders": total_orders,
        "total_customers": total_customers,
        "pending_orders": pending_orders,
        "shipped_orders": shipped_orders,
        "delivered_orders": delivered_orders,
        "cancelled_orders": cancelled_orders,
        "total_revenue": total_revenue,
        "total_amount_paid": total_paid,
    })
