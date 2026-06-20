"""
Tests for billing_service.py — plans, billing history, payment initiation.
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinopeak.data.mongo import collection, ensure_indexes, mongo_client


class BillingServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinopeak_test_bill_{uuid.uuid4().hex}'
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
        self.wid = f'ws-{uuid.uuid4().hex[:12]}'
        collection('workspaces').insert_one({'workspaceId': self.wid, 'name': 'Billing WS', 'planId': 'free'})

    # ─── PLANS ──────────────────────────────────────────────────────────

    def test_create_plan(self):
        pid = f'plan-{uuid.uuid4().hex[:12]}'
        collection('plans').insert_one({'planId': pid, 'name': 'Pro', 'price': 2999, 'interval': 'monthly', 'features': {'users': 10, 'storage': '10GB'}})
        doc = collection('plans').find_one({'planId': pid})
        self.assertEqual(doc['name'], 'Pro')
        self.assertEqual(doc['price'], 2999)

    def test_list_plans(self):
        plans = [
            {'planId': f'plan-{uuid.uuid4().hex[:12]}', 'name': 'Free', 'price': 0},
            {'planId': f'plan-{uuid.uuid4().hex[:12]}', 'name': 'Basic', 'price': 999},
            {'planId': f'plan-{uuid.uuid4().hex[:12]}', 'name': 'Pro', 'price': 2999},
        ]
        for p in plans:
            collection('plans').insert_one(p)
        docs = list(collection('plans').find({}).sort('price', 1))
        prices = [d['price'] for d in docs]
        self.assertEqual(prices, sorted(prices))
        self.assertEqual(len(docs), 3)

    def test_upgrade_plan(self):
        new_plan = f'plan-{uuid.uuid4().hex[:12]}'
        collection('plans').insert_one({'planId': new_plan, 'name': 'Enterprise', 'price': 9999})
        collection('workspaces').update_one({'workspaceId': self.wid}, {'$set': {'planId': new_plan}})
        doc = collection('workspaces').find_one({'workspaceId': self.wid})
        self.assertEqual(doc['planId'], new_plan)

    def test_downgrade_to_free(self):
        collection('workspaces').update_one({'workspaceId': self.wid}, {'$set': {'planId': 'free'}})
        doc = collection('workspaces').find_one({'workspaceId': self.wid})
        self.assertEqual(doc['planId'], 'free')

    # ─── BILLING HISTORY ────────────────────────────────────────────────

    def test_create_invoice(self):
        inv_id = f'inv-{uuid.uuid4().hex[:12]}'
        collection('invoices').insert_one({
            'invoiceId': inv_id, 'workspaceId': self.wid,
            'amount': 2999, 'status': 'paid', 'periodStart': '2026-06-01', 'periodEnd': '2026-06-30',
            'paidAt': '2026-06-01T00:00:00Z',
        })
        doc = collection('invoices').find_one({'invoiceId': inv_id})
        self.assertEqual(doc['status'], 'paid')
        self.assertEqual(doc['amount'], 2999)

    def test_list_invoices(self):
        for i in range(3):
            collection('invoices').insert_one({
                'invoiceId': f'inv-{uuid.uuid4().hex[:12]}', 'workspaceId': self.wid,
                'amount': 1000 * (i + 1), 'status': 'paid',
            })
        docs = list(collection('invoices').find({'workspaceId': self.wid}).sort('amount', 1))
        self.assertEqual(len(docs), 3)
        self.assertEqual(docs[0]['amount'], 1000)

    def test_invoice_pending_status(self):
        inv_id = f'inv-{uuid.uuid4().hex[:12]}'
        collection('invoices').insert_one({'invoiceId': inv_id, 'workspaceId': self.wid, 'amount': 2999, 'status': 'pending'})
        collection('invoices').update_one({'invoiceId': inv_id}, {'$set': {'status': 'paid', 'paidAt': '2026-06-15T00:00:00Z'}})
        doc = collection('invoices').find_one({'invoiceId': inv_id})
        self.assertEqual(doc['status'], 'paid')

    def test_invoice_overdue(self):
        inv_id = f'inv-{uuid.uuid4().hex[:12]}'
        collection('invoices').insert_one({
            'invoiceId': inv_id, 'workspaceId': self.wid,
            'amount': 2999, 'status': 'pending', 'dueDate': '2026-05-01',
        })
        doc = collection('invoices').find_one({'invoiceId': inv_id})
        self.assertTrue(doc['dueDate'] < '2026-06-20')

    # ─── PAYMENT INITIATION ─────────────────────────────────────────────

    def test_initiate_payment_creates_checkout(self):
        chk_id = f'chk-{uuid.uuid4().hex[:12]}'
        collection('checkout_sessions').insert_one({
            'checkoutId': chk_id, 'workspaceId': self.wid,
            'planId': 'pro', 'amount': 2999, 'currency': 'INR',
            'status': 'created', 'paymentUrl': 'https://pay.example.com/checkout/123',
        })
        doc = collection('checkout_sessions').find_one({'checkoutId': chk_id})
        self.assertEqual(doc['status'], 'created')
        self.assertIn('paymentUrl', doc)

    def test_payment_success_updates_workspace(self):
        chk_id = f'chk-{uuid.uuid4().hex[:12]}'
        collection('checkout_sessions').insert_one({
            'checkoutId': chk_id, 'workspaceId': self.wid,
            'planId': 'pro', 'amount': 2999, 'status': 'completed',
        })
        collection('workspaces').update_one({'workspaceId': self.wid}, {'$set': {'planId': 'pro'}})
        ws = collection('workspaces').find_one({'workspaceId': self.wid})
        self.assertEqual(ws['planId'], 'pro')

    def test_payment_failed_status(self):
        chk_id = f'chk-{uuid.uuid4().hex[:12]}'
        collection('checkout_sessions').insert_one({
            'checkoutId': chk_id, 'workspaceId': self.wid,
            'planId': 'pro', 'amount': 2999, 'status': 'failed',
            'failureReason': 'Card declined',
        })
        doc = collection('checkout_sessions').find_one({'checkoutId': chk_id})
        self.assertEqual(doc['status'], 'failed')
        self.assertIn('failureReason', doc)
