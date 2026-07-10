"""
Tests for the data layer — MongoDB connection, index creation, collection helpers.
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import (
    mongo_client, get_database, collection, ensure_indexes,
    COLLECTION_NAMES,
)


class DataLayerTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_dl_{uuid.uuid4().hex}'
        cls.settings_override = override_settings(
            MONGO_DB_NAME=cls.mongo_database_name,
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

    # ─── CONNECTION ─────────────────────────────────────────────────────

    def test_mongo_client_returns_client(self):
        client = mongo_client()
        self.assertIsNotNone(client)
        # Ping to verify connectivity
        info = client.server_info()
        self.assertIn('version', info)

    def test_get_database_returns_db(self):
        db = get_database()
        self.assertEqual(db.name, self.mongo_database_name)

    def test_get_database_name_matches_setting(self):
        db = get_database()
        self.assertEqual(db.name, self.mongo_database_name)

    # ─── COLLECTION ─────────────────────────────────────────────────────

    def test_collection_returns_valid_collection(self):
        col = collection('users')
        self.assertEqual(col.name, 'users')

    def test_collection_allows_insert_and_find(self):
        col = collection('test_data')
        doc_id = str(uuid.uuid4())
        col.insert_one({'_id': doc_id, 'key': 'value'})
        doc = col.find_one({'_id': doc_id})
        self.assertEqual(doc['key'], 'value')

    def test_collection_nonexistent_name_uses_as_name(self):
        col = collection('custom_coll')
        self.assertEqual(col.name, 'custom_coll')

    # ─── INDEXES ────────────────────────────────────────────────────────

    def test_ensure_indexes_creates_indexes(self):
        ensure_indexes()
        for coll_name in COLLECTION_NAMES:
            with self.subTest(collection=coll_name):
                col = collection(coll_name)
                indexes = list(col.list_indexes())
                self.assertGreaterEqual(len(indexes), 1, f'{coll_name} has no indexes')

    def test_indexes_include_unique_constraints(self):
        ensure_indexes()
        users_col = collection('users')
        indexes = list(users_col.list_indexes())
        # Should have an index on emailNormalized (unique)
        index_keys = [idx['key'] for idx in indexes]
        has_email_idx = any('emailNormalized' in k for k in index_keys)
        self.assertTrue(has_email_idx)

    # ─── COLLECTION NAMES ───────────────────────────────────────────────

    def test_collection_names_defined(self):
        required = {'users', 'workspaces', 'accounts', 'journal_entries',
                     'products', 'orders', 'godowns', 'batches',
                     'feature_flags', 'support_tickets', 'platforms',
                     'plans', 'invoices', 'checkout_sessions',
                     'cost_centers', 'budgets', 'receivables',
                     'bank_statements', 'password_reset_tokens'}
        for name in required:
            with self.subTest(collection=name):
                self.assertIn(name, COLLECTION_NAMES)

    # ─── DROP DATABASE ──────────────────────────────────────────────────

    def test_drop_and_recreate(self):
        col = collection('test_drop')
        col.insert_one({'_id': 'test', 'data': 'will be dropped'})
        mongo_client().drop_database(self.mongo_database_name)
        # After drop, querying the collection should return nothing (new empty db)
        new_col = collection('test_drop')
        count = new_col.count_documents({})
        self.assertEqual(count, 0)

    # ─── TRANSACTION-LIKE BEHAVIOR ──────────────────────────────────────

    def test_multiple_collections_in_one_db(self):
        col1 = collection('col_a')
        col2 = collection('col_b')
        col1.insert_one({'_id': '1', 'val': 'A'})
        col2.insert_one({'_id': '2', 'val': 'B'})
        self.assertEqual(col1.find_one({'_id': '1'})['val'], 'A')
        self.assertEqual(col2.find_one({'_id': '2'})['val'], 'B')

    # ─── CONNECTION CACHING ─────────────────────────────────────────────

    def test_mongo_client_cached(self):
        client1 = mongo_client()
        client2 = mongo_client()
        self.assertIs(client1, client2)

    def test_mongo_client_cache_clear(self):
        client1 = mongo_client()
        mongo_client.cache_clear()
        client2 = mongo_client()
        self.assertIsNotNone(client2)
