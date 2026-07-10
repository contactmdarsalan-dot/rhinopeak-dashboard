"""Inventory AI skill handlers.

Each function handles a natural-language intent and returns structured data.
"""

from apps.rhinokhata.plugin_manager.sdk import query


def handle_show_low_stock(params: dict = None) -> dict:
    """Handle 'Show low stock items' intent."""
    workspace_id = (params or {}).get("workspace_id")
    if not workspace_id:
        return {"error": "workspace_id required"}

    products = query("inventory_products", filters={"workspace_id": workspace_id}, limit=9999)
    low_stock = [
        {
            "name": p.get("name"),
            "sku": p.get("sku"),
            "current_stock": p.get("current_stock", 0),
            "min_stock_level": p.get("min_stock_level", 0),
        }
        for p in products["items"]
        if p.get("current_stock", 0) <= p.get("min_stock_level", 0)
    ]

    return {
        "intent": "show_low_stock",
        "count": len(low_stock),
        "items": low_stock,
        "message": f"There are {len(low_stock)} products below minimum stock level.",
    }


def handle_find_product(params: dict = None) -> dict:
    """Handle 'Find product {product_name}' intent."""
    params = params or {}
    product_name = params.get("product_name", "")
    if not product_name:
        return {"error": "product_name required"}

    products = query(
        "inventory_products",
        search=product_name,
        limit=10,
    )

    return {
        "intent": "find_product",
        "query": product_name,
        "count": products["total"],
        "items": [
            {
                "name": p.get("name"),
                "sku": p.get("sku"),
                "current_stock": p.get("current_stock", 0),
                "selling_price": p.get("selling_price", 0),
            }
            for p in products["items"]
        ],
        "message": f"Found {products['total']} product(s) matching '{product_name}'.",
    }


def handle_total_stock_value(params: dict = None) -> dict:
    """Handle 'What's the total stock value?' intent."""
    workspace_id = (params or {}).get("workspace_id")
    if not workspace_id:
        return {"error": "workspace_id required"}

    products = query("inventory_products", filters={"workspace_id": workspace_id}, limit=9999)
    total_value = sum(
        p.get("current_stock", 0) * p.get("purchase_price", 0)
        for p in products["items"]
    )
    total_selling = sum(
        p.get("current_stock", 0) * p.get("selling_price", 0)
        for p in products["items"]
    )

    return {
        "intent": "total_stock_value",
        "total_products": products["total"],
        "value_at_cost": total_value,
        "value_at_selling": total_selling,
        "message": f"Total stock value is {total_value:.2f} (at cost) / {total_selling:.2f} (at selling price).",
    }


SKILL_REGISTRY = {
    "Show low stock items": handle_show_low_stock,
    "Find product": handle_find_product,
    "What's the total stock value?": handle_total_stock_value,
}
