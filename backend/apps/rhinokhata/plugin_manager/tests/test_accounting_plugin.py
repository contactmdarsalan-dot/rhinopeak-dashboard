"""Integration tests for Accounting plugin."""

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


_models = _load_plugin_module("plugins/accounting/models.py")
Account = _models.Account
JournalEntry = _models.JournalEntry
CashBankAccount = _models.CashBankAccount
ExpenseCategory = _models.ExpenseCategory
FiscalPeriod = _models.FiscalPeriod


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Account ─────────────────────────────────────────────

class TestAccount:
    def test_create(self):
        a = Account.create(
            name="Cash", code="1010",
            account_type="asset", group_name="current_assets",
            workspace_id="ws_1",
        )
        assert a.name == "Cash"
        assert a.code == "1010"
        assert a.account_type == "asset"

    def test_find_by_type(self):
        Account.create(name="Cash", account_type="asset", workspace_id="ws_1")
        Account.create(name="Revenue", account_type="income", workspace_id="ws_1")
        result = Account.find(workspace_id="ws_1", account_type="asset")
        assert result["total"] == 1

    def test_search(self):
        Account.create(name="Bank Account", workspace_id="ws_1")
        result = Account.find(workspace_id="ws_1", search="Bank")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Account.create(name="A", workspace_id="ws_1")
        Account.create(name="B", workspace_id="ws_2")
        assert Account.find(workspace_id="ws_1")["total"] == 1

    def test_system_account(self):
        a = Account.create(name="System", is_system_account=True, workspace_id="ws_1")
        assert a.is_system_account

    def test_balance_updates(self):
        a = Account.create(name="Test", current_balance=1000.0, workspace_id="ws_1")
        a.current_balance = 1500.0
        a.save()
        found = Account.find_by_id(a._id)
        assert found.current_balance == 1500.0


# ── Journal Entry ───────────────────────────────────────

class TestJournalEntry:
    def test_create(self):
        lines = [
            {"account_id": "a1", "debit": 1000, "credit": 0},
            {"account_id": "a2", "debit": 0, "credit": 1000},
        ]
        je = JournalEntry.create(
            entry_date="2025-04-01",
            memo="Test entry",
            lines=lines,
            total_debit=1000,
            total_credit=1000,
            workspace_id="ws_1",
        )
        assert je.memo == "Test entry"
        assert je.total_debit == 1000
        assert je.total_credit == 1000
        assert je.status == "draft"

    def test_submit(self):
        je = JournalEntry.create(
            entry_date="2025-04-01", memo="Test",
            lines=[], total_debit=0, total_credit=0,
            workspace_id="ws_1",
        )
        je.status = "submitted"
        je.save()
        found = JournalEntry.find_by_id(je._id)
        assert found.status == "submitted"

    def test_approve(self):
        je = JournalEntry.create(
            entry_date="2025-04-01", memo="Test",
            lines=[], total_debit=0, total_credit=0,
            workspace_id="ws_1",
        )
        je.status = "approved"
        je.approved_by = "u1"
        je.save()
        found = JournalEntry.find_by_id(je._id)
        assert found.status == "approved"
        assert found.approved_by == "u1"

    def test_reject(self):
        je = JournalEntry.create(
            entry_date="2025-04-01", memo="Test",
            lines=[], total_debit=0, total_credit=0,
            workspace_id="ws_1",
        )
        je.status = "rejected"
        je.save()
        found = JournalEntry.find_by_id(je._id)
        assert found.status == "rejected"

    def test_status_filter(self):
        JournalEntry.create(entry_date="2025-04-01", status="draft",
                            lines=[], total_debit=0, total_credit=0, workspace_id="ws_1")
        JournalEntry.create(entry_date="2025-04-02", status="posted",
                            lines=[], total_debit=0, total_credit=0, workspace_id="ws_1")
        assert JournalEntry.find(workspace_id="ws_1", status="draft")["total"] == 1
        assert JournalEntry.find(workspace_id="ws_1", status="posted")["total"] == 1


# ── Cash & Bank Account ─────────────────────────────────

class TestCashBankAccount:
    def test_create(self):
        c = CashBankAccount.create(
            name="HDFC Current", account_type="bank",
            bank_name="HDFC Bank", account_number="12345678",
            opening_balance=50000, workspace_id="ws_1",
        )
        assert c.name == "HDFC Current"
        assert c.bank_name == "HDFC Bank"
        assert c.opening_balance == 50000

    def test_workspace_isolation(self):
        CashBankAccount.create(name="Cash", workspace_id="ws_1")
        CashBankAccount.create(name="Bank", workspace_id="ws_2")
        assert CashBankAccount.find(workspace_id="ws_1")["total"] == 1


# ── Expense Category ────────────────────────────────────

class TestExpenseCategory:
    def test_create(self):
        c = ExpenseCategory.create(
            name="Office Supplies",
            description="Stationery and office supplies",
            workspace_id="ws_1",
        )
        assert c.name == "Office Supplies"
        assert c.is_active

    def test_search(self):
        ExpenseCategory.create(name="Travel Expenses", workspace_id="ws_1")
        result = ExpenseCategory.find(workspace_id="ws_1", search="Travel")
        assert result["total"] == 1


# ── Fiscal Period ───────────────────────────────────────

class TestFiscalPeriod:
    def test_create(self):
        p = FiscalPeriod.create(
            name="FY 2025-26",
            start_date="2025-04-01",
            end_date="2026-03-31",
            is_current=True,
            workspace_id="ws_1",
        )
        assert p.name == "FY 2025-26"
        assert p.status == "open"
        assert p.is_current

    def test_close_period(self):
        p = FiscalPeriod.create(
            name="FY 2024-25",
            start_date="2024-04-01",
            end_date="2025-03-31",
            workspace_id="ws_1",
        )
        p.status = "closed"
        p.closed_by = "admin"
        p.save()
        found = FiscalPeriod.find_by_id(p._id)
        assert found.status == "closed"
        assert found.closed_by == "admin"

    def test_workspace_isolation(self):
        FiscalPeriod.create(name="FY1", workspace_id="ws_1")
        FiscalPeriod.create(name="FY2", workspace_id="ws_2")
        assert FiscalPeriod.find(workspace_id="ws_1")["total"] == 1
