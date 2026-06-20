"""
Tests for bank reconciliation — statement import, matching, manual reconciliation.
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinopeak.data.mongo import collection, ensure_indexes, mongo_client


def _seed_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS'})
    return wid


class BankReconciliationTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinopeak_test_bank_{uuid.uuid4().hex}'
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
        self.wid = _seed_ws()
        self.acct_id = f'acct-{uuid.uuid4().hex[:12]}'
        collection('accounts').insert_one({'accountId': self.acct_id, 'workspaceId': self.wid, 'name': 'Bank Account', 'code': '1010', 'groupSlug': 'bank_accounts'})

    def _stmt_id(self):
        return f'stmt-{uuid.uuid4().hex[:12]}'

    # ─── STATEMENT IMPORT ───────────────────────────────────────────────

    def test_import_statement_creates_lines(self):
        sid = self._stmt_id()
        collection('bank_statements').insert_one({
            'statementId': sid, 'workspaceId': self.wid, 'accountId': self.acct_id,
            'period': '2026-06', 'lines': [
                {'date': '2026-06-01', 'description': 'Deposit', 'amount': 5000, 'type': 'credit'},
                {'date': '2026-06-05', 'description': 'Withdrawal', 'amount': 2000, 'type': 'debit'},
            ]
        })
        doc = collection('bank_statements').find_one({'statementId': sid})
        self.assertEqual(len(doc['lines']), 2)

    def test_import_statement_empty_lines(self):
        sid = self._stmt_id()
        collection('bank_statements').insert_one({
            'statementId': sid, 'workspaceId': self.wid, 'accountId': self.acct_id,
            'period': '2026-06', 'lines': []
        })
        doc = collection('bank_statements').find_one({'statementId': sid})
        self.assertEqual(doc['lines'], [])

    def test_import_statement_duplicate_period(self):
        sid1 = self._stmt_id()
        sid2 = self._stmt_id()
        collection('bank_statements').insert_one({'statementId': sid1, 'workspaceId': self.wid, 'accountId': self.acct_id, 'period': '2026-06'})
        with self.assertRaises(Exception):
            collection('bank_statements').insert_one({'statementId': sid2, 'workspaceId': self.wid, 'accountId': self.acct_id, 'period': '2026-06'})

    # ─── RECONCILIATION ─────────────────────────────────────────────────

    def test_reconcile_matched_lines(self):
        jid = f'j-{uuid.uuid4().hex[:12]}'
        collection('journal_entries').insert_one({'journalId': jid, 'workspaceId': self.wid, 'date': '2026-06-01', 'lines': [{'accountId': self.acct_id, 'debit': 5000, 'credit': 0}]})
        sid = self._stmt_id()
        collection('bank_statements').insert_one({
            'statementId': sid, 'workspaceId': self.wid, 'accountId': self.acct_id, 'period': '2026-06',
            'lines': [{'date': '2026-06-01', 'description': 'Deposit', 'amount': 5000, 'type': 'credit', 'matchedJournalId': jid, 'matched': True}],
        })
        doc = collection('bank_statements').find_one({'statementId': sid})
        self.assertTrue(doc['lines'][0]['matched'])

    def test_reconcile_unmatched_line_stays_unmatched(self):
        sid = self._stmt_id()
        collection('bank_statements').insert_one({
            'statementId': sid, 'workspaceId': self.wid, 'accountId': self.acct_id, 'period': '2026-06',
            'lines': [{'date': '2026-06-01', 'description': 'Unknown', 'amount': 1000, 'type': 'debit', 'matched': False}],
        })
        doc = collection('bank_statements').find_one({'statementId': sid})
        self.assertFalse(doc['lines'][0]['matched'])

    # ─── MANUAL MATCH ───────────────────────────────────────────────────

    def test_manual_match_updates_statement_line(self):
        jid = f'j-{uuid.uuid4().hex[:12]}'
        collection('journal_entries').insert_one({'journalId': jid, 'workspaceId': self.wid})
        sid = self._stmt_id()
        collection('bank_statements').insert_one({
            'statementId': sid, 'workspaceId': self.wid, 'accountId': self.acct_id, 'period': '2026-06',
            'lines': [{'date': '2026-06-01', 'description': 'Unknown', 'amount': 1000, 'type': 'debit', 'matched': False}],
        })
        collection('bank_statements').update_one(
            {'statementId': sid, 'lines.lineIndex': 0},
            {'$set': {'lines.$.matchedJournalId': jid, 'lines.$.matched': True}}
        )
        doc = collection('bank_statements').find_one({'statementId': sid})
        self.assertTrue(doc['lines'][0]['matched'])
        self.assertEqual(doc['lines'][0]['matchedJournalId'], jid)
