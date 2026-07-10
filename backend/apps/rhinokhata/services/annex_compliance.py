"""
Nepal IRD Annex 5 & Annex 6 Compliance Service
===============================================
Annex 5: Monthly VAT Return (Sales & Purchase details)
Annex 6: Annual Statement of Transactions
Both follow Inland Revenue Department (IRD) Nepal format.
"""
from __future__ import annotations
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now


# ─── IRD Nepal Constants ──────────────────────────────────────────────

NEPAL_FY_MONTHS = [
    "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush",
    "Magh", "Falgun", "Chaitra", "Baisakh", "Jestha", "Ashad",
]

NEPALI_MONTH_MAP = {
    1: "Baisakh", 2: "Jestha", 3: "Ashad", 4: "Shrawan",
    5: "Bhadra", 6: "Ashwin", 7: "Kartik", 8: "Mangsir",
    9: "Poush", 10: "Magh", 11: "Falgun", 12: "Chaitra",
}


def _get_bs_year(ad_date_str: str) -> str:
    """Convert AD date to BS fiscal year (approximate)."""
    try:
        dt = datetime.strptime(ad_date_str[:10], "%Y-%m-%d")
    except ValueError:
        return "2081/82"
    bs_year = dt.year + 57
    month = dt.month
    if month >= 4:
        return f"{bs_year}/{bs_year + 1 - 2000:02d}"
    else:
        return f"{bs_year - 1}/{bs_year - 2000:02d}"


# ═══════════════════════════════════════════════════════════════════════
# ANNEX 5 — Monthly VAT Return
# ═══════════════════════════════════════════════════════════════════════

def generate_annex_5(ws: str, fiscal_year: str, month: int) -> dict[str, Any]:
    """
    Generate Annex 5 (Monthly VAT Return) for IRD Nepal.
    Includes Sales (Schedule A), Purchases (Schedule B), and VAT summary.
    """
    month_name = NEPALI_MONTH_MAP.get(month, "Unknown")
    journals = list(collection("journal_entries").find({"workspaceId": ws}))
    period_journals = _filter_journals_by_nepal_month(journals, fiscal_year, month)

    schedule_a = _schedule_a(ws, period_journals)
    schedule_b = _schedule_b(ws, period_journals)
    summary = _annex_5_summary(schedule_a, schedule_b)

    return {
        "reportType": "Annex 5 - Monthly VAT Return",
        "fiscalYear": fiscal_year,
        "month": month,
        "monthName": month_name,
        "nepaliMonth": month_name,
        "generatedAt": _now(),
        "pan": _get_pan(ws),
        "scheduleA": schedule_a,
        "scheduleB": schedule_b,
        "summary": summary,
        "isBalanced": abs(summary["outputVAT"] - summary["inputVAT"] - summary["netVATPayable"]) < 0.01,
    }


