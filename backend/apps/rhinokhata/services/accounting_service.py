"""
Accounting service - Chart of Accounts, Voucher Entry, Trial Balance,
Profit & Loss, Balance Sheet, Account Ledger, and Equation Validation.
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, mongo_client, strip_mongo_id

ACCOUNT_GROUPS = {
    "current_assets": {"name": "Current Assets", "parent": None, "nature": "Asset", "normal_balance": "D", "affects_gross_profit": False},
    "fixed_assets": {"name": "Fixed Assets", "parent": None, "nature": "Asset", "normal_balance": "D", "affects_gross_profit": False},
    "investments": {"name": "Investments", "parent": None, "nature": "Asset", "normal_balance": "D", "affects_gross_profit": False},
    "contra_asset": {"name": "Contra Assets", "parent": None, "nature": "ContraAsset", "normal_balance": "C", "affects_gross_profit": False},
    "current_liabilities": {"name": "Current Liabilities", "parent": None, "nature": "Liability", "normal_balance": "C", "affects_gross_profit": False},
    "long_term_liabilities": {"name": "Long Term Liabilities", "parent": None, "nature": "Liability", "normal_balance": "C", "affects_gross_profit": False},
    "capital_account": {"name": "Capital Account", "parent": None, "nature": "Equity", "normal_balance": "C", "affects_gross_profit": False},
    "direct_income": {"name": "Direct Income", "parent": None, "nature": "Income", "normal_balance": "C", "affects_gross_profit": True},
    "indirect_income": {"name": "Indirect Income", "parent": None, "nature": "Income", "normal_balance": "C", "affects_gross_profit": False},
    "direct_expenses": {"name": "Direct Expenses", "parent": None, "nature": "Expense", "normal_balance": "D", "affects_gross_profit": True},
    "indirect_expenses": {"name": "Indirect Expenses", "parent": None, "nature": "Expense", "normal_balance": "D", "affects_gross_profit": False},
}

NATURE_DEBIT = {"Asset", "Expense"}
CONTRA_NATURES = {"ContraAsset", "ContraEquity"}

SYSTEM_ACCOUNTS = [
    {"code": "1000", "name": "Cash", "slug": "current_assets"},
    {"code": "1010", "name": "Bank", "slug": "current_assets"},
    {"code": "1020", "name": "Petty Cash", "slug": "current_assets"},
    {"code": "1100", "name": "Accounts Receivable", "slug": "current_assets"},
    {"code": "1200", "name": "Inventory", "slug": "current_assets", "accountId": "acct-inventory"},
    {"code": "1250", "name": "Work In Progress", "slug": "current_assets", "accountId": "acct-wip"},
    {"code": "1300", "name": "Prepaid Expenses", "slug": "current_assets"},
    {"code": "1350", "name": "Allowance for Doubtful Accounts", "slug": "contra_asset", "accountId": "acct-allowance-doubtful"},
    {"code": "1400", "name": "Fixed Assets", "slug": "fixed_assets", "accountId": "acct-fixed-assets"},
    {"code": "1410", "name": "Land", "slug": "fixed_assets"},
    {"code": "1420", "name": "Buildings", "slug": "fixed_assets"},
    {"code": "1430", "name": "Plant and Machinery", "slug": "fixed_assets"},
    {"code": "1440", "name": "Furniture and Fixtures", "slug": "fixed_assets"},
    {"code": "1450", "name": "Computer Equipment", "slug": "fixed_assets"},
    {"code": "1460", "name": "Vehicles", "slug": "fixed_assets"},
    {"code": "1500", "name": "Accumulated Depreciation", "slug": "contra_asset", "accountId": "acct-accum-depr"},
    {"code": "1600", "name": "Investments", "slug": "investments"},
    {"code": "2000", "name": "Accounts Payable", "slug": "current_liabilities"},
    {"code": "2100", "name": "Unearned Revenue", "slug": "current_liabilities"},
    {"code": "2200", "name": "VAT Payable", "slug": "current_liabilities", "accountId": "acct-vat-payable"},
    {"code": "2210", "name": "VAT Input (Receivable)", "slug": "current_assets", "accountId": "acct-vat-input"},
    {"code": "2300", "name": "Outstanding Expenses", "slug": "current_liabilities"},
    {"code": "2400", "name": "Short Term Loans", "slug": "current_liabilities"},
    {"code": "2500", "name": "Bank Loan", "slug": "long_term_liabilities"},
    {"code": "2600", "name": "Accrued Liabilities", "slug": "current_liabilities"},
    {"code": "2700", "name": "Provisions", "slug": "current_liabilities"},
    {"code": "3000", "name": "Owner Capital", "slug": "capital_account"},
    {"code": "3100", "name": "Reserves and Surplus", "slug": "capital_account"},
    {"code": "3200", "name": "Retained Earnings", "slug": "capital_account", "accountId": "acct-retained-earnings"},
    {"code": "4000", "name": "Sales Revenue", "slug": "direct_income"},
    {"code": "4100", "name": "Service Income", "slug": "direct_income"},
    {"code": "4200", "name": "Export Income", "slug": "direct_income"},
    {"code": "4300", "name": "Discount Received", "slug": "indirect_income"},
    {"code": "4400", "name": "Interest Income", "slug": "indirect_income"},
    {"code": "4500", "name": "Commission Income", "slug": "indirect_income"},
    {"code": "4600", "name": "Miscellaneous Income", "slug": "indirect_income"},
    {"code": "4700", "name": "Foreign Exchange Gain", "slug": "indirect_income", "accountId": "acct-fx-gain"},
    {"code": "5000", "name": "Purchases", "slug": "direct_expenses"},
    {"code": "5100", "name": "Raw Materials", "slug": "direct_expenses"},
    {"code": "5200", "name": "Manufacturing Expenses", "slug": "direct_expenses"},
    {"code": "5300", "name": "Cost of Goods Sold", "slug": "direct_expenses", "accountId": "acct-cogs"},
    {"code": "5310", "name": "Manufacturing Overhead Applied", "slug": "direct_expenses", "accountId": "acct-mfg-overhead"},
    {"code": "5320", "name": "Manufacturing Cost Variance", "slug": "indirect_expenses", "accountId": "acct-mfg-variance"},
    {"code": "5400", "name": "Freight and Transport", "slug": "direct_expenses"},
    {"code": "5500", "name": "Inventory Loss", "slug": "indirect_expenses"},
    {"code": "6000", "name": "Salary and Wages", "slug": "indirect_expenses", "accountId": "acct-salary-wages"},
    {"code": "6010", "name": "Payroll Tax Expense", "slug": "indirect_expenses", "accountId": "acct-payroll-tax"},
    {"code": "6020", "name": "Employee Benefits", "slug": "indirect_expenses", "accountId": "acct-employee-benefits"},
    {"code": "6100", "name": "Rent and Utilities", "slug": "indirect_expenses"},
    {"code": "6200", "name": "Office and Admin", "slug": "indirect_expenses"},
    {"code": "6300", "name": "Marketing and Advertising", "slug": "indirect_expenses"},
    {"code": "6400", "name": "Travel and Conveyance", "slug": "indirect_expenses"},
    {"code": "6500", "name": "Repairs and Maintenance", "slug": "indirect_expenses"},
    {"code": "6600", "name": "Bad Debt Expense", "slug": "indirect_expenses", "accountId": "acct-bad-debt"},
    {"code": "6700", "name": "Depreciation Expense", "slug": "indirect_expenses", "accountId": "acct-depreciation"},
    {"code": "6800", "name": "Interest Expense", "slug": "indirect_expenses"},
    {"code": "6900", "name": "Insurance", "slug": "indirect_expenses"},
    {"code": "7000", "name": "Bank Charges", "slug": "indirect_expenses"},
    {"code": "7100", "name": "Foreign Exchange Loss", "slug": "indirect_expenses", "accountId": "acct-fx-loss"},
    {"code": "7200", "name": "Miscellaneous Expenses", "slug": "indirect_expenses"},
    {"code": "7300", "name": "Expected Credit Loss Expense", "slug": "indirect_expenses", "accountId": "acct-ecl-expense"},
    {"code": "7400", "name": "Fixed Asset Disposal Loss", "slug": "indirect_expenses", "accountId": "acct-fa-disposal-loss"},
]


def _now():
    return datetime.now(timezone.utc).isoformat()


def _make_id(prefix="ACC"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"


def _ensure_indexes(ws):
    from pymongo import ASCENDING, DESCENDING
    a = collection("accounts")
    a.create_index([("workspaceId", ASCENDING), ("code", ASCENDING)], unique=True)
    a.create_index([("workspaceId", ASCENDING), ("active", ASCENDING)])
    j = collection("journal_entries")
    j.create_index([("workspaceId", ASCENDING), ("date", DESCENDING)])
    j.create_index([("workspaceId", ASCENDING), ("source", ASCENDING), ("sourceId", ASCENDING)], unique=True)
    j.create_index([("workspaceId", ASCENDING), ("lines.accountId", ASCENDING), ("date", DESCENDING)])


def seed_accounts(ws):
    _ensure_indexes(ws)
    created = []
    a = collection("accounts")
    for s in SYSTEM_ACCOUNTS:
        if a.find_one({"workspaceId": ws, "code": s["code"]}):
            continue
        g = ACCOUNT_GROUPS.get(s["slug"], {})
        doc = {
            "workspaceId": ws,     "accountId": s.get("accountId") or s["code"], "code": s["code"],
            "name": s["name"], "groupSlug": s["slug"],
            "groupName": g.get("name", ""), "nature": g.get("nature", "Asset"),
            "normalBalance": g.get("normal_balance", "D"),
            "affectsGrossProfit": g.get("affects_gross_profit", False),
            "system": True, "active": True, "openingBalance": 0.0, "currentBalance": 0.0,
            "createdAt": _now(), "updatedAt": _now(),
        }
        a.insert_one(doc)
        created.append(doc)
    return [strip_mongo_id(d) for d in created]


def list_accounts(ws, active_only=True):
    q = {"workspaceId": ws}
    if active_only:
        q["active"] = True
    return [strip_mongo_id(a) for a in collection("accounts").find(q).sort("code", 1)]


def list_account_groups():
    return sorted([{"slug": k, **v} for k, v in ACCOUNT_GROUPS.items()], key=lambda g: g["name"])


def create_account(ws, payload):
    name = payload.get("name", "").strip()
    slug = payload.get("groupSlug", "").strip()
    bal = float(payload.get("openingBalance", 0))
    if not name:
        raise AppError(400, "Account name is required.")
    if slug not in ACCOUNT_GROUPS:
        raise AppError(400, f"Invalid account group")
    acc = collection("accounts")
    if acc.find_one({"workspaceId": ws, "name": name, "active": True}):
        raise AppError(409, f"Account already exists")
    codes = [int(a["code"]) for a in acc.find({"workspaceId": ws, "groupSlug": slug}, {"code": 1}) if a.get("code", "").isdigit()]
    nc = max(codes) + 1 if codes else 9000
    g = ACCOUNT_GROUPS[slug]
    doc = {
        "workspaceId": ws, "accountId": _make_id(), "code": str(nc),
        "name": name, "groupSlug": slug, "groupName": g["name"],
        "nature": g["nature"], "normalBalance": g.get("normal_balance", "D"),
        "affectsGrossProfit": g["affects_gross_profit"],
        "system": False, "active": True, "openingBalance": bal, "currentBalance": bal,
        "createdAt": _now(), "updatedAt": _now(),
    }
    acc.insert_one(doc)
    return strip_mongo_id(doc)


def update_account(ws, account_id, payload):
    acc = collection("accounts")
    existing = acc.find_one({"workspaceId": ws, "accountId": account_id})
    if not existing:
        raise AppError(404, "Account not found")
    updates = {}
    if "name" in payload:
        n = payload["name"].strip()
        if n:
            updates["name"] = n
    if "groupSlug" in payload:
        sl = payload["groupSlug"].strip()
        if sl in ACCOUNT_GROUPS:
            updates["groupSlug"] = sl
            updates["groupName"] = ACCOUNT_GROUPS[sl]["name"]
            updates["nature"] = ACCOUNT_GROUPS[sl]["nature"]
            updates["normalBalance"] = ACCOUNT_GROUPS[sl].get("normal_balance", "D")
            updates["affectsGrossProfit"] = ACCOUNT_GROUPS[sl]["affects_gross_profit"]
    if "active" in payload:
        updates["active"] = bool(payload["active"])
    if "openingBalance" in payload:
        updates["openingBalance"] = float(payload["openingBalance"])
    if not updates:
        raise AppError(400, "No valid updates")
    updates["updatedAt"] = _now()
    acc.update_one({"accountId": account_id}, {"$set": updates})
    return strip_mongo_id(acc.find_one({"accountId": account_id}))


def delete_account(ws, account_id):
    acc = collection("accounts")
    existing = acc.find_one({"workspaceId": ws, "accountId": account_id})
    if not existing:
        raise AppError(404, "Account not found")
    if existing.get("system"):
        raise AppError(400, "System accounts cannot be deleted")
    has = collection("journal_entries").count_documents({"workspaceId": ws, "lines.accountId": account_id})
    if has:
        acc.update_one({"accountId": account_id}, {"$set": {"active": False, "updatedAt": _now()}})
    else:
        acc.delete_one({"accountId": account_id})
    return {"ok": True}


def _run_in_transaction(ws, user_id, user_name, payload, doc, lines, total_dr, total_cr):
    """Execute financial write operations inside a MongoDB session transaction."""
    client = mongo_client()
    with client.start_session() as session:
        session.with_transaction(
            lambda s: _do_financial_writes(s, ws, user_id, user_name, payload, doc, lines, total_dr, total_cr)
        )


def _do_financial_writes(session, ws, user_id, user_name, payload, doc, lines, total_dr, total_cr):
    jrn = collection("journal_entries")
    jrn.insert_one(doc, session=session)
    auto_reverse = payload.get("autoReverse", False)
    auto_reverse_date = payload.get("autoReverseDate", None)
    if auto_reverse and auto_reverse_date:
        _post_auto_reversal(ws, user_id, user_name, doc, session=session)
    _recalc(ws, session=session)


def create_journal_entry(ws, user_id, user_name, payload):
    date = payload.get("date", _now()[:10])
    memo = payload.get("memo", "").strip()
    lines_raw = payload.get("lines", [])
    source = payload.get("source", "Adjustment")
    source_id = payload.get("sourceId", _make_id("JRN"))
    if not lines_raw:
        raise AppError(400, "At least one journal line required")
    # Validate fiscal period is open (unless it's a reversal)
    if source not in ("Reversal",):
        try:
            from apps.rhinokhata.services.period_lock_service import validate_date_in_open_period
            validate_date_in_open_period(ws, date)
        except ImportError:
            pass
    acc = collection("accounts")
    lines = []
    total_dr = 0.0
    total_cr = 0.0
    for idx, line in enumerate(lines_raw):
        aid = line.get("accountId", "").strip()
        if not aid:
            raise AppError(400, f"Line {idx+1}: accountId required")
        account = acc.find_one({"workspaceId": ws, "accountId": aid})
        if not account:
            raise AppError(400, f"Line {idx+1}: Account not found")
        if not account.get("active"):
            raise AppError(400, f"Line {idx+1}: Account is inactive")
        dr = float(line.get("debit", 0))
        cr = float(line.get("credit", 0))
        if dr < 0 or cr < 0:
            raise AppError(400, f"Line {idx+1}: Non-negative amounts only")
        if dr > 0 and cr > 0:
            raise AppError(400, f"Line {idx+1}: Cannot have both debit and credit")
        total_dr += dr
        total_cr += cr
        line_entry = {
            "accountId": aid, "accountCode": account.get("code", ""),
            "accountName": account.get("name", ""), "nature": account.get("nature", ""),
            "normalBalance": account.get("normalBalance", "D"),
            "debit": dr, "credit": cr,
        }
        for dim_key in ("branchId", "costCenterId", "segment"):
            if dim_key in line:
                line_entry[dim_key] = line[dim_key]
        lines.append(line_entry)
    if abs(total_dr - total_cr) > 0.01:
        raise AppError(400, f"Entry not balanced: dr={total_dr:.2f} cr={total_cr:.2f}")
    doc = {
        "workspaceId": ws, "journalId": source_id, "date": date, "source": source,
        "sourceId": source_id, "memo": memo or f"Journal via {source}",
        "lines": lines, "totalDebit": total_dr, "totalCredit": total_cr,
        "locked": False, "approvalStatus": "Approved",
        "approvedBy": None, "approvedAt": None, "rejectionReason": None,
        "autoReverse": payload.get("autoReverse", False),
        "autoReverseDate": payload.get("autoReverseDate", None),
        "reversedByEntry": None,
        "isReversal": False,
        "reversesJournalId": None,
        "createdBy": user_name, "createdByUserId": user_id,
        "createdAt": _now(), "updatedAt": _now(),
    }
    if source == "Adjustment" or source == "Journal Voucher":
        doc["approvalStatus"] = "Draft"
    _run_in_transaction(ws, user_id, user_name, payload, doc, lines, total_dr, total_cr)
    return strip_mongo_id(doc)


def _post_auto_reversal(ws, user_id, user_name, original_entry, session=None):
    """Create a reversing entry for the given journal entry."""
    reversed_lines = []
    for line in original_entry["lines"]:
        reversed_lines.append({
            "accountId": line["accountId"],
            "debit": line["credit"],
            "credit": line["debit"],
        })
    reverse_doc = {
        "workspaceId": ws,
        "journalId": f"REV-{original_entry['journalId']}",
        "date": original_entry.get("autoReverseDate", original_entry["date"]),
        "source": "Reversal",
        "sourceId": original_entry["journalId"],
        "memo": f"Auto-reversal of {original_entry.get('memo', '')}",
        "lines": reversed_lines,
        "totalDebit": original_entry["totalCredit"],
        "totalCredit": original_entry["totalDebit"],
        "locked": True,
        "approvalStatus": "Approved",
        "approvedBy": None, "approvedAt": None, "rejectionReason": None,
        "autoReverse": False, "autoReverseDate": None,
        "reversedByEntry": None,
        "isReversal": True,
        "reversesJournalId": original_entry["journalId"],
        "createdBy": user_name, "createdByUserId": user_id,
        "createdAt": _now(), "updatedAt": _now(),
    }
    jrn = collection("journal_entries")
    kwargs = {"session": session} if session else {}
    jrn.insert_one(reverse_doc, **kwargs)
    jrn.update_one(
        {"journalId": original_entry["journalId"]},
        {"$set": {"reversedByEntry": reverse_doc["journalId"], "updatedAt": _now()}},
        **kwargs,
    )


def list_journal_entries(ws, page=1, page_size=50, from_date=None, to_date=None, account_id=None):
    jrn = collection("journal_entries")
    q = {"workspaceId": ws}
    if from_date or to_date:
        dq = {}
        if from_date:
            dq["$gte"] = from_date
        if to_date:
            dq["$lte"] = to_date
        q["date"] = dq
    if account_id:
        q["lines.accountId"] = account_id
    total = jrn.count_documents(q)
    entries = list(jrn.find(q).sort("date", -1).skip((page - 1) * page_size).limit(page_size))
    return {
        "entries": [strip_mongo_id(e) for e in entries],
        "pagination": {"page": page, "pageSize": page_size, "total": total,
                       "totalPages": max(1, (total + page_size - 1) // page_size)},
    }


def get_journal_entry(ws, journal_id):
    e = collection("journal_entries").find_one({"workspaceId": ws, "journalId": journal_id})
    if not e:
        raise AppError(404, "Journal entry not found")
    return strip_mongo_id(e)


def submit_journal_entry(ws, journal_id):
    """Submit a draft/adjustment journal entry for approval."""
    jrn = collection("journal_entries")
    e = jrn.find_one({"workspaceId": ws, "journalId": journal_id})
    if not e:
        raise AppError(404, "Journal entry not found")
    if e.get("approvalStatus") != "Draft":
        raise AppError(400, f"Cannot submit entry with status '{e.get('approvalStatus')}'")
    jrn.update_one({"journalId": journal_id}, {"$set": {
        "approvalStatus": "Pending", "updatedAt": _now(),
    }})
    return {"ok": True, "approvalStatus": "Pending"}


def approve_journal_entry(ws, journal_id, user_name):
    """Approve a pending journal entry."""
    jrn = collection("journal_entries")
    e = jrn.find_one({"workspaceId": ws, "journalId": journal_id})
    if not e:
        raise AppError(404, "Journal entry not found")
    if e.get("approvalStatus") != "Pending":
        raise AppError(400, f"Cannot approve entry with status '{e.get('approvalStatus')}'")
    jrn.update_one({"journalId": journal_id}, {"$set": {
        "approvalStatus": "Approved",
        "approvedBy": user_name,
        "approvedAt": _now(),
        "rejectionReason": None,
        "updatedAt": _now(),
    }})
    return {"ok": True, "approvalStatus": "Approved", "approvedBy": user_name}


def reject_journal_entry(ws, journal_id, user_name, reason=""):
    """Reject a pending journal entry with a reason."""
    jrn = collection("journal_entries")
    e = jrn.find_one({"workspaceId": ws, "journalId": journal_id})
    if not e:
        raise AppError(404, "Journal entry not found")
    if e.get("approvalStatus") != "Pending":
        raise AppError(400, f"Cannot reject entry with status '{e.get('approvalStatus')}'")
    jrn.update_one({"journalId": journal_id}, {"$set": {
        "approvalStatus": "Rejected",
        "approvedBy": None,
        "approvedAt": None,
        "rejectionReason": reason,
        "updatedAt": _now(),
    }})
    return {"ok": True, "approvalStatus": "Rejected", "rejectionReason": reason}


def delete_journal_entry(ws, journal_id):
    jrn = collection("journal_entries")
    e = jrn.find_one({"workspaceId": ws, "journalId": journal_id})
    if not e:
        raise AppError(404, "Not found")
    if e.get("locked"):
        raise AppError(400, "Locked entry cannot be deleted")
    if e.get("source") in ("Sale", "Purchase", "Expense", "Reversal", "Closing"):
        raise AppError(400, f"Auto-generated '{e.get('source')}' entries cannot be manually deleted")
    if e.get("approvalStatus") in ("Approved", "Posted", "Locked"):
        raise AppError(400, "Approved/posted entries cannot be deleted — create a reversal instead")
    if e.get("approvalStatus") == "Pending":
        raise AppError(400, "Pending entry cannot be deleted — reject it first")
    if e.get("reversedByEntry"):
        raise AppError(400, "Entry has a reversal. Cannot delete the original.")
    if e.get("isReversal"):
        raise AppError(400, "Reversal entries cannot be deleted")
    jrn.delete_one({"journalId": journal_id})
    _recalc(ws)
    return {"ok": True}


def _recalc(ws, session=None):
    """Recalculate currentBalance for all accounts from journal entries."""
    acc = collection("accounts")
    jrn = collection("journal_entries")
    pipeline = [
        {"$match": {"workspaceId": ws}},
        {"$unwind": "$lines"},
        {"$group": {
            "_id": "$lines.accountId",
            "totalDebit": {"$sum": "$lines.debit"},
            "totalCredit": {"$sum": "$lines.credit"},
        }},
    ]
    kwargs = {"session": session} if session else {}
    results = list(jrn.aggregate(pipeline, **kwargs))
    totals = {}
    for r in results:
        totals[r["_id"]] = {"debit": r["totalDebit"], "credit": r["totalCredit"]}
    for a in acc.find({"workspaceId": ws}, **kwargs):
        aid = a["accountId"]
        nat = a.get("nature", "Asset")
        normal = a.get("normalBalance", "D" if nat in NATURE_DEBIT else "C")
        opn = float(a.get("openingBalance", 0))
        t = totals.get(aid, {"debit": 0.0, "credit": 0.0})
        if normal == "D":
            bal = opn + t["debit"] - t["credit"]
        else:
            bal = opn + t["credit"] - t["debit"]
        acc.update_one({"accountId": aid}, {"$set": {"currentBalance": round(bal, 2), "updatedAt": _now()}}, **kwargs)


def trial_balance(ws, as_at=None):
    """Trial Balance - list of accounts with debit/credit balances."""
    _recalc(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}).sort("code", 1))
    rows = []
    td = 0.0
    tc = 0.0
    for a in accounts:
        bal = float(a.get("currentBalance", 0))
        normal = a.get("normalBalance", "D" if a.get("nature", "Asset") in NATURE_DEBIT else "C")
        if normal == "D":
            dr = abs(bal) if bal > 0 else 0
            cr = abs(bal) if bal < 0 else 0
        else:
            cr = abs(bal) if bal > 0 else 0
            dr = abs(bal) if bal < 0 else 0
        rows.append({
            "accountId": a["accountId"], "code": a.get("code", ""),
            "name": a.get("name", ""), "groupName": a.get("groupName", ""),
            "nature": a.get("nature", ""), "normalBalance": normal,
            "debit": round(dr, 2), "credit": round(cr, 2),
        })
        td += dr
        tc += cr
    return {
        "rows": rows, "totalDebit": round(td, 2), "totalCredit": round(tc, 2),
        "asAt": as_at or _now()[:10],
    }


def profit_loss(ws, from_date=None, to_date=None):
    """Profit & Loss statement."""
    _recalc(ws)
    income = list(collection("accounts").find({"workspaceId": ws, "active": True, "nature": "Income"}).sort("code", 1))
    expense = list(collection("accounts").find({"workspaceId": ws, "active": True, "nature": "Expense"}).sort("code", 1))
    inc_rows = []
    ti = 0.0
    gi = 0.0
    for a in income:
        b = float(a.get("currentBalance", 0))
        if a.get("affectsGrossProfit"):
            gi += b
        ti += b
        inc_rows.append({
            "accountId": a["accountId"], "code": a.get("code", ""),
            "name": a.get("name", ""), "groupName": a.get("groupName", ""),
            "affectsGrossProfit": a.get("affectsGrossProfit", False),
            "amount": round(b, 2),
        })
    exp_rows = []
    te = 0.0
    ge = 0.0
    for a in expense:
        b = float(a.get("currentBalance", 0))
        if a.get("affectsGrossProfit"):
            ge += b
        te += b
        exp_rows.append({
            "accountId": a["accountId"], "code": a.get("code", ""),
            "name": a.get("name", ""), "groupName": a.get("groupName", ""),
            "affectsGrossProfit": a.get("affectsGrossProfit", False),
            "amount": round(b, 2),
        })
    gp = gi - ge
    np = ti - te
    return {
        "fromDate": from_date, "toDate": to_date or _now()[:10],
        "income": {"rows": inc_rows, "total": round(ti, 2), "grossTotal": round(gi, 2)},
        "expense": {"rows": exp_rows, "total": round(te, 2), "grossTotal": round(ge, 2)},
        "grossProfit": round(gp, 2), "netProfit": round(np, 2), "isProfit": np >= 0,
    }


def balance_sheet(ws, as_at=None):
    """Balance Sheet - Assets = Liabilities + Equity, with contra-account deductions."""
    _recalc(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}).sort("code", 1))
    pl = profit_loss(ws)
    assets = []
    contra_deductions = []
    liab = []
    equity = []
    ta = 0.0
    tl = 0.0
    te = 0.0
    for a in accounts:
        bal = float(a.get("currentBalance", 0))
        nat = a.get("nature", "")
        row = {
            "accountId": a["accountId"], "code": a.get("code", ""),
            "name": a.get("name", ""), "groupName": a.get("groupName", ""),
            "amount": round(abs(bal), 2), "normalBalance": a.get("normalBalance", "D"),
        }
        if nat == "Asset":
            assets.append(row)
            if bal > 0:
                ta += bal
        elif nat == "ContraAsset":
            contra_deductions.append(row)
            if bal > 0:
                ta -= bal
        elif nat == "Liability":
            liab.append(row)
            if bal > 0:
                tl += bal
        elif nat == "Equity":
            equity.append(row)
            if bal > 0:
                te += bal
    np = pl["netProfit"]
    equity.append({
        "accountId": "__np__", "code": "", "name": "Current Year P/L",
        "groupName": "Capital Account", "amount": round(abs(np), 2),
        "isNegative": np < 0, "normalBalance": "C",
    })
    te += abs(np)
    return {
        "asAt": as_at or _now()[:10],
        "assets": {"rows": assets, "total": round(ta + sum(abs(r["amount"]) for r in contra_deductions), 2)},
        "contraAssets": {"rows": contra_deductions, "total": round(sum(abs(r["amount"]) for r in contra_deductions), 2)} if contra_deductions else None,
        "netAssets": round(ta, 2),
        "liabilities": {"rows": liab, "total": round(tl, 2)},
        "equity": {"rows": equity, "total": round(te, 2)},
        "totalAssets": round(ta, 2),
        "totalLiabilitiesEquity": round(tl + te, 2),
        "isBalanced": abs(ta - (tl + te)) < 0.01,
    }


def validate_accounting_equation(ws):
    """
    Full accounting equation validation:
    Assets - ContraAssets = Liabilities + Equity + (Revenue - Expenses)

    Returns detailed breakdown of all account type balances and any unbalanced entries.
    """
    _recalc(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}))
    pl = profit_loss(ws)

    assets = 0.0
    contra_assets = 0.0
    liabilities = 0.0
    equity = 0.0
    revenue = 0.0
    expenses = 0.0

    for a in accounts:
        bal = float(a.get("currentBalance", 0))
        nat = a.get("nature", "")
        normal = a.get("normalBalance", "D")
        if nat == "Asset":
            if normal == "D":
                assets += bal
            else:
                assets += bal * -1
        elif nat == "ContraAsset":
            contra_assets += bal if bal > 0 else 0
        elif nat == "Liability":
            liabilities += bal if bal > 0 else 0
        elif nat == "Equity":
            equity += bal if bal > 0 else 0
        elif nat == "Income":
            revenue += bal if bal > 0 else 0
        elif nat == "Expense":
            expenses += bal if bal > 0 else 0

    net_assets = round(assets - contra_assets, 2)
    net_profit = round(revenue - expenses, 2)
    right_side = round(liabilities + equity + net_profit, 2)
    difference = round(net_assets - right_side, 2)

    jrn = collection("journal_entries")
    unbalanced = list(jrn.aggregate([
        {"$match": {"workspaceId": ws}},
        {"$project": {
            "journalId": 1, "date": 1,
            "diff": {"$subtract": ["$totalDebit", "$totalCredit"]},
        }},
        {"$match": {"diff": {"$not": {"$lte": 0.01, "$gte": -0.01}}}},
    ]))

    errors = []
    if len(unbalanced) > 0:
        errors.append(f"Found {len(unbalanced)} unbalanced journal entries")
    if abs(difference) >= 0.01:
        errors.append(f"Accounting equation out of balance by {difference}")

    return {
        "valid": abs(difference) < 0.01 and len(unbalanced) == 0,
        "equation": {
            "assets": round(assets, 2),
            "contraAssets": round(contra_assets, 2),
            "netAssets": net_assets,
            "liabilities": round(liabilities, 2),
            "equity": round(equity, 2),
            "revenue": round(revenue, 2),
            "expenses": round(expenses, 2),
            "netProfit": net_profit,
            "rightSide": right_side,
            "difference": difference,
        },
        "unbalancedEntries": [
            {"journalId": e["journalId"], "date": e.get("date", ""), "difference": round(e["diff"], 2)}
            for e in unbalanced
        ],
        "unbalancedCount": len(unbalanced),
        "errors": errors,
        "asAt": _now()[:10],
    }


def close_period(ws, user_id, user_name, period_end_date=None):
    """
    Create a period-end closing entry that zeros out all income and expense accounts
    and transfers the net profit/loss to Retained Earnings.
    """
    close_date = period_end_date or _now()[:10]
    source_id = f"CLOSE-{close_date}"

    existing = collection("journal_entries").find_one({
        "workspaceId": ws, "source": "Closing", "sourceId": source_id
    })
    if existing:
        raise AppError(409, f"Period already closed for {close_date}")

    pl = profit_loss(ws)

    lines: list[dict[str, Any]] = []
    total_dr = 0.0
    total_cr = 0.0

    for inc in pl["income"]["rows"]:
        amt = round(float(inc["amount"]), 2)
        if amt <= 0:
            continue
        lines.append({"accountId": inc["accountId"], "debit": amt, "credit": 0})
        total_dr += amt

    for exp in pl["expense"]["rows"]:
        amt = round(float(exp["amount"]), 2)
        if amt <= 0:
            continue
        lines.append({"accountId": exp["accountId"], "debit": 0, "credit": amt})
        total_cr += amt

    np = pl["netProfit"]
    retained = collection("accounts").find_one({"workspaceId": ws, "accountId": "acct-retained-earnings"})
    if not retained:
        retained = collection("accounts").find_one({"workspaceId": ws, "code": "3200"})
    if not retained:
        raise AppError(400, "Retained Earnings account not found. Seed accounts first.")

    if abs(np) > 0.01:
        if np >= 0:
            lines.append({"accountId": retained["accountId"], "debit": 0, "credit": round(abs(np), 2)})
            total_cr += round(abs(np), 2)
        else:
            lines.append({"accountId": retained["accountId"], "debit": round(abs(np), 2), "credit": 0})
            total_dr += round(abs(np), 2)

    if not lines:
        raise AppError(400, "No accounts to close. Nothing to do.")

    if abs(total_dr - total_cr) > 0.01:
        raise AppError(400, f"Closing entry not balanced: dr={total_dr:.2f} cr={total_cr:.2f}")

    return create_journal_entry(ws, user_id, user_name, {
        "date": close_date,
        "memo": f"Period-end closing entry for {close_date}",
        "source": "Closing",
        "sourceId": source_id,
        "lines": lines,
    })


def drill_down(ws, journal_id):
    """Drill down from Journal Entry → Source Document.
    Returns the journal entry metadata and the linked source document from any module.
    """
    jrn = collection("journal_entries")
    entry = jrn.find_one({"workspaceId": ws, "journalId": journal_id})
    if not entry:
        raise AppError(404, "Journal entry not found")

    source = entry.get("source", "")
    source_id = entry.get("sourceId", "")
    result = {"journalEntry": strip_mongo_id(entry), "sourceDocument": None}

    source_kind_map = {
        "Sale": "sales",
        "Sale Return": "sales",
        "Purchase": "purchases",
        "Purchase Return": "purchases",
        "Payment": "money_movements",
        "Receipt": "money_movements",
        "Expense": "expenses",
        "Payroll": "payroll_runs",
        "Inventory Write-Down": "inventory_movements",
        "Depreciation": "depreciation_runs",
        "FX Revaluation": "fx_revaluations",
        "ECL Provision": "ecl_provisions",
        "Bad Debt Write-off": "bad_debt_writeoffs",
        "Manufacturing": "manufacturing_entries",
        "GRN": "grns",
        "GDN": "gdns",
        "Fixed Asset Disposal": "fixed_assets",
        "Inventory Adjustment": "inventory_adjustments",
        "Closing": None,
        "Adjustment": None,
    }

    kind = source_kind_map.get(source)
    if kind and source_id:
        doc = collection("records").find_one({"workspaceId": ws, "kind": kind, "id": source_id})
        if doc:
            result["sourceDocument"] = {"kind": kind, "data": strip_mongo_id(doc.get("payload", doc))}
        else:
            doc = collection(kind).find_one({"workspaceId": ws, "id": source_id})
            if doc:
                result["sourceDocument"] = {"kind": kind, "data": strip_mongo_id(doc)}
            else:
                _drill_fallback(result, ws, source, source_id)

    return result


def _drill_fallback(result, ws, source, source_id):
    """Try additional collections for sources that may be stored in multiple places."""
    fallbacks = {
        "Sale": ["sales_invoices", "sales_orders"],
        "GDN": ["gdns_dispatch"],
        "Manufacturing": ["work_orders"],
        "Depreciation": ["fixed_assets"],
    }
    for coll_name in fallbacks.get(source, []):
        doc = collection(coll_name).find_one({"workspaceId": ws, "id": source_id})
        if doc:
            result["sourceDocument"] = {"kind": coll_name, "data": strip_mongo_id(doc)}
            return


def ledger_to_journal(ws, account_id, page=1, page_size=50):
    """Get all journal entries for an account (bridge: Ledger → Journal)."""
    jrn = collection("journal_entries")
    q = {"workspaceId": ws, "lines.accountId": account_id}
    total = jrn.count_documents(q)
    entries = list(jrn.find(q).sort("date", -1).skip((page - 1) * page_size).limit(page_size))
    return {
        "accountId": account_id,
        "entries": [strip_mongo_id(e) for e in entries],
        "pagination": {"page": page, "pageSize": page_size, "total": total,
                       "totalPages": max(1, (total + page_size - 1) // page_size)},
    }


def account_ledger(ws, account_id, from_date=None, to_date=None, page=1, page_size=50):
    """Detailed ledger for a single account with running balance."""
    acc = collection("accounts")
    account = acc.find_one({"workspaceId": ws, "accountId": account_id})
    if not account:
        raise AppError(404, "Account not found")
    jrn = collection("journal_entries")
    q = {"workspaceId": ws, "lines.accountId": account_id}
    if from_date or to_date:
        dq = {}
        if from_date:
            dq["$gte"] = from_date
        if to_date:
            dq["$lte"] = to_date
        q["date"] = dq
    total = jrn.count_documents(q)
    entries = list(jrn.find(q).sort("date", -1).skip((page - 1) * page_size).limit(page_size))
    normal = account.get("normalBalance", "D" if account.get("nature", "Asset") in NATURE_DEBIT else "C")
    opn = float(account.get("openingBalance", 0))
    rb = opn
    txns = []
    for entry in reversed(entries):
        for line in entry.get("lines", []):
            if line.get("accountId") != account_id:
                continue
            dr = float(line.get("debit", 0))
            cr = float(line.get("credit", 0))
            if normal == "D":
                rb += dr - cr
            else:
                rb += cr - dr
            txns.append({
                "journalId": entry.get("journalId", ""), "date": entry.get("date", ""),
                "memo": entry.get("memo", ""), "source": entry.get("source", ""),
                "debit": round(dr, 2), "credit": round(cr, 2), "balance": round(rb, 2),
            })
    return {
        "account": {
            "accountId": account["accountId"], "code": account.get("code", ""),
            "name": account.get("name", ""), "groupName": account.get("groupName", ""),
            "nature": account.get("nature", ""), "normalBalance": normal,
            "openingBalance": round(opn, 2),
            "currentBalance": round(float(account.get("currentBalance", 0)), 2),
        },
        "transactions": txns,
        "pagination": {
            "page": page, "pageSize": page_size, "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size),
        },
    }
