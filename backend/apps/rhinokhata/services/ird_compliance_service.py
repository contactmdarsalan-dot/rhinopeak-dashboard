"""
IRD Compliance Service — Nepal Manufacturing Tax Compliance
===========================================================
Sales/Purchase reports (VAT format), VAT return summary,
TDS certificates, and compliance status checklist.
"""
from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from typing import Any

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.errors import AppError


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _ird_id(prefix: str = "IRD") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:12]}"


def _paginated(
    ws: str,
    kind: str,
    data_key: str | None = None,
    page: int = 1,
    page_size: int = 50,
    extra_filter: dict[str, Any] | None = None,
) -> dict[str, Any]:
    page = max(1, int(page or 1))
    page_size = min(200, max(1, int(page_size or 50)))
    query: dict[str, Any] = {"workspaceId": ws, "kind": kind, "deletedAt": None}
    if extra_filter:
        query.update(extra_filter)
    total = collection("records").count_documents(query)
    offset = (page - 1) * page_size
    rows = list(
        collection("records")
        .find(query)
        .sort("createdAt", -1)
        .skip(offset)
        .limit(page_size)
    )
    result: dict[str, Any] = {
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": (total + page_size - 1) // page_size if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }
    if data_key:
        result[data_key] = [dict(r.get("payload", {})) for r in rows]
    else:
        result["data"] = [dict(r.get("payload", {})) for r in rows]
    return result


# ─── Nepal Tax Rate Constants ──────────────────────────────────────────

VAT_RATE_STANDARD = 13.0
VAT_RATE_EXPORT = 0.0

TDS_RATES: dict[str, float] = {
    "interest": 15.0,
    "rent": 10.0,
    "service": 5.0,
    "contract": 1.5,
    "dividend": 5.0,
    "royalty": 15.0,
    "commission": 5.0,
}

PAN_RE = r"^\d{9}$"  # Nepal PAN: 9 digits


def validate_pan(pan: str) -> bool:
    return bool(re.match(PAN_RE, pan.strip()))


# ─── Mock / Sample Data ────────────────────────────────────────────────

SAMPLE_INVOICES: list[dict[str, Any]] = [
    {
        "id": "INV-20240001",
        "invoiceNo": "001-081-000001",
        "billDate": "2081-04-15",
        "customerName": "ABC Trading",
        "customerPan": "123456789",
        "amount": 100000.0,
        "taxableAmount": 88495.58,
        "vatAmount": 11504.42,
        "isExport": False,
        "category": "Manufactured Goods",
    },
    {
        "id": "INV-20240002",
        "invoiceNo": "001-081-000002",
        "billDate": "2081-04-20",
        "customerName": "Nepal Exports Pvt Ltd",
        "customerPan": "",
        "amount": 500000.0,
        "taxableAmount": 500000.0,
        "vatAmount": 0.0,
        "isExport": True,
        "category": "Export",
    },
    {
        "id": "INV-20240003",
        "invoiceNo": "001-081-000003",
        "billDate": "2081-05-02",
        "customerName": "Local Distributor",
        "customerPan": "987654321",
        "amount": 250000.0,
        "taxableAmount": 221238.94,
        "vatAmount": 28761.06,
        "isExport": False,
        "category": "Manufactured Goods",
    },
]

SAMPLE_PURCHASES: list[dict[str, Any]] = [
    {
        "id": "PUR-20240001",
        "invoiceNo": "PUR-001-081-000001",
        "billDate": "2081-04-10",
        "supplierName": "Raw Materials Supply",
        "supplierPan": "456789123",
        "amount": 150000.0,
        "taxableAmount": 132743.36,
        "vatAmount": 17256.64,
        "category": "Raw Material",
    },
    {
        "id": "PUR-20240002",
        "invoiceNo": "PUR-001-081-000002",
        "billDate": "2081-04-25",
        "supplierName": "Packaging Mart",
        "supplierPan": "789123456",
        "amount": 75000.0,
        "taxableAmount": 66371.68,
        "vatAmount": 8628.32,
        "category": "Packaging",
    },
]

SAMPLE_TDS_ENTRIES: list[dict[str, Any]] = [
    {
        "tdsId": "TDS-20240001",
        "partyName": "Tech Consultant",
        "partyPan": "321654987",
        "section": "194A",
        "nature": "Service",
        "invoiceAmount": 80000.0,
        "tdsRate": 5.0,
        "tdsAmount": 4000.0,
        "netAmount": 76000.0,
        "date": "2081-04-15",
        "dueDate": "2081-05-15",
        "status": "Pending",
    },
]


# ═══ IRD Sales Report ═══════════════════════════════════════════════════

def generate_ird_sales_report(
    ws: str,
    fiscal_year: str,
    from_date: str | None = None,
    to_date: str | None = None,
    page: int = 1,
    page_size: int = 50,
) -> dict[str, Any]:
    """Generate IRD-format sales report matching Nepal's VAT return format."""
    extra_filter: dict[str, Any] = {}
    if from_date or to_date:
        date_filter: dict[str, str] = {}
        if from_date:
            date_filter["$gte"] = from_date
        if to_date:
            date_filter["$lte"] = to_date
        extra_filter["payload.billDate"] = date_filter
    result = _paginated(ws, "ird_sales_invoices", "sales", page=page, page_size=page_size, extra_filter=extra_filter)
    sales_list: list[dict[str, Any]] = result.get("sales", []) or []

    if not sales_list:
        sales_list = [dict(r.get("payload", {})) for r in _sample_data(SAMPLE_INVOICES, ws, "ird_sales_invoices", page, page_size)]

    summary = _summarize_sales(sales_list)

    return {
        "reportType": "IRD Sales Report",
        "fiscalYear": fiscal_year,
        "generatedAt": _now(),
        "pagination": result["pagination"],
        "sales": sales_list,
        "summary": summary,
    }


# ═══ IRD Purchase Report ════════════════════════════════════════════════

def generate_ird_purchase_report(
    ws: str,
    fiscal_year: str,
    from_date: str | None = None,
    to_date: str | None = None,
    page: int = 1,
    page_size: int = 50,
) -> dict[str, Any]:
    """Generate IRD-format purchase report matching Nepal's VAT return format."""
    extra_filter: dict[str, Any] = {}
    if from_date or to_date:
        date_filter: dict[str, str] = {}
        if from_date:
            date_filter["$gte"] = from_date
        if to_date:
            date_filter["$lte"] = to_date
        extra_filter["payload.billDate"] = date_filter
    result = _paginated(ws, "ird_purchase_invoices", "purchases", page=page, page_size=page_size, extra_filter=extra_filter)
    purchase_list: list[dict[str, Any]] = result.get("purchases", []) or []

    if not purchase_list:
        purchase_list = [dict(r.get("payload", {})) for r in _sample_data(SAMPLE_PURCHASES, ws, "ird_purchase_invoices", page, page_size)]

    summary = _summarize_purchases(purchase_list)

    return {
        "reportType": "IRD Purchase Report",
        "fiscalYear": fiscal_year,
        "generatedAt": _now(),
        "pagination": result["pagination"],
        "purchases": purchase_list,
        "summary": summary,
    }


# ═══ VAT Return Summary ═════════════════════════════════════════════════

def generate_vat_return_summary(
    ws: str,
    fiscal_year: str,
    period: str,
) -> dict[str, Any]:
    """Generate VAT return summary for a period (monthly/quarterly)."""
    sales_result = _paginated(ws, "ird_sales_invoices", "sales", page=1, page_size=500)
    purchase_result = _paginated(ws, "ird_purchase_invoices", "purchases", page=1, page_size=500)

    sales_list: list[dict[str, Any]] = sales_result.get("sales", []) or []
    purchase_list: list[dict[str, Any]] = purchase_result.get("purchases", []) or []

    sales_summary = _summarize_sales(sales_list)
    purchase_summary = _summarize_purchases(purchase_list)

    total_output_vat = sales_summary["totalVat"]
    total_input_vat = purchase_summary["totalVat"]
    net_vat_payable = round(total_output_vat - total_input_vat, 2)
    taxable_sales = sales_summary["totalTaxable"]
    taxable_purchases = purchase_summary["totalTaxable"]

    return {
        "reportType": "VAT Return Summary",
        "fiscalYear": fiscal_year,
        "period": period,
        "generatedAt": _now(),
        "outputVAT": {
            "totalSales": sales_summary["totalAmount"],
            "taxableSales": taxable_sales,
            "vatOnSales": total_output_vat,
            "exportSales": sales_summary["totalExport"],
            "zeroRatedSales": sales_summary.get("totalZeroRated", 0.0),
            "exemptSales": sales_summary.get("totalExempt", 0.0),
            "invoiceCount": sales_summary["count"],
        },
        "inputVAT": {
            "totalPurchases": purchase_summary["totalAmount"],
            "taxablePurchases": taxable_purchases,
            "vatOnPurchases": total_input_vat,
            "capitalGoods": purchase_summary.get("totalCapital", 0.0),
            "invoiceCount": purchase_summary["count"],
        },
        "netVATPayable": net_vat_payable,
        "taxableRatio": (
            round(taxable_sales / max(1, taxable_purchases), 2)
            if taxable_purchases
            else 0.0
        ),
        "complianceStatus": "Compliant" if net_vat_payable >= 0 else "Refund Due",
    }


# ═══ TDS Certificate ════════════════════════════════════════════════════

def generate_tds_certificate(
    ws: str,
    party_id: str,
    fiscal_year: str,
) -> dict[str, Any]:
    """Generate TDS certificate for a specific party in a fiscal year."""
    tds_records = list(
        collection("records").find({
            "workspaceId": ws,
            "kind": "tds_entries",
            "deletedAt": None,
            "payload.partyId": party_id,
        })
    )
    if not tds_records:
        tds_records = _make_tds_sample(ws, party_id)

    entries = [dict(r.get("payload", {})) for r in tds_records]
    total_amount = 0.0
    total_tds = 0.0
    sections: dict[str, dict[str, Any]] = {}

    for entry in entries:
        amt = float(entry.get("invoiceAmount", 0))
        tds = float(entry.get("tdsAmount", 0))
        total_amount += amt
        total_tds += tds
        sec = str(entry.get("section", "194A"))
        if sec not in sections:
            sections[sec] = {"section": sec, "count": 0, "amount": 0.0, "tds": 0.0}
        sections[sec]["count"] += 1
        sections[sec]["amount"] = round(sections[sec]["amount"] + amt, 2)
        sections[sec]["tds"] = round(sections[sec]["tds"] + tds, 2)

    party_name = entries[0].get("partyName", "") if entries else ""
    party_pan = entries[0].get("partyPan", "") if entries else ""

    return {
        "certificateId": _ird_id("TDS"),
        "fiscalYear": fiscal_year,
        "party": {
            "partyId": party_id,
            "partyName": party_name,
            "partyPan": party_pan,
        },
        "sections": list(sections.values()),
        "totalAmount": round(total_amount, 2),
        "totalTDSDeducted": round(total_tds, 2),
        "totalNetPaid": round(total_amount - total_tds, 2),
        "generatedAt": _now(),
        "certificateType": "Form 26 (TDS Certificate)",
    }


# ═══ IRD Compliance Status ══════════════════════════════════════════════

def get_ird_compliance_status(ws: str) -> dict[str, Any]:
    """Check IRD compliance status checklist for the manufacturing business."""
    biz = collection("records").find_one({
        "workspaceId": ws, "kind": "business_profile", "deletedAt": None,
    })
    biz_payload: dict[str, Any] = dict(biz.get("payload", {})) if biz else {}

    pan = str(biz_payload.get("pan", "") or "")
    vat_reg = str(biz_payload.get("vatRegNo", "") or "")
    company_reg = str(biz_payload.get("companyRegNo", "") or "")
    invoice_count = collection("records").count_documents({
        "workspaceId": ws, "kind": "ird_sales_invoices", "deletedAt": None,
    })
    purchase_count = collection("records").count_documents({
        "workspaceId": ws, "kind": "ird_purchase_invoices", "deletedAt": None,
    })
    tds_count = collection("records").count_documents({
        "workspaceId": ws, "kind": "tds_entries", "deletedAt": None,
    })

    checks: list[dict[str, Any]] = [
        {
            "check": "PAN Registered",
            "status": "ok" if validate_pan(pan) else "missing",
            "value": pan,
            "required": True,
        },
        {
            "check": "VAT Registered",
            "status": "ok" if vat_reg.strip() else "missing",
            "value": vat_reg,
            "required": True,
            "note": "Required for VAT filing",
        },
        {
            "check": "Company Registration",
            "status": "ok" if company_reg.strip() else "missing",
            "value": company_reg,
            "required": True,
        },
        {
            "check": "Invoice Sequence",
            "status": "ok" if invoice_count > 0 else "no_invoices",
            "value": str(invoice_count),
            "required": True,
            "note": "Sequential bill numbers required per IRD",
        },
        {
            "check": "Purchase Records",
            "status": "ok" if purchase_count > 0 else "no_records",
            "value": str(purchase_count),
            "required": True,
            "note": "Purchase invoices for input VAT claim",
        },
        {
            "check": "TDS Records",
            "status": "ok" if tds_count > 0 else "no_records",
            "value": str(tds_count),
            "required": False,
            "note": "Required if making specified payments",
        },
    ]

    all_ok = all(c["status"] == "ok" for c in checks if c["required"])
    missing_count = sum(1 for c in checks if c["status"] != "ok" and c["required"])

    return {
        "ws": ws,
        "overallStatus": "Compliant" if all_ok else "Action Required",
        "missingRequiredChecks": missing_count,
        "checks": checks,
        "checkedAt": _now(),
    }


# ═══ Internal Helpers ═══════════════════════════════════════════════════

def _summarize_sales(invoices: list[dict[str, Any]]) -> dict[str, Any]:
    total_amount = 0.0
    total_taxable = 0.0
    total_vat = 0.0
    total_export = 0.0
    total_zero_rated = 0.0
    total_exempt = 0.0
    count = 0

    for inv in invoices:
        amt = float(inv.get("amount", 0))
        taxable = float(inv.get("taxableAmount", amt))
        vat = float(inv.get("vatAmount", 0))
        is_export = bool(inv.get("isExport", False))
        category = str(inv.get("category", ""))

        total_amount += amt
        total_taxable += taxable
        total_vat += vat
        count += 1

        if is_export:
            total_export += amt
        elif category.lower() == "exempt":
            total_exempt += amt

    return {
        "count": count,
        "totalAmount": round(total_amount, 2),
        "totalTaxable": round(total_taxable, 2),
        "totalVat": round(total_vat, 2),
        "totalExport": round(total_export, 2),
        "totalZeroRated": round(total_zero_rated, 2),
        "totalExempt": round(total_exempt, 2),
    }


def _summarize_purchases(purchases: list[dict[str, Any]]) -> dict[str, Any]:
    total_amount = 0.0
    total_taxable = 0.0
    total_vat = 0.0
    total_capital = 0.0
    count = 0

    for pur in purchases:
        amt = float(pur.get("amount", 0))
        taxable = float(pur.get("taxableAmount", amt))
        vat = float(pur.get("vatAmount", 0))
        category = str(pur.get("category", ""))

        total_amount += amt
        total_taxable += taxable
        total_vat += vat
        count += 1

        if category.lower() in ("capital goods", "fixed asset"):
            total_capital += amt

    return {
        "count": count,
        "totalAmount": round(total_amount, 2),
        "totalTaxable": round(total_taxable, 2),
        "totalVat": round(total_vat, 2),
        "totalCapital": round(total_capital, 2),
    }


def _sample_data(
    samples: list[dict[str, Any]],
    ws: str,
    kind: str,
    page: int,
    page_size: int,
) -> list[dict[str, Any]]:
    start = (page - 1) * page_size
    end = start + page_size
    data = []
    for s in samples[start:end]:
        data.append({"payload": {**s, "workspaceId": ws, "kind": kind}})
    return data


def _make_tds_sample(ws: str, party_id: str) -> list[dict[str, Any]]:
    entries = []
    for s in SAMPLE_TDS_ENTRIES:
        entries.append({
            "payload": {**s, "partyId": party_id, "workspaceId": ws},
        })
    return entries
