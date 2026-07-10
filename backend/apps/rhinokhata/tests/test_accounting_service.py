"""
Dedicated unit tests for accounting_service.py functions.
Tests balance recalc, equation validation, account CRUD internals, and contra-asset handling.
"""
from __future__ import annotations

import json
import uuid
from typing import Any
from unittest.mock import patch

from django.test import Client, SimpleTestCase, override_settings

from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.accounting_service import (
    _now, _make_id, _recalc, NATURE_DEBIT, CONTRA_NATURES,
    ACCOUNT_GROUPS, SYSTEM_ACCOUNTS,
    seed_accounts, list_accounts, list_account_groups,
    create_account, update_account, delete_account,
    create_journal_entry, trial_balance, profit_loss,
    balance_sheet, validate_accounting_equation, close_period,
    account_ledger,
)


class AccountingServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_as_{uuid.uuid4().hex}'
        cls.settings_override = override_settings(
            MONGO_DB_NAME=cls.mongo_database_name,
            PLATFORM_SETUP_TOKEN='test-platform-setup-token',
            EXPOSE_RESET_TOKEN=True,
        )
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
        self.user_id = f'user-{uuid.uuid4().hex[:8]}'
        self.user_name = 'Test User'

    # ─── ACCOUNT GROUPS ────────────────────────────────────────────────

    def test_account_groups_include_contra_asset(self):
        self.assertIn('contra_asset', ACCOUNT_GROUPS)
        self.assertEqual(ACCOUNT_GROUPS['contra_asset']['nature'], 'ContraAsset')
        self.assertEqual(ACCOUNT_GROUPS['contra_asset']['normal_balance'], 'C')

    def test_all_groups_have_normal_balance(self):
        for slug, group in ACCOUNT_GROUPS.items():
            with self.subTest(group=slug):
                self.assertIn('normal_balance', group, f'{slug} missing normal_balance')

    def test_nature_debit_does_not_include_contra_asset(self):
        self.assertNotIn('ContraAsset', NATURE_DEBIT)
        self.assertNotIn('ContraEquity', NATURE_DEBIT)

    # ─── SYSTEM ACCOUNTS ────────────────────────────────────────────────

    def test_system_accounts_include_new_accounts(self):
        codes = [a['code'] for a in SYSTEM_ACCOUNTS]
        expected = ['1300', '1500', '2100', '2500', '5500', '6600', '6700', '6800', '6900', '7000', '7100']
        for code in expected:
            with self.subTest(code=code):
                self.assertIn(code, codes)

    def test_system_accounts_have_unique_codes(self):
        codes = [a['code'] for a in SYSTEM_ACCOUNTS]
        self.assertEqual(len(codes), len(set(codes)))

    def test_system_accounts_have_valid_slugs(self):
        for a in SYSTEM_ACCOUNTS:
            with self.subTest(account=a['code']):
                self.assertIn(a['slug'], ACCOUNT_GROUPS)

    def test_accumulated_depreciation_is_contra_asset(self):
        acc = next(a for a in SYSTEM_ACCOUNTS if a['code'] == '1500')
        self.assertEqual(acc['slug'], 'contra_asset')

    # ─── SEED ACCOUNTS ──────────────────────────────────────────────────

    def test_seed_accounts_creates_all_system_accounts(self):
        created = seed_accounts(self.ws)
        self.assertEqual(len(created), len(SYSTEM_ACCOUNTS))
        count = collection('accounts').count_documents({'workspaceId': self.ws})
        self.assertEqual(count, len(SYSTEM_ACCOUNTS))

    def test_seed_accounts_idempotent(self):
        seed_accounts(self.ws)
        first = collection('accounts').count_documents({'workspaceId': self.ws})
        seed_accounts(self.ws)
        second = collection('accounts').count_documents({'workspaceId': self.ws})
        self.assertEqual(first, second)

    def test_seed_accounts_includes_normal_balance(self):
        seed_accounts(self.ws)
        for a in collection('accounts').find({'workspaceId': self.ws}):
            with self.subTest(account=a['code']):
                self.assertIn('normalBalance', a)
                self.assertIn(a['normalBalance'], ('D', 'C'))

    # ─── LIST ACCOUNTS ──────────────────────────────────────────────────

    def test_list_accounts_returns_seeded(self):
        seed_accounts(self.ws)
        accounts = list_accounts(self.ws)
        self.assertGreater(len(accounts), 0)
        for a in accounts:
            self.assertIn('normalBalance', a)

    def test_list_accounts_active_filter(self):
        seed_accounts(self.ws)
        all_accs = list_accounts(self.ws, active_only=False)
        active = list_accounts(self.ws, active_only=True)
        self.assertEqual(len(active), len(all_accs))
        # Deactivate one
        first = all_accs[0]
        collection('accounts').update_one({'accountId': first['accountId']}, {'$set': {'active': False}})
        active2 = list_accounts(self.ws, active_only=True)
        self.assertEqual(len(active2), len(active) - 1)

    def test_list_account_groups_returns_all_11(self):
        groups = list_account_groups()
        slugs = [g['slug'] for g in groups]
        self.assertIn('contra_asset', slugs)
        self.assertEqual(len(groups), 11)

    # ─── CREATE ACCOUNT ─────────────────────────────────────────────────

    def test_create_account(self):
        account = create_account(self.ws, {'name': 'Test Asset', 'groupSlug': 'current_assets'})
        self.assertEqual(account['name'], 'Test Asset')
        self.assertEqual(account['normalBalance'], 'D')
        self.assertFalse(account['system'])

    def test_create_account_in_contra_group(self):
        account = create_account(self.ws, {'name': 'Test Contra', 'groupSlug': 'contra_asset'})
        self.assertEqual(account['nature'], 'ContraAsset')
        self.assertEqual(account['normalBalance'], 'C')

    def test_create_account_with_opening_balance(self):
        account = create_account(self.ws, {
            'name': 'Opening Bal', 'groupSlug': 'current_assets', 'openingBalance': 10000,
        })
        self.assertEqual(account['openingBalance'], 10000)
        self.assertEqual(account['currentBalance'], 10000)

    def test_create_account_empty_name_raises(self):
        with self.assertRaises(Exception):
            create_account(self.ws, {'name': '', 'groupSlug': 'current_assets'})

    def test_create_account_invalid_group_raises(self):
        with self.assertRaises(Exception):
            create_account(self.ws, {'name': 'Bad', 'groupSlug': 'bad_group'})

    def test_create_account_duplicate_name_raises(self):
        create_account(self.ws, {'name': 'Dup', 'groupSlug': 'current_assets'})
        with self.assertRaises(Exception):
            create_account(self.ws, {'name': 'Dup', 'groupSlug': 'current_assets'})

    # ─── UPDATE ACCOUNT ─────────────────────────────────────────────────

    def test_update_account_name(self):
        acc = create_account(self.ws, {'name': 'Old Name', 'groupSlug': 'current_assets'})
        updated = update_account(self.ws, acc['accountId'], {'name': 'New Name'})
        self.assertEqual(updated['name'], 'New Name')

    def test_update_account_group_changes_normal_balance(self):
        acc = create_account(self.ws, {'name': 'Mover', 'groupSlug': 'current_assets'})
        self.assertEqual(acc['normalBalance'], 'D')
        updated = update_account(self.ws, acc['accountId'], {'groupSlug': 'capital_account'})
        self.assertEqual(updated['normalBalance'], 'C')

    def test_update_account_deactivate(self):
        acc = create_account(self.ws, {'name': 'Dectivate', 'groupSlug': 'current_assets'})
        updated = update_account(self.ws, acc['accountId'], {'active': False})
        self.assertFalse(updated['active'])

    # ─── DELETE ACCOUNT ─────────────────────────────────────────────────

    def test_delete_account_no_journals(self):
        acc = create_account(self.ws, {'name': 'Delete', 'groupSlug': 'current_assets'})
        result = delete_account(self.ws, acc['accountId'])
        self.assertTrue(result['ok'])
        self.assertIsNone(collection('accounts').find_one({'accountId': acc['accountId']}))

    def test_delete_account_with_journals_deactivates(self):
        cash = create_account(self.ws, {'name': 'Cash Del', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev Del', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': cash['accountId'], 'debit': 100, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 100},
            ],
        })
        result = delete_account(self.ws, cash['accountId'])
        self.assertTrue(result['ok'])
        deactivated = collection('accounts').find_one({'accountId': cash['accountId']})
        self.assertFalse(deactivated['active'])

    # ─── JOURNAL ENTRY ──────────────────────────────────────────────────

    def test_create_journal_entry_balanced(self):
        cash = create_account(self.ws, {'name': 'Cash JE', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev JE', 'groupSlug': 'direct_income'})
        entry = create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-15',
            'memo': 'Test entry',
            'source': 'Adjustment',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 1000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 1000},
            ],
        })
        self.assertEqual(entry['totalDebit'], 1000)
        self.assertEqual(entry['totalCredit'], 1000)
        self.assertEqual(entry['source'], 'Adjustment')

    def test_create_journal_entry_recalc_balances(self):
        cash = create_account(self.ws, {'name': 'Cash Rec', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev Rec', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': cash['accountId'], 'debit': 5000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 5000},
            ],
        })
        updated_cash = collection('accounts').find_one({'accountId': cash['accountId']})
        self.assertEqual(updated_cash['currentBalance'], 5000)

    def test_create_journal_entry_missing_lines_raises(self):
        with self.assertRaises(Exception):
            create_journal_entry(self.ws, self.user_id, self.user_name, {
                'lines': [],
            })

    def test_create_journal_entry_unbalanced_raises(self):
        cash = create_account(self.ws, {'name': 'Unbal', 'groupSlug': 'current_assets'})
        with self.assertRaises(Exception):
            create_journal_entry(self.ws, self.user_id, self.user_name, {
                'lines': [
                    {'accountId': cash['accountId'], 'debit': 100, 'credit': 0},
                ],
            })

    def test_create_journal_entry_both_dr_cr_raises(self):
        cash = create_account(self.ws, {'name': 'Both', 'groupSlug': 'current_assets'})
        with self.assertRaises(Exception):
            create_journal_entry(self.ws, self.user_id, self.user_name, {
                'lines': [{'accountId': cash['accountId'], 'debit': 50, 'credit': 50}],
            })

    def test_create_journal_entry_negative_amount_raises(self):
        cash = create_account(self.ws, {'name': 'Neg', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Neg Rev', 'groupSlug': 'direct_income'})
        with self.assertRaises(Exception):
            create_journal_entry(self.ws, self.user_id, self.user_name, {
                'lines': [
                    {'accountId': cash['accountId'], 'debit': -100, 'credit': 0},
                    {'accountId': rev['accountId'], 'debit': 0, 'credit': 100},
                ],
            })

    def test_create_journal_entry_inactive_account_raises(self):
        cash = create_account(self.ws, {'name': 'Inactive', 'groupSlug': 'current_assets'})
        update_account(self.ws, cash['accountId'], {'active': False})
        rev = create_account(self.ws, {'name': 'Active Rev', 'groupSlug': 'direct_income'})
        with self.assertRaises(Exception):
            create_journal_entry(self.ws, self.user_id, self.user_name, {
                'lines': [
                    {'accountId': cash['accountId'], 'debit': 100, 'credit': 0},
                    {'accountId': rev['accountId'], 'debit': 0, 'credit': 100},
                ],
            })

    def test_create_journal_entry_updates_contra_asset_correctly(self):
        fa = create_account(self.ws, {'name': 'FA', 'groupSlug': 'fixed_assets'})
        depr = create_account(self.ws, {'name': 'Accum Depr', 'groupSlug': 'contra_asset'})
        depr_exp = create_account(self.ws, {'name': 'Depr Exp', 'groupSlug': 'indirect_expenses'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': fa['accountId'], 'debit': 100000, 'credit': 0},
                {'accountId': create_account(self.ws, {'name': 'Cash FA', 'groupSlug': 'current_assets'})['accountId'], 'debit': 0, 'credit': 100000},
            ],
        })
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': depr_exp['accountId'], 'debit': 10000, 'credit': 0},
                {'accountId': depr['accountId'], 'debit': 0, 'credit': 10000},
            ],
        })
        updated_depr = collection('accounts').find_one({'accountId': depr['accountId']})
        self.assertEqual(updated_depr['currentBalance'], 10000)
        # Contra asset with normal_balance=C, so positive means credit balance
        self.assertEqual(updated_depr['normalBalance'], 'C')

    # ─── _RECALC ────────────────────────────────────────────────────────

    def test_recalc_matches_journal_totals(self):
        cash = create_account(self.ws, {'name': 'CashR', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'RevR', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': cash['accountId'], 'debit': 777, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 777},
            ],
        })
        # Manually corrupt balance
        collection('accounts').update_one({'accountId': cash['accountId']}, {'$set': {'currentBalance': 0}})
        _recalc(self.ws)
        corrected = collection('accounts').find_one({'accountId': cash['accountId']})
        self.assertEqual(corrected['currentBalance'], 777)

    def test_recalc_handles_contra_asset_correctly(self):
        fa = create_account(self.ws, {'name': 'FAR', 'groupSlug': 'fixed_assets'})
        depr = create_account(self.ws, {'name': 'DeprR', 'groupSlug': 'contra_asset'})
        depr_exp = create_account(self.ws, {'name': 'DeprExpR', 'groupSlug': 'indirect_expenses'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': fa['accountId'], 'debit': 50000, 'credit': 0},
                {'accountId': depr_exp['accountId'], 'debit': 0, 'credit': 50000},
            ],
        })
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': depr_exp['accountId'], 'debit': 5000, 'credit': 0},
                {'accountId': depr['accountId'], 'debit': 0, 'credit': 5000},
            ],
        })
        collection('accounts').update_one({'accountId': depr['accountId']}, {'$set': {'currentBalance': 0}})
        _recalc(self.ws)
        corrected = collection('accounts').find_one({'accountId': depr['accountId']})
        self.assertEqual(corrected['currentBalance'], 5000)

    # ─── TRIAL BALANCE ──────────────────────────────────────────────────

    def test_trial_balance_balanced(self):
        cash = create_account(self.ws, {'name': 'Cash TB', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev TB', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': cash['accountId'], 'debit': 10000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 10000},
            ],
        })
        tb = trial_balance(self.ws)
        self.assertAlmostEqual(tb['totalDebit'], tb['totalCredit'], places=2)

    def test_trial_balance_has_normal_balance(self):
        create_account(self.ws, {'name': 'Cash TBN', 'groupSlug': 'current_assets'})
        tb = trial_balance(self.ws)
        if tb['rows']:
            self.assertIn('normalBalance', tb['rows'][0])

    # ─── PROFIT & LOSS ──────────────────────────────────────────────────

    def test_profit_loss_shows_revenue_and_expenses(self):
        cash = create_account(self.ws, {'name': 'Cash PL', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev PL', 'groupSlug': 'direct_income'})
        exp = create_account(self.ws, {'name': 'Exp PL', 'groupSlug': 'indirect_expenses'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 20000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 20000},
            ],
        })
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-15',
            'lines': [
                {'accountId': exp['accountId'], 'debit': 5000, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 5000},
            ],
        })
        pl = profit_loss(self.ws)
        self.assertEqual(pl['netProfit'], 15000)

    def test_profit_loss_no_entries(self):
        pl = profit_loss(self.ws)
        self.assertEqual(pl['netProfit'], 0)
        self.assertEqual(pl['income']['total'], 0)
        self.assertEqual(pl['expense']['total'], 0)

    def test_profit_loss_negative_net_profit(self):
        cash = create_account(self.ws, {'name': 'Cash N', 'groupSlug': 'current_assets'})
        exp = create_account(self.ws, {'name': 'Exp N', 'groupSlug': 'indirect_expenses'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': exp['accountId'], 'debit': 10000, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 10000},
            ],
        })
        pl = profit_loss(self.ws)
        self.assertEqual(pl['netProfit'], -10000)
        self.assertFalse(pl['isProfit'])

    # ─── BALANCE SHEET ──────────────────────────────────────────────────

    def test_balance_sheet_balanced(self):
        cash = create_account(self.ws, {'name': 'Cash BS', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev BS', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': cash['accountId'], 'debit': 50000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 50000},
            ],
        })
        bs = balance_sheet(self.ws)
        self.assertTrue(bs['isBalanced'])
        self.assertAlmostEqual(bs['totalAssets'], bs['totalLiabilitiesEquity'], places=2)

    def test_balance_sheet_contra_asset_deducted(self):
        cash = create_account(self.ws, {'name': 'Cash BSC', 'groupSlug': 'current_assets'})
        fa = create_account(self.ws, {'name': 'FA BSC', 'groupSlug': 'fixed_assets'})
        depr = create_account(self.ws, {'name': 'Depr BSC', 'groupSlug': 'contra_asset'})
        depr_exp = create_account(self.ws, {'name': 'DeprExp BSC', 'groupSlug': 'indirect_expenses'})
        equity = create_account(self.ws, {'name': 'Cap BSC', 'groupSlug': 'capital_account'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': fa['accountId'], 'debit': 100000, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 100000},
            ],
        })
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': depr_exp['accountId'], 'debit': 10000, 'credit': 0},
                {'accountId': depr['accountId'], 'debit': 0, 'credit': 10000},
            ],
        })
        bs = balance_sheet(self.ws)
        self.assertIsNotNone(bs.get('contraAssets'))
        self.assertEqual(bs['contraAssets']['total'], 10000)
        self.assertIsNotNone(bs.get('netAssets'))
        # net assets should be gross assets minus contra
        gross = bs['assets']['total']
        net = bs['netAssets']
        self.assertEqual(net, gross - 10000)

    def test_balance_sheet_no_contra_when_none(self):
        bs = balance_sheet(self.ws)
        self.assertIsNone(bs.get('contraAssets'))

    # ─── VALIDATE ACCOUNTING EQUATION ───────────────────────────────────

    def test_validate_equation_healthy(self):
        cash = create_account(self.ws, {'name': 'Cash V', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev V', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': cash['accountId'], 'debit': 30000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 30000},
            ],
        })
        result = validate_accounting_equation(self.ws)
        self.assertTrue(result['valid'])
        self.assertEqual(result['unbalancedCount'], 0)
        self.assertAlmostEqual(result['equation']['difference'], 0, places=2)

    def test_validate_equation_detects_unbalanced(self):
        cash = create_account(self.ws, {'name': 'Cash VU', 'groupSlug': 'current_assets'})
        collection('journal_entries').insert_one({
            'workspaceId': self.ws,
            'journalId': f'bad-je-{uuid.uuid4().hex[:8]}',
            'date': '2026-06-01', 'memo': 'Bad',
            'lines': [{'accountId': cash['accountId'], 'debit': 100, 'credit': 0}],
            'totalDebit': 100, 'totalCredit': 0,
            'createdAt': _now(), 'updatedAt': _now(),
        })
        result = validate_accounting_equation(self.ws)
        self.assertFalse(result['valid'])
        self.assertGreater(result['unbalancedCount'], 0)

    def test_validate_equation_with_contra(self):
        cash = create_account(self.ws, {'name': 'Cash VE', 'groupSlug': 'current_assets'})
        fa = create_account(self.ws, {'name': 'FA VE', 'groupSlug': 'fixed_assets'})
        depr = create_account(self.ws, {'name': 'Depr VE', 'groupSlug': 'contra_asset'})
        depr_exp = create_account(self.ws, {'name': 'DeprExp VE', 'groupSlug': 'indirect_expenses'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': fa['accountId'], 'debit': 50000, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 50000},
            ],
        })
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'lines': [
                {'accountId': depr_exp['accountId'], 'debit': 5000, 'credit': 0},
                {'accountId': depr['accountId'], 'debit': 0, 'credit': 5000},
            ],
        })
        result = validate_accounting_equation(self.ws)
        self.assertTrue(result['valid'])
        self.assertGreater(result['equation']['contraAssets'], 0)

    # ─── CLOSE PERIOD ───────────────────────────────────────────────────

    def test_close_period_transfers_net_profit(self):
        cash = create_account(self.ws, {'name': 'Cash CP', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev CP', 'groupSlug': 'direct_income'})
        exp = create_account(self.ws, {'name': 'Exp CP', 'groupSlug': 'indirect_expenses'})
        retained = create_account(self.ws, {'name': 'RE CP', 'groupSlug': 'capital_account', 'openingBalance': 0})
        # Make retained earnings identifiable
        collection('accounts').update_one({'accountId': retained['accountId']}, {'$set': {'accountId': 'acct-retained-earnings'}})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 50000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 50000},
            ],
        })
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-30',
            'lines': [
                {'accountId': exp['accountId'], 'debit': 20000, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 20000},
            ],
        })
        close_period(self.ws, self.user_id, self.user_name, '2026-06-30')
        # Retained earnings should have net profit (30000)
        updated_re = collection('accounts').find_one({'accountId': 'acct-retained-earnings'})
        self.assertEqual(updated_re['currentBalance'], 30000)

    def test_close_period_already_closed_raises(self):
        seed_accounts(self.ws)
        cash = collection('accounts').find_one({'workspaceId': self.ws, 'code': '1000'})
        rev = collection('accounts').find_one({'workspaceId': self.ws, 'code': '4000'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 10000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 10000},
            ],
        })
        close_period(self.ws, self.user_id, self.user_name, '2026-06-30')
        with self.assertRaises(Exception):
            close_period(self.ws, self.user_id, self.user_name, '2026-06-30')

    def test_close_period_no_entries_raises(self):
        with self.assertRaises(Exception):
            close_period(self.ws, self.user_id, self.user_name, '2026-06-30')

    # ─── ACCOUNT LEDGER ─────────────────────────────────────────────────

    def test_account_ledger_returns_transactions(self):
        cash = create_account(self.ws, {'name': 'Cash L', 'groupSlug': 'current_assets'})
        rev = create_account(self.ws, {'name': 'Rev L', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 5000, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 5000},
            ],
        })
        ledger = account_ledger(self.ws, cash['accountId'])
        self.assertIn('transactions', ledger)
        self.assertIn('account', ledger)
        self.assertGreaterEqual(len(ledger['transactions']), 1)
        self.assertIn('normalBalance', ledger['account'])
        self.assertEqual(ledger['account']['normalBalance'], 'D')

    def test_account_ledger_running_balance(self):
        cash = create_account(self.ws, {'name': 'Cash LR', 'groupSlug': 'current_assets', 'openingBalance': 1000})
        rev = create_account(self.ws, {'name': 'Rev LR', 'groupSlug': 'direct_income'})
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 500, 'credit': 0},
                {'accountId': rev['accountId'], 'debit': 0, 'credit': 500},
            ],
        })
        create_journal_entry(self.ws, self.user_id, self.user_name, {
            'date': '2026-06-02',
            'lines': [
                {'accountId': rev['accountId'], 'debit': 200, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 200},
            ],
        })
        ledger = account_ledger(self.ws, cash['accountId'])
        self.assertEqual(ledger['account']['openingBalance'], 1000)
        # Running balance in latest transaction should be 1000 + 500 - 200 = 1300
        txn_balances = [t['balance'] for t in ledger['transactions']]
        self.assertEqual(txn_balances[-1], 1300)

    def test_account_ledger_404(self):
        with self.assertRaises(Exception):
            account_ledger(self.ws, 'nonexistent')
