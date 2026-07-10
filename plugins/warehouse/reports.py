"""
Warehouse & Logistics — Report Generators
============================================
"""


def inventory_report(workspace_id: str, **params) -> dict:
    """Generate inventory report."""
    from .models import Bin, StockItem, Warehouse, Zone

    warehouses = Warehouse.find(workspace_id=workspace_id, limit=9999).get("items", [])
    stock = StockItem.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_warehouse = {}
    for s in stock:
        wid = s.warehouse_id or "unknown"
        by_warehouse.setdefault(wid, {
            "warehouse_name": s.warehouse_name or "Unknown",
            "items": 0, "total_quantity": 0, "total_value": 0,
            "low_stock": 0,
        })
        by_warehouse[wid]["items"] += 1
        by_warehouse[wid]["total_quantity"] += s.quantity or 0
        by_warehouse[wid]["total_value"] += s.total_value or 0
        if s.is_low_stock:
            by_warehouse[wid]["low_stock"] += 1

    low_stock_items = [s for s in stock if s.is_low_stock]

    return {
        "title": "Inventory Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_warehouses": len(warehouses),
            "total_stock_items": len(stock),
            "total_quantity": sum(s.quantity or 0 for s in stock),
            "total_value": sum(s.total_value or 0 for s in stock),
            "low_stock_count": len(low_stock_items),
        },
        "by_warehouse": [
            {"warehouse": w, **stats} for w, stats in
            sorted(by_warehouse.items(), key=lambda x: -x[1]["total_value"])
        ],
        "low_stock": [
            {"sku": s.sku, "product": s.product_name, "quantity": s.quantity,
             "available": s.available_quantity, "bin": s.bin_code,
             "warehouse": s.warehouse_name}
            for s in sorted(low_stock_items, key=lambda x: x.available_quantity)[:50]
        ],
    }


def stock_movement_report(workspace_id: str, **params) -> dict:
    """Generate stock movement report."""
    from .models import PickingList, Shipment, StockTransfer

    transfers = StockTransfer.find(workspace_id=workspace_id, limit=9999).get("items", [])
    picking = PickingList.find(workspace_id=workspace_id, limit=9999).get("items", [])
    shipments = Shipment.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_transfer_type = {}
    for t in transfers:
        tt = t.transfer_type or "other"
        by_transfer_type.setdefault(tt, {"count": 0, "total_quantity": 0})
        by_transfer_type[tt]["count"] += 1
        by_transfer_type[tt]["total_quantity"] += t.quantity or 0

    by_picking_status = {}
    for p in picking:
        s = p.status or "open"
        by_picking_status.setdefault(s, {"count": 0, "total_requested": 0})
        by_picking_status[s]["count"] += 1
        by_picking_status[s]["total_requested"] += p.quantity_requested or 0

    by_shipment_status = {}
    for s in shipments:
        st = s.status or "pending"
        by_shipment_status.setdefault(st, {"count": 0, "total_items": 0})
        by_shipment_status[st]["count"] += 1
        by_shipment_status[st]["total_items"] += s.total_items or 0

    return {
        "title": "Stock Movement Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_transfers": len(transfers),
            "total_picking_orders": len(picking),
            "total_shipments": len(shipments),
        },
        "transfers_by_type": [
            {"type": t, **stats} for t, stats in
            sorted(by_transfer_type.items(), key=lambda x: -x[1]["count"])
        ],
        "picking_by_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_picking_status.items(), key=lambda x: -x[1]["count"])
        ],
        "shipments_by_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_shipment_status.items(), key=lambda x: -x[1]["count"])
        ],
    }


def pick_pack_ship_report(workspace_id: str, **params) -> dict:
    """Generate pick-pack-ship performance report."""
    from .models import PickingList, Shipment

    picking = PickingList.find(workspace_id=workspace_id, limit=9999).get("items", [])
    shipments = Shipment.find(workspace_id=workspace_id, limit=9999).get("items", [])

    completed_picks = [p for p in picking if p.status in ("picked", "packed", "shipped")]
    picked_qty = sum(p.quantity_picked or 0 for p in picking)
    requested_qty = sum(p.quantity_requested or 0 for p in picking)
    pick_accuracy = round(picked_qty / requested_qty * 100, 1) if requested_qty > 0 else 0

    by_picker = {}
    for p in picking:
        if p.assigned_to_name:
            by_picker.setdefault(p.assigned_to_name, {
                "orders": 0, "items_picked": 0, "items_requested": 0,
            })
            by_picker[p.assigned_to_name]["orders"] += 1
            by_picker[p.assigned_to_name]["items_picked"] += p.quantity_picked or 0
            by_picker[p.assigned_to_name]["items_requested"] += p.quantity_requested or 0

    shipped = [s for s in shipments if s.status == "shipped"]
    delivered = [s for s in shipments if s.status == "delivered"]

    return {
        "title": "Pick-Pack-Ship Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_pick_orders": len(picking),
            "completed_picks": len(completed_picks),
            "pick_accuracy_pct": pick_accuracy,
            "total_shipments": len(shipments),
            "shipped": len(shipped),
            "delivered": len(delivered),
        },
        "by_picker": [
            {"picker": p, **stats} for p, stats in
            sorted(by_picker.items(), key=lambda x: -x[1]["items_picked"])
        ],
    }
