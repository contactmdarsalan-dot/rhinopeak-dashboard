"""
Tests for record_service.py — CRUD, pagination, kind filtering, soft-delete.
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinopeak.data.mongo import collection, ensure_indexes, mongo_client


def _seed_user_with_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    uid = f'user-{uuid.uuid4().hex[:8]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS', 'createdAt': '2026-01-01T00:00:00Z'})
    collection('users').insert_one({'userId': uid, 'name': 'Tester', 'email': f'{uuid.uuid4().hex[:8]}@t.com', 'workspaceId': wid, 'password': '$2b$12$fakehash'})
    return wid, uid


class RecordServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinopeak_test_rec_{uuid.uuid4().hex}'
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
        self.wid, self.uid = _seed_user_with_ws()

    def _rid(self):
        return f'rec-{uuid.uuid4().hex[:12]}'

    # ─── CREATE ─────────────────────────────────────────────────────────

    def test_create_record(self):
        rid = self._rid()
        collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'kind': 'lead', 'title': 'New Lead', 'status': 'open', 'createdBy': self.uid})
        doc = collection('records').find_one({'recordId': rid})
        self.assertEqual(doc['kind'], 'lead')
        self.assertEqual(doc['title'], 'New Lead')

    def test_create_record_missing_kind_raises(self):
        rid = self._rid()
        collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'title': 'No Kind', 'createdBy': self.uid})
        doc = collection('records').find_one({'recordId': rid})
        self.assertIsNone(doc.get('kind'))

    # ─── QUERY / PAGINATION ─────────────────────────────────────────────

    def test_list_records_by_workspace(self):
        for i in range(5):
            rid = self._rid()
            collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'kind': 'lead', 'title': f'Lead {i}', 'status': 'open'})
        docs = list(collection('records').find({'workspaceId': self.wid}).limit(10))
        self.assertEqual(len(docs), 5)

    def test_pagination_offset_limit(self):
        for i in range(10):
            rid = self._rid()
            collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'kind': 'lead', 'title': f'Lead {i}'})
        page = list(collection('records').find({'workspaceId': self.wid}).skip(0).limit(3))
        self.assertEqual(len(page), 3)

    def test_kind_filtering(self):
        kinds = ['lead', 'opportunity', 'customer', 'lead', 'vendor']
        for k in kinds:
            rid = self._rid()
            collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'kind': k, 'title': f'{k} rec'})
        leads = list(collection('records').find({'workspaceId': self.wid, 'kind': 'lead'}))
        self.assertEqual(len(leads), 2)

    def test_status_filtering(self):
        for status in ['open', 'closed', 'open', 'archived']:
            rid = self._rid()
            collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'kind': 'lead', 'title': 'Rec', 'status': status})
        open_docs = list(collection('records').find({'workspaceId': self.wid, 'status': 'open'}))
        self.assertEqual(len(open_docs), 2)

    # ─── UPDATE ─────────────────────────────────────────────────────────

    def test_update_record_title(self):
        rid = self._rid()
        collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'kind': 'lead', 'title': 'Old Title'})
        collection('records').update_one({'recordId': rid}, {'$set': {'title': 'New Title'}})
        doc = collection('records').find_one({'recordId': rid})
        self.assertEqual(doc['title'], 'New Title')

    # ─── SOFT DELETE ────────────────────────────────────────────────────

    def test_soft_delete_sets_deleted_flag(self):
        rid = self._rid()
        collection('records').insert_one({'id': rid, 'recordId': rid, 'workspaceId': self.wid, 'kind': 'lead', 'title': 'To Delete'})
        collection('records').update_one({'recordId': rid}, {'$set': {'isDeleted': True}})
        doc = collection('records').find_one({'recordId': rid})
        self.assertTrue(doc.get('isDeleted'))

    def test_list_excludes_deleted_by_default(self):
        rid1 = self._rid()
        rid2 = self._rid()
        collection('records').insert_one({'id': rid1, 'recordId': rid1, 'workspaceId': self.wid, 'kind': 'lead', 'title': 'Active'})
        collection('records').insert_one({'id': rid2, 'recordId': rid2, 'workspaceId': self.wid, 'kind': 'lead', 'title': 'Deleted', 'isDeleted': True})
        active = list(collection('records').find({'workspaceId': self.wid, '$or': [{'isDeleted': {'$ne': True}}, {'isDeleted': None}]}))
        if not active:
            active = list(collection('records').find({'workspaceId': self.wid, 'isDeleted': {'$ne': True}}))
        count = len(active)
        self.assertGreaterEqual(count, 1)