def _schedule_a(ws: str, journals: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Schedule A: Sales Invoice Details for VAT Return.
    Columns: S.No, Invoice No, Customer Name, PAN, Bill Date,
             Taxable Amount, VAT Amount, Total Amount, Export/Exempt
    """
    sales = []
    total_taxable = 0.0
    total_vat = 0.0
    total_amount = 0.0
    invoice_refs = set()

    for je in journals:
        src = je.get("source", "")
        if src not in ("Sale", "Sales"):
            continue
        si = je.get("sourceId", "")
        if si in invoice_refs:
            continue
        invoice_refs.add(si)
        memo = je.get("memo", "")
        lines = je.get("lines", [])
        taxable = 0.0
        vat_amount = 0.0
        for line in lines:
            name = (line.get("accountName", "") or "").lower()
            code = line.get("accountCode", "")
            if "revenue" in name or "sales" in name or "income" in name or code.startswith("4"):
                taxable += float(line.get("credit", 0))
            if "vat" in name or "tax" in name or code in ("2200", "acct-vat-payable"):
                vat_amount += float(line.get("credit", 0))
        total = taxable + vat_amount
        sales.append({
            "invoiceNo": si,
            "memo": memo,
            "taxableAmount": round(taxable, 2),
            "vatAmount": round(vat_amount, 2),
            "totalAmount": round(total, 2),
        })
        total_taxable += taxable
        total_vat += vat_amount
        total_amount += total

    return {
        "entries": sales,
        "count": len(sales),
        "totalTaxable": round(total_taxable, 2),
        "totalVAT": round(total_vat, 2),
        "totalAmount": round(total_amount, 2),
    }


def _schedule_b(ws: str, journals: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Schedule B: Purchase Invoice Details for VAT Return.
    Columns: S.No, Invoice No, Supplier Name, PAN, Bill Date,
             Taxable Amount, VAT Amount, Total Amount
    """
    purchases = []
    total_taxable = 0.0
    total_vat = 0.0
    total_amount = 0.0
    invoice_refs = set()

    for je in journals:
        src = je.get("source", "")
        if src not in ("Purchase", "Purchases", "GRN"):
            continue
        si = je.get("sourceId", "")
        if si in invoice_refs:
            continue
        invoice_refs.add(si)
        memo = je.get("memo", "")
        lines = je.get("lines", [])
        taxable = 0.0
        vat_amount = 0.0
        for line in lines:
            name = (line.get("accountName", "") or "").lower()
            code = line.get("accountCode", "")
            if "inventory" in name or "purchase" in name or "raw material" in name:
                taxable += float(line.get("debit", 0))
            if "vat input" in name or "vat" in name or code in ("2210", "acct-vat-input"):
                vat_amount += float(line.get("debit", 0))
        total = taxable + vat_amount
        purchases.append({
            "invoiceNo": si,
            "memo": memo,
            "taxableAmount": round(taxable, 2),
            "vatAmount": round(vat_amount, 2),
            "totalAmount": round(total, 2),
        })
        total_taxable += taxable
        total_vat += vat_amount
        total_amount += total

    return {
        "entries": purchases,
        "count": len(purchases),
        "totalTaxable": round(total_taxable, 2),
        "totalVAT": round(total_vat, 2),
        "totalAmount": round(total_amount, 2),
    }


def _annex_5_summary(schedule_a: dict[str, Any], schedule_b: dict[str, Any]) -> dict[str, Any]:
    output_vat = schedule_a["totalVAT"]
    input_vat = schedule_b["totalVAT"]
    net_vat = round(output_vat - input_vat, 2)
    return {
        "outputVAT": output_vat,
        "inputVAT": input_vat,
        "netVATPayable": net_vat,
        "totalSales": schedule_a["totalAmount"],
        "totalPurchases": schedule_b["totalAmount"],
        "vatRatio": round(output_vat / max(1, input_vat), 2) if input_vat else 0,
    }


# ═══════════════════════════════════════════════════════════════════════
# ANNEX 6 — Annual Statement of Transactions
# ═══════════════════════════════════════════════════════════════════════

def generate_annex_6(ws: str, fiscal_year: str) -> dict[str, Any]:
    """
    Generate Annex 6 (Annual Statement of Transactions) for IRD Nepal.
    Includes:
      - Part 1: Business Details
      - Part 2: Annual Financial Summary
      - Part 3: Transaction Summary by Category
      - Part 4: Related Party Transactions
      - Part 5: Tax Summary
    """
    from apps.rhinokhata.services.accounting_service import profit_loss, balance_sheet, trial_balance
    pl = profit_loss(ws)
    bs = balance_sheet(ws)
    tb = trial_balance(ws)

    journals = list(collection("journal_entries").find({"workspaceId": ws}))
    annual_journals = _filter_journals_by_fiscal_year(journals, fiscal_year)

    parties_above_threshold = _get_large_transaction_parties(ws, annual_journals, 500000)

    return {
        "reportType": "Annex 6 - Annual Statement of Transactions",
        "fiscalYear": fiscal_year,
        "nepaliFiscalYear": _to_nepali_fiscal_year(fiscal_year),
        "generatedAt": _now(),
        "pan": _get_pan(ws),
        "part1": _annex6_part1(ws),
        "part2": _annex6_part2(pl, bs),
        "part3": _annex6_part3(annual_journals),
        "part4": _annex6_part4(parties_above_threshold),
        "part5": _annex6_part5(pl),
        "totalTransactions": len(annual_journals),
        "status": "Generated",
    }


def _annex6_part1(ws: str) -> dict[str, Any]:
    biz = collection("records").find_one({"workspaceId": ws, "kind": "business_profile", "deletedAt": None})
    payload = biz.get("payload", {}) if biz else {}
    settings = collection("settings").find_one({"workspaceId": ws}) or {}
    return {
        "businessName": settings.get("businessName", payload.get("name", "")),
        "pan": _get_pan(ws),
        "vatRegNo": settings.get("panVatNumber", payload.get("vatRegNo", "")),
        "companyRegNo": payload.get("companyRegNo", ""),
        "address": payload.get("address", ""),
        "phone": payload.get("phone", ""),
        "email": payload.get("email", ""),
        "businessType": payload.get("businessType", "Manufacturing"),
    }


def _annex6_part2(pl: dict[str, Any], bs: dict[str, Any]) -> dict[str, Any]:
    return {
        "totalRevenue": pl["income"]["total"],
        "totalExpenses": pl["expense"]["total"],
        "grossProfit": pl["grossProfit"],
        "netProfit": pl["netProfit"],
        "totalAssets": bs["totalAssets"],
        "totalLiabilities": bs["liabilities"]["total"],
        "totalEquity": bs["equity"]["total"],
        "isBalanced": bs["isBalanced"],
    }


def _annex6_part3(journals: list[dict[str, Any]]) -> list[dict[str, Any]]:
    categories: dict[str, dict[str, float]] = {}
    for je in journals:
        cat = je.get("source", "Other")
        if cat not in categories:
            categories[cat] = {"count": 0, "totalDebit": 0.0, "totalCredit": 0.0}
        categories[cat]["count"] += 1
        categories[cat]["totalDebit"] += float(je.get("totalDebit", 0))
        categories[cat]["totalCredit"] += float(je.get("totalCredit", 0))
    return [
        {"category": k, "count": v["count"], "totalDebit": round(v["totalDebit"], 2), "totalCredit": round(v["totalCredit"], 2)}
        for k, v in sorted(categories.items())
    ]


def _annex6_part4(parties: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            "partyName": p.get("name", ""),
            "pan": p.get("pan", ""),
            "totalTransactionAmount": round(p.get("totalAmount", 0), 2),
            "relationship": p.get("relationship", "Arms Length"),
        }
        for p in parties
    ]


