"""Integration tests for Purchasing plugin."""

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


_models = _load_plugin_module("plugins/purchasing/models.py")
Supplier = _models.Supplier
PurchaseOrder = _models.PurchaseOrder
Bill = _models.Bill
GRN = _models.GRN
PurchaseReturn = _models.PurchaseReturn


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Supplier ─────────────────────────────────────────────

class TestSupplier:
    def test_create(self):
        s = Supplier.create(
            name="ABC Supplies",
            email="info@abc.com",
            phone="+91-9876543210",
            gstin="27AAABC1234A1Z5",
            company="ABC Corp",
            payment_terms="net30",
            workspace_id="ws_1",
        )
        assert s.name == "ABC Supplies"
        assert s.gstin == "27AAABC1234A1Z5"
        assert s.is_active

    def test_find_by_name(self):
        Supplier.create(name="ABC Supplies", workspace_id="ws_1")
        Supplier.create(name="XYZ Traders", workspace_id="ws_1")
        result = Supplier.find(workspace_id="ws_1", search="ABC")
        assert result["total"] == 1

    def test_search(self):
        Supplier.create(name="ABC Supplies", email="info@abc.com", workspace_id="ws_1")
        result = Supplier.find(workspace_id="ws_1", search="info@abc.com")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Supplier.create(name="A", workspace_id="ws_1")
        Supplier.create(name="B", workspace_id="ws_2")
        assert Supplier.find(workspace_id="ws_1")["total"] == 1

    def test_deactivate(self):
        s = Supplier.create(name="A", workspace_id="ws_1")
        s.is_active = False
        s.save()
        found = Supplier.find_by_id(s._id)
        assert not found.is_active

    def test_tags(self):
        s = Supplier.create(name="A", tags=["preferred", "domestic"], workspace_id="ws_1")
        assert "preferred" in s.tags
        assert len(s.tags) == 2


# ── Purchase Order ───────────────────────────────────────

class TestPurchaseOrder:
    def test_create(self):
        po = PurchaseOrder.create(
            po_number="PO-001",
            supplier_name="ABC Supplies",
            order_date="2025-04-01",
            items=[{"product": "Raw Material", "quantity": 100, "rate": 50}],
            subtotal=5000, total_amount=5650,
            workspace_id="ws_1",
        )
        assert po.po_number == "PO-001"
        assert po.total_amount == 5650
        assert po.status == "draft"

    def test_confirm(self):
        po = PurchaseOrder.create(po_number="PO-001", workspace_id="ws_1")
        po.status = "confirmed"
        po.save()
        found = PurchaseOrder.find_by_id(po._id)
        assert found.status == "confirmed"

    def test_find_by_status(self):
        PurchaseOrder.create(po_number="A", status="draft", workspace_id="ws_1")
        PurchaseOrder.create(po_number="B", status="confirmed", workspace_id="ws_1")
        assert PurchaseOrder.find(workspace_id="ws_1", status="draft")["total"] == 1

    def test_search(self):
        PurchaseOrder.create(po_number="PO-001", supplier_name="ABC", workspace_id="ws_1")
        result = PurchaseOrder.find(workspace_id="ws_1", search="PO-001")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        PurchaseOrder.create(po_number="A", workspace_id="ws_1")
        PurchaseOrder.create(po_number="B", workspace_id="ws_2")
        assert PurchaseOrder.find(workspace_id="ws_1")["total"] == 1

    def test_cancel(self):
        po = PurchaseOrder.create(po_number="A", workspace_id="ws_1")
        po.status = "cancelled"
        po.save()
        found = PurchaseOrder.find_by_id(po._id)
        assert found.status == "cancelled"

    def test_received_status(self):
        po = PurchaseOrder.create(po_number="A", workspace_id="ws_1")
        po.status = "received"
        po.received_amount = 100
        po.save()
        found = PurchaseOrder.find_by_id(po._id)
        assert found.status == "received"
        assert found.received_amount == 100


