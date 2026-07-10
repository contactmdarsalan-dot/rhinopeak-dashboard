"""Integration tests for Sales & POS plugin."""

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


_models = _load_plugin_module("plugins/sales/models.py")
Sale = _models.Sale
Quotation = _models.Quotation
POSRegister = _models.POSRegister
Payment = _models.Payment
SalesReturn = _models.SalesReturn


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Sale / Invoice ──────────────────────────────────────

class TestSale:
    def test_create(self):
        s = Sale.create(
            invoice_number="INV-001",
            customer_name="Alice", invoice_date="2025-04-01",
            items=[{"product": "Widget", "quantity": 2, "rate": 100}],
            subtotal=200, total_amount=226, workspace_id="ws_1",
        )
        assert s.invoice_number == "INV-001"
        assert s.total_amount == 226
        assert s.status == "draft"

    def test_find_by_status(self):
        Sale.create(invoice_number="A", status="draft", workspace_id="ws_1")
        Sale.create(invoice_number="B", status="confirmed", workspace_id="ws_1")
        assert Sale.find(workspace_id="ws_1", status="draft")["total"] == 1

    def test_search(self):
        Sale.create(invoice_number="INV-001", customer_name="Alice", workspace_id="ws_1")
        result = Sale.find(workspace_id="ws_1", search="INV-001")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Sale.create(invoice_number="A", workspace_id="ws_1")
        Sale.create(invoice_number="B", workspace_id="ws_2")
        assert Sale.find(workspace_id="ws_1")["total"] == 1

    def test_cancel(self):
        s = Sale.create(invoice_number="A", workspace_id="ws_1")
        s.status = "cancelled"
        s.save()
        found = Sale.find_by_id(s._id)
        assert found.status == "cancelled"

    def test_payment_status(self):
        s = Sale.create(invoice_number="A", total_amount=1000,
                         amount_paid=1000, payment_status="paid", workspace_id="ws_1")
        assert s.payment_status == "paid"


# ── Quotation ───────────────────────────────────────────

class TestQuotation:
    def test_create(self):
        q = Quotation.create(
            quotation_number="Q-001", customer_name="Bob",
            quotation_date="2025-04-01", total_amount=500,
            workspace_id="ws_1",
        )
        assert q.quotation_number == "Q-001"
        assert q.status == "draft"

    def test_accept(self):
        q = Quotation.create(quotation_number="Q-001", workspace_id="ws_1")
        q.status = "accepted"
        q.save()
        found = Quotation.find_by_id(q._id)
        assert found.status == "accepted"

    def test_search(self):
        Quotation.create(quotation_number="Q-001", customer_name="Bob", workspace_id="ws_1")
        result = Quotation.find(workspace_id="ws_1", search="Bob")
        assert result["total"] == 1


# ── POS Register ────────────────────────────────────────

class TestPOSRegister:
    def test_create(self):
        r = POSRegister.create(
            name="Main Counter", status="open",
            opened_by="u1", opening_balance=1000,
            workspace_id="ws_1",
        )
        assert r.name == "Main Counter"
        assert r.status == "open"
        assert r.opening_balance == 1000

    def test_close(self):
        r = POSRegister.create(name="Counter", workspace_id="ws_1")
        r.status = "closed"
        r.closed_by = "u1"
        r.save()
        found = POSRegister.find_by_id(r._id)
        assert found.status == "closed"

    def test_sales_tracking(self):
        r = POSRegister.create(name="Counter", workspace_id="ws_1")
        r.cash_sales = 5000
        r.card_sales = 3000
        r.total_sales = 8000
        r.transaction_count = 10
        r.save()
        found = POSRegister.find_by_id(r._id)
        assert found.cash_sales == 5000
        assert found.transaction_count == 10


# ── Payment ─────────────────────────────────────────────

class TestPayment:
    def test_create(self):
        p = Payment.create(
            invoice_id="inv_1", invoice_number="INV-001",
            customer_name="Alice", amount=5000,
            payment_method="cash", workspace_id="ws_1",
        )
        assert p.amount == 5000
        assert p.payment_method == "cash"

    def test_find_by_method(self):
        Payment.create(invoice_id="i1", amount=100, payment_method="cash", workspace_id="ws_1")
        Payment.create(invoice_id="i2", amount=200, payment_method="card", workspace_id="ws_1")
        assert Payment.find(workspace_id="ws_1", payment_method="cash")["total"] == 1

    def test_find_by_invoice(self):
        Payment.create(invoice_id="inv_1", amount=100, workspace_id="ws_1")
        result = Payment.find(workspace_id="ws_1", invoice_id="inv_1")
        assert result["total"] == 1


# ── Sales Return ────────────────────────────────────────

class TestSalesReturn:
    def test_create(self):
        r = SalesReturn.create(
            return_number="CN-001", invoice_id="inv_1",
            invoice_number="INV-001", customer_name="Alice",
            return_date="2025-04-10", total_refund=500,
            workspace_id="ws_1",
        )
        assert r.return_number == "CN-001"
        assert r.total_refund == 500
        assert r.status == "draft"

    def test_process(self):
        r = SalesReturn.create(invoice_id="inv_1", return_date="2025-04-10",
                                workspace_id="ws_1")
        r.status = "completed"
        r.save()
        found = SalesReturn.find_by_id(r._id)
        assert found.status == "completed"