def _annex6_part5(pl: dict[str, Any]) -> dict[str, Any]:
    revenue = pl["income"]["total"]
    net_profit = pl["netProfit"]
    tax_rate = 0.25
    estimated_tax = round(max(0, net_profit) * tax_rate, 2)
    return {
        "totalRevenue": revenue,
        "taxableIncome": max(0, net_profit),
        "applicableTaxRate": tax_rate,
        "estimatedTaxLiability": estimated_tax,
        "notes": "Tax liability is estimated. Consult a tax professional for filing.",
    }


# ─── Helpers ──────────────────────────────────────────────────────────

def _get_pan(ws: str) -> str:
    settings = collection("settings").find_one({"workspaceId": ws})
    return (settings or {}).get("panVatNumber", "")


def _filter_journals_by_nepal_month(journals: list[dict[str, Any]], fiscal_year: str, month: int) -> list[dict[str, Any]]:
    """Filter journals by Nepali fiscal year and month (approximate)."""
    try:
        parts = fiscal_year.split("/")
        fy_start = int(parts[0])
    except (ValueError, IndexError):
        return journals
    ad_start_year = fy_start - 57
    ad_month = (month + 3) % 12 or 12
    ad_year = ad_start_year if ad_month >= 4 else ad_start_year + 1
    month_str = f"{ad_year:04d}-{ad_month:02d}"
    return [j for j in journals if j.get("date", "").startswith(month_str)]


def _filter_journals_by_fiscal_year(journals: list[dict[str, Any]], fiscal_year: str) -> list[dict[str, Any]]:
    try:
        parts = fiscal_year.split("/")
        fy_start = int(parts[0])
    except (ValueError, IndexError):
        return journals
    ad_start_year = fy_start - 57
    start_date = f"{ad_start_year}-04-01"
    end_date = f"{ad_start_year + 1}-03-31"
    return [
        j for j in journals
        if start_date <= (j.get("date", "")[:10]) <= end_date
    ]


def _to_nepali_fiscal_year(fiscal_year: str) -> str:
    """Convert AD fiscal year to Nepali."""
    try:
        parts = fiscal_year.split("/")
        bs_start = int(parts[0])
    except (ValueError, IndexError):
        return fiscal_year
    return f"{bs_start}/{bs_start - 2000 + 1:02d}"


def _get_large_transaction_parties(ws: str, journals: list[dict[str, Any]], threshold: float = 500000) -> list[dict[str, Any]]:
    """Find parties with aggregate transactions above threshold."""
    party_totals: dict[str, dict[str, Any]] = {}
    for je in journals:
        pname = je.get("partyName", "") or je.get("createdBy", "")
        if not pname:
            continue
        if pname not in party_totals:
            party_totals[pname] = {"name": pname, "pan": "", "totalAmount": 0.0}
        party_totals[pname]["totalAmount"] += float(je.get("totalDebit", 0))
    return [v for v in party_totals.values() if v["totalAmount"] >= threshold]
