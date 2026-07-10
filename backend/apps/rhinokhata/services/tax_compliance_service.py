"""
Tax Compliance Service - Tally Prime Grade
GST/VAT Reports, TDS Management, Tax Liability Calculation, Compliance Dashboard
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _recalc
from apps.rhinokhata.services.accounting_service import profit_loss, NATURE_DEBIT

def _make_id(prefix="TAX"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

def _filter_journals(ws, from_date=None, to_date=None):
    q = {"workspaceId": ws}
    dq = {}
    if from_date:
        dq["$gte"] = from_date
    if to_date:
        dq["$lte"] = to_date
    if dq:
        q["date"] = dq
    return list(collection("journal_entries").find(q))

# ── VAT / GST SUMMARY ───────────────────────────────────────────────
def vat_summary(ws, from_date=None, to_date=None):
    """Generate VAT/GST summary for compliance filing."""
    _recalc(ws)
    entries = _filter_journals(ws, from_date, to_date)
    output_vat = 0.0
    input_vat = 0.0
    taxable_sales = 0.0
    taxable_purchases = 0.0
    sales_count = 0
    purchase_count = 0
    for entry in entries:
        vtype = entry.get("voucherType", "") or ""
        for line in entry.get("lines", []):
            name = line.get("accountName", "").lower()
            if "vat" in name or "tax" in name:
                if vtype == "sales":
                    output_vat += float(line.get("credit", 0))
                elif vtype == "purchase":
                    input_vat += float(line.get("debit", 0))
                else:
                    cr = float(line.get("credit", 0))
                    dr = float(line.get("debit", 0))
                    if cr > 0:
                        output_vat += cr
                    if dr > 0:
                        input_vat += dr
            if "sales" in name or "revenue" in name or "income" in name:
                if float(line.get("credit", 0)) > 0:
                    taxable_sales += float(line.get("credit", 0))
                    sales_count += 1
            if "purchase" in name or "raw material" in name or "manufacturing" in name:
                if float(line.get("debit", 0)) > 0:
                    taxable_purchases += float(line.get("debit", 0))
                    purchase_count += 1
    net_vat = output_vat - input_vat
    return {
        "fromDate": from_date, "toDate": to_date or _now()[:10],
        "outputVAT": round(output_vat, 2),
        "inputVAT": round(input_vat, 2),
        "netVATPayable": round(net_vat, 2),
        "taxableSales": round(taxable_sales, 2),
        "taxablePurchases": round(taxable_purchases, 2),
        "salesCount": sales_count,
        "purchaseCount": purchase_count,
        "vatRate": round(net_vat / max(1, taxable_sales) * 100, 2) if taxable_sales else 0,
        "complianceStatus": "Compliant" if net_vat >= 0 else "Refund Due",
    }

# ── VAT FILING REPORT ───────────────────────────────────────────────
def vat_filing_report(ws, period, from_date, to_date):
    """Generate VAT filing-ready report for Nepal-style VAT."""
    summary = vat_summary(ws, from_date, to_date)
    sales_data = list(collection("journal_entries").find({"workspaceId": ws, "voucherType": "sales",
                                                          "date": {"$gte": from_date, "$lte": to_date}}))
    purchase_data = list(collection("journal_entries").find({"workspaceId": ws, "voucherType": "purchase",
                                                             "date": {"$gte": from_date, "$lte": to_date}}))
    sales_list = [{"date": s.get("date", ""), "memo": s.get("memo", ""),
                   "amount": s.get("totalDebit", 0), "vat": sum(float(l.get("credit", 0))
                   for l in s.get("lines", []) if "vat" in l.get("accountName", "").lower())}
                  for s in sales_data]
    purchase_list = [{"date": p.get("date", ""), "memo": p.get("memo", ""),
                      "amount": p.get("totalCredit", 0), "vat": sum(float(l.get("debit", 0))
                      for l in p.get("lines", []) if "vat" in l.get("accountName", "").lower())}
                     for p in purchase_data]
    return {
        "period": period,
        "fromDate": from_date, "toDate": to_date,
        "summary": summary,
        "sales": sales_list,
        "purchases": purchase_list,
        "totalSales": round(sum(s["amount"] for s in sales_list), 2),
        "totalPurchases": round(sum(p["amount"] for p in purchase_list), 2),
        "filingReady": True,
    }

# ── TDS MANAGEMENT ──────────────────────────────────────────────────
def create_tds_entry(ws, payload):
    """Record TDS (Tax Deducted at Source) entry."""
    doc = {
        "workspaceId": ws, "tdsId": _make_id("TDS"),
        "partyName": payload.get("partyName", ""),
        "partyPan": payload.get("partyPan", ""),
        "section": payload.get("section", "194A"),  # TDS section
        "nature": payload.get("nature", "Interest"),
        "invoiceAmount": float(payload.get("invoiceAmount", 0)),
        "tdsRate": float(payload.get("tdsRate", 10)),
        "tdsAmount": round(float(payload.get("invoiceAmount", 0)) * float(payload.get("tdsRate", 10)) / 100, 2),
        "netAmount": float(payload.get("invoiceAmount", 0)) - round(float(payload.get("invoiceAmount", 0)) * float(payload.get("tdsRate", 10)) / 100, 2),
        "date": payload.get("date", _now()[:10]),
        "dueDate": payload.get("dueDate", ""),
        "filedDate": payload.get("filedDate", ""),
        "status": payload.get("status", "Pending"),  # Pending, Filed, Paid
        "remarks": payload.get("remarks", ""),
        "createdAt": _now(), "updatedAt": _now(),
    }
    collection("tds_records").insert_one(doc)
    return strip_mongo_id(doc)

def list_tds_entries(ws, status=None, page=1, page_size=50):
    q = {"workspaceId": ws}
    if status:
        q["status"] = status
    total = collection("tds_records").count_documents(q)
    offset = (page - 1) * page_size
    rows = list(collection("tds_records").find(q).sort("date", -1).skip(offset).limit(page_size))
    return {
        "tdsEntries": [strip_mongo_id(t) for t in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }

def update_tds_entry(ws, tds_id, payload):
    t = collection("tds_records")
    existing = t.find_one({"workspaceId": ws, "tdsId": tds_id})
    if not existing:
        raise AppError(404, "TDS entry not found.")
    updates = {}
    for key in ("partyName", "partyPan", "section", "nature", "filedDate", "status", "remarks"):
        if key in payload:
            updates[key] = payload[key]
    if "invoiceAmount" in payload:
        updates["invoiceAmount"] = float(payload["invoiceAmount"])
    if "tdsRate" in payload:
        updates["tdsRate"] = float(payload["tdsRate"])
    if "invoiceAmount" in updates or "tdsRate" in updates:
        ia = updates.get("invoiceAmount", float(existing.get("invoiceAmount", 0)))
        tr = updates.get("tdsRate", float(existing.get("tdsRate", 10)))
        updates["tdsAmount"] = round(ia * tr / 100, 2)
        updates["netAmount"] = round(ia - updates["tdsAmount"], 2)
    updates["updatedAt"] = _now()
    t.update_one({"tdsId": tds_id}, {"$set": updates})
    return strip_mongo_id(t.find_one({"tdsId": tds_id}))

def delete_tds_entry(ws, tds_id):
    collection("tds_records").delete_one({"workspaceId": ws, "tdsId": tds_id})
    return {"ok": True}

def tds_summary(ws, from_date=None, to_date=None):
    """Get TDS summary for a period."""
    q = {"workspaceId": ws}
    if from_date or to_date:
        dq = {}
        if from_date: dq["$gte"] = from_date
        if to_date: dq["$lte"] = to_date
        q["date"] = dq
    entries = list(collection("tds_records").find(q))
    total_deducted = sum(float(e.get("tdsAmount", 0)) for e in entries)
    total_filed = sum(float(e.get("tdsAmount", 0)) for e in entries if e.get("status") == "Filed")
    pending = sum(float(e.get("tdsAmount", 0)) for e in entries if e.get("status") in ("Pending",))
    return {
        "fromDate": from_date, "toDate": to_date or _now()[:10],
        "totalEntries": len(entries),
        "totalTDSDeducted": round(total_deducted, 2),
        "totalTDSFiled": round(total_filed, 2),
        "pendingTDS": round(pending, 2),
        "filingRate": round((total_filed / max(1.0, total_deducted)) * 100, 2) if total_deducted else 0.0,
    }

def tax_liability(ws):
    v_summary = vat_summary(ws)
    t_summary = tds_summary(ws)
    vat_payable = float(v_summary.get("netVATPayable", 0.0))
    tds_payable = float(t_summary.get("pendingTDS", 0.0))
    total_payable = round(vat_payable + tds_payable, 2)
    return {
        "asAt": _now()[:10],
        "vatPayable": vat_payable,
        "tdsPayable": tds_payable,
        "totalTaxLiability": total_payable,
        "vatCompliance": "Compliant" if vat_payable <= 10000 else "Action Required",
        "tdsCompliance": "Compliant" if tds_payable <= 5000 else "Action Required",
        "totalPayable": total_payable,
        "complianceStatus": "Compliant" if total_payable <= 15000 else "Action Required",
    }