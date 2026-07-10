"""
Warehouse & Logistics — Data Models
======================================
Warehouse:        Warehouse/facility
Zone:             Zone/area within a warehouse
Bin:              Storage bin/location within a zone
StockItem:        Stock/item stored in a bin
StockTransfer:    Stock transfer between bins/warehouses
PickingList:      Pick list / pick-pack-ship workflow
Shipment:         Shipment/dispatch record
InventoryCount:   Cycle count / physical inventory count
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Warehouse ────────────────────────────────────────────

class Warehouse(Model):
    """Warehouse/facility location."""

    __collection__ = "warehouse_warehouses"
    __search_fields__ = ["name", "code", "city", "tags"]

    name: str = Field(str, required=True)
    code: str = Field(str, default="")
    address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    pincode: str = Field(str, default="")
    country: str = Field(str, default="")
    contact_person: str = Field(str, default="")
    contact_phone: str = Field(str, default="")
    contact_email: str = Field(str, default="")
    total_zones: int = Field(int, default=0)
    total_bins: int = Field(int, default=0)
    capacity_sqft: float = Field(float, default=0.0)
    is_active: bool = Field(bool, default=True)
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Zone ─────────────────────────────────────────────────

class Zone(Model):
    """Zone/area within a warehouse (e.g. Receiving, Storage A, Shipping)."""

    __collection__ = "warehouse_zones"
    __search_fields__ = ["name", "code"]

    warehouse_id: str = Field(str, required=True)
    warehouse_name: str = Field(str, default="")
    name: str = Field(str, required=True)
    code: str = Field(str, default="")
    zone_type: str = Field(str, default="storage")  # storage, receiving, shipping, quarantine, returns, cross_dock
    total_bins: int = Field(int, default=0)
    is_active: bool = Field(bool, default=True)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Bin ──────────────────────────────────────────────────

class Bin(Model):
    """Storage bin/location within a zone."""

    __collection__ = "warehouse_bins"
    __search_fields__ = ["name", "code", "barcode"]

    zone_id: str = Field(str, required=True)
    warehouse_id: str = Field(str, default="")
    warehouse_name: str = Field(str, default="")
    zone_name: str = Field(str, default="")
    name: str = Field(str, required=True)
    code: str = Field(str, default="")
    barcode: str = Field(str, default="")
    bin_type: str = Field(str, default="storage")  # storage, picking, bulk, shelf, pallet, floor
    max_weight_kg: float = Field(float, default=0.0)
    max_volume_cbm: float = Field(float, default=0.0)
    is_active: bool = Field(bool, default=True)
    is_pickable: bool = Field(bool, default=True)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Stock Item ───────────────────────────────────────────

class StockItem(Model):
    """Stock/item stored at a specific bin location."""

    __collection__ = "warehouse_stock"
    __search_fields__ = ["product_name", "sku", "batch_number", "tags"]

    bin_id: str = Field(str, default="")
    zone_id: str = Field(str, default="")
    warehouse_id: str = Field(str, default="")
    warehouse_name: str = Field(str, default="")
    zone_name: str = Field(str, default="")
    bin_code: str = Field(str, default="")
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    sku: str = Field(str, default="")
    batch_number: str = Field(str, default="")
    quantity: int = Field(int, default=0)
    reserved_quantity: int = Field(int, default=0)
    available_quantity: int = Field(int, default=0)
    unit: str = Field(str, default="pcs")
    unit_cost: float = Field(float, default=0.0)
    total_value: float = Field(float, default=0.0)
    expiry_date: str = Field(str, default="")
    manufacture_date: str = Field(str, default="")
    is_low_stock: bool = Field(bool, default=False)
    low_stock_threshold: int = Field(int, default=10)
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Stock Transfer ───────────────────────────────────────

class StockTransfer(Model):
    """Stock transfer between bins, zones, or warehouses.

    Status: draft → in_progress → completed → cancelled
    """

    __collection__ = "warehouse_transfers"
    __search_fields__ = ["transfer_number", "reference_number"]

    transfer_number: str = Field(str, default="")
    transfer_type: str = Field(str, default="bin")  # bin, zone, warehouse
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    sku: str = Field(str, default="")
    quantity: int = Field(int, default=0)
    from_bin_id: str = Field(str, default="")
    from_bin_code: str = Field(str, default="")
    from_zone_id: str = Field(str, default="")
    from_zone_name: str = Field(str, default="")
    from_warehouse_id: str = Field(str, default="")
    from_warehouse_name: str = Field(str, default="")
    to_bin_id: str = Field(str, default="")
    to_bin_code: str = Field(str, default="")
    to_zone_id: str = Field(str, default="")
    to_zone_name: str = Field(str, default="")
    to_warehouse_id: str = Field(str, default="")
    to_warehouse_name: str = Field(str, default="")
    status: str = Field(str, default="draft")  # draft, in_progress, completed, cancelled
    reference_number: str = Field(str, default="")
    reason: str = Field(str, default="")
    completed_date: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Picking List ─────────────────────────────────────────

class PickingList(Model):
    """Pick list / pick-pack workflow.

    Status: open → picking → picked → packed → shipped → cancelled
    """

    __collection__ = "warehouse_picking"
    __search_fields__ = ["picking_number", "order_number"]

    picking_number: str = Field(str, default="")
    order_id: str = Field(str, default="")
    order_number: str = Field(str, default="")
    order_type: str = Field(str, default="")  # sale, transfer, purchase
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    sku: str = Field(str, default="")
    quantity_requested: int = Field(int, default=0)
    quantity_picked: int = Field(int, default=0)
    quantity_packed: int = Field(int, default=0)
    from_bin_id: str = Field(str, default="")
    from_bin_code: str = Field(str, default="")
    from_zone_id: str = Field(str, default="")
    from_warehouse_id: str = Field(str, default="")
    status: str = Field(str, default="open")  # open, picking, picked, packed, shipped, cancelled
    assigned_to: str = Field(str, default="")
    assigned_to_name: str = Field(str, default="")
    picked_date: str = Field(str, default="")
    packed_date: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Shipment ─────────────────────────────────────────────

class Shipment(Model):
    """Shipment/dispatch record.

    Status: pending → packed → shipped → in_transit → delivered → cancelled
    """

    __collection__ = "warehouse_shipments"
    __search_fields__ = ["shipment_number", "tracking_number", "order_number"]

    shipment_number: str = Field(str, default="")
    order_id: str = Field(str, default="")
    order_number: str = Field(str, default="")
    order_type: str = Field(str, default="")  # sale, transfer, return
    warehouse_id: str = Field(str, default="")
    warehouse_name: str = Field(str, default="")
    status: str = Field(str, default="pending")  # pending, packed, shipped, in_transit, delivered, cancelled
    carrier: str = Field(str, default="")
    tracking_number: str = Field(str, default="")
    tracking_url: str = Field(str, default="")
    shipping_method: str = Field(str, default="standard")
    estimated_delivery_date: str = Field(str, default="")
    actual_delivery_date: str = Field(str, default="")
    shipped_date: str = Field(str, default="")
    total_items: int = Field(int, default=0)
    total_weight_kg: float = Field(float, default=0.0)
    shipping_cost: float = Field(float, default=0.0)
    recipient_name: str = Field(str, default="")
    recipient_address: str = Field(str, default="")
    recipient_city: str = Field(str, default="")
    recipient_state: str = Field(str, default="")
    recipient_pincode: str = Field(str, default="")
    recipient_country: str = Field(str, default="")
    recipient_phone: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Inventory Count ──────────────────────────────────────

class InventoryCount(Model):
    """Cycle count / physical inventory count record.

    Status: scheduled → in_progress → completed → approved
    """

    __collection__ = "warehouse_counts"
    __search_fields__ = ["count_number"]

    count_number: str = Field(str, default="")
    warehouse_id: str = Field(str, default="")
    warehouse_name: str = Field(str, default="")
    zone_id: str = Field(str, default="")
    zone_name: str = Field(str, default="")
    bin_id: str = Field(str, default="")
    bin_code: str = Field(str, default="")
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    sku: str = Field(str, default="")
    expected_quantity: int = Field(int, default=0)
    counted_quantity: int = Field(int, default=0)
    variance: int = Field(int, default=0)
    variance_value: float = Field(float, default=0.0)
    count_type: str = Field(str, default="cycle")  # cycle, annual, spot, receiving
    status: str = Field(str, default="scheduled")  # scheduled, in_progress, completed, approved
    counted_by: str = Field(str, default="")
    counted_by_name: str = Field(str, default="")
    counted_date: str = Field(str, default="")
    approved_by: str = Field(str, default="")
    approved_date: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
