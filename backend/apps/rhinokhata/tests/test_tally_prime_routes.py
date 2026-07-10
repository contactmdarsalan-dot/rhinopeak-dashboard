"""
Tally Prime API Route Tests
Tests for Advanced Accounting, Inventory Management, Bank Reconciliation, and Tax Compliance routes.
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

import json
import uuid
from typing import Any

from django.test import Client, SimpleTestCase, override_settings

from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.accounting_service import _now


class TallyPrimeApiTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_{uuid.uuid4().hex}'
        cls.settings_override = override_settings(
            MONGO_DB_NAME=cls.mongo_database_name,
            PLATFORM_SETUP_TOKEN='test-platform-setup-token',
            EXPOSE_RESET_TOKEN=True,
            RATE_LIMIT_AUTH_MAX_ATTEMPTS=9999,
            RATE_LIMIT_PASSWORD_RESET_MAX=9999,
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
        self.client = Client()
        self.suffix = uuid.uuid4().hex[:10]

    def api(self, method, path, data=None, token=None):
        headers = {}
        if token:
            headers['HTTP_AUTHORIZATION'] = f'Bearer {token}'
        url = f'/api{path}'
        if method.upper() == 'GET':
            return self.client.get(url, **headers)
        return self.client.generic(
            method.upper(),
            url,
            data=json.dumps(data or {}),
            content_type='application/json',
            **headers,
        )

    def payload(self, response):
        content = response.content.decode('utf-8')
        return json.loads(content) if content else {}

    def assert_status(self, response, status_code):
        self.assertEqual(response.status_code, status_code, response.content.decode('utf-8'))
        return self.payload(response)

    def register_owner(self, email=None, business_name=None):
        email = email or f'owner-{self.suffix}@rhinokhata.test'
        business_name = business_name or f'QA Mart {self.suffix}'
        response = self.api('POST', '/auth/register', {
            'name': 'QA Owner',
            'email': email,
            'password': 'QaPass12345!',
            'businessName': business_name,
        })
        data = self.assert_status(response, 200)
        self.assertEqual(data['user']['email'], email)
        self.assertIn('accessToken', data['session'])
        return data

    def auth_token(self):
        data = self.register_owner()
        # data['user'] only has {id, name, email, role} - get workspaceId from MongoDB
        user_doc = collection('users').find_one({'email': data['user']['email']})
        self.current_ws = user_doc['workspaceId']
        return data['session']['accessToken']

    def seed_account(self, ws, name, group_slug, opening=0):
        acct_id = f'acct-{name.lower().replace(" ", "-")}-{self.suffix}'
        nature = 'Liability' if group_slug in (
            'capital_account', 'current_liabilities', 'long_term_liabilities', 'sundry_creditors'
        ) else 'Asset'
        doc = {
            'workspaceId': ws, 'accountId': acct_id,
            'name': name, 'groupSlug': group_slug, 'nature': nature,
            'openingBalance': opening, 'currentBalance': opening, 'active': True,
            'createdAt': _now(), 'updatedAt': _now(),
        }
        collection('accounts').insert_one(doc)
        return doc

    def seed_journal_entry(self, ws, date, memo, lines, vtype=''):
        jrn_id = f'jrn-{uuid.uuid4().hex[:8]}-{self.suffix}'
        total_dr = sum(float(l.get('debit', 0)) for l in lines)
        total_cr = sum(float(l.get('credit', 0)) for l in lines)
        doc = {
            'workspaceId': ws, 'journalId': jrn_id,
            'date': date, 'memo': memo, 'lines': lines,
            'totalDebit': total_dr, 'totalCredit': total_cr,
            'voucherType': vtype,
            'createdAt': _now(), 'updatedAt': _now(),
        }
        collection('journal_entries').insert_one(doc)
        return doc


class AdvancedAccountingApiTests(TallyPrimeApiTestCase):
    def test_cash_flow_statement_returns_report(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Cash in Hand', 'current_assets', 10000)
        self.seed_account(self.current_ws, 'Bank Account', 'current_assets', 50000)
        self.seed_account(self.current_ws, 'Capital', 'capital_account', 60000)
        response = self.api('GET', '/accounting/cash-flow', token=token)
        data = self.assert_status(response, 200)
        self.assertIn('operatingActivities', data)
        self.assertIn('investingActivities', data)
        self.assertIn('financingActivities', data)
        self.assertIn('netCashChange', data)

    def test_cash_flow_with_date_filters(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Cash', 'current_assets', 10000)
        self.seed_account(self.current_ws, 'Capital', 'capital_account', 10000)
        response = self.api('GET', '/accounting/cash-flow?fromDate=2026-01-01&toDate=2026-12-31', token=token)
        data = self.assert_status(response, 200)
        self.assertEqual(data['fromDate'], '2026-01-01')

    def test_fund_flow_statement_returns_report(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Cash', 'current_assets', 10000)
        self.seed_account(self.current_ws, 'Capital', 'capital_account', 10000)
        response = self.api('GET', '/accounting/fund-flow', token=token)
        data = self.assert_status(response, 200)
        self.assertIn('sources', data)
        self.assertIn('applications', data)
        self.assertIn('isBalanced', data)

    def test_ratio_analysis_returns_ratios(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Cash', 'current_assets', 10000)
        self.seed_account(self.current_ws, 'Current Liability', 'current_liabilities', 5000)
        self.seed_account(self.current_ws, 'Capital', 'capital_account', 5000)
        response = self.api('GET', '/accounting/ratios', token=token)
        data = self.assert_status(response, 200)
        self.assertIn('ratios', data)
        self.assertIn('liquidity', data['ratios'])

    def test_ageing_analysis_receivables(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Receivables', 'current_assets', 50000)
        response = self.api('GET', '/accounting/ageing?type=Receivables', token=token)
        data = self.assert_status(response, 200)
        self.assertIn('buckets', data)

    def test_ageing_analysis_payables(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Payables', 'current_liabilities', 30000)
        self.assert_status(self.api('GET', '/accounting/ageing?type=Payables', token=token), 200)

    def test_comparative_balance_sheet(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Cash', 'current_assets', 10000)
        self.seed_account(self.current_ws, 'Capital', 'capital_account', 10000)
        response = self.api('GET', '/accounting/comparative-balance-sheet', token=token)
        data = self.assert_status(response, 200)
        self.assertIn('previousPeriod', data)
        self.assertIn('currentPeriod', data)

    def test_cost_centers_full_crud(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/accounting/cost-centers', {
            'name': f'QA Marketing {self.suffix}',
            'description': 'Marketing department',
        }, token=token), 200)
        cc_id = create['costCenter']['costCenterId']
        self.assertEqual(create['costCenter']['name'], f'QA Marketing {self.suffix}')
        listed = self.assert_status(self.api('GET', '/accounting/cost-centers', token=token), 200)
        self.assertGreaterEqual(len(listed['costCenters']), 1)
        self.assert_status(self.api('GET', '/accounting/cost-centers/report', token=token), 200)
        updated = self.assert_status(self.api('PATCH', f'/accounting/cost-centers/{cc_id}', {
            'description': 'Updated marketing dept'}, token=token), 200)
        self.assertEqual(updated['costCenter']['description'], 'Updated marketing dept')
        deleted = self.assert_status(self.api('DELETE', f'/accounting/cost-centers/{cc_id}', token=token), 200)
        self.assertTrue(deleted['ok'])

    def test_budgets_full_crud(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/accounting/budgets', {
            'name': f'QA Budget {self.suffix}',
            'fiscalYear': '2026-2027',
            'category': 'Marketing',
            'budgetedAmount': 100000,
        }, token=token), 200)
        budget_id = create['budget']['budgetId']
        listed = self.assert_status(self.api('GET', '/accounting/budgets', token=token), 200)
        self.assertGreaterEqual(len(listed['budgets']), 1)
        self.assert_status(self.api('GET', '/accounting/budgets/variance', token=token), 200)
        updated = self.assert_status(self.api('PATCH', f'/accounting/budgets/{budget_id}', {
            'budgetedAmount': 120000}, token=token), 200)
        self.assertEqual(updated['budget']['budgetedAmount'], 120000)
        self.assert_status(self.api('DELETE', f'/accounting/budgets/{budget_id}', token=token), 200)

    def test_advanced_accounting_401_without_auth(self):
        for path in ['/accounting/cash-flow', '/accounting/fund-flow',
                     '/accounting/ratios', '/accounting/ageing',
                     '/accounting/comparative-balance-sheet',
                     '/accounting/cost-centers', '/accounting/budgets']:
            self.assert_status(self.api('GET', path), 401)


class InventoryManagementApiTests(TallyPrimeApiTestCase):
    def test_godowns_full_crud(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/inventory/godowns', {
            'name': f'Main Warehouse {self.suffix}',
            'address': 'Kathmandu',
            'inCharge': 'Ram',
        }, token=token), 200)
        gd_id = create['godown']['godownId']
        self.assertEqual(create['godown']['name'], f'Main Warehouse {self.suffix}')
        listed = self.assert_status(self.api('GET', '/inventory/godowns', token=token), 200)
        self.assertGreaterEqual(len(listed['godowns']), 1)
        updated = self.assert_status(self.api('PATCH', f'/inventory/godowns/{gd_id}', {
            'inCharge': 'Shyam'}, token=token), 200)
        self.assertEqual(updated['godown']['inCharge'], 'Shyam')
        self.assert_status(self.api('DELETE', f'/inventory/godowns/{gd_id}', token=token), 200)

    def test_godown_duplicate_409(self):
        token = self.auth_token()
        name = f'Duplicate {self.suffix}'
        self.assert_status(self.api('POST', '/inventory/godowns', {'name': name}, token=token), 200)
        self.assert_status(self.api('POST', '/inventory/godowns', {'name': name}, token=token), 409)

    def test_stock_groups_crud(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/inventory/stock-groups', {
            'name': f'Electronics {self.suffix}',
        }, token=token), 200)
        sg_id = create['stockGroup']['stockGroupId']
        listed = self.assert_status(self.api('GET', '/inventory/stock-groups', token=token), 200)
        self.assertGreaterEqual(len(listed['stockGroups']), 1)
        self.assert_status(self.api('DELETE', f'/inventory/stock-groups/{sg_id}', token=token), 200)

    def test_batches_full_crud(self):
        token = self.auth_token()
        product_id = f'prd-batch-{self.suffix}'
        collection('records').insert_one({
            'id': product_id, 'workspaceId': self.current_ws, 'kind': 'inventory',
            'payload': {'id': product_id, 'name': 'QA Batch Product', 'stock': 100},
            'createdAt': _now(), 'updatedAt': _now(),
        })
        create = self.assert_status(self.api('POST', '/inventory/batches', {
            'productId': product_id, 'batchNo': f'BATCH-{self.suffix}',
            'quantity': 50, 'costPrice': 100,
            'manufacturingDate': '2026-01-01', 'expiryDate': '2027-01-01',
        }, token=token), 200)
        batch_id = create['batch']['batchId']
        listed = self.assert_status(self.api('GET', '/inventory/batches', token=token), 200)
        self.assertGreaterEqual(len(listed['batches']), 1)
        expiry = self.assert_status(self.api('GET', '/inventory/batches/expiring?days=365', token=token), 200)
        self.assertIn('batches', expiry)
        updated = self.assert_status(self.api('PATCH', f'/inventory/batches/{batch_id}', {
            'quantity': 75}, token=token), 200)
        self.assertEqual(updated['batch']['quantity'], 75)
        self.assert_status(self.api('DELETE', f'/inventory/batches/{batch_id}', token=token), 200)

    def test_stock_valuation(self):
        token = self.auth_token()
        collection('records').insert_one({
            'id': f'prd-val-{self.suffix}', 'workspaceId': self.current_ws, 'kind': 'inventory',
            'payload': {'id': f'prd-val-{self.suffix}', 'name': 'Val Product',
                       'stock': 100, 'costPrice': 50, 'price': 80, 'sku': 'VAL-001'},
            'createdAt': _now(), 'updatedAt': _now(),
        })
        fifo = self.assert_status(self.api('GET', '/inventory/valuation?method=fifo', token=token), 200)
        self.assertIn('totalValuation', fifo)
        lifo = self.assert_status(self.api('GET', '/inventory/valuation?method=lifo', token=token), 200)
        self.assertIn('totalValuation', lifo)

    def test_purchase_orders_crud(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/inventory/purchase-orders', {
            'orderNo': f'PO-{self.suffix}', 'supplier': 'QA Supplier',
            'totalAmount': 1000,
        }, token=token), 200)
        po_id = create['purchaseOrder']['orderId']
        listed = self.assert_status(self.api('GET', '/inventory/purchase-orders', token=token), 200)
        self.assertGreaterEqual(len(listed['purchaseOrders']), 1)
        updated = self.assert_status(self.api('PATCH', f'/inventory/purchase-orders/{po_id}', {
            'totalAmount': 1200}, token=token), 200)
        self.assertEqual(updated['purchaseOrder']['totalAmount'], 1200)
        self.assert_status(self.api('DELETE', f'/inventory/purchase-orders/{po_id}', token=token), 200)

    def test_sales_orders_crud(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/inventory/sales-orders', {
            'orderNo': f'SO-{self.suffix}', 'customer': 'QA Customer',
            'totalAmount': 1000,
        }, token=token), 200)
        so_id = create['salesOrder']['orderId']
        listed = self.assert_status(self.api('GET', '/inventory/sales-orders', token=token), 200)
        self.assertGreaterEqual(len(listed['salesOrders']), 1)
        updated = self.assert_status(self.api('PATCH', f'/inventory/sales-orders/{so_id}', {
            'totalAmount': 1500}, token=token), 200)
        self.assertEqual(updated['salesOrder']['totalAmount'], 1500)
        self.assert_status(self.api('DELETE', f'/inventory/sales-orders/{so_id}', token=token), 200)

    def test_stock_transfers_crud(self):
        token = self.auth_token()
        g1 = self.assert_status(self.api('POST', '/inventory/godowns', {
            'name': f'From {self.suffix}'}, token=token), 200)
        g2 = self.assert_status(self.api('POST', '/inventory/godowns', {
            'name': f'To {self.suffix}'}, token=token), 200)
        create = self.assert_status(self.api('POST', '/inventory/stock-transfers', {
            'fromGodownId': g1['godown']['godownId'],
            'toGodownId': g2['godown']['godownId'],
            'productName': 'QA Item', 'quantity': 10,
        }, token=token), 200)
        tr_id = create['transfer']['transferId']
        listed = self.assert_status(self.api('GET', '/inventory/stock-transfers', token=token), 200)
        self.assertGreaterEqual(len(listed['transfers']), 1)
        self.assert_status(self.api('DELETE', f'/inventory/stock-transfers/{tr_id}', token=token), 200)

    def test_reorder_analysis(self):
        token = self.auth_token()
        collection('records').insert_one({
            'id': f'prd-reorder-{self.suffix}', 'workspaceId': self.current_ws, 'kind': 'inventory',
            'payload': {'id': f'prd-reorder-{self.suffix}', 'name': 'Low Stock Item',
                       'stock': 2, 'reorderLevel': 10},
            'createdAt': _now(), 'updatedAt': _now(),
        })
        reorder = self.assert_status(self.api('GET', '/inventory/reorder', token=token), 200)
        self.assertIn('items', reorder)

    def test_inventory_401_without_auth(self):
        for path in ['/inventory/godowns', '/inventory/stock-groups',
                     '/inventory/batches', '/inventory/valuation',
                     '/inventory/purchase-orders', '/inventory/sales-orders',
                     '/inventory/stock-transfers', '/inventory/reorder']:
            self.assert_status(self.api('GET', path), 401)


class BankReconciliationApiTests(TallyPrimeApiTestCase):
    def _create_statement(self, token):
        data = {
            'bankAccountId': f'bank-{self.suffix}',
            'bankAccountName': f'QA Bank {self.suffix}',
            'statementPeriod': '2026-05',
            'openingBalance': 10000,
            'closingBalance': 15000,
            'entries': [
                {'date': '2026-05-01', 'description': 'Deposit',
                 'amount': 5000, 'type': 'Deposit', 'reference': 'DEP-001'},
                {'date': '2026-05-05', 'description': 'Withdrawal',
                 'amount': 2000, 'type': 'Withdrawal', 'reference': 'WTH-001'},
            ],
        }
        result = self.assert_status(self.api('POST', '/bank-reconciliation/statements', data, token=token), 200)
        return result['statement']['statementId'], result['statement']

    def test_statement_import_and_list(self):
        token = self.auth_token()
        stmt_id, stmt = self._create_statement(token)
        self.assertEqual(stmt['bankAccountName'], f'QA Bank {self.suffix}')
        self.assertEqual(len(stmt['entries']), 2)
        self.assertEqual(stmt['status'], 'Imported')
        listed = self.assert_status(self.api('GET', '/bank-reconciliation/statements', token=token), 200)
        self.assertGreaterEqual(len(listed['statements']), 1)

    def test_get_statement_by_id(self):
        token = self.auth_token()
        stmt_id, _ = self._create_statement(token)
        fetched = self.assert_status(self.api('GET', f'/bank-reconciliation/statements/{stmt_id}', token=token), 200)
        self.assertEqual(fetched['statement']['statementId'], stmt_id)

    def test_delete_statement(self):
        token = self.auth_token()
        stmt_id, _ = self._create_statement(token)
        self.assert_status(self.api('DELETE', f'/bank-reconciliation/statements/{stmt_id}', token=token), 200)
        self.assert_status(self.api('GET', f'/bank-reconciliation/statements/{stmt_id}', token=token), 404)

    def test_reconcile_statement(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Bank Account', 'current_assets', 15000)
        acct = collection('accounts').find_one({'workspaceId': self.current_ws, 'groupSlug': 'current_assets'})
        self.seed_journal_entry(self.current_ws, '2026-05-02', 'Bank deposit', [
            {'accountId': acct['accountId'], 'accountName': 'Bank', 'debit': 5000, 'credit': 0},
        ])
        stmt_id, _ = self._create_statement(token)
        result = self.assert_status(self.api('POST', f'/bank-reconciliation/statements/{stmt_id}/reconcile', {}, token=token), 200)
        self.assertIn('matchedCount', result)
        self.assertIn('difference', result)

    def test_manual_match(self):
        token = self.auth_token()
        self.seed_account(self.current_ws, 'Bank', 'current_assets', 5000)
        acct = collection('accounts').find_one({'workspaceId': self.current_ws, 'groupSlug': 'current_assets'})
        je = self.seed_journal_entry(self.current_ws, '2026-05-02', 'Test entry', [
            {'accountId': acct['accountId'], 'accountName': 'Bank', 'debit': 1000, 'credit': 0},
        ])
        stmt_id, _ = self._create_statement(token)
        result = self.assert_status(self.api('POST', f'/bank-reconciliation/statements/{stmt_id}/match', {
            'statementEntryIdx': 0, 'journalId': je['journalId'],
        }, token=token), 200)
        self.assertTrue(result['ok'])

    def test_manual_match_bad_index_400(self):
        token = self.auth_token()
        stmt_id, _ = self._create_statement(token)
        self.assert_status(self.api('POST', f'/bank-reconciliation/statements/{stmt_id}/match', {
            'statementEntryIdx': 999, 'journalId': 'nope',
        }, token=token), 400)

    def test_reconciliation_summary(self):
        token = self.auth_token()
        self._create_statement(token)
        summary = self.assert_status(self.api('GET', '/bank-reconciliation/summary', token=token), 200)
        self.assertIn('totalStatements', summary)
        self.assertGreaterEqual(summary['totalStatements'], 1)

    def test_empty_entries_400(self):
        token = self.auth_token()
        self.assert_status(self.api('POST', '/bank-reconciliation/statements', {
            'bankAccountId': 'test', 'entries': [],
        }, token=token), 400)

    def test_bank_recon_401_without_auth(self):
        for path in ['/bank-reconciliation/statements', '/bank-reconciliation/summary']:
            self.assert_status(self.api('GET', path), 401)


class TaxComplianceApiTests(TallyPrimeApiTestCase):
    def _seed_vat_data(self, ws):
        acct_id = f'acct-vat-sales-{self.suffix}'
        collection('accounts').insert_one({
            'workspaceId': ws, 'accountId': acct_id,
            'name': 'Sales Revenue', 'groupSlug': 'direct_income',
            'nature': 'Liability', 'active': True,
            'createdAt': _now(), 'updatedAt': _now(),
        })
        vat_acct = f'acct-vat-output-{self.suffix}'
        collection('accounts').insert_one({
            'workspaceId': ws, 'accountId': vat_acct,
            'name': 'Output VAT', 'groupSlug': 'current_liabilities',
            'nature': 'Liability', 'active': True,
            'createdAt': _now(), 'updatedAt': _now(),
        })
        self.seed_journal_entry(ws, '2026-05-15', 'Taxable sale', [
            {'accountId': acct_id, 'accountName': 'Sales', 'credit': 11300},
            {'accountId': vat_acct, 'accountName': 'Output VAT', 'credit': 1300},
        ], vtype='sales')

    def test_vat_summary(self):
        token = self.auth_token()
        self._seed_vat_data(self.current_ws)
        summary = self.assert_status(self.api('GET', '/tax/vat-summary', token=token), 200)
        self.assertIn('outputVAT', summary)
        self.assertIn('inputVAT', summary)
        self.assertIn('netVATPayable', summary)

    def test_vat_summary_date_filter(self):
        token = self.auth_token()
        self._seed_vat_data(self.current_ws)
        self.assert_status(self.api('GET', '/tax/vat-summary?fromDate=2026-05-01&toDate=2026-05-31', token=token), 200)

    def test_vat_filing_report(self):
        token = self.auth_token()
        self._seed_vat_data(self.current_ws)
        report = self.assert_status(self.api(
            'GET', '/tax/vat-filing-report?period=2026-05&fromDate=2026-05-01&toDate=2026-05-31', token=token), 200)
        self.assertIn('summary', report)
        self.assertIn('sales', report)
        self.assertIn('purchases', report)
        self.assertTrue(report['filingReady'])

    def test_tds_full_crud(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/tax/tds', {
            'partyName': f'Vendor {self.suffix}',
            'section': '194A', 'nature': 'Interest',
            'invoiceAmount': 100000, 'tdsRate': 10,
            'date': '2026-05-01', 'status': 'Pending',
        }, token=token), 200)
        tds_id = create['tdsEntry']['tdsId']
        self.assertEqual(create['tdsEntry']['tdsAmount'], 10000)
        self.assertEqual(create['tdsEntry']['netAmount'], 90000)
        listed = self.assert_status(self.api('GET', '/tax/tds', token=token), 200)
        self.assertGreaterEqual(len(listed['tdsEntries']), 1)
        filtered = self.assert_status(self.api('GET', '/tax/tds?status=Pending', token=token), 200)
        self.assertGreaterEqual(len(filtered['tdsEntries']), 1)
        empty = self.assert_status(self.api('GET', '/tax/tds?status=Filed', token=token), 200)
        self.assertEqual(len(empty['tdsEntries']), 0)
        updated = self.assert_status(self.api('PATCH', f'/tax/tds/{tds_id}', {
            'status': 'Filed', 'filedDate': '2026-06-01',
        }, token=token), 200)
        self.assertEqual(updated['tdsEntry']['status'], 'Filed')
        recalc = self.assert_status(self.api('PATCH', f'/tax/tds/{tds_id}', {
            'invoiceAmount': 200000,
        }, token=token), 200)
        self.assertEqual(recalc['tdsEntry']['tdsAmount'], 20000)
        self.assert_status(self.api('DELETE', f'/tax/tds/{tds_id}', token=token), 200)

    def test_tds_summary(self):
        token = self.auth_token()
        self.assert_status(self.api('POST', '/tax/tds', {
            'partyName': f'Vendor {self.suffix}',
            'invoiceAmount': 50000, 'tdsRate': 10,
        }, token=token), 200)
        summary = self.assert_status(self.api('GET', '/tax/tds-summary', token=token), 200)
        self.assertIn('totalTDSDeducted', summary)
        self.assertGreaterEqual(summary['totalEntries'], 1)

    def test_tax_liability(self):
        token = self.auth_token()
        self._seed_vat_data(self.current_ws)
        liability = self.assert_status(self.api('GET', '/tax/liability', token=token), 200)
        self.assertIn('vatPayable', liability)
        self.assertIn('tdsPayable', liability)
        self.assertIn('totalPayable', liability)
        self.assertIn('complianceStatus', liability)

    def test_tax_401_without_auth(self):
        for path in ['/tax/vat-summary', '/tax/vat-filing-report',
                     '/tax/tds', '/tax/tds-summary', '/tax/liability']:
            self.assert_status(self.api('GET', path), 401)

    def test_tds_create_zero_invoice(self):
        token = self.auth_token()
        create = self.assert_status(self.api('POST', '/tax/tds', {
            'partyName': f'Zero {self.suffix}',
            'invoiceAmount': 0, 'tdsRate': 10,
        }, token=token), 200)
        self.assertEqual(create['tdsEntry']['tdsAmount'], 0)

    def test_tds_update_nonexistent_returns_404(self):
        token = self.auth_token()
        self.assert_status(self.api('PATCH', '/tax/tds/nonexistent-id', {
            'status': 'Filed',
        }, token=token), 404)


class AccountingServiceApiTests(TallyPrimeApiTestCase):
    """Extended tests for core accounting service (journal entries, reports, vouchers, equation)."""

    def _seed_system_accounts(self, ws):
        from apps.rhinokhata.services.accounting_service import seed_accounts
        return seed_accounts(ws)

    def _find_acct(self, ws, code):
        return collection('accounts').find_one({'workspaceId': ws, 'code': code})

    # ─── Journal Entry CRUD ─────────────────────────────────────────────

    def test_create_journal_entry_basic(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.assertIsNotNone(cash, 'Cash account not seeded')
        self.assertIsNotNone(revenue, 'Revenue account not seeded')
        result = self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-01',
            'memo': 'Credit sale test',
            'source': 'Sale',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 1000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 1000},
            ],
        }, token=token), 200)
        self.assertIn('journalEntry', result)
        self.assertEqual(result['journalEntry']['totalDebit'], 1000)
        self.assertEqual(result['journalEntry']['totalCredit'], 1000)

    def test_create_journal_entry_unbalanced_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'lines': [
                {'accountId': cash['accountId'], 'debit': 1000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 500},
            ],
        }, token=token), 400)

    def test_create_journal_entry_missing_lines_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'memo': 'No lines', 'lines': [],
        }, token=token), 400)

    def test_create_journal_entry_both_dr_cr_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'lines': [{'accountId': cash['accountId'], 'debit': 100, 'credit': 100}],
        }, token=token), 400)

    def test_create_journal_entry_inactive_account_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        collection('accounts').update_one(
            {'accountId': cash['accountId']},
            {'$set': {'active': False}},
        )
        self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'lines': [{'accountId': cash['accountId'], 'debit': 100, 'credit': 0}],
        }, token=token), 400)

    def test_create_journal_entry_negative_amount_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'lines': [
                {'accountId': cash['accountId'], 'debit': -100, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 100},
            ],
        }, token=token), 400)

    def test_list_journal_entries_paginated(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        for i in range(5):
            self.api('POST', '/accounting/journal-entries', {
                'date': f'2026-06-{i+1:02d}',
                'memo': f'Entry {i}',
                'lines': [
                    {'accountId': cash['accountId'], 'debit': 100, 'credit': 0},
                    {'accountId': revenue['accountId'], 'debit': 0, 'credit': 100},
                ],
            }, token=token)
        page1 = self.assert_status(self.api('GET', '/accounting/journal-entries?page=1&pageSize=2', token=token), 200)
        self.assertEqual(len(page1['entries']), 2)
        self.assertEqual(page1['pagination']['total'], 5)
        self.assertEqual(page1['pagination']['totalPages'], 3)

    def test_list_journal_entries_date_filter(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-01', 'memo': 'June',
            'lines': [{'accountId': cash['accountId'], 'debit': 100, 'credit': 0},
                       {'accountId': revenue['accountId'], 'debit': 0, 'credit': 100}],
        }, token=token)
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-07-01', 'memo': 'July',
            'lines': [{'accountId': cash['accountId'], 'debit': 200, 'credit': 0},
                       {'accountId': revenue['accountId'], 'debit': 0, 'credit': 200}],
        }, token=token)
        result = self.assert_status(self.api('GET', '/accounting/journal-entries?fromDate=2026-07-01&toDate=2026-07-31', token=token), 200)
        self.assertEqual(len(result['entries']), 1)
        self.assertEqual(result['entries'][0]['memo'], 'July')

    def test_get_journal_entry_by_id(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        created = self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'memo': 'Get me',
            'lines': [{'accountId': cash['accountId'], 'debit': 500, 'credit': 0},
                       {'accountId': revenue['accountId'], 'debit': 0, 'credit': 500}],
        }, token=token), 200)
        jid = created['journalEntry']['journalId']
        fetched = self.assert_status(self.api('GET', f'/accounting/journal-entries/{jid}', token=token), 200)
        self.assertEqual(fetched['journalEntry']['journalId'], jid)

    def test_get_journal_entry_404(self):
        token = self.auth_token()
        self.assert_status(self.api('GET', '/accounting/journal-entries/nonexistent', token=token), 404)

    def test_delete_journal_entry(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        created = self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'memo': 'Delete me',
            'lines': [{'accountId': cash['accountId'], 'debit': 300, 'credit': 0},
                       {'accountId': revenue['accountId'], 'debit': 0, 'credit': 300}],
        }, token=token), 200)
        jid = created['journalEntry']['journalId']
        self.assert_status(self.api('DELETE', f'/accounting/journal-entries/{jid}', token=token), 200)
        self.assert_status(self.api('GET', f'/accounting/journal-entries/{jid}', token=token), 404)

    def test_delete_journal_entry_locked_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        created = self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'memo': 'Locked entry',
            'lines': [{'accountId': cash['accountId'], 'debit': 100, 'credit': 0},
                       {'accountId': revenue['accountId'], 'debit': 0, 'credit': 100}],
        }, token=token), 200)
        jid = created['journalEntry']['journalId']
        collection('journal_entries').update_one({'journalId': jid}, {'$set': {'locked': True}})
        self.assert_status(self.api('DELETE', f'/accounting/journal-entries/{jid}', token=token), 400)

    def test_journal_entry_updates_account_balances(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.assert_status(self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-15', 'memo': 'Sale to test balance',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 2000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 2000},
            ],
        }, token=token), 200)
        updated_cash = collection('accounts').find_one({'accountId': cash['accountId']})
        self.assertEqual(updated_cash['currentBalance'], 2000)
        updated_rev = collection('accounts').find_one({'accountId': revenue['accountId']})
        self.assertEqual(updated_rev['currentBalance'], 2000)

    # ─── Trial Balance ──────────────────────────────────────────────────

    def test_trial_balance_returns_balanced(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.api('POST', '/accounting/journal-entries', {
            'lines': [{'accountId': cash['accountId'], 'debit': 5000, 'credit': 0},
                       {'accountId': revenue['accountId'], 'debit': 0, 'credit': 5000}],
        }, token=token)
        tb = self.assert_status(self.api('GET', '/accounting/trial-balance', token=token), 200)
        self.assertIn('rows', tb)
        self.assertIn('totalDebit', tb)
        self.assertIn('totalCredit', tb)
        self.assertAlmostEqual(tb['totalDebit'], tb['totalCredit'], places=2)

    def test_trial_balance_includes_normal_balance(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        tb = self.assert_status(self.api('GET', '/accounting/trial-balance', token=token), 200)
        if tb['rows']:
            self.assertIn('normalBalance', tb['rows'][0])

    # ─── Profit & Loss ──────────────────────────────────────────────────

    def test_profit_loss_returns_structure(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        salary = self._find_acct(self.current_ws, '6000')
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 10000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 10000},
            ],
        }, token=token)
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-15',
            'lines': [
                {'accountId': salary['accountId'], 'debit': 3000, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 3000},
            ],
        }, token=token)
        pl = self.assert_status(self.api('GET', '/accounting/profit-loss', token=token), 200)
        self.assertIn('income', pl)
        self.assertIn('expense', pl)
        self.assertIn('netProfit', pl)
        self.assertAlmostEqual(pl['netProfit'], 7000, places=2)

    def test_profit_loss_with_date_range(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        pl = self.assert_status(self.api('GET', '/accounting/profit-loss?fromDate=2026-01-01&toDate=2026-12-31', token=token), 200)
        self.assertEqual(pl['fromDate'], '2026-01-01')
        self.assertEqual(pl['toDate'], '2026-12-31')

    # ─── Balance Sheet ──────────────────────────────────────────────────

    def test_balance_sheet_returns_balanced(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 50000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 50000},
            ],
        }, token=token)
        bs = self.assert_status(self.api('GET', '/accounting/balance-sheet', token=token), 200)
        self.assertIn('assets', bs)
        self.assertIn('liabilities', bs)
        self.assertIn('equity', bs)
        self.assertIn('isBalanced', bs)
        self.assertTrue(bs['isBalanced'])
        self.assertAlmostEqual(bs['totalAssets'], bs['totalLiabilitiesEquity'], places=2)

    def test_balance_sheet_contra_assets_included(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        fa = self._find_acct(self.current_ws, '1400')
        depr = self._find_acct(self.current_ws, '1500')
        if fa and depr:
            cash = self._find_acct(self.current_ws, '1000')
            self.api('POST', '/accounting/journal-entries', {
                'date': '2026-06-01',
                'lines': [
                    {'accountId': fa['accountId'], 'debit': 100000, 'credit': 0},
                    {'accountId': cash['accountId'], 'debit': 0, 'credit': 100000},
                ],
            }, token=token)
            self.api('POST', '/accounting/journal-entries', {
                'date': '2026-06-30',
                'lines': [
                    {'accountId': self._find_acct(self.current_ws, '6700')['accountId'], 'debit': 5000, 'credit': 0},
                    {'accountId': depr['accountId'], 'debit': 0, 'credit': 5000},
                ],
            }, token=token)
            bs = self.assert_status(self.api('GET', '/accounting/balance-sheet', token=token), 200)
            self.assertIsNotNone(bs.get('contraAssets'))
            self.assertGreater(bs['contraAssets']['total'], 0)
            self.assertIsNotNone(bs.get('netAssets'))

    # ─── Accounting Equation Validation ─────────────────────────────────

    def test_validate_equation_returns_valid(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        result = self.assert_status(self.api('GET', '/accounting/validate', token=token), 200)
        self.assertIn('valid', result)
        self.assertIn('equation', result)
        self.assertIn('unbalancedCount', result)
        self.assertIn('asAt', result)

    def test_validate_equation_detects_unbalanced_entry(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        # Directly insert an unbalanced journal entry
        collection('journal_entries').insert_one({
            'workspaceId': self.current_ws,
            'journalId': f'bad-{self.suffix}',
            'date': '2026-06-01', 'memo': 'Bad entry',
            'lines': [{'accountId': cash['accountId'], 'accountName': 'Cash', 'debit': 100, 'credit': 0}],
            'totalDebit': 100, 'totalCredit': 0,
            'createdAt': _now(), 'updatedAt': _now(),
        })
        result = self.assert_status(self.api('GET', '/accounting/validate', token=token), 200)
        self.assertFalse(result['valid'])
        self.assertGreater(result['unbalancedCount'], 0)

    # ─── Period-End Closing ─────────────────────────────────────────────

    def test_close_period_creates_closing_entry(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        salary = self._find_acct(self.current_ws, '6000')
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 50000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 50000},
            ],
        }, token=token)
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-30',
            'lines': [
                {'accountId': salary['accountId'], 'debit': 20000, 'credit': 0},
                {'accountId': cash['accountId'], 'debit': 0, 'credit': 20000},
            ],
        }, token=token)
        result = self.assert_status(self.api('POST', '/accounting/close-period', {
            'periodEndDate': '2026-06-30',
        }, token=token), 200)
        self.assertIn('journalEntry', result)
        # Verify closing entry exists
        jrn = collection('journal_entries')
        closing = jrn.find_one({'workspaceId': self.current_ws, 'source': 'Closing'})
        self.assertIsNotNone(closing)

    def test_close_period_twice_409(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 5000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 5000},
            ],
        }, token=token)
        self.assert_status(self.api('POST', '/accounting/close-period', {
            'periodEndDate': '2026-06-30',
        }, token=token), 200)
        self.assert_status(self.api('POST', '/accounting/close-period', {
            'periodEndDate': '2026-06-30',
        }, token=token), 409)

    def test_close_period_no_profit_no_error(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        # With no entries, P&L is zero - should error because no accounts to close
        self.assert_status(self.api('POST', '/accounting/close-period', {
            'periodEndDate': '2026-06-30',
        }, token=token), 400)

    # ─── Chart of Accounts CRUD ─────────────────────────────────────────

    def test_seed_accounts_creates_all(self):
        token = self.auth_token()
        result = self.assert_status(self.api('POST', '/accounting/seed', token=token), 200)
        self.assertGreater(len(result['accounts']), 0)
        count = collection('accounts').count_documents({'workspaceId': self.current_ws})
        self.assertGreater(count, 0)

    def test_seed_accounts_idempotent(self):
        token = self.auth_token()
        self.assert_status(self.api('POST', '/accounting/seed', token=token), 200)
        first_count = collection('accounts').count_documents({'workspaceId': self.current_ws})
        self.assert_status(self.api('POST', '/accounting/seed', token=token), 200)
        second_count = collection('accounts').count_documents({'workspaceId': self.current_ws})
        self.assertEqual(first_count, second_count)

    def test_list_accounts_returns_all(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        result = self.assert_status(self.api('GET', '/accounting/accounts', token=token), 200)
        self.assertIn('accounts', result)
        self.assertGreater(len(result['accounts']), 0)

    def test_list_account_groups(self):
        token = self.auth_token()
        result = self.assert_status(self.api('GET', '/accounting/accounts/groups', token=token), 200)
        self.assertIn('groups', result)
        slugs = [g['slug'] for g in result['groups']]
        self.assertIn('contra_asset', slugs)

    def test_create_custom_account(self):
        token = self.auth_token()
        result = self.assert_status(self.api('POST', '/accounting/accounts', {
            'name': f'Test Account {self.suffix}',
            'groupSlug': 'current_assets',
            'openingBalance': 5000,
        }, token=token), 200)
        self.assertEqual(result['account']['name'], f'Test Account {self.suffix}')
        self.assertEqual(result['account']['normalBalance'], 'D')

    def test_create_account_duplicate_name_409(self):
        token = self.auth_token()
        name = f'Dup {self.suffix}'
        self.assert_status(self.api('POST', '/accounting/accounts', {
            'name': name, 'groupSlug': 'current_assets',
        }, token=token), 200)
        self.assert_status(self.api('POST', '/accounting/accounts', {
            'name': name, 'groupSlug': 'current_assets',
        }, token=token), 409)

    def test_create_account_invalid_group_400(self):
        token = self.auth_token()
        self.assert_status(self.api('POST', '/accounting/accounts', {
            'name': 'Bad Group', 'groupSlug': 'nonexistent_group',
        }, token=token), 400)

    def test_create_account_empty_name_400(self):
        token = self.auth_token()
        self.assert_status(self.api('POST', '/accounting/accounts', {
            'name': '', 'groupSlug': 'current_assets',
        }, token=token), 400)

    def test_update_account_group(self):
        token = self.auth_token()
        created = self.assert_status(self.api('POST', '/accounting/accounts', {
            'name': f'Moveable {self.suffix}', 'groupSlug': 'current_assets',
        }, token=token), 200)
        aid = created['account']['accountId']
        updated = self.assert_status(self.api('PATCH', f'/accounting/accounts/{aid}', {
            'groupSlug': 'fixed_assets',
        }, token=token), 200)
        self.assertEqual(updated['account']['groupSlug'], 'fixed_assets')
        self.assertEqual(updated['account']['normalBalance'], 'D')

    def test_delete_system_account_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        self.assert_status(self.api('DELETE', f'/accounting/accounts/{cash["accountId"]}', token=token), 400)

    def test_delete_custom_account(self):
        token = self.auth_token()
        created = self.assert_status(self.api('POST', '/accounting/accounts', {
            'name': f'DeleteMe {self.suffix}', 'groupSlug': 'current_assets',
        }, token=token), 200)
        aid = created['account']['accountId']
        self.assert_status(self.api('DELETE', f'/accounting/accounts/{aid}', token=token), 200)

    def test_account_ledger_returns_transactions(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        self.api('POST', '/accounting/journal-entries', {
            'date': '2026-06-01',
            'lines': [
                {'accountId': cash['accountId'], 'debit': 1000, 'credit': 0},
                {'accountId': revenue['accountId'], 'debit': 0, 'credit': 1000},
            ],
        }, token=token)
        ledger = self.assert_status(self.api('GET', f'/accounting/accounts/{cash["accountId"]}/ledger', token=token), 200)
        self.assertIn('transactions', ledger)
        self.assertIn('account', ledger)
        self.assertGreaterEqual(len(ledger['transactions']), 1)
        self.assertIn('normalBalance', ledger['account'])

    def test_account_ledger_404(self):
        token = self.auth_token()
        self.assert_status(self.api('GET', '/accounting/accounts/nonexistent/ledger', token=token), 404)

    # ─── Voucher Types ──────────────────────────────────────────────────

    def test_list_voucher_types_returns_all_11(self):
        token = self.auth_token()
        result = self.assert_status(self.api('GET', '/accounting/voucher-types', token=token), 200)
        self.assertIn('types', result)
        slugs = [t['slug'] for t in result['types']]
        for vtype in ['payment', 'receipt', 'contra', 'credit_note', 'debit_note',
                       'sales', 'purchase', 'journal', 'deferred_revenue',
                       'dividend', 'inventory_writeoff']:
            with self.subTest(vtype=vtype):
                self.assertIn(vtype, slugs)

    def test_create_payment_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        salary = self._find_acct(self.current_ws, '6000')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'payment', 'amount': 5000,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
            'date': '2026-06-01', 'memo': 'Salary payment',
        }, token=token), 200)
        self.assertIn('voucher', result)

    def test_create_payment_voucher_zero_amount_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        salary = self._find_acct(self.current_ws, '6000')
        self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'payment', 'amount': 0,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        }, token=token), 400)

    def test_create_receipt_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        revenue = self._find_acct(self.current_ws, '4000')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'receipt', 'amount': 3000,
            'fromAccountId': revenue['accountId'],
            'toAccountId': cash['accountId'],
            'date': '2026-06-01',
        }, token=token), 200)
        self.assertIn('voucher', result)

    def test_create_contra_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        bank = self._find_acct(self.current_ws, '1010')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'contra', 'amount': 10000,
            'fromAccountId': cash['accountId'],
            'toAccountId': bank['accountId'],
        }, token=token), 200)
        self.assertIn('voucher', result)

    def test_create_contra_same_account_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'contra', 'amount': 100,
            'fromAccountId': cash['accountId'],
            'toAccountId': cash['accountId'],
        }, token=token), 400)

    def test_create_sales_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        ar = self._find_acct(self.current_ws, '1100')
        revenue = self._find_acct(self.current_ws, '4000')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'sales', 'amount': 11300,
            'debitAccountId': ar['accountId'],
            'salesAccountId': revenue['accountId'],
            'taxAmount': 1300,
            'vatAccountId': self._find_acct(self.current_ws, '2200')['accountId'],
        }, token=token), 200)
        self.assertIn('voucher', result)

    def test_create_purchase_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        ap = self._find_acct(self.current_ws, '2000')
        purchases = self._find_acct(self.current_ws, '5000')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'purchase', 'amount': 5650,
            'creditAccountId': ap['accountId'],
            'purchaseAccountId': purchases['accountId'],
            'taxAmount': 650,
            'vatAccountId': self._find_acct(self.current_ws, '2200')['accountId'],
        }, token=token), 200)
        self.assertIn('voucher', result)

    def test_create_deferred_revenue_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        unearned = self._find_acct(self.current_ws, '2100')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'deferred_revenue', 'amount': 5000,
            'fromAccountId': cash['accountId'],
            'toAccountId': unearned['accountId'],
            'date': '2026-06-01', 'memo': 'Advance payment',
        }, token=token), 200)
        self.assertIn('voucher', result)

    def test_create_dividend_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        retained = self._find_acct(self.current_ws, '3200')
        cash = self._find_acct(self.current_ws, '1000')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'dividend', 'amount': 5000,
            'debitAccountId': retained['accountId'],
            'creditAccountId': cash['accountId'],
            'date': '2026-06-01', 'memo': 'Dividend paid',
        }, token=token), 200)
        self.assertIn('voucher', result)
        # Verify retained earnings decreased
        updated = collection('accounts').find_one({'accountId': retained['accountId']})
        self.assertEqual(updated['currentBalance'], -5000)

    def test_create_inventory_writeoff_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        inv_loss = self._find_acct(self.current_ws, '5500')
        inventory = self._find_acct(self.current_ws, '1200')
        result = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'inventory_writeoff', 'amount': 800,
            'debitAccountId': inv_loss['accountId'],
            'creditAccountId': inventory['accountId'],
            'date': '2026-06-01', 'memo': 'Theft loss',
        }, token=token), 200)
        self.assertIn('voucher', result)

    def test_create_voucher_invalid_type_400(self):
        token = self.auth_token()
        self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'nonexistent_type', 'amount': 100,
        }, token=token), 400)

    def test_list_vouchers_paginated(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        salary = self._find_acct(self.current_ws, '6000')
        for i in range(3):
            self.api('POST', '/accounting/vouchers', {
                'voucherType': 'payment', 'amount': 1000 * (i + 1),
                'fromAccountId': cash['accountId'],
                'toAccountId': salary['accountId'],
                'date': f'2026-06-{i+1:02d}',
            }, token=token)
        result = self.assert_status(self.api('GET', '/accounting/vouchers?page=1&pageSize=2', token=token), 200)
        self.assertEqual(len(result['entries']), 2)
        self.assertEqual(result['pagination']['total'], 3)

    def test_list_vouchers_filter_by_type(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        salary = self._find_acct(self.current_ws, '6000')
        self.api('POST', '/accounting/vouchers', {
            'voucherType': 'payment', 'amount': 100,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        }, token=token)
        revenue = self._find_acct(self.current_ws, '4000')
        self.api('POST', '/accounting/vouchers', {
            'voucherType': 'receipt', 'amount': 200,
            'fromAccountId': revenue['accountId'],
            'toAccountId': cash['accountId'],
        }, token=token)
        result = self.assert_status(self.api('GET', '/accounting/vouchers?voucherType=receipt', token=token), 200)
        for e in result['entries']:
            self.assertEqual(e['voucherType'], 'receipt')

    def test_delete_voucher(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        salary = self._find_acct(self.current_ws, '6000')
        created = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'payment', 'amount': 1000,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        }, token=token), 200)
        vid = created['voucher']['journalId']
        self.assert_status(self.api('DELETE', f'/accounting/vouchers/{vid}', token=token), 200)
        self.assert_status(self.api('GET', f'/accounting/vouchers/{vid}', token=token), 404)

    def test_delete_voucher_locked_400(self):
        token = self.auth_token()
        self._seed_system_accounts(self.current_ws)
        cash = self._find_acct(self.current_ws, '1000')
        salary = self._find_acct(self.current_ws, '6000')
        created = self.assert_status(self.api('POST', '/accounting/vouchers', {
            'voucherType': 'payment', 'amount': 100,
            'fromAccountId': cash['accountId'],
            'toAccountId': salary['accountId'],
        }, token=token), 200)
        vid = created['voucher']['journalId']
        collection('journal_entries').update_one({'journalId': vid}, {'$set': {'locked': True}})
        self.assert_status(self.api('DELETE', f'/accounting/vouchers/{vid}', token=token), 400)

    def test_accounting_401_without_auth(self):
        for path in ['/accounting/seed', '/accounting/accounts', '/accounting/journal-entries',
                       '/accounting/trial-balance', '/accounting/profit-loss',
                       '/accounting/balance-sheet', '/accounting/validate',
                       '/accounting/voucher-types', '/accounting/vouchers']:
            self.assert_status(self.api('GET', path), 401)
        for path in ['/accounting/close-period']:
            self.assert_status(self.api('POST', path), 401)
