"""Inventory plugin report generators."""

from datetime import datetime, timedelta
from apps.rhinokhata.plugin_manager.sdk import query


def stock_valuation_report(workspace_id: str, **params) -> dict:
    """Generate stock valuation report."""
    products = query("inventory_products", filters={"workspace_id": workspace_id}, limit=9999)
    total_value = 0
    categories = {}

    for product in products["items"]:
        qty = product.get("current_stock", 0)
        cost = product.get("purchase_price", 0)
        value = qty * cost
        total_value += value

        cat = product.get("category", "Uncategorized")
        categories.setdefault(cat, {"count": 0, "value": 0})
        categories[cat]["count"] += 1
        categories[cat]["value"] += value

    return {
        "title": "Stock Valuation Report",
        "generated_at": datetime.now().isoformat(),
        "workspace_id": workspace_id,
        "summary": {
            "total_products": products["total"],
            "total_stock_value": total_value,
            "category_count": len(categories),
        },
        "by_category": [
            {"category": cat, **stats}
            for cat, stats in sorted(categories.items(), key=lambda x: -x[1]["value"])
        ],
    }


def movement_summary_report(workspace_id: str, days: int = 30, **params) -> dict:
    """Generate stock movement summary for a period."""
    since = datetime.now() - timedelta(days=days)
    movements = query(
        "inventory_movements",
        filters={"workspace_id": workspace_id},
        limit=9999,
        sort=[("created_at", -1)],
    )

    by_type = {}
    total_in = 0
    total_out = 0

    for m in movements["items"]:
        mt = m.get("type", "unknown")
        qty = m.get("quantity", 0)
        by_type.setdefault(mt, {"count": 0, "net_quantity": 0})
        by_type[mt]["count"] += 1
        by_type[mt]["net_quantity"] += qty
        if qty > 0:
            total_in += qty
        else:
            total_out += abs(qty)

    return {
        "title": "Movement Summary Report",
        "generated_at": datetime.now().isoformat(),
        "period_days": days,
        "workspace_id": workspace_id,
        "summary": {
            "total_movements": movements["total"],
            "total_in": total_in,
            "total_out": total_out,
            "net_change": total_in - total_out,
        },
        "by_type": [
            {"type": mt, **stats}
            for mt, stats in sorted(by_type.items(), key=lambda x: -x[1]["count"])
        ],
    }