# ── Bill / Supplier Invoice ──────────────────────────────

class TestBill:
    def test_create(self):
        b = Bill.create(
            bill_number="BILL-001",
            supplier_id="s1",
            supplier_name="ABC Supplies",
            bill_date="2025-04-15",
            due_date="2025-05-15",
            items=[{"product": "Raw Material", "quantity": 100, "rate": 50}],
            subtotal=5000, total_amount=5650,
            workspace_id="ws_1",
        )
        assert b.bill_number == "BILL-001"
        assert b.total_amount == 5650
        assert b.status == "draft"
        assert b.due_date == "2025-05-15"

    def test_find_by_supplier(self):
        Bill.create(bill_number="A", supplier_id="s1", bill_date="2025-04-01", workspace_id="ws_1")
        Bill.create(bill_number="B", supplier_id="s2", bill_date="2025-04-01", workspace_id="ws_1")
        result = Bill.find(workspace_id="ws_1", supplier_id="s1")
        assert result["total"] == 1

    def test_payment_status(self):
        b = Bill.create(bill_number="A", total_amount=1000,
                         amount_paid=1000, payment_status="paid",
                         bill_date="2025-04-01", workspace_id="ws_1")
        assert b.payment_status == "paid"

    def test_search(self):
        Bill.create(bill_number="BILL-001", supplier_name="ABC",
                     bill_date="2025-04-01", workspace_id="ws_1")
        result = Bill.find(workspace_id="ws_1", search="BILL-001")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Bill.create(bill_number="A", bill_date="2025-04-01", workspace_id="ws_1")
        Bill.create(bill_number="B", bill_date="2025-04-01", workspace_id="ws_2")
        assert Bill.find(workspace_id="ws_1")["total"] == 1


# ── GRN ──────────────────────────────────────────────────

class TestGRN:
    def test_create(self):
        g = GRN.create(
            grn_number="GRN-001",
            supplier_name="ABC Supplies",
            po_number="PO-001",
            grn_date="2025-04-20",
            items=[{"product": "Raw Material", "quantity_received": 100}],
            total_items_received=1,
            total_quantity_received=100,
            workspace_id="ws_1",
        )
        assert g.grn_number == "GRN-001"
        assert g.total_quantity_received == 100
        assert g.status == "draft"

    def test_confirm(self):
        g = GRN.create(grn_number="GRN-001", grn_date="2025-04-20", workspace_id="ws_1")
        g.status = "confirmed"
        g.save()
        found = GRN.find_by_id(g._id)
        assert found.status == "confirmed"

    def test_find_by_po(self):
        GRN.create(grn_number="A", purchase_order_id="po1", grn_date="2025-04-20", workspace_id="ws_1")
        GRN.create(grn_number="B", purchase_order_id="po2", grn_date="2025-04-20", workspace_id="ws_1")
        result = GRN.find(workspace_id="ws_1", purchase_order_id="po1")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        GRN.create(grn_number="A", grn_date="2025-04-20", workspace_id="ws_1")
        GRN.create(grn_number="B", grn_date="2025-04-20", workspace_id="ws_2")
        assert GRN.find(workspace_id="ws_1")["total"] == 1


# ── Purchase Return ──────────────────────────────────────

class TestPurchaseReturn:
    def test_create(self):
        r = PurchaseReturn.create(
            return_number="DN-001",
            bill_id="bill_1",
            bill_number="BILL-001",
            supplier_name="ABC Supplies",
            return_date="2025-04-25",
            total_refund=5000,
            workspace_id="ws_1",
        )
        assert r.return_number == "DN-001"
        assert r.total_refund == 5000
        assert r.status == "draft"

    def test_process(self):
        r = PurchaseReturn.create(
            return_number="DN-001", bill_id="bill_1",
            return_date="2025-04-25", workspace_id="ws_1",
        )
        r.status = "completed"
        r.save()
        found = PurchaseReturn.find_by_id(r._id)
        assert found.status == "completed"
