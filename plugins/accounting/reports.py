"""
Accounting — Report Generators
================================
"""


def trial_balance_report(workspace_id: str, **params) -> dict:
    """Generate trial balance report."""
    from .models import Account
    result = Account.find(workspace_id=workspace_id, is_active=True, limit=9999)
    accounts = result.get("items", [])

    total_debit = 0.0
    total_credit = 0.0
    by_type = {}

    for a in accounts:
        balance = a.current_balance or 0.0
        if a.account_type in ("asset", "expense"):
            total_debit += balance
        else:
            total_credit += balance
        by_type.setdefault(a.account_type, {"count": 0, "balance": 0.0})
        by_type[a.account_type]["count"] += 1
        by_type[a.account_type]["balance"] += balance

    return {
        "title": "Trial Balance",
        "workspace_id": workspace_id,
        "summary": {
            "total_accounts": len(accounts),
            "total_debit": total_debit,
            "total_credit": total_credit,
            "balanced": abs(total_debit - total_credit) < 0.01,
        },
        "by_type": by_type,
        "accounts": [
            {"name": a.name, "code": a.code, "type": a.account_type,
             "group": a.group_name, "balance": a.current_balance or 0.0,
             "is_debit": a.account_type in ("asset", "expense")}
            for a in accounts
        ],
    }


def profit_loss_report(workspace_id: str, **params) -> dict:
    """Generate profit & loss statement."""
    from .models import Account
    result = Account.find(workspace_id=workspace_id, is_active=True, limit=9999)
    accounts = result.get("items", [])

    income = [a for a in accounts if a.account_type == "income"]
    expenses = [a for a in accounts if a.account_type == "expense"]

    total_income = sum(a.current_balance or 0 for a in income)
    total_expenses = sum(a.current_balance or 0 for a in expenses)
    net_profit = total_income - total_expenses

    return {
        "title": "Profit & Loss Statement",
        "workspace_id": workspace_id,
        "summary": {
            "total_income": total_income,
            "total_expenses": total_expenses,
            "net_profit": net_profit,
            "is_profitable": net_profit >= 0,
        },
        "income": [{"name": a.name, "balance": a.current_balance or 0} for a in income],
        "expenses": [{"name": a.name, "balance": a.current_balance or 0} for a in expenses],
    }


def balance_sheet_report(workspace_id: str, **params) -> dict:
    """Generate balance sheet."""
    from .models import Account
    result = Account.find(workspace_id=workspace_id, is_active=True, limit=9999)
    accounts = result.get("items", [])

    assets = [a for a in accounts if a.account_type == "asset"]
    liabilities = [a for a in accounts if a.account_type == "liability"]
    equity = [a for a in accounts if a.account_type == "equity"]

    total_assets = sum(a.current_balance or 0 for a in assets)
    total_liabilities = sum(a.current_balance or 0 for a in liabilities)
    total_equity = sum(a.current_balance or 0 for a in equity)

    return {
        "title": "Balance Sheet",
        "workspace_id": workspace_id,
        "summary": {
            "total_assets": total_assets,
            "total_liabilities": total_liabilities,
            "total_equity": total_equity,
            "balanced": abs(total_assets - (total_liabilities + total_equity)) < 0.01,
        },
        "assets": [{"name": a.name, "balance": a.current_balance or 0} for a in assets],
        "liabilities": [{"name": a.name, "balance": a.current_balance or 0} for a in liabilities],
        "equity": [{"name": a.name, "balance": a.current_balance or 0} for a in equity],
    }


def account_ledger_report(workspace_id: str, account_id: str, **params) -> dict:
    """Generate account ledger report."""
    from .models import Account, JournalEntry
    account = Account.find_by_id(account_id)
    if not account:
        return {"title": "Ledger Report", "error": "Account not found"}

    journals = JournalEntry.find(workspace_id=workspace_id, limit=500)
    entries = []
    running_balance = account.opening_balance or 0

    for je in journals.get("items", []):
        for line in je.lines or []:
            if line.get("account_id") == account_id:
                running_balance += line.get("debit", 0) - line.get("credit", 0)
                entries.append({
                    "date": je.entry_date,
                    "memo": je.memo,
                    "debit": line.get("debit", 0),
                    "credit": line.get("credit", 0),
                    "balance": running_balance,
                })

    return {
        "title": f"Ledger — {account.name}",
        "workspace_id": workspace_id,
        "account": {"name": account.name, "code": account.code, "type": account.account_type},
        "opening_balance": account.opening_balance or 0,
        "current_balance": account.current_balance or 0,
        "entries": entries,
    }
