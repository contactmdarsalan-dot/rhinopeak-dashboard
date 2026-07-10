"""
Accounting — REST API
======================
Chart of Accounts, Journal Entries, Cash/Bank, Expenses,
Trial Balance, P&L, Balance Sheet, Account Ledger.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response
from apps.rhinokhata.services.accounting_service import (
    create_account as _create_account,
    create_journal_entry as _create_journal_entry,
    trial_balance as _trial_balance,
    profit_loss as _profit_loss,
    balance_sheet as _balance_sheet,
    account_ledger as _account_ledger,
)
from apps.rhinokhata.services.mongo_service import (
    create_cash_bank_account as _create_cash_bank,
    authenticate_access_token as _authenticate_access_token,
)

from .models import Account, CashBankAccount, ExpenseCategory, FiscalPeriod, JournalEntry


# ── Chart of Accounts ────────────────────────────────────

@api.get("/accounting/accounts", permission="accounting.account.view")
def list_accounts(request):
    workspace_id = request.GET.get("workspace_id", "")
    account_type = request.GET.get("account_type")
    group = request.GET.get("group")
    search = request.GET.get("search", "")

    kwargs = {"workspace_id": workspace_id, "limit": 200}
    if account_type:
        kwargs["account_type"] = account_type
    if group:
        kwargs["group_name"] = group
    if search:
        kwargs["search"] = search

    result = Account.find(**kwargs)
    return response.ok([a.to_dict() for a in result.get("items", [])])


@api.get("/accounting/accounts/{account_id}", permission="accounting.account.view")
def get_account(request, account_id):
    account = Account.find_by_id(account_id)
    if not account:
        return response.not_found("Account not found")
    return response.ok(account.to_dict())


@api.post("/accounting/accounts", permission="accounting.account.create")
def create_account_endpoint(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    # Create in plugin model
    account = Account.create(**data)

    # Sync to monolith accounting service
    try:
        monolith = _create_account(ws, {
            "name": data["name"],
            "accountType": data.get("account_type", "expense"),
            "groupName": data.get("group_name", ""),
            "description": data.get("description", ""),
            "openingBalance": data.get("opening_balance", 0),
        })
        if monolith and monolith.get("id"):
            account.monolith_account_id = monolith["id"]
            account.save()
    except Exception:
        pass  # Plugin model exists regardless

    event.publish("accounting.account.created", {
        "account_id": account._id,
        "name": account.name,
        "account_type": account.account_type,
        "workspace_id": ws,
    })
    return response.created(account.to_dict())


@api.put("/accounting/accounts/{account_id}", permission="accounting.account.edit")
def update_account_endpoint(request, account_id):
    data = json.loads(request.body)
    account = Account.find_by_id(account_id)
    if not account:
        return response.not_found("Account not found")
    if account.is_system_account:
        return response.error("Cannot modify system accounts", code="SYSTEM_ACCOUNT")

    for key in ("name", "code", "account_type", "group_name", "description",
                 "is_active", "opening_balance"):
        if key in data:
            setattr(account, key, data[key])
    account.save()

    event.publish("accounting.account.updated", {
        "account_id": account_id,
        "workspace_id": account.workspace_id,
    })
    return response.ok(account.to_dict())


@api.delete("/accounting/accounts/{account_id}", permission="accounting.account.delete")
def delete_account_endpoint(request, account_id):
    account = Account.find_by_id(account_id)
    if not account:
        return response.not_found("Account not found")
    if account.is_system_account:
        return response.error("Cannot delete system accounts", code="SYSTEM_ACCOUNT")
    account.is_active = False
    account.save()
    return response.ok({"deactivated": account_id})


@api.post("/accounting/accounts/seed", permission="accounting.account.create")
def seed_default_accounts(request):
    """Seed default chart of accounts for a workspace."""
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    try:
        result = _seed_accounts(ws)
        return response.ok({"seeded": True, "result": result})
    except Exception as e:
        return response.error(str(e), code="SEED_FAILED")


# ── Journal Entries ──────────────────────────────────────

@api.get("/accounting/journal", permission="accounting.journal.view")
def list_journals(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    from_date = request.GET.get("from_date")
    to_date = request.GET.get("to_date")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    if from_date:
        kwargs["entry_date__gte"] = from_date
    if to_date:
        kwargs["entry_date__lte"] = to_date

    result = JournalEntry.find(**kwargs)
    return response.ok(
        [je.to_dict() for je in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/accounting/journal/{journal_id}", permission="accounting.journal.view")
def get_journal(request, journal_id):
    je = JournalEntry.find_by_id(journal_id)
    if not je:
        return response.not_found("Journal entry not found")
    return response.ok(je.to_dict())


@api.post("/accounting/journal", permission="accounting.journal.create")
def create_journal(request):
    """Create a double-entry journal entry."""
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    user_id = data.get("created_by", "")
    user_name = data.get("created_by_name", "")
    lines = data.get("lines", [])

    # Calculate totals
    total_debit = sum(l.get("debit", 0) for l in lines)
    total_credit = sum(l.get("credit", 0) for l in lines)

    if abs(total_debit - total_credit) > 0.001:
        return response.error(
            "Journal entry is not balanced: debits must equal credits",
            code="UNBALANCED",
        )

    je = JournalEntry.create(
        entry_date=data.get("entry_date", ""),
        memo=data.get("memo", ""),
        lines=lines,
        total_debit=total_debit,
        total_credit=total_credit,
        reference_type=data.get("reference_type", ""),
        reference_id=data.get("reference_id", ""),
        created_by=user_id,
        created_by_name=user_name,
        workspace_id=ws,
    )

    # Sync to monolith if auto-post is enabled
    if data.get("auto_post", True):
        try:
            monolith = _create_journal_entry(ws, user_id, user_name, {
                "entryDate": data.get("entry_date", ""),
                "memo": data.get("memo", ""),
                "lines": lines,
                "referenceType": data.get("reference_type", ""),
                "referenceId": data.get("reference_id", ""),
            })
            if monolith and monolith.get("id"):
                je.monolith_journal_id = monolith["id"]
                je.status = "posted"
                je.save()
        except Exception:
            pass  # Plugin model exists regardless

    event.publish("accounting.journal.created", {
        "journal_id": je._id,
        "memo": je.memo,
        "total": total_debit,
        "workspace_id": ws,
    })
    return response.created(je.to_dict())


@api.post("/accounting/journal/{journal_id}/submit", permission="accounting.journal.edit")
def submit_journal(request, journal_id):
    je = JournalEntry.find_by_id(journal_id)
    if not je:
        return response.not_found("Journal entry not found")
    je.status = "submitted"
    je.save()
    return response.ok(je.to_dict())


@api.post("/accounting/journal/{journal_id}/approve", permission="accounting.journal.approve")
def approve_journal(request, journal_id):
    data = json.loads(request.body)
    je = JournalEntry.find_by_id(journal_id)
    if not je:
        return response.not_found("Journal entry not found")
    je.status = "approved"
    je.approved_by = data.get("approved_by", "")
    from apps.rhinokhata.services.normalization_service import iso_now
    je.approved_at = iso_now()
    je.save()

    event.publish("accounting.journal.approved", {
        "journal_id": journal_id,
        "workspace_id": je.workspace_id,
    })
    return response.ok(je.to_dict())


@api.post("/accounting/journal/{journal_id}/reject", permission="accounting.journal.approve")
def reject_journal(request, journal_id):
    je = JournalEntry.find_by_id(journal_id)
    if not je:
        return response.not_found("Journal entry not found")
    je.status = "rejected"
    je.save()

    event.publish("accounting.journal.rejected", {
        "journal_id": journal_id,
        "workspace_id": je.workspace_id,
    })
    return response.ok(je.to_dict())


# ── Financial Reports ────────────────────────────────────

@api.get("/accounting/reports/trial-balance", permission="accounting.report.view")
def trial_balance_endpoint(request):
    workspace_id = request.GET.get("workspace_id", "")
    as_at = request.GET.get("as_at", "")
    try:
        result = _trial_balance(workspace_id, as_at or None)
        return response.ok(result)
    except Exception as e:
        # Fallback to plugin-level calculation
        accounts = Account.find(workspace_id=workspace_id, is_active=True, limit=500)
        items = accounts.get("items", [])
        return response.ok({
            "accounts": [{"name": a.name, "type": a.account_type,
                          "balance": a.current_balance} for a in items],
        })


@api.get("/accounting/reports/profit-loss", permission="accounting.report.view")
def profit_loss_endpoint(request):
    workspace_id = request.GET.get("workspace_id", "")
    from_date = request.GET.get("from_date", "")
    to_date = request.GET.get("to_date", "")
    try:
        result = _profit_loss(workspace_id, from_date or None, to_date or None)
        return response.ok(result)
    except Exception:
        return response.ok({"note": "Profit & Loss calculation requires monolith service"})


@api.get("/accounting/reports/balance-sheet", permission="accounting.report.view")
def balance_sheet_endpoint(request):
    workspace_id = request.GET.get("workspace_id", "")
    as_at = request.GET.get("as_at", "")
    try:
        result = _balance_sheet(workspace_id, as_at or None)
        return response.ok(result)
    except Exception:
        return response.ok({"note": "Balance Sheet calculation requires monolith service"})


@api.get("/accounting/reports/ledger/{account_id}", permission="accounting.ledger.view")
def account_ledger_endpoint(request, account_id):
    workspace_id = request.GET.get("workspace_id", "")
    from_date = request.GET.get("from_date", "")
    to_date = request.GET.get("to_date", "")
    page = int(request.GET.get("page", 1))
    try:
        result = _account_ledger(workspace_id, account_id,
                                  from_date or None, to_date or None,
                                  page=page, page_size=50)
        return response.ok(result)
    except Exception:
        return response.ok({"note": "Ledger requires monolith service", "account_id": account_id})


# ── Cash & Bank Accounts ─────────────────────────────────

@api.get("/accounting/cash-bank", permission="accounting.cashbank.manage")
def list_cash_bank(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = CashBankAccount.find(workspace_id=workspace_id, limit=50)
    return response.ok([c.to_dict() for c in result.get("items", [])])


@api.post("/accounting/cash-bank", permission="accounting.cashbank.manage")
def create_cash_bank(request):
    data = json.loads(request.body)
    account = CashBankAccount.create(**data)

    # Sync to monolith
    try:
        token = data.get("accessToken", "")
        user = _authenticate_access_token(token)
        monolith = _create_cash_bank(user, {
            "name": data["name"],
            "accountType": data.get("account_type", "bank"),
            "accountNumber": data.get("account_number", ""),
            "bankName": data.get("bank_name", ""),
            "ifscCode": data.get("ifsc_code", ""),
            "openingBalance": data.get("opening_balance", 0),
        })
        if monolith and monolith.get("id"):
            account.monolith_account_id = monolith["id"]
            account.save()
    except Exception:
        pass

    return response.created(account.to_dict())


@api.put("/accounting/cash-bank/{account_id}", permission="accounting.cashbank.manage")
def update_cash_bank(request, account_id):
    data = json.loads(request.body)
    account = CashBankAccount.find_by_id(account_id)
    if not account:
        return response.not_found("Cash/bank account not found")
    for key in ("name", "account_type", "account_number", "bank_name",
                 "ifsc_code", "branch", "current_balance", "is_active"):
        if key in data:
            setattr(account, key, data[key])
    account.save()
    return response.ok(account.to_dict())


@api.delete("/accounting/cash-bank/{account_id}", permission="accounting.cashbank.manage")
def delete_cash_bank(request, account_id):
    account = CashBankAccount.find_by_id(account_id)
    if not account:
        return response.not_found("Cash/bank account not found")
    account.is_active = False
    account.save()
    return response.ok({"deactivated": account_id})


# ── Expense Categories ───────────────────────────────────

@api.get("/accounting/expense-categories", permission="accounting.expense.manage")
def list_expense_categories(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = ExpenseCategory.find(workspace_id=workspace_id, limit=100)
    return response.ok([c.to_dict() for c in result.get("items", [])])


@api.post("/accounting/expense-categories", permission="accounting.expense.manage")
def create_expense_category_endpoint(request):
    data = json.loads(request.body)
    cat = ExpenseCategory.create(**data)
    return response.created(cat.to_dict())


@api.put("/accounting/expense-categories/{category_id}", permission="accounting.expense.manage")
def update_expense_category_endpoint(request, category_id):
    data = json.loads(request.body)
    cat = ExpenseCategory.find_by_id(category_id)
    if not cat:
        return response.not_found("Expense category not found")
    for key in ("name", "description", "account_id", "is_active"):
        if key in data:
            setattr(cat, key, data[key])
    cat.save()
    return response.ok(cat.to_dict())


@api.delete("/accounting/expense-categories/{category_id}", permission="accounting.expense.manage")
def delete_expense_category_endpoint(request, category_id):
    cat = ExpenseCategory.find_by_id(category_id)
    if not cat:
        return response.not_found("Expense category not found")
    cat.delete()
    return response.ok({"deleted": category_id})


# ── Fiscal Periods ───────────────────────────────────────

@api.get("/accounting/fiscal-periods", permission="accounting.fiscal.manage")
def list_fiscal_periods(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = FiscalPeriod.find(workspace_id=workspace_id, limit=50)
    return response.ok([p.to_dict() for p in result.get("items", [])])


@api.post("/accounting/fiscal-periods", permission="accounting.fiscal.manage")
def create_fiscal_period(request):
    data = json.loads(request.body)
    period = FiscalPeriod.create(**data)
    return response.created(period.to_dict())


@api.post("/accounting/fiscal-periods/{period_id}/close", permission="accounting.fiscal.manage")
def close_fiscal_period(request, period_id):
    data = json.loads(request.body)
    period = FiscalPeriod.find_by_id(period_id)
    if not period:
        return response.not_found("Fiscal period not found")
    period.status = "closed"
    period.closed_by = data.get("closed_by", "")
    from apps.rhinokhata.services.normalization_service import iso_now
    period.closed_at = iso_now()
    period.save()

    event.publish("accounting.period.closed", {
        "period_id": period_id,
        "name": period.name,
        "workspace_id": period.workspace_id,
    })
    return response.ok(period.to_dict())


# ── Summary ──────────────────────────────────────────────

@api.get("/accounting/summary", permission="accounting.report.view")
def accounting_summary(request):
    """Get accounting dashboard summary."""
    workspace_id = request.GET.get("workspace_id", "")
    accounts = Account.find(workspace_id=workspace_id, limit=1).get("total", 0)
    pending_journals = JournalEntry.find(
        workspace_id=workspace_id, status="draft", limit=1
    ).get("total", 0)
    cash_bank = CashBankAccount.find(workspace_id=workspace_id, limit=1).get("total", 0)

    tb = None
    try:
        tb = _trial_balance(workspace_id)
    except Exception:
        pass

    return response.ok({
        "total_accounts": accounts,
        "pending_journals": pending_journals,
        "cash_bank_accounts": cash_bank,
        "trial_balance": tb,
    })
