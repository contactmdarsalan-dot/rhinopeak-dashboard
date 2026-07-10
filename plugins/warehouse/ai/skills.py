"""
Warehouse & Logistics — AI Skills
====================================
"""


def show_stock_summary(params: dict, user_context: dict) -> dict:
    """AI skill: Show total stock items and low stock alerts."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import StockItem
        result = StockItem.find(workspace_id=workspace_id, limit=1)
        total = result.get("total", 0)
        all_stock = StockItem.find(workspace_id=workspace_id, limit=9999).get("items", [])
        total_qty = sum(s.quantity or 0 for s in all_stock)
        low_stock = [s for s in all_stock if s.is_low_stock]
        return {
            "success": True,
            "message": f"Total stock items: {total} | Total quantity: {total_qty} | "
                       f"Low stock alerts: {len(low_stock)}",
            "data": {"total_items": total, "total_quantity": total_qty, "low_stock": len(low_stock)},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_stock_by_name(params: dict, user_context: dict) -> dict:
    """AI skill: Search for stock by product name or SKU."""
    workspace_id = user_context.get("workspace_id")
    name = params.get("name", "")
    if not workspace_id or not name:
        return {"success": False, "message": "Product name/SKU and Workspace ID are required."}
    try:
        from ..models import StockItem
        result = StockItem.find(workspace_id=workspace_id, search=name, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No stock found matching '{name}'.", "data": []}
        lines = [f"Found {len(items)} stock item(s):"]
        for s in items:
            lines.append(
                f"  \u2022 {s.sku or 'N/A'} — {s.product_name or 'N/A'} | "
                f"Qty: {s.quantity} (Avail: {s.available_quantity}) | "
                f"Bin: {s.bin_code or 'N/A'} | {s.warehouse_name or ''}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [s.to_dict() for s in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_pending_shipments(params: dict, user_context: dict) -> dict:
    """AI skill: Show shipments awaiting dispatch."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Shipment
        pending = Shipment.find(workspace_id=workspace_id, status="pending", limit=500).get("items", [])
        packed = Shipment.find(workspace_id=workspace_id, status="packed", limit=500).get("items", [])
        all_pending = pending + packed

        if not all_pending:
            return {"success": True, "message": "No pending shipments.", "data": []}
        lines = [f"Found {len(all_pending)} shipment(s) awaiting dispatch:"]
        for s in all_pending:
            lines.append(
                f"  \u2022 #{s.shipment_number or 'N/A'} — Order: {s.order_number or 'N/A'} | "
                f"Status: {s.status} | {s.recipient_name or ''} | {s.recipient_city or ''}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [s.to_dict() for s in all_pending]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_stock_summary": {
        "handler": show_stock_summary,
        "description": "Returns total stock items and low stock alerts",
    },
    "find_stock_by_name": {
        "handler": find_stock_by_name,
        "description": "Search for stock by product name or SKU",
    },
    "show_pending_shipments": {
        "handler": show_pending_shipments,
        "description": "Returns shipments awaiting dispatch",
    },
}
