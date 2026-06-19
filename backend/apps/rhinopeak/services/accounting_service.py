"""
Accounting service - Chart of Accounts, Voucher Entry, Trial Balance,
Profit & Loss, Balance Sheet, and Account Ledger.
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id

ACCOUNT_GROUPS = {
    "current_assets": {"name": "Current Assets", "parent": None, "nature": "Asset", "affects_gross_profit": False},
    "fixed_assets": {"name": "Fixed Assets", "parent": None, "nature": "Asset", "affects_gross_profit": False},
    "investments": {"name": "Investments", "parent": None, "nature": "Asset", "affects_gross_profit": False},
    "current_liabilities": {"name": "Current Liabilities", "parent": None, "nature": "Liability", "affects_gross_profit": False},
    "long_term_liabilities": {"name": "Long Term Liabilities", "parent": None, "nature": "Liability", "affects_gross_profit": False},
    "capital_account": {"name": "Capital Account", "parent": None, "nature": "Equity", "affects_gross_profit": False},
    "direct_income": {"name": "Direct Income", "parent": None, "nature": "Income", "affects_gross_profit": True},
    "indirect_income": {"name": "Indirect Income", "parent": None, "nature": "Income", "affects_gross_profit": False},
    "direct_expenses": {"name": "Direct Expenses", "parent": None, "nature": "Expense", "affects_gross_profit": True},
    "indirect_expenses": {"name": "Indirect Expenses", "parent": None, "nature": "Expense", "affects_gross_profit": False},
}

NATURE_DEBIT = {"Asset", "Expense"}

SYSTEM_ACCOUNTS = [
    {"code": "1000", "name": "Cash", "slug": "current_assets"},
    {"code": "1010", "name": "Bank", "slug": "current_assets"},
    {"code": "1020", "name": "Petty Cash", "slug": "current_assets"},
    {"code": "1100", "name": "Accounts Receivable", "slug": "current_assets"},
    {"code": "1200", "name": "Inventory", "slug": "current_assets"},
    {"code": "1300", "name": "Fixed Assets", "slug": "fixed_assets"},
    {"code": "1400", "name": "Investments", "slug": "investments"},
    {"code": "2000", "name": "Accounts Payable", "slug": "current_liabilities"},
    {"code": "2100", "name": "VAT Payable", "slug": "current_liabilities"},
    {"code": "2200", "name": "Outstanding Expenses", "slug": "current_liabilities"},
    {"code": "2300", "name": "Short Term Loans", "slug": "current_liabilities"},
    {"code": "2400", "name": "Secured Loans", "slug": "long_term_liabilities"},
    {"code": "3000", "name": "Owner Capital", "slug": "capital_account"},
    {"code": "3100", "name": "Reserves and Surplus", "slug": "capital_account"},
    {"code": "3200", "name": "Retained Earnings", "slug": "capital_account"},
    {"code": "4000", "name": "Sales Revenue", "slug": "direct_income"},
    {"code": "4100", "name": "Service Income", "slug": "direct_income"},
    {"code": "4200", "name": "Export Income", "slug": "direct_income"},
    {"code": "4300", "name": "Discount Received", "slug": "indirect_income"},
    {"code": "4400", "name": "Interest Income", "slug": "indirect_income"},
    {"code": "4500", "name": "Commission Income", "slug": "indirect_income"},
    {"code": "4600", "name": "Miscellaneous Income", "slug": "indirect_income"},
    {"code": "5000", "name": "Purchases", "slug": "direct_expenses"},
    {"code": "5100", "name": "Raw Materials", "slug": "direct_expenses"},
    {"code": "5200", "name": "Manufacturing Expenses", "slug": "direct_expenses"},
    {"code": "5300", "name": "Freight and Transport", "slug": "direct_expenses"},
    {"code": "5400", "name": "Cost of Goods Sold", "slug": "direct_expenses"},
    {"code": "6000", "name": "Rent and Utilities", "slug": "indirect_expenses"},
    {"code": "6100", "name": "Salary and Wages", "slug": "indirect_expenses"},
    {"code": "6200", "name": "Office and Admin", "slug": "indirect_expenses"},
    {"code": "6300", "name": "Marketing and Advertising", "slug": "indirect_expenses"},
    {"code": "6400", "name": "Travel and Conveyance", "slug": "indirect_expenses"},
    {"code": "6500", "name": "Repairs and Maintenance", "slug": "indirect_expenses"},
    {"code": "6600", "name": "Bank Charges and Interest", "slug": "indirect_expenses"},
    {"code": "6700", "name": "Depreciation", "slug": "indirect_expenses"},
    {"code": "6800", "name": "Insurance", "slug": "indirect_expenses"},
    {"code": "6900", "name": "Miscellaneous Expenses", "slug": "indirect_expenses"},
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
            "workspaceId": ws, "accountId": _make_id(), "code": s["code"],
            "name": s["name"], "groupSlug": s["slug"],
            "groupName": g.get("name", ""), "nature": g.get("nature", "Asset"),
            "affectsGrossProfit": g.get("affects_gross_profit", False),
            "system": True, "active": True, "openingBalance": 0.0, "currentBalance": 0.0,
            "createdAt": _now(), "updatedAt": _now(),
        }
        a.insert_one(doc)
        created.append(doc)
    return created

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
        "nature": g["nature"], "affectsGrossProfit": g["affects_gross_profit"],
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


def create_journal_entry(ws, user_id, user_name, payload):
    date = payload.get("date", _now()[:10])
    memo = payload.get("memo", "").strip()
    lines_raw = payload.get("lines", [])
    source = payload.get("source", "Adjustment")
    source_id = payload.get("sourceId", _make_id("JRN"))
    if not lines_raw:
        raise AppError(400, "At least one journal line required")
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
        lines.append({
            "accountId": aid, "accountCode": account.get("code", ""),
            "accountName": account.get("name", ""), "nature": account.get("nature", ""),
            "debit": dr, "credit": cr,
        })
    if abs(total_dr - total_cr) > 0.01:
        raise AppError(400, f"Entry not balanced: dr={total_dr:.2f} cr={total_cr:.2f}")
    jrn = collection("journal_entries")
    doc = {
        "workspaceId": ws, "journalId": source_id, "date": date, "source": source,
        "sourceId": source_id, "memo": memo or f"Journal via {source}",
        "lines": lines, "totalDebit": total_dr, "totalCredit": total_cr,
        "locked": False, "createdBy": user_name, "createdByUserId": user_id,
        "createdAt": _now(), "updatedAt": _now(),
    }
    jrn.insert_one(doc)
    _recalc(ws)
    return strip_mongo_id(doc)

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

def delete_journal_entry(ws, journal_id):
    jrn = collection("journal_entries")
    e = jrn.find_one({"workspaceId": ws, "journalId": journal_id})
    if not e:
        raise AppError(404, "Not found")
    if e.get("locked"):
        raise AppError(400, "Locked entry cannot be deleted")
    if e.get("source") in ("Sale", "Purchase", "Expense"):
        raise AppError(400, "Auto-generated entries cannot be manually deleted")
    jrn.delete_one({"journalId": journal_id})
    _recalc(ws)
    return {"ok": True}


def _recalc(ws):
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
    results = list(jrn.aggregate(pipeline))
    totals = {}
    for r in results:
        totals[r["_id"]] = {"debit": r["totalDebit"], "credit": r["totalCredit"]}
    for a in acc.find({"workspaceId": ws}):
        aid = a["accountId"]
        nat = a.get("nature", "Asset")
        opn = float(a.get("openingBalance", 0))
        t = totals.get(aid, {"debit": 0.0, "credit": 0.0})
        if nat in NATURE_DEBIT:
            bal = opn + t["debit"] - t["credit"]
        else:
            bal = opn + t["credit"] - t["debit"]
        acc.update_one({"accountId": aid}, {"$set": {"currentBalance": round(bal, 2), "updatedAt": _now()}})

def trial_balance(ws, as_at=None):
    """Trial Balance - list of accounts with debit/credit balances."""
    _recalc(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}).sort("code", 1))
    rows = []
    td = 0.0
    tc = 0.0
    for a in accounts:
        bal = float(a.get("currentBalance", 0))
        nat = a.get("nature", "Asset")
        if nat in NATURE_DEBIT:
            dr = abs(bal) if bal > 0 else 0
            cr = abs(bal) if bal < 0 else 0
        else:
            cr = abs(bal) if bal > 0 else 0
            dr = abs(bal) if bal < 0 else 0
        rows.append({
            "accountId": a["accountId"], "code": a.get("code", ""),
            "name": a.get("name", ""), "groupName": a.get("groupName", ""),
            "nature": nat, "debit": round(dr, 2), "credit": round(cr, 2),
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
    """Balance Sheet - Assets = Liabilities + Equity."""
    _recalc(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}).sort("code", 1))
    pl = profit_loss(ws)
    assets = []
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
            "amount": round(abs(bal), 2),
        }
        if nat == "Asset":
            assets.append(row)
            if bal > 0:
                ta += bal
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
        "isNegative": np < 0,
    })
    te += abs(np)
    return {
        "asAt": as_at or _now()[:10],
        "assets": {"rows": assets, "total": round(ta, 2)},
        "liabilities": {"rows": liab, "total": round(tl, 2)},
        "equity": {"rows": equity, "total": round(te, 2)},
        "totalAssets": round(ta, 2),
        "totalLiabilitiesEquity": round(tl + te, 2),
        "isBalanced": abs(ta - (tl + te)) < 0.01,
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
    nat = account.get("nature", "Asset")
    opn = float(account.get("openingBalance", 0))
    rb = opn
    txns = []
    for entry in reversed(entries):
        for line in entry.get("lines", []):
            if line.get("accountId") != account_id:
                continue
            dr = float(line.get("debit", 0))
            cr = float(line.get("credit", 0))
            if nat in NATURE_DEBIT:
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
            "nature": nat, "openingBalance": round(opn, 2),
            "currentBalance": round(float(account.get("currentBalance", 0)), 2),
        },
        "transactions": txns,
        "pagination": {
            "page": page, "pageSize": page_size, "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size),
        },
    }
