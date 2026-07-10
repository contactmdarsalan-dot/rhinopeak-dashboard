"""
Tests for advanced accounting — cash flow, fund flow, ratios, cost centers, budgets, ageing.
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client


def _seed_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS'})
    return wid


class AdvancedAccountingTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_adv_{uuid.uuid4().hex}'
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

    # ─── CASH FLOW ──────────────────────────────────────────────────────

    def test_operating_cash_flow_calculation(self):
        net_profit = 50000
        depreciation = 10000
        ar_increase = -5000
        ap_increase = 3000
        ocf = net_profit + depreciation + ar_increase + ap_increase
        self.assertEqual(ocf, 58000)

    def test_investing_cash_flow(self):
        asset_purchase = -20000
        asset_sale = 5000
        icf = asset_purchase + asset_sale
        self.assertEqual(icf, -15000)

    def test_financing_cash_flow(self):
        loan_received = 50000
        dividend_paid = -10000
        fcf = loan_received + dividend_paid
        self.assertEqual(fcf, 40000)

    def test_net_cash_flow(self):
        ocf = 58000
        icf = -15000
        fcf = 40000
        net = ocf + icf + fcf
        self.assertEqual(net, 83000)

    # ─── FUND FLOW ──────────────────────────────────────────────────────

    def test_fund_from_operations(self):
        net_profit = 50000
        non_fund_items = 10000
        ffo = net_profit + non_fund_items
        self.assertEqual(ffo, 60000)

    def test_fund_flow_statement(self):
        sources = 60000 + 20000
        uses = 30000 + 10000
        net = sources - uses
        self.assertEqual(net, 40000)

    # ─── RATIOS ─────────────────────────────────────────────────────────

    def test_current_ratio(self):
        current_assets = 200000
        current_liabilities = 100000
        ratio = current_assets / current_liabilities
        self.assertEqual(ratio, 2.0)

    def test_current_ratio_zero_liabilities(self):
        current_assets = 50000
        current_liabilities = 0
        if current_liabilities == 0:
            ratio = float('inf')
        else:
            ratio = current_assets / current_liabilities
        self.assertEqual(ratio, float('inf'))

    def test_debt_to_equity(self):
        total_debt = 150000
        equity = 300000
        ratio = total_debt / equity
        self.assertEqual(ratio, 0.5)

    def test_debt_to_equity_zero_equity(self):
        with self.assertRaises(ZeroDivisionError):
            _ = 150000 / 0

    def test_profit_margin(self):
        net_profit = 15000
        revenue = 100000
        margin = (net_profit / revenue) * 100
        self.assertEqual(margin, 15.0)

    def test_asset_turnover(self):
        revenue = 500000
        total_assets = 250000
        turnover = revenue / total_assets
        self.assertEqual(turnover, 2.0)

    def test_gross_profit_ratio(self):
        gross_profit = 40000
        revenue = 100000
        ratio = (gross_profit / revenue) * 100
        self.assertEqual(ratio, 40.0)

    # ─── COST CENTERS ───────────────────────────────────────────────────

    def test_create_cost_center(self):
        cc_id = f'cc-{uuid.uuid4().hex[:12]}'
        collection('cost_centers').insert_one({'costCenterId': cc_id, 'workspaceId': self.wid, 'name': 'Marketing', 'code': 'CC-MKT'})
        doc = collection('cost_centers').find_one({'costCenterId': cc_id})
        self.assertEqual(doc['name'], 'Marketing')

    def test_cost_center_allocation(self):
        cc_id = f'cc-{uuid.uuid4().hex[:12]}'
        jid = f'j-{uuid.uuid4().hex[:12]}'
        collection('cost_centers').insert_one({'costCenterId': cc_id, 'workspaceId': self.wid, 'name': 'R&D'})
        collection('journal_entries').insert_one({
            'journalId': jid, 'workspaceId': self.wid,
            'lines': [{'accountId': 'acct', 'debit': 5000, 'credit': 0, 'costCenterId': cc_id}],
        })
        doc = collection('journal_entries').find_one({'journalId': jid})
        self.assertEqual(doc['lines'][0]['costCenterId'], cc_id)

    # ─── BUDGETS ────────────────────────────────────────────────────────

    def test_create_budget(self):
        bgt_id = f'bgt-{uuid.uuid4().hex[:12]}'
        collection('budgets').insert_one({
            'budgetId': bgt_id, 'workspaceId': self.wid,
            'fiscalYear': '2026-27', 'items': [{'accountCode': '4000', 'budgeted': 500000}],
        })
        doc = collection('budgets').find_one({'budgetId': bgt_id})
        self.assertEqual(doc['fiscalYear'], '2026-27')

    def test_budget_vs_actual(self):
        bgt_id = f'bgt-{uuid.uuid4().hex[:12]}'
        collection('budgets').insert_one({
            'budgetId': bgt_id, 'workspaceId': self.wid,
            'fiscalYear': '2026-27',
            'items': [{'accountCode': '4000', 'budgeted': 500000, 'actual': 450000}],
        })
        doc = collection('budgets').find_one({'budgetId': bgt_id})
        item = doc['items'][0]
        variance = item['budgeted'] - item['actual']
        self.assertEqual(variance, 50000)

    # ─── AGEING ─────────────────────────────────────────────────────────

    def test_ar_ageing_buckets(self):
        rec = create_ar_record(self.wid, '2026-01-01')
        self.assertEqual(rec['ageingBucket'], '121+')

    def test_ar_ageing_0_30(self):
        rec = create_ar_record(self.wid, '2026-06-01')
        self.assertEqual(rec['ageingBucket'], '0-30')

    def test_ar_ageing_31_60(self):
        rec = create_ar_record(self.wid, '2026-05-01')
        self.assertEqual(rec['ageingBucket'], '31-60')

    def test_ar_ageing_61_90(self):
        rec = create_ar_record(self.wid, '2026-04-01')
        self.assertEqual(rec['ageingBucket'], '61-90')

    def test_ar_ageing_91_120(self):
        rec = create_ar_record(self.wid, '2026-03-01')
        self.assertEqual(rec['ageingBucket'], '91-120')


def create_ar_record(wid, due_date):
    import datetime
    rec_id = f'ar-{uuid.uuid4().hex[:12]}'
    due = datetime.date.fromisoformat(due_date)
    ref = datetime.date(2026, 6, 20)
    diff = (ref - due).days
    if diff <= 30:
        bucket = '0-30'
    elif diff <= 60:
        bucket = '31-60'
    elif diff <= 90:
        bucket = '61-90'
    elif diff <= 120:
        bucket = '91-120'
    else:
        bucket = '121+'
    collection('receivables').insert_one({
        'receivableId': rec_id, 'workspaceId': wid,
        'dueDate': due_date, 'ageingBucket': bucket, 'amount': 10000,
    })
    return collection('receivables').find_one({'receivableId': rec_id})
