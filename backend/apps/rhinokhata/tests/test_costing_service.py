"""
Tests for costing_service.py — Marginal, Absorption, Variance, Break-even, Scrap/By-product
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.costing_service import (
    calculate_marginal_cost,
    calculate_absorption_cost,
    calculate_variance_analysis,
    list_variance_analyses,
    calculate_break_even,
    calculate_scrap_cost,
    list_scrap_analyses,
    allocate_byproduct_cost,
)


def _seed_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS'})
    return wid


def _seed_cost_card(ws, pid, overrides=None):
    card = {
        'id': f'cc-{uuid.uuid4().hex[:8]}',
        'workspaceId': ws,
        'kind': 'standard_cost_cards',
        'payload': {
            'productId': pid,
            'productName': 'Test Product',
            'version': 'V1',
            'sellingPrice': 500,
            'totalStandardCost': 350,
            'directMaterials': [{'name': 'Raw A', 'amount': 100}],
            'directLabor': [{'name': 'Assembly', 'amount': 80}],
            'variableOverhead': [{'name': 'Utilities', 'amount': 40}],
            'fixedOverhead': [{'name': 'Rent', 'amount': 130}],
        },
        'createdAt': '2026-01-01T00:00:00Z',
        'updatedAt': '2026-01-01T00:00:00Z',
        'deletedAt': None,
    }
    if overrides:
        card['payload'].update(overrides)
    collection('records').insert_one(card)
    return card


def _seed_batch_record(ws, pid, overrides=None):
    br = {
        'id': f'br-{uuid.uuid4().hex[:8]}',
        'workspaceId': ws,
        'kind': 'batch_records',
        'payload': {
            'productId': pid,
            'status': 'Completed',
            'quantity': 100,
            'producedQty': 95,
            'rejectedQty': 5,
            'actualLaborCost': 90,
            'actualOverheadCost': 50,
            'materials': [{'name': 'Raw A', 'actualQty': 110, 'cost': 1.2}],
        },
        'createdAt': '2026-01-01T00:00:00Z',
        'updatedAt': '2026-01-01T00:00:00Z',
        'deletedAt': None,
    }
    if overrides:
        br['payload'].update(overrides)
    collection('records').insert_one(br)
    return br


class CostingServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_cost_{uuid.uuid4().hex}'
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
        self.pid = f'prod-{uuid.uuid4().hex[:12]}'

    # ─── Marginal Costing ───────────────────────────────────────────────

    def test_marginal_cost_with_cost_card(self):
        _seed_cost_card(self.wid, self.pid)
        result = calculate_marginal_cost(self.wid, self.pid)
        self.assertEqual(result['productId'], self.pid)
        self.assertEqual(result['directMaterials'], 100)
        self.assertEqual(result['directLabor'], 80)
        self.assertEqual(result['variableOverhead'], 40)
        self.assertEqual(result['fixedOverhead'], 130)
        self.assertEqual(result['variableCost'], 220)
        self.assertEqual(result['fixedCost'], 130)
        self.assertEqual(result['totalCost'], 350)
        self.assertEqual(result['sellingPrice'], 500)
        self.assertEqual(result['contributionMargin'], 280)

    def test_marginal_cost_no_cost_card(self):
        result = calculate_marginal_cost(self.wid, 'nonexistent')
        self.assertIn('error', result)
        self.assertEqual(result['variableCost'], 0)
        self.assertEqual(result['fixedCost'], 0)

    def test_marginal_cost_zero_selling_price(self):
        _seed_cost_card(self.wid, self.pid, {'sellingPrice': 0})
        result = calculate_marginal_cost(self.wid, self.pid)
        self.assertEqual(result['contributionMargin'], 0)
        self.assertEqual(result['contributionRatio'], 0)

    # ─── Absorption Costing ─────────────────────────────────────────────

    def test_absorption_cost_with_rate(self):
        _seed_cost_card(self.wid, self.pid)
        result = calculate_absorption_cost(self.wid, self.pid, overhead_rate=100)
        self.assertEqual(result['directMaterials'], 100)
        self.assertEqual(result['directLabor'], 80)
        self.assertEqual(result['variableOverhead'], 40)
        self.assertEqual(result['fixedOverhead'], 130)
        self.assertEqual(result['overheadRate'], 100)
        self.assertEqual(result['absorbedOverhead'], 100)
        self.assertEqual(result['totalAbsorptionCost'], 320)
        self.assertEqual(result['underOverAbsorption'], 30)
        self.assertEqual(result['profitPerUnit'], 180)

    def test_absorption_cost_default_rate(self):
        _seed_cost_card(self.wid, self.pid)
        result = calculate_absorption_cost(self.wid, self.pid)
        self.assertGreater(result['overheadRate'], 0)
        self.assertIn('totalAbsorptionCost', result)

    def test_absorption_no_cost_card(self):
        result = calculate_absorption_cost(self.wid, 'nonexistent')
        self.assertIn('error', result)

    # ─── Variance Analysis ──────────────────────────────────────────────

    def test_variance_analysis_with_batch(self):
        _seed_cost_card(self.wid, self.pid)
        _seed_batch_record(self.wid, self.pid)
        result = calculate_variance_analysis(self.wid, self.pid, 'current')
        self.assertEqual(result['productId'], self.pid)
        self.assertEqual(result['period'], 'current')
        self.assertEqual(result['batchCount'], 1)
        self.assertEqual(result['totalProduced'], 95)
        self.assertIn('standard', result)
        self.assertIn('actual', result)
        self.assertIn('variances', result)
        self.assertIn('favorable', result['variances'])

    def test_variance_analysis_no_cost_card(self):
        result = calculate_variance_analysis(self.wid, 'nonexistent', 'current')
        self.assertIn('error', result)

    def test_variance_analysis_no_batch_records(self):
        _seed_cost_card(self.wid, self.pid)
        result = calculate_variance_analysis(self.wid, self.pid, 'current')
        self.assertEqual(result['batchCount'], 0)
        # When total_produced is 0, it defaults to 1 to avoid division by zero
        self.assertIn('standard', result)

    def test_list_variance_analyses(self):
        _seed_cost_card(self.wid, self.pid)
        result = list_variance_analyses(self.wid, 'current')
        self.assertEqual(result['count'], 1)
        self.assertEqual(len(result['analyses']), 1)

    def test_list_variance_analyses_empty(self):
        result = list_variance_analyses(self.wid)
        self.assertEqual(result['count'], 0)
        self.assertEqual(result['analyses'], [])

    # ─── Break-even Analysis ────────────────────────────────────────────

    def test_break_even_with_contribution(self):
        _seed_cost_card(self.wid, self.pid, {'fixedOverhead': [{'name': 'Rent', 'amount': 10000}]})
        result = calculate_break_even(self.wid, self.pid)
        self.assertEqual(result['productId'], self.pid)
        self.assertGreater(result['breakEvenUnits'], 0)
        self.assertGreater(result['breakEvenRevenue'], 0)
        self.assertIn('marginOfSafety', result)

    def test_break_even_with_period_fixed_costs(self):
        _seed_cost_card(self.wid, self.pid, {'fixedOverhead': [{'name': 'Rent', 'amount': 10000}]})
        result = calculate_break_even(self.wid, self.pid, period_fixed_costs=5000)
        self.assertEqual(result['periodFixedCosts'], 5000)
        self.assertGreater(result['breakEvenUnits'], 0)

    def test_break_even_no_contribution(self):
        _seed_cost_card(self.wid, self.pid, {'sellingPrice': 0})
        result = calculate_break_even(self.wid, self.pid)
        self.assertIn('error', result)
        self.assertEqual(result.get('breakEvenUnits'), 0)

    def test_break_even_no_cost_card(self):
        result = calculate_break_even(self.wid, 'nonexistent')
        self.assertIn('error', result)

    # ─── Scrap & By-product Costing ─────────────────────────────────────

    def test_scrap_cost_with_batches(self):
        _seed_cost_card(self.wid, self.pid)
        _seed_batch_record(self.wid, self.pid)
        result = calculate_scrap_cost(self.wid, self.pid)
        self.assertEqual(result['productId'], self.pid)
        self.assertEqual(result['totalProduced'], 95)
        self.assertEqual(result['totalRejected'], 5)
        self.assertGreater(result['scrapValue'], 0)
        self.assertIn('scrapRate', result)
        self.assertIn('yieldVariance', result)

    def test_scrap_cost_no_cost_card(self):
        _seed_batch_record(self.wid, self.pid)
        result = calculate_scrap_cost(self.wid, self.pid)
        self.assertEqual(result['standardCostPerUnit'], 0)
        self.assertIn('scrapValue', result)

    def test_scrap_cost_no_batches(self):
        _seed_cost_card(self.wid, self.pid)
        result = calculate_scrap_cost(self.wid, self.pid)
        self.assertEqual(result['totalProduced'], 0)
        self.assertEqual(result['totalRejected'], 0)

    def test_list_scrap_analyses(self):
        _seed_cost_card(self.wid, self.pid)
        result = list_scrap_analyses(self.wid)
        self.assertEqual(result['count'], 1)
        self.assertEqual(len(result['scrapAnalyses']), 1)

    def test_list_scrap_analyses_empty(self):
        result = list_scrap_analyses(self.wid)
        self.assertEqual(result['count'], 0)

    # ─── By-product Cost Allocation ─────────────────────────────────────

    def test_allocate_byproduct_cost(self):
        _seed_cost_card(self.wid, self.pid)
        result = allocate_byproduct_cost(self.wid, self.pid, byproduct_value=50)
        self.assertEqual(result['productId'], self.pid)
        self.assertEqual(result['byproductValue'], 50)
        self.assertEqual(result['netProductionCost'], 300)
        self.assertGreater(result['costReduction'], 0)

    def test_allocate_byproduct_cost_zero_value(self):
        _seed_cost_card(self.wid, self.pid)
        result = allocate_byproduct_cost(self.wid, self.pid)
        self.assertEqual(result['byproductValue'], 0)
        self.assertEqual(result['netProductionCost'], result['totalCost'])

    def test_allocate_byproduct_cost_no_cost_card(self):
        result = allocate_byproduct_cost(self.wid, 'nonexistent', byproduct_value=50)
        self.assertIn('error', result)
