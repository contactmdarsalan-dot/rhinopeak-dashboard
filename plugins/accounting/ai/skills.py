"""
Accounting — AI Skills
=======================
"""


def show_trial_balance(params: dict, user_context: dict) -> dict:
    """AI skill: Show the current trial balance."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Account
        result = Account.find(workspace_id=workspace_id, is_active=True, limit=500)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No accounts found.", "data": []}

        total_debit = sum(a.current_balance or 0 for a in items
                         if a.account_type in ("asset", "expense"))
        total_credit = sum(a.current_balance or 0 for a in items
                          if a.account_type in ("liability", "equity", "income"))

        lines = [f"Trial Balance ({len(items)} accounts):"]
        for a in items[:30]:
            bal = a.current_balance or 0
            lines.append(f"  \u2022 {a.name} ({a.account_type}): {bal:,.2f}")
        lines.append(f"\nTotal Debit: {total_debit:,.2f}")
        lines.append(f"Total Credit: {total_credit:,.2f}")
        balanced = abs(total_debit - total_credit) < 0.01
        lines.append(f"{'✓ Balanced' if balanced else '✗ UNBALANCED'}")

        return {
            "success": True,
            "message": "\n".join(lines),
            "data": {
                "accounts": [a.to_dict() for a in items],
                "total_debit": total_debit,
                "total_credit": total_credit,
                "balanced": balanced,
            },
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def get_account_ledger(params: dict, user_context: dict) -> dict:
    """AI skill: Get ledger for a specific account by name."""
    workspace_id = user_context.get("workspace_id")
    account_name = params.get("account", "")
    if not account_name:
        return {"success": False, "message": "Account name required.", "data": []}
    try:
        from ..models import Account, JournalEntry
        result = Account.find(workspace_id=workspace_id, search=account_name, limit=5)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No account found matching '{account_name}'.", "data": []}

        account = items[0]
        journals = JournalEntry.find(workspace_id=workspace_id, limit=200)
        relevant = []
        for je in journals.get("items", []):
            for line in je.lines or []:
                if line.get("account_id") == account._id:
                    relevant.append({
                        "date": je.entry_date,
                        "memo": je.memo,
                        "debit": line.get("debit", 0),
                        "credit": line.get("credit", 0),
                    })

        lines = [f"Ledger — {account.name} (Balance: {account.current_balance or 0:,.2f})"]
        for r in relevant[:30]:
            lines.append(f"  {r['date']} | {r['memo'][:40]} | Dr: {r['debit']:,.2f} | Cr: {r['credit']:,.2f}")
        if len(relevant) > 30:
            lines.append(f"  ... and {len(relevant) - 30} more entries")

        return {"success": True, "message": "\n".join(lines), "data": relevant}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_profit_loss(params: dict, user_context: dict) -> dict:
    """AI skill: Show profit and loss statement."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Account
        result = Account.find(workspace_id=workspace_id, is_active=True, limit=500)
        items = result.get("items", [])

        income = [a for a in items if a.account_type == "income"]
        expenses = [a for a in items if a.account_type == "expense"]

        total_income = sum(a.current_balance or 0 for a in income)
        total_expenses = sum(a.current_balance or 0 for a in expenses)
        net = total_income - total_expenses

        lines = [f"Profit & Loss Statement (Net: {net:,.2f})"]
        lines.append(f"\nIncome ({len(income)} accounts):")
        for a in income[:20]:
            lines.append(f"  \u2022 {a.name}: {a.current_balance or 0:,.2f}")
        lines.append(f"\nExpenses ({len(expenses)} accounts):")
        for a in expenses[:20]:
            lines.append(f"  \u2022 {a.name}: {a.current_balance or 0:,.2f}")
        lines.append(f"\nNet Profit: {net:,.2f}")

        return {"success": True, "message": "\n".join(lines), "data": {"net": net}}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_trial_balance": {
        "handler": show_trial_balance,
        "description": "Returns the current trial balance with all account balances",
    },
    "get_account_ledger": {
        "handler": get_account_ledger,
        "description": "Shows the ledger for a specific account by name",
    },
    "show_profit_loss": {
        "handler": show_profit_loss,
        "description": "Profit and Loss statement for the current period",
    },
}
