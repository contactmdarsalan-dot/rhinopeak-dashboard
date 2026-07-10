"""
Advanced Accounting Service - Tally Prime Grade
Cash Flow Statement, Fund Flow Statement, Ratio Analysis,
Cost Centers, Budget Management, Ageing Analysis, Comparative Statements
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _recalc, NATURE_DEBIT, profit_loss, balance_sheet

def _make_id(prefix="ADV"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

def _filter_by_date(records, from_date=None, to_date=None):
    if not from_date and not to_date:
        return list(records)
    result = []
    for r in records:
        d = str(r.get("date", "") or r.get("createdAt", ""))[:10]
        if from_date and d < from_date:
            continue
        if to_date and d > to_date:
            continue
        result.append(r)
    return result

# ── CASH FLOW STATEMENT ──────────────────────────────────────────────
def cash_flow_statement(ws, from_date=None, to_date=None):
    """Cash Flow Statement using indirect method (IAS 7)."""
    _recalc(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}))
    jrn = list(collection("journal_entries").find({"workspaceId": ws}))
    jrn_filtered = _filter_by_date(jrn, from_date, to_date)
    pl = profit_loss(ws, from_date, to_date)
    net_profit = pl["netProfit"]
    depreciation = 0.0
    for a in accounts:
        if a.get("name") and "depreciation" in a["name"].lower():
            bal = float(a.get("currentBalance", 0))
            if a.get("nature") in NATURE_DEBIT:
                depreciation += bal
    ch_receiv = ch_pay = ch_inv = 0.0
    for entry in jrn_filtered:
        for line in entry.get("lines", []):
            code = line.get("accountCode", "")
            amt = float(line.get("debit", 0)) - float(line.get("credit", 0))
            aname = line.get("accountName", "").lower()
            if code.startswith("11") or aname.startswith("accounts receivable"):
                ch_receiv += amt
            elif code.startswith("20") or aname.startswith("accounts payable"):
                ch_pay += amt
            elif code.startswith("12") or "inventory" in aname:
                ch_inv += amt
    operating = net_profit + depreciation - ch_receiv + ch_pay - ch_inv
    investing = 0.0
    for a in accounts:
        if a.get("groupSlug") == "fixed_assets":
            investing -= float(a.get("currentBalance", 0)) - float(a.get("openingBalance", 0))
    financing = 0.0
    for a in accounts:
        if a.get("groupSlug") in ("long_term_liabilities", "capital_account"):
            financing += float(a.get("currentBalance", 0)) - float(a.get("openingBalance", 0))
    cash_accts = [a for a in accounts if "cash" in a.get("name", "").lower() or "bank" in a.get("name", "").lower()]
    opn_cash = sum(float(a.get("openingBalance", 0)) for a in cash_accts)
    cls_cash = sum(float(a.get("currentBalance", 0)) for a in cash_accts)
    net_change = operating + investing + financing
    return {
        "fromDate": from_date, "toDate": to_date or _now()[:10],
        "operatingActivities": {
            "netProfit": round(net_profit, 2),
            "adjustments": {
                "depreciation": round(depreciation, 2),
                "changesInReceivables": round(-ch_receiv, 2),
                "changesInPayables": round(ch_pay, 2),
                "changesInInventory": round(-ch_inv, 2),
            },
            "netCashFromOperations": round(operating, 2),
        },
        "investingActivities": {"netCashFromInvesting": round(investing, 2)},
        "financingActivities": {"netCashFromFinancing": round(financing, 2)},
        "netCashChange": round(net_change, 2),
        "openingCash": round(opn_cash, 2),
        "closingCash": round(cls_cash, 2),
        "isBalanced": abs(cls_cash - (opn_cash + net_change)) < 0.01,
    }

# ── FUND FLOW STATEMENT ──────────────────────────────────────────────
def fund_flow_statement(ws, from_date=None, to_date=None):
    """Fund Flow Statement showing sources and applications of funds."""
    _recalc(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}))
    opening = {a["accountId"]: float(a.get("openingBalance", 0)) for a in accounts}
    closing = {a["accountId"]: float(a.get("currentBalance", 0)) for a in accounts}
    sources, apps = [], []
    ts, ta = 0.0, 0.0
    pl = profit_loss(ws)
    np_ = pl["netProfit"]
    if np_ > 0:
        sources.append({"name": "Net Profit", "amount": round(np_, 2)})
        ts += np_
    else:
        apps.append({"name": "Net Loss", "amount": round(abs(np_), 2)})
        ta += abs(np_)
    for a in accounts:
        aid, name, nat, grp = a["accountId"], a.get("name", ""), a.get("nature", ""), a.get("groupSlug", "")
        ch = closing.get(aid, 0) - opening.get(aid, 0)
        if abs(ch) < 0.5:
            continue
        if nat == "Liability":
            (sources if ch > 0 else apps).append({"name": f"{'Increase' if ch > 0 else 'Decrease'} in {name}", "amount": round(abs(ch), 2)})
            ts, ta = (ts + ch, ta) if ch > 0 else (ts, ta + abs(ch))
        elif nat == "Asset" and grp != "current_assets":
            (apps if ch > 0 else sources).append({"name": f"{'Purchase' if ch > 0 else 'Sale'} of {name}", "amount": round(abs(ch), 2)})
            ts, ta = (ts + abs(ch), ta) if ch < 0 else (ts, ta + ch)
    return {
        "fromDate": from_date, "toDate": to_date or _now()[:10],
        "sources": {"items": sources, "total": round(ts, 2)},
        "applications": {"items": apps, "total": round(ta, 2)},
        "isBalanced": abs(ts - ta) < 0.01,
    }

# ── RATIO ANALYSIS ───────────────────────────────────────────────────
def ratio_analysis(ws, as_at=None):
    """Comprehensive financial ratio analysis for auditors and CAs."""
    _recalc(ws)
    bs = balance_sheet(ws, as_at)
    pl = profit_loss(ws)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}))
    ca = sum(float(a.get("currentBalance", 0)) for a in accounts if a.get("groupSlug") == "current_assets")
    cl = sum(float(a.get("currentBalance", 0)) for a in accounts if a.get("groupSlug") == "current_liabilities")
    inv = sum(float(a.get("currentBalance", 0)) for a in accounts if "inventory" in a.get("name", "").lower())
    dbt = sum(float(a.get("currentBalance", 0)) for a in accounts if "receivable" in a.get("name", "").lower())
    crd = sum(float(a.get("currentBalance", 0)) for a in accounts if "payable" in a.get("name", "").lower() and "vat" not in a.get("name", "").lower())
    ti, te = pl["income"]["total"], pl["expense"]["total"]
    np_, gp_ = pl["netProfit"], pl["grossProfit"]
    ta_ = bs["totalAssets"]
    tl_ = bs["totalLiabilitiesEquity"]
    eq_ = bs["equity"]["total"]
    return {
        "asAt": as_at or _now()[:10],
        "ratios": {
            "liquidity": {
                "currentRatio": {"value": round(ca / max(1, cl), 2), "benchmark": "1.5-2.0", "formula": "Current Assets / Current Liabilities"},
                "quickRatio": {"value": round((ca - inv) / max(1, cl), 2), "benchmark": "0.5-1.0", "formula": "(CA - Inventory) / CL"},
            },
            "profitability": {
                "grossProfitMargin": {"value": round(gp_ / max(1, ti) * 100, 2), "benchmark": "Varies", "formula": "Gross Profit / Revenue x 100"},
                "netProfitMargin": {"value": round(np_ / max(1, ti) * 100, 2), "benchmark": "> 10%", "formula": "Net Profit / Revenue x 100"},
                "returnOnEquity": {"value": round(np_ / max(1, eq_) * 100, 2), "benchmark": "> 15%", "formula": "Net Profit / Equity x 100"},
                "returnOnAssets": {"value": round(np_ / max(1, ta_) * 100, 2), "benchmark": "> 5%", "formula": "Net Profit / Total Assets x 100"},
            },
            "leverage": {
                "debtEquityRatio": {"value": round(cl / max(1, eq_), 2), "benchmark": "< 1.5", "formula": "Total Debt / Equity"},
            },
            "efficiency": {
                "assetTurnover": {"value": round(ti / max(1, ta_), 2), "benchmark": "> 1.0", "formula": "Revenue / Total Assets"},
                "debtorDays": {"value": round(dbt / max(1, ti) * 365, 2), "benchmark": "< 30 days", "formula": "(Receivables / Revenue) * 365"},
                "creditorDays": {"value": round(crd / max(1, te) * 365, 2), "benchmark": "< 45 days", "formula": "(Payables / Expenses) * 365"},
            }
        }
    }

def _get_balances_as_of(ws, as_of_date=None):
    acc = collection("accounts")
    jrn = collection("journal_entries")
    
    match_query = {"workspaceId": ws}
    if as_of_date:
        match_query["date"] = {"$lte": as_of_date}
        
    pipeline = [
        {"$match": match_query},
        {"$unwind": "$lines"},
        {"$group": {
            "_id": "$lines.accountId",
            "totalDebit": {"$sum": "$lines.debit"},
            "totalCredit": {"$sum": "$lines.credit"},
        }},
    ]
    results = list(jrn.aggregate(pipeline))
    totals = {r["_id"]: {"debit": r["totalDebit"], "credit": r["totalCredit"]} for r in results}
    
    balances = {}
    for a in acc.find({"workspaceId": ws, "active": True}):
        aid = a["accountId"]
        nat = a.get("nature", "Asset")
        opn = float(a.get("openingBalance", 0))
        t = totals.get(aid, {"debit": 0.0, "credit": 0.0})
        if nat in ("Asset", "Expense"):
            bal = opn + t["debit"] - t["credit"]
        else:
            bal = opn + t["credit"] - t["debit"]
        balances[aid] = bal
    return balances

def ageing_analysis(ws, ageing_type="Receivables"):
    _recalc(ws)
    if ageing_type.lower() == "receivables":
        vtype = "sales"
    else:
        vtype = "purchase"
    
    entries = list(collection("journal_entries").find({"workspaceId": ws, "voucherType": vtype}))
    buckets = [
        {"label": "0 - 30 Days", "fromDays": 0, "toDays": 30, "amount": 0.0, "count": 0},
        {"label": "31 - 60 Days", "fromDays": 31, "toDays": 60, "amount": 0.0, "count": 0},
        {"label": "61 - 90 Days", "fromDays": 61, "toDays": 90, "amount": 0.0, "count": 0},
        {"label": "90+ Days", "fromDays": 91, "toDays": 99999, "amount": 0.0, "count": 0},
    ]
    
    now_dt = datetime.now(timezone.utc)
    total_amount = 0.0
    
    for entry in entries:
        dt_str = entry.get("date") or entry.get("createdAt") or ""
        if not dt_str:
            continue
        try:
            entry_dt = datetime.strptime(dt_str[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
            days = (now_dt - entry_dt).days
        except Exception:
            days = 0
        
        amt = float(entry.get("totalDebit", 0) or entry.get("totalCredit", 0))
        if amt <= 0:
            continue
            
        for b in buckets:
            if b["fromDays"] <= days <= b["toDays"]:
                b["amount"] += amt
                b["count"] += 1
                total_amount += amt
                break
                
    for b in buckets:
        b["amount"] = round(b["amount"], 2)
        
    return {
        "type": ageing_type,
        "asAt": _now()[:10],
        "buckets": buckets,
        "totalAmount": round(total_amount, 2),
    }

def comparative_balance_sheet(ws, previous_period=None, current_period=None):
    _recalc(ws)
    curr_date = current_period or _now()[:10]
    if not previous_period:
        try:
            cy, cm, cd = map(int, curr_date.split("-"))
            previous_period = f"{cy-1:04d}-{cm:02d}-{cd:02d}"
        except Exception:
            previous_period = curr_date

    curr_bals = _get_balances_as_of(ws, curr_date)
    prev_bals = _get_balances_as_of(ws, previous_period)

    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}))
    rows = []
    for a in accounts:
        aid = a["accountId"]
        curr_amt = curr_bals.get(aid, 0.0)
        prev_amt = prev_bals.get(aid, 0.0)
        change = curr_amt - prev_amt
        change_pct = (change / max(1.0, abs(prev_amt)) * 100.0) if prev_amt else 0.0
        
        if a.get("nature") in ("Asset", "Liability", "Equity"):
            rows.append({
                "name": a.get("name", ""),
                "groupName": a.get("groupName", ""),
                "currentAmount": round(abs(curr_amt), 2),
                "previousAmount": round(abs(prev_amt), 2),
                "change": round(change, 2),
                "changePercent": round(change_pct, 2),
            })
            
    return {
        "currentPeriod": curr_date,
        "previousPeriod": previous_period,
        "accounts": rows,
    }

def list_cost_centers(ws):
    q = {"workspaceId": ws}
    return [strip_mongo_id(c) for c in collection("cost_centers").find(q).sort("createdAt", -1)]

def create_cost_center(ws, payload):
    doc = {
        "workspaceId": ws,
        "costCenterId": f"CC-{uuid.uuid4().hex[:12]}",
        "name": payload.get("name", ""),
        "description": payload.get("description", ""),
        "department": payload.get("department", ""),
        "budgetAmount": float(payload.get("budgetAmount", 0)),
        "actualAmount": float(payload.get("actualAmount", 0)),
        "active": bool(payload.get("active", True)),
        "createdAt": _now(),
    }
    collection("cost_centers").insert_one(doc)
    return strip_mongo_id(doc)

def update_cost_center(ws, cost_center_id, payload):
    cc = collection("cost_centers")
    existing = cc.find_one({"workspaceId": ws, "costCenterId": cost_center_id})
    if not existing:
        raise AppError(404, "Cost center not found")
    updates = {}
    for key in ("name", "description", "department"):
        if key in payload:
            updates[key] = payload[key]
    if "budgetAmount" in payload:
        updates["budgetAmount"] = float(payload["budgetAmount"])
    if "actualAmount" in payload:
        updates["actualAmount"] = float(payload["actualAmount"])
    if "active" in payload:
        updates["active"] = bool(payload["active"])
    cc.update_one({"costCenterId": cost_center_id}, {"$set": updates})
    return strip_mongo_id(cc.find_one({"costCenterId": cost_center_id}))

def delete_cost_center(ws, cost_center_id):
    collection("cost_centers").delete_one({"workspaceId": ws, "costCenterId": cost_center_id})
    return {"ok": True}

def cost_center_report(ws):
    ccs = list_cost_centers(ws)
    report_rows = []
    for c in ccs:
        b_amt = float(c.get("budgetAmount", 0))
        a_amt = float(c.get("actualAmount", 0))
        variance = b_amt - a_amt
        var_pct = (variance / max(1.0, b_amt) * 100) if b_amt else 0.0
        report_rows.append({
            "costCenterId": c.get("costCenterId"),
            "name": c.get("name"),
            "department": c.get("department"),
            "budgetAmount": round(b_amt, 2),
            "actualAmount": round(a_amt, 2),
            "variance": round(variance, 2),
            "variancePercent": round(var_pct, 2),
        })
    return report_rows

def list_budgets(ws):
    q = {"workspaceId": ws}
    return [strip_mongo_id(b) for b in collection("budgets").find(q).sort("createdAt", -1)]

def create_budget(ws, payload):
    doc = {
        "workspaceId": ws,
        "budgetId": f"BGT-{uuid.uuid4().hex[:12]}",
        "name": payload.get("name", ""),
        "fiscalYear": payload.get("fiscalYear", ""),
        "period": payload.get("period", ""),
        "category": payload.get("category", ""),
        "budgetedAmount": float(payload.get("budgetedAmount", 0)),
        "actualAmount": float(payload.get("actualAmount", 0)),
        "notes": payload.get("notes", ""),
        "active": bool(payload.get("active", True)),
        "createdAt": _now(),
    }
    collection("budgets").insert_one(doc)
    return strip_mongo_id(doc)

def update_budget(ws, budget_id, payload):
    bgt = collection("budgets")
    existing = bgt.find_one({"workspaceId": ws, "budgetId": budget_id})
    if not existing:
        raise AppError(404, "Budget not found")
    updates = {}
    for key in ("name", "fiscalYear", "period", "category", "notes"):
        if key in payload:
            updates[key] = payload[key]
    if "budgetedAmount" in payload:
        updates["budgetedAmount"] = float(payload["budgetedAmount"])
    if "actualAmount" in payload:
        updates["actualAmount"] = float(payload["actualAmount"])
    if "active" in payload:
        updates["active"] = bool(payload["active"])
    bgt.update_one({"budgetId": budget_id}, {"$set": updates})
    return strip_mongo_id(bgt.find_one({"budgetId": budget_id}))

def delete_budget(ws, budget_id):
    collection("budgets").delete_one({"workspaceId": ws, "budgetId": budget_id})
    return {"ok": True}

def budget_variance(ws):
    bgts = list_budgets(ws)
    report_items = []
    total_budgeted = 0.0
    total_actual = 0.0
    
    for b in bgts:
        b_amt = float(b.get("budgetedAmount", 0))
        a_amt = float(b.get("actualAmount", 0))
        variance = b_amt - a_amt
        var_pct = (variance / max(1.0, b_amt) * 100) if b_amt else 0.0
        
        if a_amt > b_amt:
            status = 'Over Budget'
        elif a_amt == b_amt:
            status = 'On Track'
        else:
            status = 'Under Budget'
            
        report_items.append({
            "budgetId": b.get("budgetId"),
            "name": b.get("name"),
            "category": b.get("category"),
            "budgetedAmount": round(b_amt, 2),
            "actualAmount": round(a_amt, 2),
            "variance": round(variance, 2),
            "variancePercent": round(var_pct, 2),
            "status": status,
        })
        total_budgeted += b_amt
        total_actual += a_amt
        
    total_variance = total_budgeted - total_actual
    return {
        "budgets": report_items,
        "totalBudgeted": round(total_budgeted, 2),
        "totalActual": round(total_actual, 2),
        "totalVariance": round(total_variance, 2),
    }
