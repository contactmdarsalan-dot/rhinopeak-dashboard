"""
Warehouse & Logistics — REST API
==================================
Warehouses, zones, bins, stock items, transfers,
pick-pack-ship, shipments, and inventory counts.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import (
    Bin,
    InventoryCount,
    PickingList,
    Shipment,
    StockItem,
    StockTransfer,
    Warehouse,
    Zone,
)


# ═══════════════════════════════════════════════════════════
# Warehouses
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/warehouses", permission="warehouse.warehouse.view")
def list_warehouses(request):
    workspace_id = request.GET.get("workspace_id", "")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if search:
        kwargs["search"] = search
    result = Warehouse.find(**kwargs)
    return response.ok(
        [w.to_dict() for w in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/warehouse/warehouses/{wh_id}", permission="warehouse.warehouse.view")
def get_warehouse(request, wh_id):
    wh = Warehouse.find_by_id(wh_id)
    if not wh:
        return response.not_found("Warehouse not found")
    zones = Zone.find(warehouse_id=wh_id, limit=9999).get("items", [])
    bins = Bin.find(warehouse_id=wh_id, limit=9999).get("items", [])
    data = wh.to_dict()
    data["zones"] = [z.to_dict() for z in zones]
    data["bins"] = [b.to_dict() for b in bins]
    return response.ok(data)


@api.post("/warehouse/warehouses", permission="warehouse.warehouse.create")
def create_warehouse(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    wh = Warehouse.create(
        name=data.get("name", ""),
        code=data.get("code", ""),
        address=data.get("address", ""),
        city=data.get("city", ""),
        state=data.get("state", ""),
        pincode=data.get("pincode", ""),
        country=data.get("country", ""),
        contact_person=data.get("contact_person", ""),
        contact_phone=data.get("contact_phone", ""),
        contact_email=data.get("contact_email", ""),
        capacity_sqft=data.get("capacity_sqft", 0),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(wh.to_dict())


@api.put("/warehouse/warehouses/{wh_id}", permission="warehouse.warehouse.edit")
def update_warehouse(request, wh_id):
    data = json.loads(request.body)
    wh = Warehouse.find_by_id(wh_id)
    if not wh:
        return response.not_found("Warehouse not found")

    for key in ("name", "code", "address", "city", "state", "pincode",
                 "country", "contact_person", "contact_phone", "contact_email",
                 "total_zones", "total_bins", "capacity_sqft", "is_active",
                 "notes", "tags"):
        if key in data:
            setattr(wh, key, data[key])
    wh.save()
    return response.ok(wh.to_dict())


@api.delete("/warehouse/warehouses/{wh_id}", permission="warehouse.warehouse.delete")
def delete_warehouse(request, wh_id):
    wh = Warehouse.find_by_id(wh_id)
    if not wh:
        return response.not_found("Warehouse not found")
    wh.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Zones
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/warehouses/{wh_id}/zones", permission="warehouse.zone.view")
def list_zones(request, wh_id):
    result = Zone.find(warehouse_id=wh_id, limit=9999)
    return response.ok([z.to_dict() for z in result.get("items", [])])


@api.post("/warehouse/warehouses/{wh_id}/zones", permission="warehouse.zone.create")
def create_zone(request, wh_id):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    zone = Zone.create(
        warehouse_id=wh_id,
        warehouse_name=data.get("warehouse_name", ""),
        name=data.get("name", ""),
        code=data.get("code", ""),
        zone_type=data.get("zone_type", "storage"),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Update warehouse zone count
    wh = Warehouse.find_by_id(wh_id)
    if wh:
        wh.total_zones = (wh.total_zones or 0) + 1
        wh.save()

    return response.created(zone.to_dict())


@api.put("/warehouse/warehouses/{wh_id}/zones/{zone_id}", permission="warehouse.zone.edit")
def update_zone(request, wh_id, zone_id):
    data = json.loads(request.body)
    zone = Zone.find_by_id(zone_id)
    if not zone:
        return response.not_found("Zone not found")

    for key in ("name", "code", "zone_type", "is_active", "notes"):
        if key in data:
            setattr(zone, key, data[key])
    zone.save()
    return response.ok(zone.to_dict())


# ═══════════════════════════════════════════════════════════
# Bins
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/warehouses/{wh_id}/zones/{zone_id}/bins", permission="warehouse.bin.view")
def list_bins(request, wh_id, zone_id):
    result = Bin.find(zone_id=zone_id, limit=9999)
    return response.ok([b.to_dict() for b in result.get("items", [])])


@api.post("/warehouse/warehouses/{wh_id}/zones/{zone_id}/bins", permission="warehouse.bin.create")
def create_bin(request, wh_id, zone_id):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    zone = Zone.find_by_id(zone_id)
    bin = Bin.create(
        zone_id=zone_id,
        warehouse_id=wh_id,
        warehouse_name=data.get("warehouse_name", ""),
        zone_name=zone.name if zone else "",
        name=data.get("name", ""),
        code=data.get("code", ""),
        barcode=data.get("barcode", ""),
        bin_type=data.get("bin_type", "storage"),
        max_weight_kg=data.get("max_weight_kg", 0),
        max_volume_cbm=data.get("max_volume_cbm", 0),
        is_pickable=data.get("is_pickable", True),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Update zone and warehouse bin counts
    if zone:
        zone.total_bins = (zone.total_bins or 0) + 1
        zone.save()
    wh = Warehouse.find_by_id(wh_id)
    if wh:
        wh.total_bins = (wh.total_bins or 0) + 1
        wh.save()

    return response.created(bin.to_dict())


# ═══════════════════════════════════════════════════════════
# Stock Items
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/stock", permission="warehouse.stock.view")
def list_stock(request):
    workspace_id = request.GET.get("workspace_id", "")
    warehouse_id = request.GET.get("warehouse_id")
    bin_id = request.GET.get("bin_id")
    zone_id = request.GET.get("zone_id")
    search = request.GET.get("search", "")
    low_stock = request.GET.get("low_stock")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if warehouse_id:
        kwargs["warehouse_id"] = warehouse_id
    if bin_id:
        kwargs["bin_id"] = bin_id
    if zone_id:
        kwargs["zone_id"] = zone_id
    if search:
        kwargs["search"] = search
    if low_stock is not None:
        kwargs["is_low_stock"] = low_stock.lower() in ("true", "1")
    result = StockItem.find(**kwargs)
    return response.ok(
        [s.to_dict() for s in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/warehouse/stock", permission="warehouse.stock.create")
def create_stock(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    quantity = int(data.get("quantity", 0))
    reserved = int(data.get("reserved_quantity", 0))
    available = quantity - reserved

    low_stock_threshold = int(data.get("low_stock_threshold", 10))

    stock = StockItem.create(
        bin_id=data.get("bin_id", ""),
        zone_id=data.get("zone_id", ""),
        warehouse_id=data.get("warehouse_id", ""),
        warehouse_name=data.get("warehouse_name", ""),
        zone_name=data.get("zone_name", ""),
        bin_code=data.get("bin_code", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        sku=data.get("sku", ""),
        batch_number=data.get("batch_number", ""),
        quantity=quantity,
        reserved_quantity=reserved,
        available_quantity=available,
        unit=data.get("unit", "pcs"),
        unit_cost=data.get("unit_cost", 0),
        total_value=quantity * float(data.get("unit_cost", 0)),
        expiry_date=data.get("expiry_date", ""),
        manufacture_date=data.get("manufacture_date", ""),
        is_low_stock=available <= low_stock_threshold,
        low_stock_threshold=low_stock_threshold,
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(stock.to_dict())


@api.put("/warehouse/stock/{stock_id}", permission="warehouse.stock.edit")
def update_stock(request, stock_id):
    data = json.loads(request.body)
    stock = StockItem.find_by_id(stock_id)
    if not stock:
        return response.not_found("Stock item not found")

    for key in ("quantity", "reserved_quantity", "unit_cost", "bin_id",
                 "zone_id", "warehouse_id", "warehouse_name", "zone_name",
                 "bin_code", "batch_number", "expiry_date", "manufacture_date",
                 "low_stock_threshold", "is_low_stock", "notes", "tags"):
        if key in data:
            setattr(stock, key, data[key])

    # Recalculate available and total value
    stock.available_quantity = (stock.quantity or 0) - (stock.reserved_quantity or 0)
    stock.total_value = stock.quantity * stock.unit_cost if stock.unit_cost else 0
    stock.is_low_stock = stock.available_quantity <= stock.low_stock_threshold

    stock.save()
    return response.ok(stock.to_dict())


# ═══════════════════════════════════════════════════════════
# Stock Transfers
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/transfers", permission="warehouse.transfer.view")
def list_transfers(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    result = StockTransfer.find(**kwargs)
    return response.ok(
        [t.to_dict() for t in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/warehouse/transfers", permission="warehouse.transfer.create")
def create_transfer(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    transfer = StockTransfer.create(
        transfer_number=data.get("transfer_number", ""),
        transfer_type=data.get("transfer_type", "bin"),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        sku=data.get("sku", ""),
        quantity=data.get("quantity", 0),
        from_bin_id=data.get("from_bin_id", ""),
        from_bin_code=data.get("from_bin_code", ""),
        from_zone_id=data.get("from_zone_id", ""),
        from_zone_name=data.get("from_zone_name", ""),
        from_warehouse_id=data.get("from_warehouse_id", ""),
        from_warehouse_name=data.get("from_warehouse_name", ""),
        to_bin_id=data.get("to_bin_id", ""),
        to_bin_code=data.get("to_bin_code", ""),
        to_zone_id=data.get("to_zone_id", ""),
        to_zone_name=data.get("to_zone_name", ""),
        to_warehouse_id=data.get("to_warehouse_id", ""),
        to_warehouse_name=data.get("to_warehouse_name", ""),
        status=data.get("status", "draft"),
        reference_number=data.get("reference_number", ""),
        reason=data.get("reason", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("warehouse.transfer.created", {
        "transfer_id": transfer._id, "transfer_number": transfer.transfer_number,
        "workspace_id": ws,
    })
    return response.created(transfer.to_dict())


@api.post("/warehouse/transfers/{transfer_id}/complete", permission="warehouse.transfer.edit")
def complete_transfer(request, transfer_id):
    """Complete a stock transfer and adjust stock item quantities."""
    data = json.loads(request.body)
    transfer = StockTransfer.find_by_id(transfer_id)
    if not transfer:
        return response.not_found("Transfer not found")

    transfer.status = "completed"
    transfer.completed_date = data.get("completed_date", "")
    transfer.save()

    # Update stock: reduce from source, add to destination
    from_bin_id = transfer.from_bin_id
    to_bin_id = transfer.to_bin_id
    product_id = transfer.product_id
    qty = transfer.quantity or 0

    if from_bin_id and product_id and qty > 0:
        source_stock = StockItem.find(
            bin_id=from_bin_id, product_id=product_id, limit=1
        ).get("items", [])
        if source_stock:
            s = source_stock[0]
            s.quantity = (s.quantity or 0) - qty
            s.available_quantity = (s.quantity or 0) - (s.reserved_quantity or 0)
            s.is_low_stock = s.available_quantity <= (s.low_stock_threshold or 10)
            s.save()

    if to_bin_id and product_id and qty > 0:
        dest_stock = StockItem.find(
            bin_id=to_bin_id, product_id=product_id, limit=1
        ).get("items", [])
        if dest_stock:
            d = dest_stock[0]
            d.quantity = (d.quantity or 0) + qty
            d.available_quantity = (d.quantity or 0) - (d.reserved_quantity or 0)
            d.is_low_stock = d.available_quantity <= (d.low_stock_threshold or 10)
            d.save()
        else:
            # Create new stock record at destination
            StockItem.create(
                bin_id=to_bin_id,
                zone_id=transfer.to_zone_id or "",
                warehouse_id=transfer.to_warehouse_id or "",
                warehouse_name=transfer.to_warehouse_name or "",
                zone_name=transfer.to_zone_name or "",
                bin_code=transfer.to_bin_code or "",
                product_id=product_id,
                product_name=transfer.product_name or "",
                sku=transfer.sku or "",
                quantity=qty,
                available_quantity=qty,
                workspace_id=transfer.workspace_id,
                created_by=transfer.created_by,
            )

    event.publish("warehouse.transfer.completed", {
        "transfer_id": transfer_id, "transfer_number": transfer.transfer_number,
        "product_id": product_id, "quantity": qty, "workspace_id": transfer.workspace_id,
    })
    return response.ok(transfer.to_dict())


# ═══════════════════════════════════════════════════════════
# Picking Lists
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/picking", permission="warehouse.picking.view")
def list_picking(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    assigned_to = request.GET.get("assigned_to")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if assigned_to:
        kwargs["assigned_to"] = assigned_to
    result = PickingList.find(**kwargs)
    return response.ok(
        [p.to_dict() for p in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/warehouse/picking", permission="warehouse.picking.create")
def create_picking(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    picking = PickingList.create(
        picking_number=data.get("picking_number", ""),
        order_id=data.get("order_id", ""),
        order_number=data.get("order_number", ""),
        order_type=data.get("order_type", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        sku=data.get("sku", ""),
        quantity_requested=data.get("quantity_requested", 0),
        from_bin_id=data.get("from_bin_id", ""),
        from_bin_code=data.get("from_bin_code", ""),
        from_zone_id=data.get("from_zone_id", ""),
        from_warehouse_id=data.get("from_warehouse_id", ""),
        assigned_to=data.get("assigned_to", ""),
        assigned_to_name=data.get("assigned_to_name", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("warehouse.picking.created", {
        "picking_id": picking._id, "picking_number": picking.picking_number,
        "order_number": picking.order_number, "workspace_id": ws,
    })
    return response.created(picking.to_dict())


@api.post("/warehouse/picking/{pick_id}/pick", permission="warehouse.picking.edit")
def mark_picked(request, pick_id):
    data = json.loads(request.body)
    pick = PickingList.find_by_id(pick_id)
    if not pick:
        return response.not_found("Picking list not found")

    pick.quantity_picked = data.get("quantity_picked", pick.quantity_requested)
    pick.picked_date = data.get("picked_date", "")
    pick.status = "picked"
    pick.save()

    # Reduce stock available from bin
    if pick.from_bin_id and pick.product_id and pick.quantity_picked:
        stock = StockItem.find(
            bin_id=pick.from_bin_id, product_id=pick.product_id, limit=1
        ).get("items", [])
        if stock:
            s = stock[0]
            new_qty = (s.quantity or 0) - pick.quantity_picked
            s.quantity = max(0, new_qty)
            # Reduce reserved only up to the amount that was reserved
            new_reserved = max(0, (s.reserved_quantity or 0) - pick.quantity_picked)
            s.reserved_quantity = new_reserved
            s.available_quantity = s.quantity - s.reserved_quantity
            s.is_low_stock = s.available_quantity <= (s.low_stock_threshold or 10)
            s.save()

    return response.ok(pick.to_dict())


@api.post("/warehouse/picking/{pick_id}/pack", permission="warehouse.picking.edit")
def mark_packed(request, pick_id):
    data = json.loads(request.body)
    pick = PickingList.find_by_id(pick_id)
    if not pick:
        return response.not_found("Picking list not found")

    pick.quantity_packed = data.get("quantity_packed", pick.quantity_picked or pick.quantity_requested)
    pick.packed_date = data.get("packed_date", "")
    pick.status = "packed"
    pick.save()

    return response.ok(pick.to_dict())


# ═══════════════════════════════════════════════════════════
# Shipments
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/shipments", permission="warehouse.shipment.view")
def list_shipments(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    result = Shipment.find(**kwargs)
    return response.ok(
        [s.to_dict() for s in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/warehouse/shipments", permission="warehouse.shipment.create")
def create_shipment(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    shipment = Shipment.create(
        shipment_number=data.get("shipment_number", ""),
        order_id=data.get("order_id", ""),
        order_number=data.get("order_number", ""),
        order_type=data.get("order_type", "sale"),
        warehouse_id=data.get("warehouse_id", ""),
        warehouse_name=data.get("warehouse_name", ""),
        status=data.get("status", "pending"),
        carrier=data.get("carrier", ""),
        shipping_method=data.get("shipping_method", "standard"),
        estimated_delivery_date=data.get("estimated_delivery_date", ""),
        total_items=data.get("total_items", 0),
        total_weight_kg=data.get("total_weight_kg", 0),
        shipping_cost=data.get("shipping_cost", 0),
        recipient_name=data.get("recipient_name", ""),
        recipient_address=data.get("recipient_address", ""),
        recipient_city=data.get("recipient_city", ""),
        recipient_state=data.get("recipient_state", ""),
        recipient_pincode=data.get("recipient_pincode", ""),
        recipient_country=data.get("recipient_country", ""),
        recipient_phone=data.get("recipient_phone", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("warehouse.shipment.created", {
        "shipment_id": shipment._id, "shipment_number": shipment.shipment_number,
        "workspace_id": ws,
    })
    return response.created(shipment.to_dict())


@api.post("/warehouse/shipments/{ship_id}/ship", permission="warehouse.shipment.edit")
def mark_shipped(request, ship_id):
    data = json.loads(request.body)
    shipment = Shipment.find_by_id(ship_id)
    if not shipment:
        return response.not_found("Shipment not found")

    shipment.status = "shipped"
    shipment.tracking_number = data.get("tracking_number", shipment.tracking_number)
    shipment.tracking_url = data.get("tracking_url", shipment.tracking_url)
    shipment.shipped_date = data.get("shipped_date", "")
    shipment.shipping_cost = data.get("shipping_cost", shipment.shipping_cost)
    shipment.carrier = data.get("carrier", shipment.carrier)
    shipment.save()

    event.publish("warehouse.shipment.shipped", {
        "shipment_id": ship_id, "shipment_number": shipment.shipment_number,
        "tracking_number": shipment.tracking_number, "workspace_id": shipment.workspace_id,
    })
    return response.ok(shipment.to_dict())


@api.post("/warehouse/shipments/{ship_id}/deliver", permission="warehouse.shipment.edit")
def mark_delivered(request, ship_id):
    data = json.loads(request.body)
    shipment = Shipment.find_by_id(ship_id)
    if not shipment:
        return response.not_found("Shipment not found")

    shipment.status = "delivered"
    shipment.actual_delivery_date = data.get("actual_delivery_date", "")
    shipment.save()
    return response.ok(shipment.to_dict())


# ═══════════════════════════════════════════════════════════
# Inventory Counts
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/counts", permission="warehouse.count.view")
def list_counts(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    warehouse_id = request.GET.get("warehouse_id")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if warehouse_id:
        kwargs["warehouse_id"] = warehouse_id
    result = InventoryCount.find(**kwargs)
    return response.ok(
        [c.to_dict() for c in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/warehouse/counts", permission="warehouse.count.create")
def create_count(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    expected = int(data.get("expected_quantity", 0))
    counted = int(data.get("counted_quantity", 0))
    variance = counted - expected

    count = InventoryCount.create(
        count_number=data.get("count_number", ""),
        warehouse_id=data.get("warehouse_id", ""),
        warehouse_name=data.get("warehouse_name", ""),
        zone_id=data.get("zone_id", ""),
        zone_name=data.get("zone_name", ""),
        bin_id=data.get("bin_id", ""),
        bin_code=data.get("bin_code", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        sku=data.get("sku", ""),
        expected_quantity=expected,
        counted_quantity=counted,
        variance=variance,
        variance_value=float(data.get("unit_cost", 0)) * variance,
        count_type=data.get("count_type", "cycle"),
        status=data.get("status", "scheduled"),
        counted_by=data.get("counted_by", ""),
        counted_by_name=data.get("counted_by_name", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(count.to_dict())


@api.post("/warehouse/counts/{count_id}/complete", permission="warehouse.count.edit")
def complete_count(request, count_id):
    data = json.loads(request.body)
    count = InventoryCount.find_by_id(count_id)
    if not count:
        return response.not_found("Count record not found")

    counted = int(data.get("counted_quantity", count.counted_quantity or 0))
    variance = counted - (count.expected_quantity or 0)

    count.counted_quantity = counted
    count.variance = variance
    count.counted_date = data.get("counted_date", "")
    count.counted_by_name = data.get("counted_by_name", count.counted_by_name)
    count.notes = data.get("notes", count.notes)

    # Recalculate variance value using unit cost from stock
    unit_cost = 0
    if count.product_id:
        stock = StockItem.find(product_id=count.product_id, limit=1).get("items", [])
        if stock:
            unit_cost = stock[0].unit_cost or 0
            count.variance_value = variance * unit_cost

    # Auto-approve and adjust stock for small variances
    if abs(variance) <= 5:
        count.status = "approved"
        # Auto-adjust stock
        if count.product_id and count.bin_id:
            stock = StockItem.find(
                bin_id=count.bin_id, product_id=count.product_id, limit=1
            ).get("items", [])
            if stock:
                s = stock[0]
                s.quantity = counted
                s.available_quantity = counted - (s.reserved_quantity or 0)
                s.is_low_stock = s.available_quantity <= (s.low_stock_threshold or 10)
                s.save()
    else:
        count.status = "completed"

    count.save()

    event.publish("warehouse.count.completed", {
        "count_id": count_id, "product_id": count.product_id,
        "expected": count.expected_quantity, "counted": counted,
        "variance": variance, "workspace_id": count.workspace_id,
    })
    return response.ok(count.to_dict())


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/warehouse/summary", permission="warehouse.warehouse.view")
def warehouse_summary(request):
    workspace_id = request.GET.get("workspace_id", "")

    total_warehouses = Warehouse.find(workspace_id=workspace_id, limit=1).get("total", 0)
    total_zones = Zone.find(workspace_id=workspace_id, limit=1).get("total", 0)
    total_bins = Bin.find(workspace_id=workspace_id, limit=1).get("total", 0)

    stock = StockItem.find(workspace_id=workspace_id, limit=9999).get("items", [])
    total_stock_items = len(stock)
    total_quantity = sum(s.quantity or 0 for s in stock)
    total_value = sum(s.total_value or 0 for s in stock)
    low_stock = len([s for s in stock if s.is_low_stock])

    pending_picking = PickingList.find(
        workspace_id=workspace_id, status="open", limit=1
    ).get("total", 0)
    pending_shipments = Shipment.find(
        workspace_id=workspace_id, status="pending", limit=1
    ).get("total", 0)
    pending_counts = InventoryCount.find(
        workspace_id=workspace_id, status="scheduled", limit=1
    ).get("total", 0)
    open_transfers = StockTransfer.find(
        workspace_id=workspace_id, status="draft", limit=1
    ).get("total", 0)

    return response.ok({
        "total_warehouses": total_warehouses,
        "total_zones": total_zones,
        "total_bins": total_bins,
        "total_stock_items": total_stock_items,
        "total_quantity": total_quantity,
        "total_value": total_value,
        "low_stock_items": low_stock,
        "pending_picking": pending_picking,
        "pending_shipments": pending_shipments,
        "pending_counts": pending_counts,
        "open_transfers": open_transfers,
    })
