"""
Dedicated unit tests for voucher_service.py.
Tests all 11 voucher type templates, validation, and edge cases.
"""
from __future__ import annotations

import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.voucher_service import (
    VOUCHER_TYPE_META, VOUCHER_TYPES, VOUCHER_CREATORS,
    create_voucher, list_vouchers, get_voucher, delete_voucher,
)
from apps.rhinokhata.services.accounting_service import (
    seed_accounts, create_account, _now,
)


class VoucherServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_vs_{uuid.uuid4().hex}'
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
        self.uid = f'user-{uuid.uuid4().hex[:8]}'
        self.uname = 'Test User'
        seed_accounts(self.ws)

    def _acct(self, code):
        return collection('accounts').find_one({'workspaceId': self.ws, 'code': code})

    def _make_voucher(self, vtype, extra=None):
        payload = {'voucherType': vtype, 'amount': 1000, 'date': '2026-06-01', 'memo': f'Test {vtype}'}
        if extra:
            payload.update(extra)
        return create_voucher(self.ws, self.uid, self.uname, payload)

    # ─── VOUCHER TYPE METADATA ─────────────────────────────────────────

    def test_all_11_voucher_types_defined(self):
        self.assertEqual(len(VOUCHER_TYPE_META), 11)
        expected = ['payment', 'receipt', 'contra', 'credit_note', 'debit_note',
                     'sales', 'purchase', 'journal',
                     'deferred_revenue', 'dividend', 'inventory_writeoff']
        for vt in expected:
            with self.subTest(vt=vt):
                self.assertIn(vt, VOUCHER_TYPE_META)
                self.assertIn('name', VOUCHER_TYPE_META[vt])
                self.assertIn('prefix', VOUCHER_TYPE_META[vt])

    def test_all_voucher_types_have_creators(self):
        for vt in VOUCHER_TYPES:
            if vt != 'journal':  # journal entries created via different endpoint
                with self.subTest(vt=vt):
                    self.assertIn(vt, VOUCHER_CREATORS)

    # ─── PAYMENT VOUCHER ────────────────────────────────────────────────

    def test_payment_voucher_creates_correct_lines(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        result = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 5000,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
            'date': '2026-06-01', 'memo': 'Salary',
        })
        self.assertEqual(result['voucherType'], 'payment')
        self.assertEqual(result['totalDebit'], 5000)
        self.assertEqual(result['totalCredit'], 5000)

    def test_payment_voucher_missing_accounts_raises(self):
        with self.assertRaises(Exception):
            create_voucher(self.ws, self.uid, self.uname, {
                'voucherType': 'payment', 'amount': 100,
            })

    def test_payment_voucher_zero_amount_raises(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        with self.assertRaises(Exception):
            create_voucher(self.ws, self.uid, self.uname, {
                'voucherType': 'payment', 'amount': 0,
                'fromAccountId': cash['accountId'],
                'toAccountId': salary['accountId'],
            })

    # ─── RECEIPT VOUCHER ────────────────────────────────────────────────

    def test_receipt_voucher_creates_correct_lines(self):
        cash = self._acct('1000')
        revenue = self._acct('4000')
        result = self._make_voucher('receipt', {
            'fromAccountId': revenue['accountId'],
            'toAccountId': cash['accountId'],
        })
        self.assertEqual(result['voucherType'], 'receipt')
        self.assertEqual(result['totalDebit'], 1000)

    def test_receipt_voucher_missing_accounts_raises(self):
        with self.assertRaises(Exception):
            self._make_voucher('receipt', {})

    # ─── CONTRA VOUCHER ─────────────────────────────────────────────────

    def test_contra_voucher_creates_correct_lines(self):
        cash = self._acct('1000')
        bank = self._acct('1010')
        result = self._make_voucher('contra', {
            'fromAccountId': cash['accountId'],
            'toAccountId': bank['accountId'],
        })
        self.assertEqual(result['voucherType'], 'contra')

    def test_contra_same_account_raises(self):
        cash = self._acct('1000')
        with self.assertRaises(Exception):
            self._make_voucher('contra', {
                'fromAccountId': cash['accountId'],
                'toAccountId': cash['accountId'],
            })

    # ─── CREDIT NOTE ────────────────────────────────────────────────────

    def test_credit_note_voucher(self):
        sr = create_account(self.ws, {'name': 'Sales Ret', 'groupSlug': 'direct_expenses'})
        ar = self._acct('1100')
        result = self._make_voucher('credit_note', {
            'salesReturnAccountId': sr['accountId'],
            'receivableAccountId': ar['accountId'],
        })
        self.assertEqual(result['voucherType'], 'credit_note')

    def test_credit_note_missing_accounts_raises(self):
        with self.assertRaises(Exception):
            self._make_voucher('credit_note', {})

    # ─── DEBIT NOTE ─────────────────────────────────────────────────────

    def test_debit_note_voucher(self):
        ap = self._acct('2000')
        pr = create_account(self.ws, {'name': 'Purch Ret', 'groupSlug': 'direct_income'})
        result = self._make_voucher('debit_note', {
            'payableAccountId': ap['accountId'],
            'purchaseReturnAccountId': pr['accountId'],
        })
        self.assertEqual(result['voucherType'], 'debit_note')

    # ─── SALES VOUCHER ──────────────────────────────────────────────────

    def test_sales_voucher_with_vat(self):
        ar = self._acct('1100')
        sales = self._acct('4000')
        vat = self._acct('2200')
        result = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'sales', 'amount': 11300,
            'debitAccountId': ar['accountId'],
            'salesAccountId': sales['accountId'],
            'taxAmount': 1300,
            'vatAccountId': vat['accountId'],
        })
        self.assertEqual(result['totalDebit'], 11300)
        self.assertEqual(len(result['lines']), 3)  # AR dr, Sales cr, VAT cr

    def test_sales_voucher_without_vat(self):
        ar = self._acct('1100')
        sales = self._acct('4000')
        result = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'sales', 'amount': 10000,
            'debitAccountId': ar['accountId'],
            'salesAccountId': sales['accountId'],
        })
        self.assertEqual(len(result['lines']), 2)
        self.assertEqual(result['totalDebit'], 10000)

    # ─── PURCHASE VOUCHER ───────────────────────────────────────────────

    def test_purchase_voucher_with_vat(self):
        ap = self._acct('2000')
        purchases = self._acct('5000')
        vat = self._acct('2200')
        result = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'purchase', 'amount': 5650,
            'creditAccountId': ap['accountId'],
            'purchaseAccountId': purchases['accountId'],
            'taxAmount': 650,
            'vatAccountId': vat['accountId'],
        })
        self.assertEqual(result['totalDebit'], 5650)

    # ─── DEFERRED REVENUE VOUCHER ───────────────────────────────────────

    def test_deferred_revenue_voucher(self):
        cash = self._acct('1000')
        unearned = self._acct('2100')
        result = self._make_voucher('deferred_revenue', {
            'fromAccountId': cash['accountId'],
            'toAccountId': unearned['accountId'],
        })
        self.assertEqual(result['voucherType'], 'deferred_revenue')
        # Verify unearned revenue liability increased
        updated = collection('accounts').find_one({'accountId': unearned['accountId']})
        self.assertEqual(updated['currentBalance'], 1000)

    def test_deferred_revenue_missing_accounts_raises(self):
        with self.assertRaises(Exception):
            self._make_voucher('deferred_revenue', {})

    # ─── DIVIDEND VOUCHER ───────────────────────────────────────────────

    def test_dividend_voucher(self):
        retained = self._acct('3200')
        cash = self._acct('1000')
        result = self._make_voucher('dividend', {
            'debitAccountId': retained['accountId'],
            'creditAccountId': cash['accountId'],
        })
        self.assertEqual(result['voucherType'], 'dividend')
        # Retained earnings decreased
        updated = collection('accounts').find_one({'accountId': retained['accountId']})
        self.assertEqual(updated['currentBalance'], -1000)

    def test_dividend_missing_accounts_raises(self):
        with self.assertRaises(Exception):
            self._make_voucher('dividend', {})

    # ─── INVENTORY WRITE-OFF VOUCHER ────────────────────────────────────

    def test_inventory_writeoff_voucher(self):
        inv_loss = self._acct('5500')
        inv = self._acct('1200')
        result = self._make_voucher('inventory_writeoff', {
            'debitAccountId': inv_loss['accountId'],
            'creditAccountId': inv['accountId'],
        })
        self.assertEqual(result['voucherType'], 'inventory_writeoff')
        # Inventory decreased
        updated = collection('accounts').find_one({'accountId': inv['accountId']})
        self.assertEqual(updated['currentBalance'], -1000)

    def test_inventory_writeoff_missing_accounts_raises(self):
        with self.assertRaises(Exception):
            self._make_voucher('inventory_writeoff', {})

    # ─── JOURNAL VOUCHER (NOT IN CREATORS) ──────────────────────────────

    def test_journal_type_not_in_creators(self):
        self.assertNotIn('journal', VOUCHER_CREATORS)

    # ─── INVALID VOUCHER TYPE ───────────────────────────────────────────

    def test_invalid_voucher_type_raises(self):
        with self.assertRaises(Exception):
            create_voucher(self.ws, self.uid, self.uname, {
                'voucherType': 'nonexistent', 'amount': 100,
            })

    # ─── LIST VOUCHERS ──────────────────────────────────────────────────

    def test_list_vouchers_returns_created(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 1000,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        })
        result = list_vouchers(self.ws)
        self.assertEqual(result['pagination']['total'], 1)
        self.assertEqual(len(result['entries']), 1)

    def test_list_vouchers_pagination(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        for i in range(5):
            create_voucher(self.ws, self.uid, self.uname, {
                'voucherType': 'payment', 'amount': 100 * (i + 1),
                'fromAccountId': cash['accountId'],
                'toAccountId': salary['accountId'],
                'date': f'2026-06-{i+1:02d}',
            })
        page1 = list_vouchers(self.ws, page=1, page_size=2)
        self.assertEqual(len(page1['entries']), 2)
        self.assertEqual(page1['pagination']['total'], 5)
        self.assertEqual(page1['pagination']['totalPages'], 3)

    def test_list_vouchers_filter_by_type(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        revenue = self._acct('4000')
        create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 100,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        })
        create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'receipt', 'amount': 200,
            'fromAccountId': revenue['accountId'],
            'toAccountId': cash['accountId'],
        })
        result = list_vouchers(self.ws, voucher_type='receipt')
        self.assertEqual(result['pagination']['total'], 1)
        self.assertEqual(result['entries'][0]['voucherType'], 'receipt')

    def test_list_vouchers_date_filter(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 100,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
            'date': '2026-06-01',
        })
        create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 200,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
            'date': '2026-07-01',
        })
        result = list_vouchers(self.ws, from_date='2026-07-01', to_date='2026-07-31')
        self.assertEqual(result['pagination']['total'], 1)

    # ─── GET VOUCHER ────────────────────────────────────────────────────

    def test_get_voucher_by_id(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        created = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 500,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        })
        fetched = get_voucher(self.ws, created['journalId'])
        self.assertEqual(fetched['journalId'], created['journalId'])

    def test_get_voucher_404(self):
        with self.assertRaises(Exception):
            get_voucher(self.ws, 'nonexistent')

    # ─── DELETE VOUCHER ─────────────────────────────────────────────────

    def test_delete_voucher(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        created = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 500,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        })
        result = delete_voucher(self.ws, created['journalId'])
        self.assertTrue(result['ok'])
        with self.assertRaises(Exception):
            get_voucher(self.ws, created['journalId'])

    def test_delete_voucher_locked_raises(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        created = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 500,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        })
        collection('journal_entries').update_one({'journalId': created['journalId']}, {'$set': {'locked': True}})
        with self.assertRaises(Exception):
            delete_voucher(self.ws, created['journalId'])

    def test_delete_voucher_404(self):
        with self.assertRaises(Exception):
            delete_voucher(self.ws, 'nonexistent')

    # ─── VOUCHER UPDATES BALANCES ───────────────────────────────────────

    def test_voucher_updates_account_balances(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'payment', 'amount': 25000,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        })
        updated_cash = collection('accounts').find_one({'accountId': cash['accountId']})
        self.assertEqual(updated_cash['currentBalance'], -25000)
        updated_salary = collection('accounts').find_one({'accountId': salary['accountId']})
        self.assertEqual(updated_salary['currentBalance'], 25000)

    # ─── VOUCHER TYPE-SPECIFIC NEGATIVE TESTS ──────────────────────────

    def test_payment_voucher_missing_from_account_raises(self):
        salary = self._acct('6000')
        with self.assertRaises(Exception):
            create_voucher(self.ws, self.uid, self.uname, {
                'voucherType': 'payment', 'amount': 100,
                'toAccountId': salary['accountId'],
            })

    def test_receipt_voucher_wrong_direction_still_balanced(self):
        cash = self._acct('1000')
        revenue = self._acct('4000')
        # Reversed args should still produce a balanced entry (just semantically wrong)
        result = create_voucher(self.ws, self.uid, self.uname, {
            'voucherType': 'receipt', 'amount': 500,
            'fromAccountId': cash['accountId'],  # Should be income, but any valid account works
            'toAccountId': revenue['accountId'],  # Should be cash
        })
        self.assertEqual(result['totalDebit'], result['totalCredit'])

    def test_voucher_negative_amount_raises(self):
        cash = self._acct('1000')
        salary = self._acct('6000')
        with self.assertRaises(Exception):
            create_voucher(self.ws, self.uid, self.uname, {
                'voucherType': 'payment', 'amount': -100,
                'fromAccountId': cash['accountId'],
                'toAccountId': salary['accountId'],
            })
