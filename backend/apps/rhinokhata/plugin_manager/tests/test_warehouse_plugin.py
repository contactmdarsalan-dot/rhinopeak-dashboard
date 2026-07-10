"""Integration tests for Warehouse & Logistics plugin."""

import importlib.util
import sys
from pathlib import Path

import pytest

from apps.rhinokhata.plugin_manager.sdk import (
    InMemoryStorageBackend,
    set_storage_backend,
    reset_storage_backend,
)
from apps.rhinokhata.plugin_manager.event_bus import reset_event_bus
from apps.rhinokhata.plugin_manager.cron import reset_scheduler
from apps.rhinokhata.plugin_manager.registry import registry


def _load_plugin_module(module_path: str):
    safe_name = module_path.replace("/", ".").replace("\\", ".").replace(".py", "")
    full_path = Path(__file__).resolve().parents[5] / module_path
    spec = importlib.util.spec_from_file_location(safe_name, str(full_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load module: {module_path}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = mod
    spec.loader.exec_module(mod)
    return mod


_models = _load_plugin_module("plugins/warehouse/models.py")
Warehouse = _models.Warehouse
Zone = _models.Zone
Bin = _models.Bin
StockItem = _models.StockItem
StockTransfer = _models.StockTransfer
PickingList = _models.PickingList
Shipment = _models.Shipment
InventoryCount = _models.InventoryCount


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Warehouse ────────────────────────────────────────────

class TestWarehouse:
    def test_create(self):
        w = Warehouse.create(
            name="Main Warehouse", code="WH-MAIN",
            city="Mumbai", state="Maharashtra",
            capacity_sqft=50000,
            workspace_id="ws_1",
        )
        assert w.name == "Main Warehouse"
        assert w.code == "WH-MAIN"
        assert w.is_active

    def test_search(self):
        Warehouse.create(name="Main Warehouse", workspace_id="ws_1")
        result = Warehouse.find(workspace_id="ws_1", search="Main")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Warehouse.create(name="A", workspace_id="ws_1")
        Warehouse.create(name="B", workspace_id="ws_2")
        assert Warehouse.find(workspace_id="ws_1")["total"] == 1

    def test_tags(self):
        w = Warehouse.create(name="A", tags=["cold-storage"], workspace_id="ws_1")
        assert "cold-storage" in w.tags


# ── Zone ─────────────────────────────────────────────────

class TestZone:
    def test_create(self):
        z = Zone.create(
            warehouse_id="wh1", warehouse_name="Main Warehouse",
            name="Storage A", code="ZA-001",
            zone_type="storage", workspace_id="ws_1",
        )
        assert z.name == "Storage A"
        assert z.zone_type == "storage"

    def test_find_by_warehouse(self):
        Zone.create(warehouse_id="wh1", name="A", workspace_id="ws_1")
        Zone.create(warehouse_id="wh1", name="B", workspace_id="ws_1")
        result = Zone.find(warehouse_id="wh1")
        assert result["total"] == 2


# ── Bin ──────────────────────────────────────────────────

class TestBin:
    def test_create(self):
        b = Bin.create(
            zone_id="z1", warehouse_id="wh1",
            name="Aisle 1 - Rack 1", code="A1R1",
            bin_type="shelf", is_pickable=True,
            workspace_id="ws_1",
        )
        assert b.code == "A1R1"
        assert b.bin_type == "shelf"
        assert b.is_pickable

    def test_find_by_zone(self):
        Bin.create(zone_id="z1", name="A", workspace_id="ws_1")
        Bin.create(zone_id="z1", name="B", workspace_id="ws_1")
        result = Bin.find(zone_id="z1")
        assert result["total"] == 2


# ── Stock Item ───────────────────────────────────────────

class TestStockItem:
    def test_create(self):
        s = StockItem.create(
            bin_id="b1", zone_id="z1", warehouse_id="wh1",
            product_id="p1", product_name="Widget A", sku="WGT-001",
            quantity=100, reserved_quantity=10, available_quantity=90,
            unit="pcs", unit_cost=50, total_value=5000,
            workspace_id="ws_1",
        )
        assert s.product_name == "Widget A"
        assert s.quantity == 100
        assert s.available_quantity == 90
        assert s.total_value == 5000

    def test_find_by_warehouse(self):
        StockItem.create(sku="A", warehouse_id="wh1", workspace_id="ws_1")
        StockItem.create(sku="B", warehouse_id="wh2", workspace_id="ws_1")
        result = StockItem.find(workspace_id="ws_1", warehouse_id="wh1")
        assert result["total"] == 1

    def test_find_by_bin(self):
        StockItem.create(sku="A", bin_id="b1", workspace_id="ws_1")
        StockItem.create(sku="B", bin_id="b2", workspace_id="ws_1")
        result = StockItem.find(workspace_id="ws_1", bin_id="b1")
        assert result["total"] == 1

    def test_search(self):
        StockItem.create(sku="WGT-001", product_name="Widget A", workspace_id="ws_1")
        result = StockItem.find(workspace_id="ws_1", search="Widget")
        assert result["total"] == 1

    def test_low_stock_flag(self):
        s = StockItem.create(sku="A", quantity=5, available_quantity=5,
                              low_stock_threshold=10, is_low_stock=True,
                              workspace_id="ws_1")
        assert s.is_low_stock

    def test_workspace_isolation(self):
        StockItem.create(sku="A", workspace_id="ws_1")
        StockItem.create(sku="B", workspace_id="ws_2")
        assert StockItem.find(workspace_id="ws_1")["total"] == 1


# ── Stock Transfer ───────────────────────────────────────

class TestStockTransfer:
    def test_create(self):
        t = StockTransfer.create(
            transfer_number="TRF-001",
            transfer_type="bin",
            product_id="p1", product_name="Widget A", sku="WGT-001",
            quantity=10,
            from_bin_id="b1", to_bin_id="b2",
            status="draft", workspace_id="ws_1",
        )
        assert t.transfer_number == "TRF-001"
        assert t.status == "draft"

    def test_complete(self):
        t = StockTransfer.create(transfer_number="T1", quantity=5, status="draft", workspace_id="ws_1")
        t.status = "completed"
        t.completed_date = "2025-06-20"
        t.save()
        found = StockTransfer.find_by_id(t._id)
        assert found.status == "completed"

    def test_warehouse_transfer(self):
        t = StockTransfer.create(
            transfer_number="T1", transfer_type="warehouse",
            from_warehouse_id="wh1", from_warehouse_name="Main",
            to_warehouse_id="wh2", to_warehouse_name="Branch",
            workspace_id="ws_1",
        )
        assert t.transfer_type == "warehouse"
        assert t.to_warehouse_name == "Branch"


# ── Picking List ─────────────────────────────────────────

class TestPickingList:
    def test_create(self):
        p = PickingList.create(
            picking_number="PICK-001",
            order_id="o1", order_number="ORD-001", order_type="sale",
            product_id="p1", product_name="Widget A", sku="WGT-001",
            quantity_requested=5, from_bin_id="b1",
            status="open", workspace_id="ws_1",
        )
        assert p.picking_number == "PICK-001"
        assert p.status == "open"

    def test_pick(self):
        p = PickingList.create(picking_number="P1", quantity_requested=5, workspace_id="ws_1")
        p.status = "picked"
        p.quantity_picked = 5
        p.picked_date = "2025-06-20"
        p.save()
        found = PickingList.find_by_id(p._id)
        assert found.status == "picked"
        assert found.quantity_picked == 5

    def test_pack(self):
        p = PickingList.create(picking_number="P1", quantity_requested=5, workspace_id="ws_1")
        p.status = "picked"
        p.quantity_picked = 5
        p.save()
        p.status = "packed"
        p.quantity_packed = 5
        p.packed_date = "2025-06-20"
        p.save()
        found = PickingList.find_by_id(p._id)
        assert found.status == "packed"

    def test_find_by_status(self):
        PickingList.create(picking_number="P1", status="open", workspace_id="ws_1")
        PickingList.create(picking_number="P2", status="picked", workspace_id="ws_1")
        result = PickingList.find(workspace_id="ws_1", status="open")
        assert result["total"] == 1

    def test_find_by_assigned(self):
        PickingList.create(picking_number="P1", assigned_to="u1", workspace_id="ws_1")
        PickingList.create(picking_number="P2", assigned_to="u2", workspace_id="ws_1")
        result = PickingList.find(workspace_id="ws_1", assigned_to="u1")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        PickingList.create(picking_number="P1", workspace_id="ws_1")
        PickingList.create(picking_number="P2", workspace_id="ws_2")
        assert PickingList.find(workspace_id="ws_1")["total"] == 1


# ── Shipment ─────────────────────────────────────────────

class TestShipment:
    def test_create(self):
        s = Shipment.create(
            shipment_number="SHP-001",
            order_id="o1", order_number="ORD-001", order_type="sale",
            carrier="FedEx", shipping_method="express",
            recipient_name="Ravi Kumar", recipient_city="Mumbai",
            workspace_id="ws_1",
        )
        assert s.shipment_number == "SHP-001"
        assert s.status == "pending"

    def test_ship(self):
        s = Shipment.create(shipment_number="S1", status="pending", workspace_id="ws_1")
        s.status = "shipped"
        s.tracking_number = "TRK123"
        s.shipped_date = "2025-06-20"
        s.save()
        found = Shipment.find_by_id(s._id)
        assert found.status == "shipped"
        assert found.tracking_number == "TRK123"

    def test_deliver(self):
        s = Shipment.create(shipment_number="S1", status="shipped", workspace_id="ws_1")
        s.status = "delivered"
        s.actual_delivery_date = "2025-06-22"
        s.save()
        found = Shipment.find_by_id(s._id)
        assert found.status == "delivered"

    def test_find_by_status(self):
        Shipment.create(shipment_number="S1", status="pending", workspace_id="ws_1")
        Shipment.create(shipment_number="S2", status="shipped", workspace_id="ws_1")
        result = Shipment.find(workspace_id="ws_1", status="pending")
        assert result["total"] == 1


# ── Inventory Count ──────────────────────────────────────

class TestInventoryCount:
    def test_create(self):
        c = InventoryCount.create(
            count_number="CNT-001",
            warehouse_id="wh1", bin_id="b1",
            product_id="p1", product_name="Widget A", sku="WGT-001",
            expected_quantity=100, counted_quantity=98, variance=-2,
            count_type="cycle", status="scheduled",
            workspace_id="ws_1",
        )
        assert c.count_number == "CNT-001"
        assert c.variance == -2

    def test_complete(self):
        c = InventoryCount.create(count_number="C1", expected_quantity=100, workspace_id="ws_1")
        c.counted_quantity = 98
        c.variance = -2
        c.status = "completed"
        c.counted_date = "2025-06-20"
        c.save()
        found = InventoryCount.find_by_id(c._id)
        assert found.status == "completed"
        assert found.variance == -2

    def test_approve(self):
        c = InventoryCount.create(count_number="C1", expected_quantity=50, workspace_id="ws_1")
        c.counted_quantity = 50
        c.variance = 0
        c.status = "approved"
        c.approved_by = "Manager"
        c.save()
        found = InventoryCount.find_by_id(c._id)
        assert found.status == "approved"

    def test_find_by_status(self):
        InventoryCount.create(count_number="C1", status="scheduled", workspace_id="ws_1")
        InventoryCount.create(count_number="C2", status="completed", workspace_id="ws_1")
        result = InventoryCount.find(workspace_id="ws_1", status="scheduled")
        assert result["total"] == 1

    def test_find_by_warehouse(self):
        InventoryCount.create(count_number="C1", warehouse_id="wh1", workspace_id="ws_1")
        InventoryCount.create(count_number="C2", warehouse_id="wh2", workspace_id="ws_1")
        result = InventoryCount.find(workspace_id="ws_1", warehouse_id="wh1")
        assert result["total"] == 1
