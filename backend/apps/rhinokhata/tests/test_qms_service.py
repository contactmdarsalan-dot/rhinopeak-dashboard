"""
Tests for qms_service.py — NCR, CAPA, Inspection Plans, Dashboard
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.qms_service import (
    create_ncr, list_ncrs, get_ncr, update_ncr, delete_ncr,
    update_ncr_status, close_ncr, add_ncr_note,
    create_capa, list_capas, get_capa, update_capa, delete_capa, close_capa,
    create_inspection_plan, list_inspection_plans, get_inspection_plan,
    update_inspection_plan, delete_inspection_plan,
    get_qms_dashboard,
)


def _seed_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS'})
    return wid


class QmsServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_qms_{uuid.uuid4().hex}'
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

    def _ncr_body(self, overrides=None):
        body = {
            'title': 'Surface defect on batch',
            'description': 'Scratches found on outer casing',
            'source': 'Inspection',
            'severity': 'Major',
            'category': 'Material',
            'productId': 'prod-001',
            'productName': 'Casing',
            'batchNo': 'B2026001',
            'detectedBy': 'Inspector A',
            'rootCause': 'Tool wear',
            'correctiveAction': 'Replace tool',
            'preventiveAction': 'Schedule tool maintenance',
        }
        if overrides:
            body.update(overrides)
        return body

    def _capa_body(self, overrides=None):
        body = {
            'title': 'CAPA for surface defects',
            'description': 'Address root cause of tool wear',
            'ncrId': '',
            'rootCause': 'Insufficient lubrication',
            'actionType': 'Corrective',
            'assignedTo': 'Engineer B',
            'dueDate': '2026-07-01',
            'priority': 'High',
        }
        if overrides:
            body.update(overrides)
        return body

    def _inspection_plan_body(self, overrides=None):
        body = {
            'title': 'Casing Inspection Plan',
            'productId': 'prod-001',
            'productName': 'Casing',
            'checks': [
                {'check': 'Visual inspection', 'method': 'Visual', 'standard': 'No scratches', 'tolerance': ''},
                {'check': 'Dimension check', 'method': 'Caliper', 'standard': '100±0.5mm', 'tolerance': '0.5'},
            ],
        }
        if overrides:
            body.update(overrides)
        return body

    # ─── NCR CRUD ───────────────────────────────────────────────────────

    def test_create_ncr(self):
        result = create_ncr(self.wid, self._ncr_body())
        self.assertIn('ncr', result)
        ncr = result['ncr']
        self.assertEqual(ncr['title'], 'Surface defect on batch')
        self.assertEqual(ncr['status'], 'Open')
        self.assertEqual(ncr['severity'], 'Major')
        self.assertIn('id', ncr)

    def test_list_ncrs_empty(self):
        result = list_ncrs(self.wid)
        self.assertEqual(result['total'], 0)
        self.assertEqual(result['ncrs'], [])

    def test_list_ncrs_with_data(self):
        create_ncr(self.wid, self._ncr_body())
        result = list_ncrs(self.wid)
        self.assertEqual(result['total'], 1)
        self.assertEqual(len(result['ncrs']), 1)

    def test_list_ncrs_filter_by_status(self):
        create_ncr(self.wid, self._ncr_body())
        # Status filter matches "Open"
        result = list_ncrs(self.wid, status='Open')
        self.assertEqual(result['total'], 1)
        # Status filter does not match
        result2 = list_ncrs(self.wid, status='Closed')
        self.assertEqual(result2['total'], 0)

    def test_get_ncr(self):
        created = create_ncr(self.wid, self._ncr_body())
        ncr_id = created['ncr']['id']
        result = get_ncr(self.wid, ncr_id)
        self.assertEqual(result['id'], ncr_id)
        self.assertEqual(result['title'], 'Surface defect on batch')

    def test_get_ncr_not_found(self):
        result = get_ncr(self.wid, 'nonexistent')
        self.assertIsNone(result)

    def test_update_ncr(self):
        created = create_ncr(self.wid, self._ncr_body())
        ncr_id = created['ncr']['id']
        result = update_ncr(self.wid, ncr_id, {'title': 'Updated title'})
        self.assertEqual(result['ncr']['title'], 'Updated title')

    def test_update_ncr_not_found(self):
        result = update_ncr(self.wid, 'nonexistent', {'title': 'Nope'})
        self.assertIn('error', result)

    def test_delete_ncr(self):
        created = create_ncr(self.wid, self._ncr_body())
        ncr_id = created['ncr']['id']
        delete_ncr(self.wid, ncr_id)
        result = get_ncr(self.wid, ncr_id)
        self.assertIsNone(result)

    def test_update_ncr_status(self):
        created = create_ncr(self.wid, self._ncr_body())
        ncr_id = created['ncr']['id']
        result = update_ncr_status(self.wid, ncr_id, 'In Progress')
        self.assertEqual(result['ncr']['status'], 'In Progress')

    def test_update_ncr_status_not_found(self):
        result = update_ncr_status(self.wid, 'nonexistent', 'Closed')
        self.assertIn('error', result)

    def test_close_ncr(self):
        created = create_ncr(self.wid, self._ncr_body())
        ncr_id = created['ncr']['id']
        result = close_ncr(self.wid, ncr_id, {'closedBy': 'Manager A', 'correctiveAction': 'Replaced tool'})
        self.assertEqual(result['ncr']['status'], 'Closed')
        self.assertEqual(result['ncr']['closedBy'], 'Manager A')

    def test_close_ncr_not_found(self):
        result = close_ncr(self.wid, 'nonexistent', {'closedBy': 'X'})
        self.assertIn('error', result)

    def test_add_ncr_note(self):
        created = create_ncr(self.wid, self._ncr_body())
        ncr_id = created['ncr']['id']
        result = add_ncr_note(self.wid, ncr_id, {'text': 'Investigated further', 'author': 'QA Team'})
        notes = result['ncr']['notes']
        self.assertEqual(len(notes), 1)
        self.assertEqual(notes[0]['text'], 'Investigated further')
        self.assertEqual(notes[0]['author'], 'QA Team')

    def test_add_ncr_note_not_found(self):
        result = add_ncr_note(self.wid, 'nonexistent', {'text': 'Nope', 'author': 'X'})
        self.assertIn('error', result)

    def test_add_ncr_multiple_notes(self):
        created = create_ncr(self.wid, self._ncr_body())
        ncr_id = created['ncr']['id']
        add_ncr_note(self.wid, ncr_id, {'text': 'Note 1', 'author': 'A'})
        result = add_ncr_note(self.wid, ncr_id, {'text': 'Note 2', 'author': 'B'})
        self.assertEqual(len(result['ncr']['notes']), 2)

    # ─── CAPA CRUD ──────────────────────────────────────────────────────

    def test_create_capa(self):
        result = create_capa(self.wid, self._capa_body())
        self.assertIn('capa', result)
        capa = result['capa']
        self.assertEqual(capa['title'], 'CAPA for surface defects')
        self.assertEqual(capa['status'], 'Open')

    def test_list_capas_empty(self):
        result = list_capas(self.wid)
        self.assertEqual(result['total'], 0)

    def test_list_capas_with_data(self):
        create_capa(self.wid, self._capa_body())
        result = list_capas(self.wid)
        self.assertEqual(result['total'], 1)

    def test_list_capas_filter_by_status(self):
        create_capa(self.wid, self._capa_body())
        result = list_capas(self.wid, status='Open')
        self.assertEqual(result['total'], 1)
        result2 = list_capas(self.wid, status='Closed')
        self.assertEqual(result2['total'], 0)

    def test_get_capa(self):
        created = create_capa(self.wid, self._capa_body())
        capa_id = created['capa']['id']
        result = get_capa(self.wid, capa_id)
        self.assertEqual(result['id'], capa_id)

    def test_get_capa_not_found(self):
        result = get_capa(self.wid, 'nonexistent')
        self.assertIsNone(result)

    def test_update_capa(self):
        created = create_capa(self.wid, self._capa_body())
        capa_id = created['capa']['id']
        result = update_capa(self.wid, capa_id, {'assignedTo': 'Engineer C'})
        self.assertEqual(result['capa']['assignedTo'], 'Engineer C')

    def test_update_capa_not_found(self):
        result = update_capa(self.wid, 'nonexistent', {'assignedTo': 'X'})
        self.assertIn('error', result)

    def test_delete_capa(self):
        created = create_capa(self.wid, self._capa_body())
        capa_id = created['capa']['id']
        delete_capa(self.wid, capa_id)
        result = get_capa(self.wid, capa_id)
        self.assertIsNone(result)

    def test_close_capa(self):
        created = create_capa(self.wid, self._capa_body())
        capa_id = created['capa']['id']
        result = close_capa(self.wid, capa_id, {'closedBy': 'QA Lead', 'effectivenessCheck': 'Verified'})
        self.assertEqual(result['capa']['status'], 'Closed')
        self.assertEqual(result['capa']['closedBy'], 'QA Lead')
        self.assertEqual(result['capa']['effectivenessCheck'], 'Verified')

    def test_close_capa_not_found(self):
        result = close_capa(self.wid, 'nonexistent', {'closedBy': 'X'})
        self.assertIn('error', result)

    # ─── Inspection Plan CRUD ───────────────────────────────────────────

    def test_create_inspection_plan(self):
        result = create_inspection_plan(self.wid, self._inspection_plan_body())
        self.assertIn('inspection_plan', result)
        plan = result['inspection_plan']
        self.assertEqual(plan['title'], 'Casing Inspection Plan')
        self.assertEqual(plan['status'], 'Active')
        self.assertEqual(len(plan['checks']), 2)

    def test_list_inspection_plans_empty(self):
        result = list_inspection_plans(self.wid)
        self.assertEqual(result['total'], 0)

    def test_list_inspection_plans_with_data(self):
        create_inspection_plan(self.wid, self._inspection_plan_body())
        result = list_inspection_plans(self.wid)
        self.assertEqual(result['total'], 1)

    def test_get_inspection_plan(self):
        created = create_inspection_plan(self.wid, self._inspection_plan_body())
        plan_id = created['inspection_plan']['id']
        result = get_inspection_plan(self.wid, plan_id)
        self.assertEqual(result['id'], plan_id)

    def test_get_inspection_plan_not_found(self):
        result = get_inspection_plan(self.wid, 'nonexistent')
        self.assertIsNone(result)

    def test_update_inspection_plan(self):
        created = create_inspection_plan(self.wid, self._inspection_plan_body())
        plan_id = created['inspection_plan']['id']
        result = update_inspection_plan(self.wid, plan_id, {'title': 'Updated Plan'})
        self.assertEqual(result['inspection_plan']['title'], 'Updated Plan')

    def test_update_inspection_plan_not_found(self):
        result = update_inspection_plan(self.wid, 'nonexistent', {'title': 'Nope'})
        self.assertIn('error', result)

    def test_delete_inspection_plan(self):
        created = create_inspection_plan(self.wid, self._inspection_plan_body())
        plan_id = created['inspection_plan']['id']
        delete_inspection_plan(self.wid, plan_id)
        result = get_inspection_plan(self.wid, plan_id)
        self.assertIsNone(result)

    # ─── QMS Dashboard ──────────────────────────────────────────────────

    def test_qms_dashboard_empty(self):
        result = get_qms_dashboard(self.wid)
        self.assertEqual(result['totalNCRs'], 0)
        self.assertEqual(result['totalCAPAs'], 0)
        self.assertEqual(result['complianceRate'], 100)

    def test_qms_dashboard_with_data(self):
        create_ncr(self.wid, self._ncr_body())
        create_capa(self.wid, self._capa_body())
        result = get_qms_dashboard(self.wid)
        self.assertEqual(result['totalNCRs'], 1)
        self.assertEqual(result['openNCRs'], 1)
        self.assertEqual(result['totalCAPAs'], 1)
        self.assertEqual(result['openCAPAs'], 1)

    def test_qms_dashboard_counts_critical_ncrs(self):
        create_ncr(self.wid, self._ncr_body({'severity': 'Critical'}))
        create_ncr(self.wid, self._ncr_body({'severity': 'Minor'}))
        result = get_qms_dashboard(self.wid)
        self.assertEqual(result['totalNCRs'], 2)
        self.assertEqual(result['criticalNCRs'], 1)
