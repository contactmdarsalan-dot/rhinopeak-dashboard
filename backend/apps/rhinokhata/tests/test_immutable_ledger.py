"""
Tests for Immutable Ledger Service, Control Account Isolation,
ACID transactions, Fiscal Period Locking, and Reporting Engine.
"""
from __future__ import annotations
import os
import sys
import uuid
from pathlib import Path
from dotenv import load_dotenv

# Bootstrap Django before importing anything that touches settings
_backend_dir = str(Path(__file__).resolve().parent.parent.parent.parent)
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)
_env_path = Path(_backend_dir) / ".env"
load_dotenv(_env_path)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "rhinokhata_backend.settings")
import django
django.setup()

from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.accounting_service import (
    seed_accounts, create_journal_entry, get_journal_entry, _now,
)
from apps.rhinokhata.services.immutable_ledger_service import (
    create_reversal_entry, correct_journal_entry, get_entry_audit_trail,
    assert_entry_mutable, validate_control_accounts,
)
from apps.rhinokhata.services.period_lock_service import (
    list_periods, lock_period, unlock_period, get_period_status,
    validate_date_in_open_period,
)
from apps.rhinokhata.services.reporting_engine import (
    refresh_materialized_view, get_materialized_view, list_materialized_views,
    financial_snapshot,
)


class BaseAccountingTest(SimpleTestCase):
    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_il_{uuid.uuid4().hex}'
        cls.settings_override = override_settings(MONGO_DB_NAME=cls.mongo_database_name)
        cls.settings_override.enable()
        mongo_client.cache_clear()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        try:
            mongo_client().drop_database(cls.mongo_database_name)
            mongo_client.cache_clear()
        finally:
            super().tearDownClass()
            cls.settings_override.disable()

    def setUp(self):
        mongo_client().drop_database(self.mongo_database_name)
        ensure_indexes()
        self.ws = f'ws-{uuid.uuid4().hex[:12]}'
        self.uid = f'user-{uuid.uuid4().hex[:8]}'
        self.uname = 'Test User'
        seed_accounts(self.ws)
        # Ensure fiscal periods exist for the current fiscal year
        from apps.rhinokhata.services.period_lock_service import validate_date_in_open_period
        try:
            validate_date_in_open_period(self.ws, "2025-10-15")
        except Exception:
            pass


class TestImmutableLedger(BaseAccountingTest):
    def test_reversal_entry_created(self):
        je = create_journal_entry(self.ws, self.uid, self.uname, {
            "date": "2025-10-15", "memo": "Test entry",
            "lines": [{"accountId": "1000", "debit": 100, "credit": 0},
                      {"accountId": "4000", "debit": 0, "credit": 100}],
        })
        reversal = create_reversal_entry(self.ws, self.uid, self.uname, je["journalId"])
        self.assertIsNotNone(reversal)
        self.assertEqual(reversal["source"], "Reversal")
        self.assertTrue(reversal["locked"])
        self.assertEqual(reversal["reversesJournalId"], je["journalId"])
        self.assertEqual(reversal["totalDebit"], je["totalCredit"])
        self.assertEqual(reversal["totalCredit"], je["totalDebit"])
        self.assertEqual(reversal["lines"][0]["debit"], 0)
        self.assertEqual(reversal["lines"][0]["credit"], 100)
        self.assertEqual(reversal["lines"][1]["debit"], 100)
        self.assertEqual(reversal["lines"][1]["credit"], 0)

    def test_correct_journal_entry(self):
        je = create_journal_entry(self.ws, self.uid, self.uname, {
            "date": "2025-10-15", "memo": "Wrong entry",
            "lines": [{"accountId": "1000", "debit": 500, "credit": 0},
                      {"accountId": "4000", "debit": 0, "credit": 500}],
        })
        result = correct_journal_entry(self.ws, self.uid, self.uname, je["journalId"], [
            {"accountId": "1000", "debit": 200, "credit": 0},
            {"accountId": "4000", "debit": 0, "credit": 200},
        ])
        self.assertIn("reversal", result)
        self.assertIn("correctedEntry", result)
        self.assertEqual(result["correctedEntry"]["totalDebit"], 200)

    def test_immutable_auto_generated_entry(self):
        je = create_journal_entry(self.ws, self.uid, self.uname, {
            "date": "2025-10-15", "memo": "Sale entry",
            "source": "Sale", "lines": [{"accountId": "1100", "debit": 300, "credit": 0},
                                         {"accountId": "4000", "debit": 0, "credit": 300}],
        })
        with self.assertRaises(Exception) as ctx:
            assert_entry_mutable(self.ws, je["journalId"])
        msg = str(ctx.exception).lower()
        self.assertTrue("immutable" in msg or "cannot modify" in msg)

    def test_audit_trail(self):
        je = create_journal_entry(self.ws, self.uid, self.uname, {
            "date": "2025-10-15", "memo": "Original",
            "lines": [{"accountId": "1000", "debit": 150, "credit": 0},
                      {"accountId": "4000", "debit": 0, "credit": 150}],
        })
        reversal = create_reversal_entry(self.ws, self.uid, self.uname, je["journalId"])
        trail = get_entry_audit_trail(self.ws, je["journalId"])
        self.assertEqual(trail["original"]["journalId"], je["journalId"])
        self.assertEqual(len(trail["reversals"]), 1)
        self.assertEqual(trail["reversals"][0]["journalId"], reversal["journalId"])


