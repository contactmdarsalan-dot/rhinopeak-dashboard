"""
E-commerce — AI Skills
========================
"""


def show_total_products(params: dict, user_context: dict) -> dict:
    """AI skill: Show count of available products."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Product
        result = Product.find(workspace_id=workspace_id, limit=1)
        total = result.get("total", 0)
        active = Product.find(workspace_id=workspace_id, is_active=True, limit=1).get("total", 0)
        return {
            "success": True,
            "message": f"Total products: {total} ({active} active)",
            "data": {"total": total, "active": active},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_product(params: dict, user_context: dict) -> dict:
    """AI skill: Search for a product by name or SKU."""
    workspace_id = user_context.get("workspace_id")
    name = params.get("name", "")
    if not workspace_id or not name:
        return {"success": False, "message": "Product name/SKU and Workspace ID are required."}
    try:
        from ..models import Product
        result = Product.find(workspace_id=workspace_id, search=name, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No products found matching '{name}'.", "data": []}
        lines = [f"Found {len(items)} product(s):"]
        for p in items:
            lines.append(
                f"  \u2022 {p.name} (SKU: {p.sku or 'N/A'}) — "
                f"\u20b9{p.price} | Stock: {p.stock_quantity} | {p.category or 'Uncategorized'}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [p.to_dict() for p in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_recent_orders(params: dict, user_context: dict) -> dict:
    """AI skill: Show recent customer orders."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Order
        result = Order.find(workspace_id=workspace_id, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No orders found.", "data": []}
        lines = [f"Recent {len(items)} order(s):"]
        for o in items:
            lines.append(
                f"  \u2022 #{o.order_number or 'N/A'} — {o.customer_name} — "
                f"\u20b9{o.total_amount} [{o.status}] {o.order_date}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [o.to_dict() for o in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_total_products": {
        "handler": show_total_products,
        "description": "Returns count of available products",
    },
    "find_product": {
        "handler": find_product,
        "description": "Search for a product by name or SKU",
    },
    "show_recent_orders": {
        "handler": show_recent_orders,
        "description": "Returns recent customer orders",
    },
}
