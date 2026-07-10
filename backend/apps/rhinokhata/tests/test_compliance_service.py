"""
Tests for compliance_service.py — Document control, e-signatures, checklists, audit results, dashboard
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.compliance_service import (
    create_document, list_documents, get_document, update_document, delete_document,
    create_esignature, list_esignatures,
    create_checklist, list_checklists, get_checklist, submit_checklist_result, list_audit_results,
    get_compliance_dashboard,
)


def _seed_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS'})
    return wid


class ComplianceServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_comp_{uuid.uuid4().hex}'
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

    def _doc_body(self, overrides=None):
        body = {
            'title': 'SOP for Equipment Cleaning',
            'documentType': 'SOP',
            'documentNumber': 'SOP-001',
            'revision': 1,
            'department': 'Production',
            'description': 'Standard cleaning procedure',
            'content': 'Step 1: Power off...',
            'status': 'Draft',
            'author': 'Engineer A',
            'reviewer': 'Reviewer B',
            'approver': 'Manager C',
            'tags': ['cleaning', 'equipment', 'GMP'],
        }
        if overrides:
            body.update(overrides)
        return body

    def _esign_body(self, overrides=None):
        body = {
            'documentId': 'doc-001',
            'documentTitle': 'SOP-001',
            'signerName': 'Jane Doe',
            'signerRole': 'QA Manager',
            'signatureType': 'Approval',
            'comments': 'Approved',
            'ipAddress': '192.168.1.1',
        }
        if overrides:
            body.update(overrides)
        return body

    def _checklist_body(self, overrides=None):
        body = {
            'title': 'GMP Cleanroom Audit',
            'area': 'GMP',
            'items': [
                {'check': 'Personnel gowning procedure documented', 'expected': 'Yes'},
                {'check': 'Air pressure differentials recorded', 'expected': 'Yes'},
            ],
        }
        if overrides:
            body.update(overrides)
        return body

    # ─── Document Control CRUD ──────────────────────────────────────────

    def test_create_document(self):
        result = create_document(self.wid, self._doc_body())
        self.assertIn('document', result)
        doc = result['document']
        self.assertEqual(doc['title'], 'SOP for Equipment Cleaning')
        self.assertEqual(doc['documentType'], 'SOP')
        self.assertEqual(doc['status'], 'Draft')
        self.assertEqual(doc['revision'], 1)
        self.assertEqual(len(doc['changeHistory']), 1)

    def test_list_documents_empty(self):
        result = list_documents(self.wid)
        self.assertEqual(result['total'], 0)
        self.assertEqual(result['documents'], [])

    def test_list_documents_with_data(self):
        create_document(self.wid, self._doc_body())
        result = list_documents(self.wid)
        self.assertEqual(result['total'], 1)
        self.assertEqual(len(result['documents']), 1)

    def test_list_documents_filter_by_type(self):
        create_document(self.wid, self._doc_body())
        result = list_documents(self.wid, doc_type='SOP')
        self.assertEqual(result['total'], 1)
        result2 = list_documents(self.wid, doc_type='WI')
        self.assertEqual(result2['total'], 0)

    def test_list_documents_filter_by_status(self):
        create_document(self.wid, self._doc_body())
        result = list_documents(self.wid, status='Draft')
        self.assertEqual(result['total'], 1)
        result2 = list_documents(self.wid, status='Approved')
        self.assertEqual(result2['total'], 0)

    def test_get_document(self):
        created = create_document(self.wid, self._doc_body())
        doc_id = created['document']['id']
        result = get_document(self.wid, doc_id)
        self.assertEqual(result['id'], doc_id)
        self.assertEqual(result['title'], 'SOP for Equipment Cleaning')

    def test_get_document_not_found(self):
        result = get_document(self.wid, 'nonexistent')
        self.assertIn('error', result)

    def test_update_document(self):
        created = create_document(self.wid, self._doc_body())
        doc_id = created['document']['id']
        result = update_document(self.wid, doc_id, {'title': 'Updated SOP', 'status': 'Under Review'})
        self.assertEqual(result['document']['title'], 'Updated SOP')
        self.assertEqual(result['document']['status'], 'Under Review')

    def test_update_document_revision(self):
        created = create_document(self.wid, self._doc_body())
        doc_id = created['document']['id']
        result = update_document(self.wid, doc_id, {'revision': 2, 'changeDescription': 'Updated procedure', 'updatedBy': 'Engineer B'})
        self.assertEqual(result['document']['revision'], 2)
        self.assertEqual(len(result['document']['changeHistory']), 2)

    def test_update_document_not_found(self):
        result = update_document(self.wid, 'nonexistent', {'title': 'Nope'})
        self.assertIn('error', result)

    def test_delete_document(self):
        created = create_document(self.wid, self._doc_body())
        doc_id = created['document']['id']
        result = delete_document(self.wid, doc_id)
        self.assertEqual(result['ok'], True)
        result2 = get_document(self.wid, doc_id)
        self.assertIn('error', result2)

    # ─── E-Signatures ───────────────────────────────────────────────────

    def test_create_esignature(self):
        result = create_esignature(self.wid, self._esign_body())
        self.assertIn('esignature', result)
        sig = result['esignature']
        self.assertEqual(sig['signerName'], 'Jane Doe')
        self.assertEqual(sig['signatureType'], 'Approval')
        self.assertIn('id', sig)

    def test_list_esignatures_empty(self):
        result = list_esignatures(self.wid)
        self.assertEqual(result['total'], 0)

    def test_list_esignatures_with_data(self):
        create_esignature(self.wid, self._esign_body())
        result = list_esignatures(self.wid)
        self.assertEqual(result['total'], 1)
        self.assertEqual(len(result['esignatures']), 1)

    def test_list_esignatures_filter_by_document(self):
        create_esignature(self.wid, self._esign_body())
        create_esignature(self.wid, self._esign_body({'documentId': 'doc-002'}))
        result = list_esignatures(self.wid, document_id='doc-001')
        self.assertEqual(result['total'], 1)

    # ─── Compliance Checklists ──────────────────────────────────────────

    def test_create_checklist(self):
        result = create_checklist(self.wid, self._checklist_body())
        self.assertIn('checklist', result)
        cl = result['checklist']
        self.assertEqual(cl['title'], 'GMP Cleanroom Audit')
        self.assertEqual(cl['area'], 'GMP')
        self.assertEqual(cl['status'], 'Active')
        self.assertEqual(len(cl['items']), 2)

    def test_list_checklists_empty(self):
        result = list_checklists(self.wid)
        self.assertEqual(result['total'], 0)

    def test_list_checklists_with_data(self):
        create_checklist(self.wid, self._checklist_body())
        result = list_checklists(self.wid)
        self.assertEqual(result['total'], 1)

    def test_list_checklists_filter_by_area(self):
        create_checklist(self.wid, self._checklist_body())
        result = list_checklists(self.wid, area='GMP')
        self.assertEqual(result['total'], 1)
        result2 = list_checklists(self.wid, area='HACCP')
        self.assertEqual(result2['total'], 0)

    def test_get_checklist(self):
        created = create_checklist(self.wid, self._checklist_body())
        cl_id = created['checklist']['id']
        result = get_checklist(self.wid, cl_id)
        self.assertEqual(result['id'], cl_id)
        self.assertEqual(result['title'], 'GMP Cleanroom Audit')

    def test_get_checklist_not_found(self):
        result = get_checklist(self.wid, 'nonexistent')
        self.assertIn('error', result)

    # ─── Audit Results ──────────────────────────────────────────────────

    def test_submit_checklist_result(self):
        created = create_checklist(self.wid, self._checklist_body())
        cl_id = created['checklist']['id']
        result = submit_checklist_result(self.wid, cl_id, {
            'checklistTitle': 'GMP Cleanroom Audit',
            'area': 'GMP',
            'auditor': 'Auditor X',
            'auditDate': '2026-06-15',
            'department': 'Production',
            'responses': [{'check': 'Personnel gowning', 'result': 'Pass'}],
            'overallStatus': 'Pass',
            'score': 95,
        })
        self.assertIn('auditResult', result)
        ar = result['auditResult']
        self.assertEqual(ar['overallStatus'], 'Pass')
        self.assertEqual(ar['score'], 95)
        self.assertEqual(ar['auditor'], 'Auditor X')

    def test_list_audit_results_empty(self):
        result = list_audit_results(self.wid)
        self.assertEqual(result['total'], 0)

    def test_list_audit_results_with_data(self):
        submit_checklist_result(self.wid, 'cl-001', {
            'checklistTitle': 'GMP Audit', 'area': 'GMP', 'auditor': 'A', 'overallStatus': 'Pass', 'score': 100,
        })
        result = list_audit_results(self.wid)
        self.assertEqual(result['total'], 1)

    def test_list_audit_results_filter_by_area(self):
        submit_checklist_result(self.wid, 'cl-001', {
            'checklistTitle': 'GMP', 'area': 'GMP', 'auditor': 'A', 'overallStatus': 'Pass', 'score': 100,
        })
        submit_checklist_result(self.wid, 'cl-002', {
            'checklistTitle': 'HACCP', 'area': 'HACCP', 'auditor': 'B', 'overallStatus': 'Fail', 'score': 60,
        })
        result = list_audit_results(self.wid, area='GMP')
        self.assertEqual(result['total'], 1)

    # ─── Compliance Dashboard ───────────────────────────────────────────

    def test_compliance_dashboard_empty(self):
        result = get_compliance_dashboard(self.wid)
        self.assertEqual(result['totalDocuments'], 0)
        self.assertEqual(result['totalAudits'], 0)
        self.assertEqual(result['auditPassRate'], 100)

    def test_compliance_dashboard_with_data(self):
        create_document(self.wid, self._doc_body())
        create_document(self.wid, self._doc_body({'documentType': 'WI', 'title': 'Work Instruction'}))
        submit_checklist_result(self.wid, 'cl-001', {
            'checklistTitle': 'GMP', 'area': 'GMP', 'auditor': 'A', 'overallStatus': 'Pass', 'score': 100,
        })
        result = get_compliance_dashboard(self.wid)
        self.assertEqual(result['totalDocuments'], 2)
        self.assertEqual(result['sopCount'], 1)
        self.assertEqual(result['totalAudits'], 1)
        self.assertEqual(result['passedAudits'], 1)
        self.assertEqual(result['auditPassRate'], 100)

    def test_compliance_dashboard_document_statuses(self):
        create_document(self.wid, self._doc_body())
        create_document(self.wid, self._doc_body({'title': 'Approved Doc', 'status': 'Approved'}))
        result = get_compliance_dashboard(self.wid)
        self.assertEqual(result['approvedDocuments'], 1)
        self.assertEqual(result['draftDocuments'], 1)
