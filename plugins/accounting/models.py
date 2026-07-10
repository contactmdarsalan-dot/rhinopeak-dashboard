"""
Accounting — Data Models
==========================
Account:            Chart of Accounts (wraps monolith account service)
JournalEntry:       Double-entry journal entry with lines
JournalLine:        Individual line within a journal entry
CashBankAccount:    Cash/bank account record
ExpenseCategory:    Expense category for expense tracking
FiscalPeriod:       Fiscal/accounting period configuration
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model

ACCOUNT_TYPES = ["asset", "liability", "equity", "income", "expense"]
JOURNAL_STATUSES = ["draft", "submitted", "approved", "rejected", "posted"]
FISCAL_PERIOD_STATUSES = ["open", "closed", "locked"]


# ── Account (Chart of Accounts) ─────────────────────────

class Account(Model):
    """Chart of Accounts entry.

    Wraps the monolith accounting_service for synchronization.
    """

    __collection__ = "acct_accounts"
    __search_fields__ = ["name", "code", "group_name"]

    name: str = Field(str, required=True)
    code: str = Field(str, default="")
    account_type: str = Field(str, required=True)  # asset, liability, equity, income, expense
    group_name: str = Field(str, default="")
    parent_id: str = Field(str, default="")
    description: str = Field(str, default="")
    opening_balance: float = Field(float, default=0.0)
    current_balance: float = Field(float, default=0.0)
    is_active: bool = Field(bool, default=True)
    is_system_account: bool = Field(bool, default=False)
    currency: str = Field(str, default="INR")
    workspace_id: str = Field(str, required=True)
    monolith_account_id: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Journal Entry ────────────────────────────────────────

class JournalEntry(Model):
    """Double-entry journal entry with multiple lines."""

    __collection__ = "acct_journal_entries"
    __search_fields__ = ["entry_number", "memo", "reference"]

    entry_number: str = Field(str, default="")
    entry_date: str = Field(str, required=True)
    memo: str = Field(str, default="")
    status: str = Field(str, default="draft")  # draft, submitted, approved, rejected, posted
    lines: list = Field(list, default=[])  # list of JournalLine dicts
    total_debit: float = Field(float, default=0.0)
    total_credit: float = Field(float, default=0.0)
    reference_type: str = Field(str, default="")
    reference_id: str = Field(str, default="")
    created_by: str = Field(str, default="")
    created_by_name: str = Field(str, default="")
    approved_by: str = Field(str, default="")
    approved_at: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    monolith_journal_id: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Cash & Bank Account ─────────────────────────────────

class CashBankAccount(Model):
    """Cash/bank account for payment tracking."""

    __collection__ = "acct_cash_bank_accounts"
    __search_fields__ = ["name", "account_number", "bank_name"]

    name: str = Field(str, required=True)
    account_type: str = Field(str, default="bank")  # cash, bank, credit_card, digital_wallet
    account_number: str = Field(str, default="")
    bank_name: str = Field(str, default="")
    ifsc_code: str = Field(str, default="")
    branch: str = Field(str, default="")
    opening_balance: float = Field(float, default=0.0)
    current_balance: float = Field(float, default=0.0)
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    monolith_account_id: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Expense Category ─────────────────────────────────────

class ExpenseCategory(Model):
    """Expense category for classifying expenses."""

    __collection__ = "acct_expense_categories"
    __search_fields__ = ["name"]

    name: str = Field(str, required=True)
    description: str = Field(str, default="")
    account_id: str = Field(str, default="")
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Fiscal Period ────────────────────────────────────────

class FiscalPeriod(Model):
    """Fiscal/accounting period configuration per workspace."""

    __collection__ = "acct_fiscal_periods"
    __search_fields__ = ["name"]

    name: str = Field(str, required=True)  # e.g., "FY 2025-26"
    start_date: str = Field(str, required=True)
    end_date: str = Field(str, required=True)
    status: str = Field(str, default="open")  # open, closed, locked
    is_current: bool = Field(bool, default=False)
    notes: str = Field(str, default="")
    closed_by: str = Field(str, default="")
    closed_at: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
