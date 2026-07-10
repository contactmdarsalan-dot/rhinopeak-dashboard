"""
Tests for Multi-Dimension Ledger Tracking and Annex Compliance.
"""
from __future__ import annotations
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

_backend_dir = str(Path(__file__).resolve().parent.parent.parent.parent)
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)
_env_path = Path(_backend_dir) / ".env"
load_dotenv(_env_path)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "rhinokhata_backend.settings")
import django
django.setup()

import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.accounting_service import seed_accounts, _now
from apps.rhinokhata.services.multi_dimension_service import (
    create_branch, list_branches, get_branch, update_branch, delete_branch,
    post_dimension_journal, dimension_trial_balance,
)
from apps.rhinokhata.services.annex_compliance import (
    generate_annex_5, generate_annex_6, _get_bs_year, NEPALI_MONTH_MAP,
)


class BaseMultiDimTest(SimpleTestCase):
    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_md_{uuid.uuid4().hex}'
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
        from apps.rhinokhata.services.period_lock_service import validate_date_in_open_period
        try:
            validate_date_in_open_period(self.ws, "2025-10-15")
        except Exception:
            pass


class TestBranchManagement(BaseMultiDimTest):
    def test_create_branch(self):
        branch = create_branch(self.ws, {
            "code": "BR001", "name": "Kathmandu Branch",
            "address": "Kathmandu", "phone": "01-4XXXXXX",
        })
        self.assertIn("branchId", branch)
        self.assertEqual(branch["name"], "Kathmandu Branch")
        self.assertTrue(branch["active"])

    def test_list_branches(self):
        create_branch(self.ws, {"code": "BR001", "name": "Branch 1"})
        create_branch(self.ws, {"code": "BR002", "name": "Branch 2"})
        branches = list_branches(self.ws)
        self.assertEqual(len(branches), 2)

    def test_get_branch(self):
        created = create_branch(self.ws, {"code": "BR001", "name": "Test Branch"})
        fetched = get_branch(self.ws, created["branchId"])
        self.assertEqual(fetched["name"], "Test Branch")

    def test_update_branch(self):
        created = create_branch(self.ws, {"code": "BR001", "name": "Old Name"})
        updated = update_branch(self.ws, created["branchId"], {"name": "New Name"})
        self.assertEqual(updated["name"], "New Name")

    def test_delete_branch(self):
        created = create_branch(self.ws, {"code": "BR001", "name": "To Delete"})
        result = delete_branch(self.ws, created["branchId"])
        self.assertTrue(result["ok"])
        fetched = get_branch(self.ws, created["branchId"])
        self.assertFalse(fetched["active"])

    def test_dimension_journal_posting(self):
        branch = create_branch(self.ws, {"code": "BR001", "name": "Test Branch"})
        je = post_dimension_journal(self.ws, self.uid, self.uname, {
            "date": "2025-10-15",
            "memo": "Branch entry",
            "branchId": branch["branchId"],
            "lines": [
                {"accountId": "1000", "debit": 1000, "credit": 0},
                {"accountId": "4000", "debit": 0, "credit": 1000},
            ],
        })
        self.assertIn("journalId", je)
        entry = collection("journal_entries").find_one({"journalId": je["journalId"]})
        self.assertIsNotNone(entry)
        for line in entry["lines"]:
            self.assertEqual(line.get("branchId"), branch["branchId"])

    def test_dimension_trial_balance(self):
        branch = create_branch(self.ws, {"code": "BR001", "name": "Test"})
        post_dimension_journal(self.ws, self.uid, self.uname, {
            "date": "2025-10-15", "memo": "Branch entry",
            "branchId": branch["branchId"],
            "lines": [{"accountId": "1000", "debit": 500, "credit": 0},
                      {"accountId": "4000", "debit": 0, "credit": 500}],
        })
        tb = dimension_trial_balance(self.ws, "branchId", branch["branchId"])
        self.assertIn("totalDebit", tb)
        self.assertIn("totalCredit", tb)


class TestAnnexCompliance(BaseMultiDimTest):
    def test_annex_5_generation(self):
        result = generate_annex_5(self.ws, "2081/82", 1)
        self.assertEqual(result["reportType"], "Annex 5 - Monthly VAT Return")
        self.assertIn("scheduleA", result)
        self.assertIn("scheduleB", result)
        self.assertIn("summary", result)

    def test_annex_6_generation(self):
        result = generate_annex_6(self.ws, "2081/82")
        self.assertEqual(result["reportType"], "Annex 6 - Annual Statement of Transactions")
        self.assertIn("part1", result)
        self.assertIn("part2", result)
        self.assertIn("part3", result)
        self.assertIn("part4", result)
        self.assertIn("part5", result)

    def test_annex_5_with_journals(self):
        from apps.rhinokhata.services.accounting_service import create_journal_entry
        create_journal_entry(self.ws, self.uid, self.uname, {
            "date": "2025-10-15", "memo": "Sale test",
            "source": "Sale",
            "lines": [{"accountId": "1100", "debit": 1000, "credit": 0},
                      {"accountId": "4000", "debit": 0, "credit": 884.96},
                      {"accountId": "acct-vat-payable", "debit": 0, "credit": 115.04}],
        })
        result = generate_annex_5(self.ws, "2082/83", 7)
        self.assertGreaterEqual(result["scheduleA"]["count"], 1)

    def test_bs_year_conversion(self):
        bs_year = _get_bs_year("2025-10-15")
        self.assertEqual(bs_year, "2082/83")
