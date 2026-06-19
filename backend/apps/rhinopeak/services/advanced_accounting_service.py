"""
Advanced Accounting Service - Tally Prime Grade
Cash Flow Statement, Fund Flow Statement, Ratio Analysis,
Cost Centers, Budget Management, Ageing Analysis, Comparative Statements
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id
from apps.rhinopeak.services.accounting_service import _now, _recalc, NATURE_DEBIT, profit_loss, balance_sheet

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
                "debtEquityRatio": {"value": r