class TestControlAccountIsolation(BaseAccountingTest):
    def test_control_account_validation(self):
        result = validate_control_accounts(self.ws)
        self.assertIn("valid", result)
        self.assertIn("results", result)
        self.assertIn("errors", result)

    def test_ar_control_validation(self):
        create_journal_entry(self.ws, self.uid, self.uname, {
            "date": "2025-10-15", "memo": "Sale",
            "source": "Sale", "lines": [{"accountId": "1100", "debit": 5000, "credit": 0},
                                        {"accountId": "4000", "debit": 0, "credit": 5000}],
        })
        result = validate_control_accounts(self.ws)
        self.assertIn("1100", result["results"])
        ar_result = result["results"]["1100"]
        self.assertEqual(ar_result["glBalance"], 5000)


class TestFiscalPeriodLocking(BaseAccountingTest):
    def test_list_periods(self):
        periods = list_periods(self.ws)
        self.assertGreater(len(periods), 0)
        self.assertIn("periodId", periods[0])
        self.assertIn("status", periods[0])

    def test_lock_and_unlock_period(self):
        periods = list_periods(self.ws)
        target = periods[0]
        locked = lock_period(self.ws, target["year"], target["month"], self.uname)
        self.assertEqual(locked["status"], "Locked")
        unlocked = unlock_period(self.ws, target["year"], target["month"])
        self.assertEqual(unlocked["status"], "Open")

    def test_get_period_status(self):
        periods = list_periods(self.ws)
        target = periods[0]
        status = get_period_status(self.ws, target["year"], target["month"])
        self.assertEqual(status["status"], "Open")

    def test_validate_date_in_open_period(self):
        periods = list_periods(self.ws)
        if periods:
            period = validate_date_in_open_period(self.ws, periods[0]["startDate"])
            self.assertIn("periodId", period)


class TestReportingEngine(BaseAccountingTest):
    def test_refresh_trial_balance_view(self):
        result = refresh_materialized_view(self.ws, "trial_balance")
        self.assertEqual(result["viewName"], "trial_balance")
        self.assertIn("data", result)
        self.assertIn("rows", result["data"])

    def test_refresh_profit_loss_view(self):
        result = refresh_materialized_view(self.ws, "profit_loss")
        self.assertEqual(result["viewName"], "profit_loss")

    def test_get_materialized_view(self):
        refresh_materialized_view(self.ws, "balance_sheet")
        view = get_materialized_view(self.ws, "balance_sheet")
        self.assertIn("data", view)
        self.assertIn("viewName", view)

    def test_list_materialized_views(self):
        refresh_materialized_view(self.ws, "trial_balance")
        views = list_materialized_views(self.ws)
        self.assertGreater(len(views), 0)

    def test_financial_snapshot(self):
        snapshot = financial_snapshot(self.ws)
        self.assertIn("trialBalance", snapshot)
        self.assertIn("balanceSheet", snapshot)
        self.assertIn("profitLoss", snapshot)
