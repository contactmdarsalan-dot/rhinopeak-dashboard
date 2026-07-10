"""
Tests for mrp_service.py — MRP calculation, capacity planning, purchase requisitions
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.mrp_service import (
    mrp_calculate,
    capacity_planning,
    generate_purchase_requisitions,
)


def _seed_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS'})
    return wid


def _seed_bom(ws, pid, items=None):
    doc = {
        'id': f'bom-{uuid.uuid4().hex[:8]}',
        'workspaceId': ws,
        'kind': 'boms',
        'payload': {
            'productId': pid,
            'productName': 'Assembly',
            'version': 'V1',
            'items': items or [
                {'componentId': 'comp-001', 'componentName': 'Widget', 'quantity': 2, 'unit': 'pcs'},
            ],
        },
        'createdAt': '2026-01-01T00:00:00Z',
        'updatedAt': '2026-01-01T00:00:00Z',
        'deletedAt': None,
    }
    collection('records').insert_one(doc)
    return doc


def _seed_product(ws, pid, overrides=None):
    doc = {
        'id': f'prod-{uuid.uuid4().hex[:8]}',
        'workspaceId': ws,
        'kind': 'product',
        'payload': {
            'id': pid,
            'name': 'Test Product',
            'stockQty': 50,
            'quantity': 50,
            'leadTimeDays': 7,
        },
        'createdAt': '2026-01-01T00:00:00Z',
        'updatedAt': '2026-01-01T00:00:00Z',
        'deletedAt': None,
    }
    if overrides:
        doc['payload'].update(overrides)
    collection('records').insert_one(doc)
    return doc


def _seed_work_center(ws, wcid=None, overrides=None):
    wcid = wcid or f'wc-{uuid.uuid4().hex[:8]}'
    doc = {
        'id': wcid,
        'workspaceId': ws,
        'kind': 'work_center',
        'payload': {
            'id': wcid,
            'name': 'Assembly Line',
            'capacityPerShift': 8,
            'shiftsPerDay': 2,
            'operatingDaysPerWeek': 6,
        },
        'createdAt': '2026-01-01T00:00:00Z',
        'updatedAt': '2026-01-01T00:00:00Z',
        'deletedAt': None,
    }
    if overrides:
        doc['payload'].update(overrides)
    collection('records').insert_one(doc)
    return doc, wcid


def _seed_work_order(ws, pid, wcid, overrides=None):
    doc = {
        'id': f'wo-{uuid.uuid4().hex[:8]}',
        'workspaceId': ws,
        'kind': 'work_orders',
        'payload': {
            'productId': pid,
            'quantity': 100,
            'status': 'Released',
            'scheduledStartDate': '2026-06-01T00:00:00Z',
            'operations': [
                {'workCenterId': wcid, 'workCenter': 'Assembly Line', 'setupTime': 0.5, 'runTimePerUnit': 0.1},
            ],
        },
        'createdAt': '2026-01-01T00:00:00Z',
        'updatedAt': '2026-01-01T00:00:00Z',
        'deletedAt': None,
    }
    if overrides:
        doc['payload'].update(overrides)
    collection('records').insert_one(doc)
    return doc


def _seed_standard_cost_card(ws, pid):
    doc = {
        'id': f'cc-{uuid.uuid4().hex[:8]}',
        'workspaceId': ws,
        'kind': 'standard_cost_cards',
        'payload': {
            'productId': pid,
            'productName': 'Assembly',
            'totalStandardCost': 350,
        },
        'createdAt': '2026-01-01T00:00:00Z',
        'updatedAt': '2026-01-01T00:00:00Z',
        'deletedAt': None,
    }
    collection('records').insert_one(doc)
    return doc


class MrpServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_mrp_{uuid.uuid4().hex}'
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

    # ─── MRP Calculation ────────────────────────────────────────────────

    def test_mrp_calculate_with_bom_and_product(self):
        _seed_bom(self.wid, self.pid)
        _seed_product(self.wid, self.pid)
        result = mrp_calculate(self.wid, self.pid, demand_qty=200)
        self.assertEqual(result['productId'], self.pid)
        self.assertEqual(result['demandQty'], 200)
        self.assertEqual(result['horizonWeeks'], 12)
        self.assertIn('periods', result)
        self.assertEqual(len(result['periods']), 12)
        self.assertIn('components', result)
        self.assertEqual(len(result['components']), 1)

    def test_mrp_calculate_on_hand_used(self):
        _seed_bom(self.wid, self.pid)
        _seed_product(self.wid, self.pid, {'stockQty': 100})
        result = mrp_calculate(self.wid, self.pid, demand_qty=200)
        # Week 0: on_hand=100, gross=200, net should account for on-hand
        week0 = result['periods'][0]
        self.assertEqual(result['onHand'], 100)

    def test_mrp_calculate_no_bom(self):
        result = mrp_calculate(self.wid, 'nonexistent', demand_qty=100)
        self.assertIn('error', result)

    def test_mrp_calculate_with_components(self):
        items = [
            {'componentId': 'comp-a', 'componentName': 'Raw A', 'quantity': 2, 'unit': 'kg'},
            {'componentId': 'comp-b', 'componentName': 'Raw B', 'quantity': 1, 'unit': 'pcs'},
        ]
        _seed_bom(self.wid, self.pid, items)
        _seed_product(self.wid, self.pid)
        _seed_product(self.wid, 'comp-a', {'stockQty': 10, 'name': 'Raw A'})
        result = mrp_calculate(self.wid, self.pid, demand_qty=100)
        self.assertEqual(len(result['components']), 2)
        comp_a = next(c for c in result['components'] if c['componentId'] == 'comp-a')
        self.assertEqual(comp_a['qtyPerUnit'], 2)
        self.assertEqual(comp_a['totalRequired'], 200)
        self.assertEqual(comp_a['onHand'], 10)
        self.assertEqual(comp_a['netRequirement'], 190)

    # ─── Capacity Planning ──────────────────────────────────────────────

    def test_capacity_planning_with_work_centers(self):
        wc, wcid = _seed_work_center(self.wid)
        _seed_work_order(self.wid, self.pid, wcid)
        result = capacity_planning(self.wid)
        self.assertIn('workCenters', result)
        self.assertEqual(len(result['workCenters']), 1)
        wc_result = result['workCenters'][0]
        self.assertEqual(wc_result['workCenterId'], wcid)
        self.assertGreater(wc_result['availableHours'], 0)
        self.assertIn('loadHours', wc_result)
        self.assertIn('utilization', wc_result)

    def test_capacity_planning_empty(self):
        result = capacity_planning(self.wid)
        self.assertEqual(result['workCenters'], [])
        self.assertEqual(result['overallUtilization'], 0)
        self.assertEqual(result['overloadedCount'], 0)

    def test_capacity_planning_overloaded(self):
        wc, wcid = _seed_work_center(self.wid, overrides={'capacityPerShift': 1, 'shiftsPerDay': 1, 'operatingDaysPerWeek': 1})
        _seed_work_order(self.wid, self.pid, wcid, overrides={
            'quantity': 1000,
            'operations': [{'workCenterId': wcid, 'workCenter': 'Assembly Line', 'setupTime': 0, 'runTimePerUnit': 1}],
        })
        result = capacity_planning(self.wid)
        wc_result = result['workCenters'][0]
        self.assertEqual(wc_result['status'], 'Overloaded')

    # ─── Purchase Requisitions ──────────────────────────────────────────

    def test_generate_purchase_requisitions(self):
        _seed_standard_cost_card(self.wid, self.pid)
        _seed_bom(self.wid, self.pid)
        _seed_product(self.wid, self.pid, {'stockQty': 0})
        result = generate_purchase_requisitions(self.wid)
        self.assertIn('requisitions', result)
        self.assertGreater(result['count'], 0)
        self.assertIn('totalValue', result)

    def test_generate_purchase_requisitions_no_cost_cards(self):
        result = generate_purchase_requisitions(self.wid)
        self.assertEqual(result['count'], 0)
        self.assertEqual(result['requisitions'], [])

    def test_generate_purchase_requisitions_filtered_by_product(self):
        _seed_standard_cost_card(self.wid, self.pid)
        _seed_bom(self.wid, self.pid)
        _seed_product(self.wid, self.pid, {'stockQty': 0})
        result = generate_purchase_requisitions(self.wid, product_id=self.pid)
        self.assertGreater(result['count'], 0)

    def test_generate_purchase_requisitions_non_matching_product(self):
        _seed_standard_cost_card(self.wid, self.pid)
        result = generate_purchase_requisitions(self.wid, product_id='nonexistent')
        self.assertEqual(result['count'], 0)
