"""
Tests for Pydantic model validation — pass and fail cases for domain schemas.
"""
from __future__ import annotations
import uuid
from datetime import date, datetime
from decimal import Decimal
from django.test import SimpleTestCase
from pydantic import ValidationError
from apps.rhinokhata.domain import (
    UserCreate, UserLogin, WorkspaceCreate,
    AccountCreate, AccountUpdate, JournalEntryCreate, JournalLine,
    VoucherCreate, ProductCreate, OrderCreate,
    PlatformCreate, FeatureFlagCreate, SupportTicketCreate,
    PlanCreate, InvoiceCreate, CheckoutSessionCreate,
    CostCenterCreate, BudgetCreate,
    BankStatementCreate, ReconciliationMatch,
)


class DomainValidationTestCase(SimpleTestCase):
    maxDiff = None

    # ─── USER SCHEMAS ───────────────────────────────────────────────────

    def test_user_create_valid(self):
        data = UserCreate(name='John', email='john@test.com', password='ValidPass123!', businessName='Biz')
        self.assertEqual(data.email, 'john@test.com')

    def test_user_create_invalid_email(self):
        with self.assertRaises(ValidationError):
            UserCreate(name='John', email='not-an-email', password='ValidPass123!', businessName='Biz')

    def test_user_create_short_password(self):
        with self.assertRaises(ValidationError):
            UserCreate(name='John', email='john@test.com', password='123', businessName='Biz')

    def test_user_create_missing_name(self):
        with self.assertRaises(ValidationError):
            UserCreate(email='john@test.com', password='ValidPass123!', businessName='Biz')

    def test_user_login_valid(self):
        data = UserLogin(email='john@test.com', password='ValidPass123!')
        self.assertEqual(data.email, 'john@test.com')

    def test_user_login_empty_email(self):
        with self.assertRaises(ValidationError):
            UserLogin(email='', password='ValidPass123!')

    def test_user_login_empty_password(self):
        with self.assertRaises(ValidationError):
            UserLogin(email='john@test.com', password='')

    # ─── WORKSPACE ──────────────────────────────────────────────────────

    def test_workspace_create_valid(self):
        data = WorkspaceCreate(name='My Business')
        self.assertEqual(data.name, 'My Business')

    def test_workspace_create_empty_name(self):
        data = WorkspaceCreate(name='')
        self.assertEqual(data.name, '')

    # ─── ACCOUNT ────────────────────────────────────────────────────────

    def test_account_create_valid(self):
        data = AccountCreate(name='Cash', groupSlug='current_assets', openingBalance=0)
        self.assertEqual(data.name, 'Cash')

    def test_account_create_valid_with_opening_balance(self):
        data = AccountCreate(name='Bank', groupSlug='bank_accounts', openingBalance=50000)
        self.assertEqual(data.openingBalance, 50000)

    def test_account_create_empty_name(self):
        with self.assertRaises(ValidationError):
            AccountCreate(name='', groupSlug='current_assets')

    def test_account_create_invalid_group(self):
        data = AccountCreate(name='Test', groupSlug='nonexistent_group')
        self.assertEqual(data.groupSlug, 'nonexistent_group')

    def test_account_update_valid(self):
        data = AccountUpdate(name='Updated Cash')
        self.assertEqual(data.name, 'Updated Cash')

    def test_account_update_empty_name(self):
        with self.assertRaises(ValidationError):
            AccountUpdate(name='')

    # ─── JOURNAL ENTRY ──────────────────────────────────────────────────

    def test_journal_line_valid(self):
        line = JournalLine(accountId='acct-123', debit=1000, credit=0)
        self.assertEqual(line.debit, 1000)

    def test_journal_line_both_zero(self):
        line = JournalLine(accountId='acct-123', debit=0, credit=0)
        self.assertEqual(line.debit, 0)

    def test_journal_line_both_nonzero(self):
        with self.assertRaises(ValidationError):
            JournalLine(accountId='acct-123', debit=1000, credit=500)

    def test_journal_line_negative_debit(self):
        with self.assertRaises(ValidationError):
            JournalLine(accountId='acct-123', debit=-100, credit=0)

    def test_journal_line_negative_credit(self):
        with self.assertRaises(ValidationError):
            JournalLine(accountId='acct-123', debit=0, credit=-100)

    def test_journal_entry_create_valid(self):
        data = JournalEntryCreate(
            date='2026-06-01',
            lines=[
                JournalLine(accountId='acct-1', debit=1000, credit=0),
                JournalLine(accountId='acct-2', debit=0, credit=1000),
            ],
            description='Test entry',
        )
        self.assertEqual(len(data.lines), 2)

    def test_journal_entry_single_line(self):
        with self.assertRaises(ValidationError):
            JournalEntryCreate(
                date='2026-06-01',
                lines=[JournalLine(accountId='acct-1', debit=1000, credit=0)],
                description='Single line',
            )

    def test_journal_entry_empty_lines(self):
        with self.assertRaises(ValidationError):
            JournalEntryCreate(date='2026-06-01', lines=[], description='Empty')

    def test_journal_entry_invalid_date(self):
        with self.assertRaises(ValidationError):
            JournalEntryCreate(date='not-a-date', lines=[
                JournalLine(accountId='acct-1', debit=500, credit=0),
                JournalLine(accountId='acct-2', debit=0, credit=500),
            ], description='Bad date')

    # ─── VOUCHER ────────────────────────────────────────────────────────

    def test_voucher_create_valid(self):
        data = VoucherCreate(voucherType='payment', amount=1000, date='2026-06-01')
        self.assertEqual(data.voucherType, 'payment')

    def test_voucher_create_invalid_type(self):
        with self.assertRaises(ValidationError):
            VoucherCreate(voucherType='invalid_type', amount=1000, date='2026-06-01')

    def test_voucher_create_negative_amount(self):
        with self.assertRaises(ValidationError):
            VoucherCreate(voucherType='payment', amount=-100, date='2026-06-01')

    def test_voucher_create_zero_amount(self):
        with self.assertRaises(ValidationError):
            VoucherCreate(voucherType='payment', amount=0, date='2026-06-01')

    def test_voucher_create_invalid_date(self):
        with self.assertRaises(ValidationError):
            VoucherCreate(voucherType='payment', amount=1000, date='bad-date')

    # ─── PRODUCT ────────────────────────────────────────────────────────

    def test_product_create_valid(self):
        data = ProductCreate(name='Widget', sku='WDG-001', unit='pcs', rate=100)
        self.assertEqual(data.sku, 'WDG-001')

    def test_product_create_negative_rate(self):
        with self.assertRaises(ValidationError):
            ProductCreate(name='Widget', sku='WDG-002', unit='pcs', rate=-10)

    def test_product_create_zero_rate(self):
        data = ProductCreate(name='Free Item', sku='FREE', unit='pcs', rate=0)
        self.assertEqual(data.rate, 0)

    # ─── ORDER ──────────────────────────────────────────────────────────

    def test_order_create_valid(self):
        data = OrderCreate(type='purchase', items=[{'productName': 'Widget', 'qty': 5, 'rate': 100}])
        self.assertEqual(data.type, 'purchase')

    def test_order_create_empty_items(self):
        with self.assertRaises(ValidationError):
            OrderCreate(type='sales', items=[])

    def test_order_create_invalid_type(self):
        with self.assertRaises(ValidationError):
            OrderCreate(type='invalid', items=[{'productName': 'W', 'qty': 1, 'rate': 10}])

    # ─── PLATFORM ───────────────────────────────────────────────────────

    def test_platform_create_valid(self):
        data = PlatformCreate(name='Test Platform', slug='test-plat')
        self.assertEqual(data.slug, 'test-plat')

    def test_platform_create_empty_name(self):
        with self.assertRaises(ValidationError):
            PlatformCreate(name='', slug='test')

    # ─── FEATURE FLAG ───────────────────────────────────────────────────

    def test_feature_flag_valid(self):
        data = FeatureFlagCreate(key='dark_mode', enabled=False, platformId='plat-1')
        self.assertFalse(data.enabled)

    # ─── SUPPORT TICKET ─────────────────────────────────────────────────

    def test_support_ticket_valid(self):
        data = SupportTicketCreate(subject='Login Issue', status='open', priority='high', platformId='plat-1')
        self.assertEqual(data.priority, 'high')

    def test_support_ticket_invalid_priority(self):
        with self.assertRaises(ValidationError):
            SupportTicketCreate(subject='Issue', status='open', priority='urgent', platformId='plat-1')

    # ─── PLAN ───────────────────────────────────────────────────────────

    def test_plan_create_valid(self):
        data = PlanCreate(name='Pro', price=2999, interval='monthly')
        self.assertEqual(data.price, 2999)

    def test_plan_create_negative_price(self):
        with self.assertRaises(ValidationError):
            PlanCreate(name='Free', price=-1, interval='monthly')

    # ─── INVOICE ────────────────────────────────────────────────────────

    def test_invoice_create_valid(self):
        data = InvoiceCreate(amount=2999, status='pending', workspaceId='ws-1')
        self.assertEqual(data.amount, 2999)

    # ─── CHECKOUT ───────────────────────────────────────────────────────

    def test_checkout_create_valid(self):
        data = CheckoutSessionCreate(workspaceId='ws-1', planId='pro', amount=2999, currency='INR')
        self.assertEqual(data.currency, 'INR')

    def test_checkout_create_invalid_currency(self):
        with self.assertRaises(ValidationError):
            CheckoutSessionCreate(workspaceId='ws-1', planId='pro', amount=2999, currency='XYZ')

    # ─── COST CENTER ────────────────────────────────────────────────────

    def test_cost_center_valid(self):
        data = CostCenterCreate(name='Marketing', code='CC-MKT', workspaceId='ws-1')
        self.assertEqual(data.code, 'CC-MKT')

    # ─── BUDGET ─────────────────────────────────────────────────────────

    def test_budget_create_valid(self):
        data = BudgetCreate(fiscalYear='2026-27', workspaceId='ws-1', items=[{'accountCode': '4000', 'budgeted': 100000}])
        self.assertEqual(data.fiscalYear, '2026-27')

    # ─── BANK STATEMENT ─────────────────────────────────────────────────

    def test_bank_statement_valid(self):
        data = BankStatementCreate(period='2026-06', accountId='acct-1', workspaceId='ws-1', lines=[])
        self.assertEqual(data.period, '2026-06')

    # ─── RECONCILIATION MATCH ───────────────────────────────────────────

    def test_reconciliation_match_valid(self):
        data = ReconciliationMatch(statementLineIndex=0, journalEntryId='je-1', workspaceId='ws-1')
        self.assertEqual(data.journalEntryId, 'je-1')
