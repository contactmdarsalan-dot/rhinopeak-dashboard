"""
E-commerce — Report Generators
================================
"""


def sales_report(workspace_id: str, **params) -> dict:
    """Generate e-commerce sales report."""
    from .models import Order, OrderItem, Payment

    orders = Order.find(workspace_id=workspace_id, limit=9999).get("items", [])
    payments = Payment.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_status = {}
    for o in orders:
        s = o.status or "unknown"
        by_status.setdefault(s, {"count": 0, "revenue": 0})
        by_status[s]["count"] += 1
        by_status[s]["revenue"] += o.total_amount or 0

    by_payment_method = {}
    for p in payments:
        method = p.payment_method or "unknown"
        by_payment_method.setdefault(method, {"count": 0, "amount": 0})
        by_payment_method[method]["count"] += 1
        by_payment_method[method]["amount"] += p.amount or 0

    total_revenue = sum(o.total_amount or 0 for o in orders)
    total_orders = len(orders)

    return {
        "title": "E-commerce Sales Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_orders": total_orders,
            "total_revenue": total_revenue,
            "average_order_value": round(total_revenue / total_orders, 2) if total_orders else 0,
        },
        "by_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_status.items(), key=lambda x: -x[1]["revenue"])
        ],
        "by_payment_method": [
            {"method": m, **stats} for m, stats in
            sorted(by_payment_method.items(), key=lambda x: -x[1]["amount"])
        ],
    }


def product_performance_report(workspace_id: str, **params) -> dict:
    """Generate product performance report."""
    from .models import OrderItem, Product

    products = Product.find(workspace_id=workspace_id, limit=9999).get("items", [])
    items = OrderItem.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_product = {}
    for i in items:
        pid = i.product_id or "unknown"
        by_product.setdefault(pid, {
            "product_name": i.product_name or "Unknown",
            "product_sku": i.product_sku or "",
            "units_sold": 0,
            "revenue": 0,
        })
        by_product[pid]["units_sold"] += i.quantity or 0
        by_product[pid]["revenue"] += i.total_price or 0

    low_stock = [p for p in products if p.stock_quantity <= p.low_stock_threshold and p.is_active]

    return {
        "title": "Product Performance Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_products": len(products),
            "active_products": len([p for p in products if p.is_active]),
            "low_stock_count": len(low_stock),
        },
        "low_stock": [
            {"name": p.name, "sku": p.sku, "stock": p.stock_quantity,
             "threshold": p.low_stock_threshold}
            for p in low_stock
        ],
        "by_product": sorted(by_product.values(), key=lambda x: -x["revenue"]),
    }


def customer_report(workspace_id: str, **params) -> dict:
    """Generate customer report."""
    from .models import Customer, Order

    customers = Customer.find(workspace_id=workspace_id, limit=9999).get("items", [])
    orders = Order.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_customer = {}
    for o in orders:
        cid = o.customer_id or "unknown"
        by_customer.setdefault(cid, {
            "customer_name": o.customer_name or "Unknown",
            "orders_count": 0,
            "total_spent": 0,
        })
        by_customer[cid]["orders_count"] += 1
        by_customer[cid]["total_spent"] += o.total_amount or 0

    active_customers = len([c for c in customers if c.is_active])

    return {
        "title": "Customer Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_customers": len(customers),
            "active_customers": active_customers,
            "customers_with_orders": len(by_customer),
        },
        "top_customers": sorted(by_customer.values(), key=lambda x: -x["total_spent"])[:20],
    }
