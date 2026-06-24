"""
E-Invoice & Forex Service — Compliance JSON payload generation,
unrealized forex gain/loss calculation
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id

def _now():
    return datetime.now(timezone.utc).isoformat()

def _eid(prefix="EINV"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

def _put(ws, kind, record_id, payload):
    now = _now()
    payload.setdefault("createdAt", now)
    payload["updatedAt"] = now
    collection("records").update_one(
        {"workspaceId": ws, "kind": kind, "id": record_id},
        {"$set": {"workspaceId": ws, "kind": kind, "id": record_id, "payload": payload, "updatedAt": now},
         "$setOnInsert": {"createdAt": now}},
        upsert=True,
    )
    return payload

def _get(ws, kind, record_id):
    doc = collection("records").find_one({"workspaceId": ws, "kind": kind, "id": record_id, "deletedAt": None})
    return dict(doc.get("payload", {})) if doc else None

def _paginated(ws, kind, data_key=None, page=1, page_size=50, extra_filter=None):
    page = max(1, int(page or 1))
    page_size = min(200, max(1, int(page_size or 50)))
    query = {"workspaceId": ws, "kind": kind, "deletedAt": None}
    if extra_filter:
        query.update(extra_filter)
    total = collection("records").count_documents(query)
    offset = (page - 1) * page_size
    rows = list(collection("records").find(query).sort("createdAt", -1).skip(offset).limit(page_size))
    result = {
        "pagination": {
            "page": page, "pageSize": page_size, "total": total,
            "totalPages": (total + page_size - 1) // page_size if total else 0,
            "hasNext": offset + page_size < total, "hasPrevious": page > 1,
        },
    }
    if data_key:
        result[data_key] = [dict(r.get("payload", {})) for r in rows]
    else:
        result["data"] = [dict(r.get("payload", {})) for r in rows]
    return result

# ─── E-Invoice Payload Generators ──────────────────────────────────

def generate_nepal_ird_einvoice(ws, sale_id):
    """
    Generate Nepal IRD-compliant e-invoice JSON payload.
    Complies with IRD Sukra/Software invoice format.
    """
    sale = _get(ws, "sales", sale_id)
    if not sale:
        raise AppError(404, "Sale not found.")
    settings = collection("records").find_one({
        "workspaceId": ws, "kind": "settings",
    })
    settings_payload = settings.get("payload", {}) if settings else {}
    lines = []
    for item in sale.get("items", []):
        lines.append({
            "itmSno": len(lines) + 1,
            "itmDsc": item.get("productName", ""),
            "itmQty": float(item.get("quantity", 1)),
            "itmRt": float(item.get("unitPrice", 0)),
            "itmAmt": float(item.get("lineTotal", 0)),
            "itmTaxRt": float(item.get("tax", sale.get("taxRate", 13))),
        })
    payload = {
        "invoiceNumber": sale.get("invoiceNo", ""),
        "invoiceDate": sale.get("date", _now()[:10]),
        "sellerPan": settings_payload.get("panVatNumber", ""),
        "sellerName": settings_payload.get("businessName", ""),
        "buyerPan": sale.get("buyerPan", ""),
        "buyerName": sale.get("customer", ""),
        "totalAmount": float(sale.get("amount", 0)),
        "taxableAmount": float(sale.get("subtotal", 0)),
        "taxAmount": float(sale.get("taxTotal", 0)),
        "discountAmount": float(sale.get("discountTotal", 0)),
        "paymentMethod": sale.get("payment", "Cash"),
        "items": lines,
        "currency": sale.get("currency", "NPR"),
        "signature": "",
    }
    return {"einvoice": payload, "format": "NEPAL_IRD"}

def generate_india_gst_einvoice(ws, sale_id):
    """Generate Indian GST e-invoice JSON (schema v1.03)."""
    sale = _get(ws, "sales", sale_id)
    if not sale:
        raise AppError(404, "Sale not found.")
    settings = collection("records").find_one({
        "workspaceId": ws, "kind": "settings",
    })
    sp = settings.get("payload", {}) if settings else {}
    items = []
    for item in sale.get("items", []):
        line_total = float(item.get("lineTotal", 0))
        tax = float(item.get("tax", 0))
        sgst = tax / 2
        cgst = tax / 2
        items.append({
            "SlNo": len(items) + 1,
            "PrdDesc": item.get("productName", ""),
            "IsServc": "N",
            "Qty": float(item.get("quantity", 1)),
            "UnitPrice": float(item.get("unitPrice", 0)),
            "TotAmt": line_total,
            "AssAmt": line_total - tax,
            "GstRt": float(item.get("taxRate", 18)),
            "SgstAmt": sgst,
            "CgstAmt": cgst,
            "TotItemVal": line_total,
        })
    payload = {
        "Version": "1.03",
        "TranDtls": {"TaxSch": "GST", "SupTyp": "B2B", "RegRev": "N", "EcomGstin": ""},
        "DocDtls": {
            "Typ": "INV",
            "No": sale.get("invoiceNo", ""),
            "Dt": sale.get("date", _now()[:10]),
        },
        "SellerDtls": {
            "Gstin": sp.get("panVatNumber", ""),
            "LglNm": sp.get("businessName", ""),
            "Addr1": sp.get("businessName", ""),
            "Loc": "", "Pin": 0, "Stcd": "",
        },
        "BuyerDtls": {
            "Gstin": sale.get("buyerPan", ""),
            "LglNm": sale.get("customer", ""),
            "Addr1": "", "Loc": "", "Pin": 0, "Stcd": "",
        },
        "ItemList": items,
        "ValDtls": {
            "TotInvVal": float(sale.get("amount", 0)),
            "AssVal": float(sale.get("subtotal", 0)),
            "CgstVal": sum(i["CgstAmt"] for i in items),
            "SgstVal": sum(i["SgstAmt"] for i in items),
            "IgstVal": 0,
            "Discount": float(sale.get("discountTotal", 0)),
        },
        "PayDtls": {"Nm": sale.get("customer", ""), "AccDet": "", "Mode": sale.get("payment", "Cash")},
    }
    return {"einvoice": payload, "format": "INDIA_GST"}

def generate_uae_vat_einvoice(ws, sale_id):
    """Generate UAE VAT-compliant e-invoice JSON."""
    sale = _get(ws, "sales", sale_id)
    if not sale:
        raise AppError(404, "Sale not found.")
    payload = {
        "invoiceNumber": sale.get("invoiceNo", ""),
        "issueDate": sale.get("date", _now()[:10]),
        "supplier": {"name": "", "vatNumber": ""},
        "customer": {"name": sale.get("customer", ""), "vatNumber": sale.get("buyerPan", "")},
        "totalExcludingVAT": float(sale.get("subtotal", 0)),
        "totalVATAmount": float(sale.get("taxTotal", 0)),
        "totalIncludingVAT": float(sale.get("amount", 0)),
        "items": [{
            "description": item.get("productName", ""),
            "quantity": float(item.get("quantity", 1)),
            "unitPrice": float(item.get("unitPrice", 0)),
            "vatRate": float(item.get("tax", 0)) / float(item.get("lineTotal", 1)) * 100 if float(item.get("lineTotal", 0)) > 0 else 0,
        } for item in sale.get("items", [])],
        "currency": sale.get("currency", "AED"),
    }
    return {"einvoice": payload, "format": "UAE_VAT"}

# ─── E-Invoice Queue & Dispatch ────────────────────────────────────────

def queue_einvoice(ws, reference_type, reference_id, jurisdiction):
    """Queue an e-invoice for dispatch to compliance gateway."""
    if jurisdiction == "nepal":
        result = generate_nepal_ird_einvoice(ws, reference_id)
    elif jurisdiction == "india":
        result = generate_india_gst_einvoice(ws, reference_id)
    elif jurisdiction == "uae":
        result = generate_uae_vat_einvoice(ws, reference_id)
    else:
        raise AppError(400, f"Unsupported jurisdiction: {jurisdiction}")
    log = {
        "id": _eid("EIL"),
        "referenceId": reference_id,
        "referenceType": reference_type,
        "jurisdiction": jurisdiction,
        "payload": result["einvoice"],
        "format": result["format"],
        "status": "Queued",
        "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "e_invoice_logs", log["id"], log)
    return {"eInvoiceLog": log}

def list_einvoice_logs(ws, status=None, page=1, page_size=50):
    filt = {}
    if status:
        filt["payload.status"] = status
    return _paginated(ws, "e_invoice_logs", "eInvoiceLogs", page=page, page_size=page_size, extra_filter=filt)

def mark_einvoice_dispatched(ws, log_id, gateway_response=""):
    existing = _get(ws, "e_invoice_logs", log_id)
    if not existing:
        raise AppError(404, "E-invoice log not found.")
    existing["status"] = "Dispatched"
    existing["gatewayResponse"] = gateway_response
    existing["submittedAt"] = _now()
    existing["updatedAt"] = _now()
    _put(ws, "e_invoice_logs", log_id, existing)
    return {"eInvoiceLog": existing}

def mark_einvoice_failed(ws, log_id, error_message=""):
    existing = _get(ws, "e_invoice_logs", log_id)
    if not existing:
        raise AppError(404, "E-invoice log not found.")
    existing["status"] = "Failed"
    existing["errorMessage"] = error_message
    existing["updatedAt"] = _now()
    _put(ws, "e_invoice_logs", log_id, existing)
    return {"eInvoiceLog": existing}

# ─── Unrealized Forex Gain/Loss ────────────────────────────────────

def _get_fx_rate(from_currency, to_currency="NPR"):
    """Get latest exchange rate from fx_rates collection."""
    rate_doc = collection("fx_rates").find_one(
        {"from": from_currency, "to": to_currency},
        sort=[("date", -1)],
    )
    if rate_doc:
        return float(rate_doc.get("rate", 1))
    return 1.0

def calculate_unrealized_forex(ws):
    """
    Scan open credit transactions in non-base currency and calculate
    unrealized FX gain/loss based on current rates.
    """
    settings = collection("records").find_one({"workspaceId": ws, "kind": "settings"})
    sp = settings.get("payload", {}) if settings else {}
    base_currency = sp.get("currency", "NPR")
    entries = list(collection("records").find({
        "workspaceId": ws, "kind": "party_ledger",
        "payload.currency": {"$exists": True, "$ne": base_currency},
        "deletedAt": None,
    }))
    valuations = []
    total_gain_loss = 0.0
    for entry in entries:
        ep = entry.get("payload", {})
        original_currency = ep.get("currency", base_currency)
        original_amount = float(ep.get("amount", 0))
        fx_rate = _get_fx_rate(original_currency, base_currency)
        base_amount = round(original_amount * fx_rate, 2)
        original_base = float(ep.get("baseAmount", original_amount))
        gain_loss = round(base_amount - original_base, 2)
        total_gain_loss += gain_loss
        valuation = {
            "id": _eid("FV"),
            "referenceId": ep.get("id", ""),
            "referenceType": "party_ledger",
            "originalCurrency": original_currency,
            "originalAmount": original_amount,
            "fxRate": fx_rate,
            "baseCurrencyAmount": base_amount,
            "gainLoss": gain_loss,
            "valuationDate": _now()[:10],
            "createdAt": _now(),
        }
        _put(ws, "forex_valuations", valuation["id"], valuation)
        valuations.append(valuation)
    return {
        "baseCurrency": base_currency,
        "entriesAnalyzed": len(valuations),
        "totalUnrealizedGainLoss": round(total_gain_loss, 2),
        "isGain": total_gain_loss >= 0,
        "valuations": valuations[:20],
    }

def list_forex_valuations(ws, page=1, page_size=50):
    return _paginated(ws, "forex_valuations", "forexValuations", page=page, page_size=page_size)

def get_forex_summary(ws):
    """Aggregated forex gain/loss by currency."""
    valuations = list(collection("records").find({
        "workspaceId": ws, "kind": "forex_valuations", "deletedAt": None,
    }))
    by_currency = {}
    total = 0.0
    for v in valuations:
        vp = v.get("payload", {})
        cur = vp.get("originalCurrency", "???")
        gl = float(vp.get("gainLoss", 0))
        by_currency.setdefault(cur, {"currency": cur, "count": 0, "totalGainLoss": 0.0})
        by_currency[cur]["count"] += 1
        by_currency[cur]["totalGainLoss"] = round(by_currency[cur]["totalGainLoss"] + gl, 2)
        total += gl
    return {
        "byCurrency": list(by_currency.values()),
        "totalUnrealizedGainLoss": round(total, 2),
        "isGain": total >= 0,
        "valuationsCount": len(valuations),
    }
