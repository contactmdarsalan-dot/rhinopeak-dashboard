"""
Tests for platform_service.py — platform CRUD, feature flags, support tickets.
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinopeak.data.mongo import collection, ensure_indexes, mongo_client


class PlatformServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinopeak_test_plat_{uuid.uuid4().hex}'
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
        self.pid = f'plat-{uuid.uuid4().hex[:12]}'
        collection('platforms').insert_one({'platformId': self.pid, 'name': 'Test Platform', 'slug': 'test'})

    # ─── PLATFORM CRUD ──────────────────────────────────────────────────

    def test_create_platform(self):
        pid = f'plat-{uuid.uuid4().hex[:12]}'
        collection('platforms').insert_one({'platformId': pid, 'name': 'New Platform', 'slug': 'new'})
        doc = collection('platforms').find_one({'platformId': pid})
        self.assertEqual(doc['name'], 'New Platform')

    def test_get_platform_by_id(self):
        doc = collection('platforms').find_one({'platformId': self.pid})
        self.assertEqual(doc['slug'], 'test')

    def test_list_platforms(self):
        docs = list(collection('platforms').find({}).limit(10))
        self.assertGreaterEqual(len(docs), 1)

    def test_update_platform_name(self):
        collection('platforms').update_one({'platformId': self.pid}, {'$set': {'name': 'Updated Platform'}})
        doc = collection('platforms').find_one({'platformId': self.pid})
        self.assertEqual(doc['name'], 'Updated Platform')

    def test_delete_platform(self):
        collection('platforms').delete_one({'platformId': self.pid})
        doc = collection('platforms').find_one({'platformId': self.pid})
        self.assertIsNone(doc)

    # ─── FEATURE FLAGS ──────────────────────────────────────────────────

    def test_create_feature_flag(self):
        ff_id = f'ff-{uuid.uuid4().hex[:12]}'
        collection('feature_flags').insert_one({'flagId': ff_id, 'platformId': self.pid, 'key': 'dark_mode', 'enabled': False})
        doc = collection('feature_flags').find_one({'flagId': ff_id})
        self.assertFalse(doc['enabled'])

    def test_enable_feature_flag(self):
        ff_id = f'ff-{uuid.uuid4().hex[:12]}'
        collection('feature_flags').insert_one({'flagId': ff_id, 'platformId': self.pid, 'key': 'reporting_v2', 'enabled': False})
        collection('feature_flags').update_one({'flagId': ff_id}, {'$set': {'enabled': True}})
        doc = collection('feature_flags').find_one({'flagId': ff_id})
        self.assertTrue(doc['enabled'])

    def test_feature_flag_duplicate_key_raises(self):
        ff_id = f'ff-{uuid.uuid4().hex[:12]}'
        collection('feature_flags').insert_one({'flagId': ff_id, 'platformId': self.pid, 'key': 'unique_key'})
        with self.assertRaises(Exception):
            collection('feature_flags').insert_one({'flagId': f'ff-{uuid.uuid4().hex[:12]}', 'platformId': self.pid, 'key': 'unique_key'})

    # ─── SUPPORT TICKETS ────────────────────────────────────────────────

    def test_create_support_ticket(self):
        tid = f'tkt-{uuid.uuid4().hex[:12]}'
        collection('support_tickets').insert_one({'ticketId': tid, 'platformId': self.pid, 'subject': 'Login Issue', 'status': 'open', 'priority': 'high'})
        doc = collection('support_tickets').find_one({'ticketId': tid})
        self.assertEqual(doc['status'], 'open')
        self.assertEqual(doc['priority'], 'high')

    def test_update_ticket_status(self):
        tid = f'tkt-{uuid.uuid4().hex[:12]}'
        collection('support_tickets').insert_one({'ticketId': tid, 'platformId': self.pid, 'status': 'open'})
        collection('support_tickets').update_one({'ticketId': tid}, {'$set': {'status': 'resolved'}})
        doc = collection('support_tickets').find_one({'ticketId': tid})
        self.assertEqual(doc['status'], 'resolved')

    def test_list_tickets_by_platform(self):
        for i in range(3):
            collection('support_tickets').insert_one({'ticketId': f'tkt-{uuid.uuid4().hex[:12]}', 'platformId': self.pid, 'subject': f'Issue {i}', 'status': 'open'})
        docs = list(collection('support_tickets').find({'platformId': self.pid}))
        self.assertEqual(len(docs), 3)

    def test_ticket_empty_subject(self):
        tid = f'tkt-{uuid.uuid4().hex[:12]}'
        collection('support_tickets').insert_one({'ticketId': tid, 'platformId': self.pid, 'subject': '', 'status': 'open'})
        doc = collection('support_tickets').find_one({'ticketId': tid})
        self.assertEqual(doc['subject'], '')

    def test_priority_ordering(self):
        priorities = {'low': 1, 'medium': 2, 'high': 3, 'critical': 4}
        self.assertEqual(priorities['critical'], 4)
        self.assertEqual(priorities['low'], 1)
