"""
Accounting Modules — Purchase Flow, FX Revaluation, ECL/Bad Debt,
Fixed Assets, Payroll, Manufacturing Accounting, Adjusting Entries.

All modules auto-generate balanced double-entry journal entries
that flow through the existing accounting engine.
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _recalc, create_journal_entry

# ── Helpers ────────────────────────────────────────────────────────────────

def _make_id(prefix="MOD"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

def _get_account(ws, account_id):
    a = collection("accounts").find_one({"workspaceId": ws, "accountId": account_id})
    if not a: raise AppError(400, f"Account not found: {account_id}")
    if not a.get("active"): raise AppError(400, f"Inactive account: {account_id}")
    return a

def _post_journal(ws, user_id, user_name, date, memo, source, source_id, lines):
    """Post a balanced journal entry through the accounting engine."""
    return create_journal_entry(ws, user_id, user_name, {
        "date": date,
        "memo": memo,
        "source": source,
        "sourceId": source_id,
        "lines": lines,
    })

# ═══════════════════════════════════════════════════════════════════════════
# SECTION A: PURCHASE FLOW AUTOMATION  (PO → GRN → Invoice → Journal)
# ═══════════════════════════════════════════════════════════════════════════

def create_purchase_order(ws, user_id, user_name, payload):
    """Create a Purchase Order."""
    po = {
        "workspaceId": ws,
        "id": payload.get("id", _make_id("PO")),
        "poNumber": payload.get("poNumber", ""),
        "supplierId": payload.get("supplierId", ""),
        "supplierName": payload.get("supplierName", ""),
        "orderDate": payload.get("date", _now()[:10]),
        "expectedDate": payload.get("expectedDate", ""),
        "items": payload.get("items", []),
        "subtotal": float(payload.get("subtotal", 0)),
        "taxAmount": float(payload.get("taxAmount", 0)),
        "total": float(payload.get("total", 0)),
        "status": "Draft",
        "notes": payload.get("notes", ""),
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("purchase_orders").insert_one(po)
    return strip_mongo_id(po)

def list_purchase_orders(ws, status=None, page=1, page_size=50):
    q = {"workspaceId": ws}
    if status: q["status"] = status
    c = collection("purchase_orders")
    total = c.count_documents(q)
    items = list(c.find(q).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"purchaseOrders": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

def get_purchase_order(ws, po_id):
    po = collection("purchase_orders").find_one({"workspaceId": ws, "id": po_id})
    if not po: raise AppError(404, "Purchase order not found")
    return strip_mongo_id(po)

def update_purchase_order(ws, po_id, payload):
    po = collection("purchase_orders")
    existing = po.find_one({"workspaceId": ws, "id": po_id})
    if not existing: raise AppError(404, "Purchase order not found")
    existing.update({k: v for k, v in payload.items() if k in ("status", "expectedDate", "notes", "items", "subtotal", "taxAmount", "total")})
    existing["updatedAt"] = _now()
    po.update_one({"id": po_id}, {"$set": existing})
    return strip_mongo_id(existing)

def create_grn(ws, user_id, user_name, payload):
    """Goods Received Note — posts Dr Inventory / Cr Accounts Payable (or GRN Clearing)."""
    grn = {
        "workspaceId": ws,
        "id": payload.get("id", _make_id("GRN")),
        "grnNumber": payload.get("grnNumber", ""),
        "poId": payload.get("poId", ""),
        "poNumber": payload.get("poNumber", ""),
        "supplierId": payload.get("supplierId", ""),
        "supplierName": payload.get("supplierName", ""),
        "receivedDate": payload.get("date", _now()[:10]),
        "items": payload.get("items", []),
        "notes": payload.get("notes", ""),
        "status": "Received",
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }

    total_amount = sum(float(i.get("quantity", 0)) * float(i.get("unitPrice", 0)) for i in grn["items"])
    tax_amount = float(payload.get("taxAmount", 0))
    net_amount = total_amount + tax_amount

    collection("grns").insert_one(grn)

    lines = []
    inv_acct = _get_account(ws, "acct-inventory")
    lines.append({"accountId": inv_acct["accountId"], "debit": round(total_amount, 2), "credit": 0})

    ap_acct = _get_account(ws, "2000")
    lines.append({"accountId": ap_acct["accountId"], "debit": 0, "credit": round(net_amount, 2)})

    if tax_amount > 0:
        vat_input = _get_account(ws, "acct-vat-input")
        lines.append({"accountId": vat_input["accountId"], "debit": round(tax_amount, 2), "credit": 0})
        lines[1]["credit"] = round(net_amount - tax_amount, 2)
        lines.append({"accountId": ap_acct["accountId"], "debit": 0, "credit": round(tax_amount, 2)})

    journal = _post_journal(ws, user_id, user_name, grn["receivedDate"],
                           f"GRN {grn['grnNumber']} - {grn['supplierName']}",
                           "GRN", grn["id"], lines)

    return {"grn": strip_mongo_id(grn), "journalEntry": journal}

def list_grns(ws, page=1, page_size=50):
    c = collection("grns")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"grns": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

def get_grn(ws, grn_id):
    grn = collection("grns").find_one({"workspaceId": ws, "id": grn_id})
    if not grn: raise AppError(404, "GRN not found")
    return strip_mongo_id(grn)

def create_supplier_invoice(ws, user_id, user_name, payload):
    """Supplier Invoice from GRN — posts Dr Accounts Payable / Cr AP Control."""
    inv = {
        "workspaceId": ws,
        "id": payload.get("id", _make_id("SI")),
        "invoiceNumber": payload.get("invoiceNumber", ""),
        "grnId": payload.get("grnId", ""),
        "poId": payload.get("poId", ""),
        "supplierId": payload.get("supplierId", ""),
        "supplierName": payload.get("supplierName", ""),
        "invoiceDate": payload.get("date", _now()[:10]),
        "dueDate": payload.get("dueDate", ""),
        "items": payload.get("items", []),
        "subtotal": float(payload.get("subtotal", 0)),
        "taxAmount": float(payload.get("taxAmount", 0)),
        "total": float(payload.get("total", 0)),
        "status": "Approved",
        "notes": payload.get("notes", ""),
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("supplier_invoices").insert_one(inv)
    return strip_mongo_id(inv)

def list_supplier_invoices(ws, page=1, page_size=50):
    c = collection("supplier_invoices")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"supplierInvoices": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

def get_supplier_invoice(ws, inv_id):
    inv = collection("supplier_invoices").find_one({"workspaceId": ws, "id": inv_id})
    if not inv: raise AppError(404, "Supplier invoice not found")
    return strip_mongo_id(inv)

def create_gdn(ws, user_id, user_name, payload):
    """Goods Dispatch Note — posts Dr COGS / Cr Inventory upon dispatch."""
    gdn = {
        "workspaceId": ws,
        "id": payload.get("id", _make_id("GDN")),
        "gdnNumber": payload.get("gdnNumber", ""),
        "soId": payload.get("soId", ""),
        "customerId": payload.get("customerId", ""),
        "customerName": payload.get("customerName", ""),
        "dispatchDate": payload.get("date", _now()[:10]),
        "items": payload.get("items", []),
        "notes": payload.get("notes", ""),
        "status": "Dispatched",
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    total_cogs = sum(float(i.get("quantity", 0)) * float(i.get("costPrice", 0)) for i in gdn["items"])
    collection("gdns_dispatch").insert_one(gdn)

    lines = []
    cogs_acct = _get_account(ws, "acct-cogs")
    lines.append({"accountId": cogs_acct["accountId"], "debit": round(total_cogs, 2), "credit": 0})
    inv_acct = _get_account(ws, "acct-inventory")
    lines.append({"accountId": inv_acct["accountId"], "debit": 0, "credit": round(total_cogs, 2)})

    journal = _post_journal(ws, user_id, user_name, gdn["dispatchDate"],
                           f"GDN {gdn['gdnNumber']} - {gdn['customerName']}",
                           "GDN", gdn["id"], lines)
    return {"gdn": strip_mongo_id(gdn), "journalEntry": journal}

# ═══════════════════════════════════════════════════════════════════════════
# SECTION B: MULTI-CURRENCY / FX REVALUATION
# ═══════════════════════════════════════════════════════════════════════════

def upsert_fx_rate(ws, payload):
    """Create or update a currency exchange rate."""
    currency = payload.get("currency", "").upper().strip()
    if not currency or len(currency) != 3:
        raise AppError(400, "Currency code required (3-letter ISO)")
    rate = float(payload.get("rate", 0))
    if rate <= 0: raise AppError(400, "Rate must be > 0")
    effective_date = payload.get("effectiveDate", _now()[:10])

    existing = collection("fx_rates").find_one({"workspaceId": ws, "currency": currency, "effectiveDate": effective_date})
    if existing:
        collection("fx_rates").update_one({"_id": existing["_id"]}, {"$set": {"rate": rate, "updatedAt": _now()}})
    else:
        collection("fx_rates").insert_one({
            "workspaceId": ws, "currency": currency, "rate": rate,
            "effectiveDate": effective_date, "createdAt": _now(), "updatedAt": _now(),
        })
    return {"currency": currency, "rate": rate, "effectiveDate": effective_date}

def list_fx_rates(ws, currency=None):
    q = {"workspaceId": ws}
    if currency: q["currency"] = currency.upper()
    return [strip_mongo_id(r) for r in collection("fx_rates").find(q).sort("effectiveDate", -1)]

def get_fx_rate(ws, currency, as_of_date=None):
    q = {"workspaceId": ws, "currency": currency.upper()}
    if as_of_date: q["effectiveDate"] = {"$lte": as_of_date}
    rate = collection("fx_rates").find_one(q, sort=[("effectiveDate", -1)])
    if not rate: raise AppError(404, f"No FX rate found for {currency}")
    return strip_mongo_id(rate)

def run_fx_revaluation(ws, user_id, user_name, payload):
    """Revalue foreign-currency-denominated accounts and post gain/loss."""
    as_of_date = payload.get("date", _now()[:10])
    target_currency = payload.get("targetCurrency", "USD").upper()
    fx_rate = float(payload.get("rate", 0))
    if fx_rate <= 0:
        rate_doc = get_fx_rate(ws, target_currency, as_of_date)
        fx_rate = rate_doc["rate"]

    foreign_accounts = list(collection("accounts").find({
        "workspaceId": ws, "active": True,
        "currency": {"$exists": True, "$ne": ""}
    }))

    if not foreign_accounts:
        journal_collection = collection("journal_entries")
        pipeline = [
            {"$match": {"workspaceId": ws, "lines.currency": {"$exists": True}}},
            {"$unwind": "$lines"},
            {"$match": {"lines.currency": {"$exists": True}}},
            {"$group": {"_id": "$lines.accountId", "accounts": {"$addToSet": "$lines.accountId"}}}
        ]
        account_ids = set()
        for r in journal_collection.aggregate(pipeline):
            account_ids.update(r.get("accounts", []))
        foreign_accounts = list(collection("accounts").find({
            "workspaceId": ws, "active": True, "accountId": {"$in": list(account_ids)}
        }))

    if not foreign_accounts:
        raise AppError(400, "No foreign currency accounts found to revalue")

    revaluation_id = _make_id("FXR")
    lines = []
    total_gain = 0.0
    total_loss = 0.0

    for acct in foreign_accounts:
        bal = float(acct.get("currentBalance", 0))
        acct_currency = acct.get("currency", target_currency)
        original_rate = float(acct.get("originalRate", 1))
        if original_rate <= 0: original_rate = 1

        base_bal = bal / original_rate
        revalued_bal = base_bal * fx_rate
        diff = round(revalued_bal - bal, 2)
        if abs(diff) < 0.50:
            continue

        if diff > 0:
            total_gain += diff
            lines.append({"accountId": acct["accountId"], "debit": diff, "credit": 0})
        else:
            total_loss += abs(diff)
            lines.append({"accountId": acct["accountId"], "debit": 0, "credit": abs(diff)})

    if not lines:
        return {"revaluationId": revaluation_id, "message": "No material revaluation differences", "entriesPosted": 0}

    if total_gain > 0:
        fx_gain_acct = _get_account(ws, "acct-fx-gain")
        lines.append({"accountId": fx_gain_acct["accountId"], "debit": 0, "credit": round(total_gain, 2)})
    if total_loss > 0:
        fx_loss_acct = _get_account(ws, "acct-fx-loss")
        lines.append({"accountId": fx_loss_acct["accountId"], "debit": round(total_loss, 2), "credit": 0})

    record = {
        "workspaceId": ws,
        "id": revaluation_id,
        "date": as_of_date,
        "targetCurrency": target_currency,
        "rate": fx_rate,
        "gainAmount": round(total_gain, 2),
        "lossAmount": round(total_loss, 2),
        "createdBy": user_name,
        "createdAt": _now(),
    }
    collection("fx_revaluations").insert_one(record)

    journal = _post_journal(ws, user_id, user_name, as_of_date,
                           f"FX Revaluation - {target_currency} @ {fx_rate}",
                           "FX Revaluation", revaluation_id, lines)
    return {"revaluationId": revaluation_id, "journalEntry": journal, "accountsRevalued": len(foreign_accounts)}

def list_fx_revaluations(ws, page=1, page_size=50):
    c = collection("fx_revaluations")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"revaluations": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

# ═══════════════════════════════════════════════════════════════════════════
# SECTION C: ECL / BAD DEBT AUTOMATION
# ═══════════════════════════════════════════════════════════════════════════

def calculate_ecl(ws, as_of_date=None):
    """Calculate Expected Credit Loss based on aging of receivables.
    Uses aging bucket rates: 0-30d: 1%, 31-60d: 5%, 61-90d: 15%, 90+: 50%"""
    as_of_date = as_of_date or _now()[:10]
    now_dt = datetime.strptime(as_of_date[:10], "%Y-%m-%d")

    ar_account = _get_account(ws, "1100")
    ar_bal = float(ar_account.get("currentBalance", 0))
    if ar_bal <= 0:
        return {"eclAmount": 0, "provisionRequired": 0, "currentProvision": 0, "message": "No receivables"}

    aging_buckets = [
        {"label": "0-30 Days", "rate": 0.01, "from": 0, "to": 30},
        {"label": "31-60 Days", "rate": 0.05, "from": 31, "to": 60},
        {"label": "61-90 Days", "rate": 0.15, "from": 61, "to": 90},
        {"label": "90+ Days", "rate": 0.50, "from": 91, "to": 9999},
    ]

    sales = list(collection("records").find({"workspaceId": ws, "kind": "sales", "deletedAt": None, "payload.status": {"$ne": "Refunded"}}))
    total_ecl = 0.0
    for sale in sales:
        inv_date_str = sale.get("payload", {}).get("date", sale.get("createdAt", "") or _now())
        try:
            inv_date = datetime.strptime(inv_date_str[:10], "%Y-%m-%d")
            days = (now_dt - inv_date).days
        except Exception:
            days = 0
        amt = float(sale.get("payload", {}).get("amount", 0))
        if amt <= 0: continue
        for bucket in aging_buckets:
            if bucket["from"] <= days <= bucket["to"]:
                total_ecl += amt * bucket["rate"]
                break

    total_ecl = round(total_ecl, 2)
    allowance_acct = _get_account(ws, "acct-allowance-doubtful")
    current_provision = float(allowance_acct.get("currentBalance", 0))
    additional_required = round(max(0, total_ecl - current_provision), 2)

    return {
        "eclAmount": total_ecl,
        "provisionRequired": total_ecl,
        "currentProvision": current_provision,
        "additionalRequired": additional_required,
        "asOfDate": as_of_date,
        "overProvisioned": round(max(0, current_provision - total_ecl), 2) if current_provision > total_ecl else 0,
    }

def post_ecl_provision(ws, user_id, user_name, payload):
    """Post ECL provision as adjusting entry:
    Dr ECL Expense / Cr Allowance for Doubtful Accounts"""
    as_of_date = payload.get("date", _now()[:10])
    amount = float(payload.get("amount", 0))
    if amount <= 0:
        calc = calculate_ecl(ws, as_of_date)
        amount = calc["additionalRequired"]
        if amount <= 0:
            return {"message": "No additional provision required", "ecl": calc}

    provision_id = _make_id("ECL")
    ecl_acct = _get_account(ws, "acct-ecl-expense")
    allow_acct = _get_account(ws, "acct-allowance-doubtful")

    lines = [
        {"accountId": ecl_acct["accountId"], "debit": round(amount, 2), "credit": 0},
        {"accountId": allow_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
    ]

    record = {
        "workspaceId": ws,
        "id": provision_id,
        "date": as_of_date,
        "amount": round(amount, 2),
        "createdBy": user_name,
        "createdAt": _now(),
    }
    collection("ecl_provisions").insert_one(record)

    journal = _post_journal(ws, user_id, user_name, as_of_date,
                           f"ECL Provision - {amount}",
                           "ECL Provision", provision_id, lines)
    return {"provisionId": provision_id, "journalEntry": journal}

def write_off_bad_debt(ws, user_id, user_name, payload):
    """Write off a specific receivable against the allowance:
    Dr Allowance for Doubtful Accounts / Cr Accounts Receivable"""
    amount = float(payload.get("amount", 0))
    if amount <= 0: raise AppError(400, "Amount must be > 0")
    date = payload.get("date", _now()[:10])
    customer_name = payload.get("customerName", "")
    invoice_ref = payload.get("invoiceRef", "")

    writeoff_id = _make_id("WOFF")
    allow_acct = _get_account(ws, "acct-allowance-doubtful")
    ar_acct = _get_account(ws, "1100")

    lines = [
        {"accountId": allow_acct["accountId"], "debit": round(amount, 2), "credit": 0},
        {"accountId": ar_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
    ]

    record = {
        "workspaceId": ws,
        "id": writeoff_id,
        "date": date,
        "amount": round(amount, 2),
        "customerName": customer_name,
        "invoiceRef": invoice_ref,
        "createdBy": user_name,
        "createdAt": _now(),
    }
    collection("bad_debt_writeoffs").insert_one(record)

    journal = _post_journal(ws, user_id, user_name, date,
                           f"Bad Debt Write-off - {customer_name} {invoice_ref}",
                           "Bad Debt Write-off", writeoff_id, lines)
    return {"writeoffId": writeoff_id, "journalEntry": journal}

def list_ecl_provisions(ws, page=1, page_size=50):
    c = collection("ecl_provisions")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"provisions": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

def list_bad_debt_writeoffs(ws, page=1, page_size=50):
    c = collection("bad_debt_writeoffs")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"writeoffs": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

# ═══════════════════════════════════════════════════════════════════════════
# SECTION D: FIXED ASSET MODULE
# ═══════════════════════════════════════════════════════════════════════════

FIXED_ASSET_CATEGORIES = {
    "land": {"name": "Land", "accountCode": "1410", "defaultLife": 0, "depreciationMethod": "none"},
    "buildings": {"name": "Buildings", "accountCode": "1420", "defaultLife": 40, "depreciationMethod": "straight_line"},
    "plant_machinery": {"name": "Plant and Machinery", "accountCode": "1430", "defaultLife": 15, "depreciationMethod": "straight_line"},
    "furniture": {"name": "Furniture and Fixtures", "accountCode": "1440", "defaultLife": 10, "depreciationMethod": "straight_line"},
    "computers": {"name": "Computer Equipment", "accountCode": "1450", "defaultLife": 5, "depreciationMethod": "straight_line"},
    "vehicles": {"name": "Vehicles", "accountCode": "1460", "defaultLife": 8, "depreciationMethod": "straight_line"},
    "other": {"name": "Other Fixed Assets", "accountCode": "1400", "defaultLife": 5, "depreciationMethod": "straight_line"},
}

def register_fixed_asset(ws, user_id, user_name, payload):
    """Register a fixed asset and post acquisition journal entry."""
    category = payload.get("category", "other")
    if category not in FIXED_ASSET_CATEGORIES:
        raise AppError(400, f"Invalid category. Valid: {', '.join(FIXED_ASSET_CATEGORIES.keys())}")
    cat = FIXED_ASSET_CATEGORIES[category]
    cost = float(payload.get("cost", 0))
    if cost <= 0: raise AppError(400, "Cost must be > 0")
    purchase_date = payload.get("purchaseDate", _now()[:10])
    useful_life = int(payload.get("usefulLife", cat["defaultLife"]))
    if useful_life <= 0 and cat["depreciationMethod"] != "none":
        raise AppError(400, "Useful life must be > 0 for depreciable assets")
    salvage_value = float(payload.get("salvageValue", 0))
    depreciation_method = payload.get("depreciationMethod", cat["depreciationMethod"])

    asset = {
        "workspaceId": ws,
        "id": _make_id("FA"),
        "name": payload.get("name", ""),
        "category": category,
        "categoryName": cat["name"],
        "accountCode": cat["accountCode"],
        "cost": cost,
        "accumulatedDepreciation": 0.0,
        "netBookValue": cost,
        "purchaseDate": purchase_date,
        "usefulLife": useful_life,
        "salvageValue": salvage_value,
        "depreciationMethod": depreciation_method,
        "status": "Active",
        "location": payload.get("location", ""),
        "serialNumber": payload.get("serialNumber", ""),
        "notes": payload.get("notes", ""),
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("fixed_assets").insert_one(asset)

    fa_acct_code = cat["accountCode"]
    fa_acct = _get_account(ws, fa_acct_code)
    payment_acct = _get_account(ws, payload.get("paymentAccountId", "1000"))

    lines = [
        {"accountId": fa_acct["accountId"], "debit": round(cost, 2), "credit": 0},
        {"accountId": payment_acct["accountId"], "debit": 0, "credit": round(cost, 2)},
    ]

    journal = _post_journal(ws, user_id, user_name, purchase_date,
                           f"Asset Acquisition - {asset['name']} ({cat['name']})",
                           "Fixed Asset", asset["id"], lines)
    return {"asset": asset, "journalEntry": journal}

def list_fixed_assets(ws, category=None, status=None, page=1, page_size=50):
    q = {"workspaceId": ws}
    if category: q["category"] = category
    if status: q["status"] = status
    c = collection("fixed_assets")
    total = c.count_documents(q)
    items = list(c.find(q).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"assets": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

def get_fixed_asset(ws, asset_id):
    a = collection("fixed_assets").find_one({"workspaceId": ws, "id": asset_id})
    if not a: raise AppError(404, "Fixed asset not found")
    return strip_mongo_id(a)

def update_fixed_asset(ws, asset_id, payload):
    a = collection("fixed_assets")
    existing = a.find_one({"workspaceId": ws, "id": asset_id})
    if not existing: raise AppError(404, "Fixed asset not found")
    allowed = {"name", "location", "serialNumber", "notes", "status", "salvageValue", "usefulLife"}
    for k, v in payload.items():
        if k in allowed:
            existing[k] = v
    existing["updatedAt"] = _now()
    cost = float(existing.get("cost", 0))
    accum_depr = float(existing.get("accumulatedDepreciation", 0))
    existing["netBookValue"] = round(cost - accum_depr, 2)
    a.update_one({"id": asset_id}, {"$set": existing})
    return strip_mongo_id(existing)

def dispose_fixed_asset(ws, user_id, user_name, payload):
    """Dispose of a fixed asset, post gain/loss on disposal."""
    asset_id = payload.get("assetId", "")
    disposal_date = payload.get("date", _now()[:10])
    sale_proceeds = float(payload.get("saleProceeds", 0))
    disposal_reason = payload.get("reason", "Sold")

    asset = collection("fixed_assets").find_one({"workspaceId": ws, "id": asset_id})
    if not asset: raise AppError(404, "Fixed asset not found")
    if asset.get("status") == "Disposed": raise AppError(400, "Asset already disposed")

    cost = float(asset["cost"])
    accum_depr = float(asset.get("accumulatedDepreciation", 0))
    nbv = cost - accum_depr
    gain_loss = round(sale_proceeds - nbv, 2)

    fa_acct_code = asset.get("accountCode", "1400")
    fa_acct = _get_account(ws, fa_acct_code)
    accum_acct = _get_account(ws, "acct-accum-depr")
    cash_acct = _get_account(ws, "1000")

    lines = []
    lines.append({"accountId": accum_acct["accountId"], "debit": round(accum_depr, 2), "credit": 0})
    lines.append({"accountId": fa_acct["accountId"], "debit": 0, "credit": round(cost, 2)})
    if sale_proceeds > 0:
        lines.append({"accountId": cash_acct["accountId"], "debit": round(sale_proceeds, 2), "credit": 0})
    if gain_loss > 0:
        gain_acct = _get_account(ws, "4400")
        lines.append({"accountId": gain_acct["accountId"], "debit": 0, "credit": round(gain_loss, 2)})
    elif gain_loss < 0:
        loss_acct = _get_account(ws, "acct-fa-disposal-loss")
        lines.append({"accountId": loss_acct["accountId"], "debit": round(abs(gain_loss), 2), "credit": 0})

    asset["status"] = "Disposed"
    asset["disposalDate"] = disposal_date
    asset["saleProceeds"] = sale_proceeds
    asset["disposalGainLoss"] = gain_loss
    asset["disposalReason"] = disposal_reason
    asset["netBookValue"] = 0
    asset["updatedAt"] = _now()
    collection("fixed_assets").update_one({"id": asset_id}, {"$set": asset})

    journal = _post_journal(ws, user_id, user_name, disposal_date,
                           f"Asset Disposal - {asset['name']} (gain/loss: {gain_loss})",
                           "Fixed Asset Disposal", asset_id, lines)
    return {"asset": strip_mongo_id(asset), "journalEntry": journal}

def calculate_depreciation(ws, as_of_date=None):
    """Calculate monthly depreciation for all active fixed assets."""
    as_of_date = as_of_date or _now()[:10]
    assets = list(collection("fixed_assets").find({"workspaceId": ws, "status": "Active"}))
    results = []
    for asset in assets:
        cost = float(asset["cost"])
        salvage = float(asset.get("salvageValue", 0))
        life = int(asset.get("usefulLife", 5))
        method = asset.get("depreciationMethod", "straight_line")
        if life <= 0 or method == "none":
            continue
        depr_base = cost - salvage
        if method == "straight_line":
            monthly = round(depr_base / (life * 12), 2)
        elif method == "declining_balance":
            rate = 2.0 / life
            nbv = cost - float(asset.get("accumulatedDepreciation", 0))
            monthly = round(nbv * rate / 12, 2)
        else:
            continue
        if monthly <= 0: continue
        results.append({"assetId": asset["id"], "assetName": asset["name"], "monthlyDepreciation": monthly})
    return {"asOfDate": as_of_date, "assets": results, "totalMonthlyDepreciation": round(sum(r["monthlyDepreciation"] for r in results), 2)}

def run_depreciation(ws, user_id, user_name, payload):
    """Post depreciation for all active assets as a journal entry."""
    period_date = payload.get("date", _now()[:10])
    calc = calculate_depreciation(ws, period_date)
    if not calc["assets"]:
        return {"message": "No depreciable assets found", "entriesPosted": 0}

    depr_run_id = _make_id("DEPR")
    total_depr = 0.0
    lines = []
    for a in calc["assets"]:
        amt = a["monthlyDepreciation"]
        total_depr += amt

    depr_exp_acct = _get_account(ws, "acct-depreciation")
    accum_acct = _get_account(ws, "acct-accum-depr")
    lines = [
        {"accountId": depr_exp_acct["accountId"], "debit": round(total_depr, 2), "credit": 0},
        {"accountId": accum_acct["accountId"], "debit": 0, "credit": round(total_depr, 2)},
    ]

    record = {
        "workspaceId": ws,
        "id": depr_run_id,
        "date": period_date,
        "totalDepreciation": round(total_depr, 2),
        "assetCount": len(calc["assets"]),
        "details": calc["assets"],
        "createdBy": user_name,
        "createdAt": _now(),
    }
    collection("depreciation_runs").insert_one(record)

    for a in calc["assets"]:
        collection("fixed_assets").update_one(
            {"workspaceId": ws, "id": a["assetId"]},
            {"$inc": {"accumulatedDepreciation": round(a["monthlyDepreciation"], 2)},
             "$set": {"updatedAt": _now()}}
        )

    journal = _post_journal(ws, user_id, user_name, period_date,
                           f"Depreciation for {period_date[:7]} ({len(calc['assets'])} assets)",
                           "Depreciation", depr_run_id, lines)
    return {"depreciationRunId": depr_run_id, "journalEntry": journal, "totalDepreciation": round(total_depr, 2), "assetsDepreciated": len(calc["assets"])}

def list_depreciation_runs(ws, page=1, page_size=50):
    c = collection("depreciation_runs")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"depreciationRuns": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

# ═══════════════════════════════════════════════════════════════════════════
# SECTION E: PAYROLL ACCOUNTING
# ═══════════════════════════════════════════════════════════════════════════

PAYROLL_ACCOUNTS = {
    "salary_expense": "acct-salary-wages",
    "payroll_tax_expense": "acct-payroll-tax",
    "employee_benefits": "acct-employee-benefits",
    "salary_payable": "2300",
}

def process_payroll(ws, user_id, user_name, payload):
    """Process payroll and post journal entries.
    Dr Salary Expense / Cr Salary Payable (and all statutory deductions)."""
    payroll_id = payload.get("id", _make_id("PAY"))
    period = payload.get("period", _now()[:7])
    payment_date = payload.get("paymentDate", _now()[:10])
    employees = payload.get("employees", [])
    if not employees: raise AppError(400, "At least one employee required")

    total_gross = 0.0
    total_deductions = 0.0
    total_employer_contributions = 0.0
    total_net = 0.0

    emp_records = []
    for emp in employees:
        gross = float(emp.get("grossSalary", 0))
        deductions = float(emp.get("deductions", 0))
        employer_contrib = float(emp.get("employerContributions", 0))
        net = gross - deductions
        total_gross += gross
        total_deductions += deductions
        total_employer_contributions += employer_contrib
        total_net += net
        emp_records.append({
            "employeeId": emp.get("employeeId", ""),
            "employeeName": emp.get("employeeName", ""),
            "grossSalary": gross,
            "deductions": deductions,
            "employerContributions": employer_contrib,
            "netPay": net,
        })

    payroll_run = {
        "workspaceId": ws,
        "id": payroll_id,
        "period": period,
        "paymentDate": payment_date,
        "employees": emp_records,
        "totalGross": round(total_gross, 2),
        "totalDeductions": round(total_deductions, 2),
        "totalEmployerContributions": round(total_employer_contributions, 2),
        "totalNetPay": round(total_net, 2),
        "status": "Processed",
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("payroll_runs").insert_one(payroll_run)

    salary_exp_acct = _get_account(ws, PAYROLL_ACCOUNTS["salary_expense"])
    payable_acct = _get_account(ws, PAYROLL_ACCOUNTS["salary_payable"])

    lines = [
        {"accountId": salary_exp_acct["accountId"], "debit": round(total_gross, 2), "credit": 0},
        {"accountId": payable_acct["accountId"], "debit": 0, "credit": round(total_net, 2)},
    ]

    if total_deductions > 0:
        ded_acct = _get_account(ws, "2200")
        lines.append({"accountId": ded_acct["accountId"], "debit": 0, "credit": round(total_deductions, 2)})

    if total_employer_contributions > 0:
        benefit_acct = _get_account(ws, PAYROLL_ACCOUNTS["employee_benefits"])
        lines.append({"accountId": benefit_acct["accountId"], "debit": round(total_employer_contributions, 2), "credit": 0})
        lines[1]["credit"] = round(lines[1]["credit"] + total_employer_contributions, 2)

    journal = _post_journal(ws, user_id, user_name, payment_date,
                           f"Payroll for {period} ({len(employees)} employees)",
                           "Payroll", payroll_id, lines)

    return {"payrollRun": payroll_run, "journalEntry": journal}

def list_payroll_runs(ws, page=1, page_size=50):
    c = collection("payroll_runs")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"payrollRuns": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

def get_payroll_run(ws, payroll_id):
    pr = collection("payroll_runs").find_one({"workspaceId": ws, "id": payroll_id})
    if not pr: raise AppError(404, "Payroll run not found")
    return strip_mongo_id(pr)

# ═══════════════════════════════════════════════════════════════════════════
# SECTION F: MANUFACTURING ACCOUNTING
# ═══════════════════════════════════════════════════════════════════════════

def post_manufacturing_entry(ws, user_id, user_name, payload):
    """Post manufacturing accounting entries for work order completion:
    Dr WIP / Cr Raw Materials + Labor + Overhead
    Dr Finished Goods / Cr WIP"""
    entry_type = payload.get("type", "material_issue")
    date = payload.get("date", _now()[:10])
    work_order_id = payload.get("workOrderId", "")
    amount = float(payload.get("amount", 0))
    if amount <= 0: raise AppError(400, "Amount must be > 0")

    wo_label = work_order_id or "Manufacturing"
    mfg_id = _make_id("MFG")

    wip_acct = _get_account(ws, "acct-wip")
    inv_acct = _get_account(ws, "acct-inventory")
    cogs_acct = _get_account(ws, "acct-cogs")
    mfg_overhead_acct = _get_account(ws, "acct-mfg-overhead")

    TYPE_TEMPLATES = {
        "material_issue": {
            "memo": f"Material issued to WIP - {wo_label}",
            "lines": [
                {"accountId": wip_acct["accountId"], "debit": round(amount, 2), "credit": 0},
                {"accountId": inv_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
            ],
        },
        "labor_applied": {
            "memo": f"Direct labor applied - {wo_label}",
            "lines": [
                {"accountId": wip_acct["accountId"], "debit": round(amount, 2), "credit": 0},
                {"accountId": "2300", "debit": 0, "credit": round(amount, 2)},
            ],
        },
        "overhead_applied": {
            "memo": f"Manufacturing overhead applied - {wo_label}",
            "lines": [
                {"accountId": wip_acct["accountId"], "debit": round(amount, 2), "credit": 0},
                {"accountId": mfg_overhead_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
            ],
        },
        "completion": {
            "memo": f"Work order completed - {wo_label}",
            "lines": [
                {"accountId": inv_acct["accountId"], "debit": round(amount, 2), "credit": 0},
                {"accountId": wip_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
            ],
        },
        "variance": {
            "memo": f"Manufacturing cost variance - {wo_label}",
            "varianceType": payload.get("varianceType", "unfavorable"),
            "lines": [],
        },
    }

    if entry_type not in TYPE_TEMPLATES:
        raise AppError(400, f"Invalid type. Valid: {', '.join(TYPE_TEMPLATES.keys())}")

    template = TYPE_TEMPLATES[entry_type]

    if entry_type == "variance":
        var_type = template.get("varianceType", "unfavorable")
        mfg_var_acct = _get_account(ws, "acct-mfg-variance")
        if var_type == "unfavorable":
            template["lines"] = [
                {"accountId": mfg_var_acct["accountId"], "debit": round(amount, 2), "credit": 0},
                {"accountId": wip_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
            ]
        else:
            template["lines"] = [
                {"accountId": wip_acct["accountId"], "debit": round(amount, 2), "credit": 0},
                {"accountId": mfg_var_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
            ]

    record = {
        "workspaceId": ws,
        "id": mfg_id,
        "type": entry_type,
        "date": date,
        "workOrderId": work_order_id,
        "amount": round(amount, 2),
        "createdBy": user_name,
        "createdAt": _now(),
    }
    collection("manufacturing_entries").insert_one(record)

    source = "Manufacturing"
    journal = _post_journal(ws, user_id, user_name, date, template["memo"], source, mfg_id, template["lines"])
    return {"entryId": mfg_id, "journalEntry": journal}

def list_manufacturing_entries(ws, entry_type=None, page=1, page_size=50):
    q = {"workspaceId": ws}
    if entry_type: q["type"] = entry_type
    c = collection("manufacturing_entries")
    total = c.count_documents(q)
    items = list(c.find(q).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"entries": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}

# ═══════════════════════════════════════════════════════════════════════════
# SECTION G: ADJUSTING ENTRIES
# ═══════════════════════════════════════════════════════════════════════════

def create_accrual_entry(ws, user_id, user_name, payload):
    """Accrue an expense: Dr Expense / Cr Accrued Liabilities"""
    amount = float(payload.get("amount", 0))
    if amount <= 0: raise AppError(400, "Amount must be > 0")
    date = payload.get("date", _now()[:10])
    expense_account_id = payload.get("expenseAccountId", "")
    description = payload.get("description", "Accrued expense")
    if not expense_account_id: raise AppError(400, "expenseAccountId required")

    adjust_id = _make_id("ADJ")
    expense_acct = _get_account(ws, expense_account_id)
    accrued_acct = _get_account(ws, "2600")

    lines = [
        {"accountId": expense_acct["accountId"], "debit": round(amount, 2), "credit": 0},
        {"accountId": accrued_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
    ]
    record = {"workspaceId": ws, "id": adjust_id, "type": "Accrual", "date": date, "amount": round(amount, 2), "description": description, "createdBy": user_name, "createdAt": _now()}
    collection("adjusting_entries").insert_one(record)
    journal = _post_journal(ws, user_id, user_name, date, f"Accrual - {description}", "Adjustment", adjust_id, lines)
    return {"adjustingEntryId": adjust_id, "journalEntry": journal}

def create_prepayment_entry(ws, user_id, user_name, payload):
    """Recognize prepaid expense: Dr Prepaid / Cr Expense"""
    amount = float(payload.get("amount", 0))
    if amount <= 0: raise AppError(400, "Amount must be > 0")
    date = payload.get("date", _now()[:10])
    expense_account_id = payload.get("expenseAccountId", "")
    description = payload.get("description", "Prepaid expense recognition")
    if not expense_account_id: raise AppError(400, "expenseAccountId required")

    adjust_id = _make_id("ADJ")
    prepaid_acct = _get_account(ws, "1300")
    expense_acct = _get_account(ws, expense_account_id)

    lines = [
        {"accountId": prepaid_acct["accountId"], "debit": round(amount, 2), "credit": 0},
        {"accountId": expense_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
    ]
    record = {"workspaceId": ws, "id": adjust_id, "type": "Prepayment", "date": date, "amount": round(amount, 2), "description": description, "createdBy": user_name, "createdAt": _now()}
    collection("adjusting_entries").insert_one(record)
    journal = _post_journal(ws, user_id, user_name, date, f"Prepayment - {description}", "Adjustment", adjust_id, lines)
    return {"adjustingEntryId": adjust_id, "journalEntry": journal}

def create_provision_entry(ws, user_id, user_name, payload):
    """Create a provision: Dr Expense / Cr Provisions"""
    amount = float(payload.get("amount", 0))
    if amount <= 0: raise AppError(400, "Amount must be > 0")
    date = payload.get("date", _now()[:10])
    expense_account_id = payload.get("expenseAccountId", "")
    description = payload.get("description", "Provision")
    if not expense_account_id: raise AppError(400, "expenseAccountId required")

    adjust_id = _make_id("ADJ")
    expense_acct = _get_account(ws, expense_account_id)
    provision_acct = _get_account(ws, "2700")

    lines = [
        {"accountId": expense_acct["accountId"], "debit": round(amount, 2), "credit": 0},
        {"accountId": provision_acct["accountId"], "debit": 0, "credit": round(amount, 2)},
    ]
    record = {"workspaceId": ws, "id": adjust_id, "type": "Provision", "date": date, "amount": round(amount, 2), "description": description, "createdBy": user_name, "createdAt": _now()}
    collection("adjusting_entries").insert_one(record)
    journal = _post_journal(ws, user_id, user_name, date, f"Provision - {description}", "Adjustment", adjust_id, lines)
    return {"adjustingEntryId": adjust_id, "journalEntry": journal}

def list_adjusting_entries(ws, adj_type=None, page=1, page_size=50):
    q = {"workspaceId": ws}
    if adj_type: q["type"] = adj_type
    c = collection("adjusting_entries")
    total = c.count_documents(q)
    items = list(c.find(q).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"adjustingEntries": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}


# ═══════════════════════════════════════════════════════════════════════════
# SECTION H: SALES ORDER FLOW  (SO → GDN → Sales Invoice → Journal)
# ═══════════════════════════════════════════════════════════════════════════

def create_sales_order(ws, user_id, user_name, payload):
    """Create a Sales Order."""
    so = {
        "workspaceId": ws,
        "id": payload.get("id", _make_id("SO")),
        "soNumber": payload.get("soNumber", ""),
        "customerId": payload.get("customerId", ""),
        "customerName": payload.get("customerName", ""),
        "orderDate": payload.get("date", _now()[:10]),
        "expectedDelivery": payload.get("expectedDelivery", ""),
        "items": payload.get("items", []),
        "subtotal": float(payload.get("subtotal", 0)),
        "taxAmount": float(payload.get("taxAmount", 0)),
        "total": float(payload.get("total", 0)),
        "status": "Draft",
        "notes": payload.get("notes", ""),
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("sales_orders").insert_one(so)
    return strip_mongo_id(so)


def list_sales_orders(ws, status=None, page=1, page_size=50):
    q = {"workspaceId": ws}
    if status: q["status"] = status
    c = collection("sales_orders")
    total = c.count_documents(q)
    items = list(c.find(q).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"salesOrders": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}


def get_sales_order(ws, so_id):
    so = collection("sales_orders").find_one({"workspaceId": ws, "id": so_id})
    if not so: raise AppError(404, "Sales order not found")
    return strip_mongo_id(so)


def update_sales_order(ws, so_id, payload):
    so = collection("sales_orders")
    existing = so.find_one({"workspaceId": ws, "id": so_id})
    if not existing: raise AppError(404, "Sales order not found")
    allowed = {"status", "expectedDelivery", "notes", "items", "subtotal", "taxAmount", "total"}
    for k, v in payload.items():
        if k in allowed: existing[k] = v
    existing["updatedAt"] = _now()
    so.update_one({"id": so_id}, {"$set": existing})
    return strip_mongo_id(existing)


def create_sales_invoice(ws, user_id, user_name, payload):
    """Generate Sales Invoice from a Sales Order / GDN and post accounting entry.
    Dr Accounts Receivable / Cr Sales Revenue  (+ VAT if applicable)
    Dr COGS / Cr Inventory"""
    inv = {
        "workspaceId": ws,
        "id": payload.get("id", _make_id("SINV")),
        "invoiceNumber": payload.get("invoiceNumber", ""),
        "soId": payload.get("soId", ""),
        "gdnId": payload.get("gdnId", ""),
        "customerId": payload.get("customerId", ""),
        "customerName": payload.get("customerName", ""),
        "invoiceDate": payload.get("date", _now()[:10]),
        "dueDate": payload.get("dueDate", ""),
        "items": payload.get("items", []),
        "subtotal": float(payload.get("subtotal", 0)),
        "taxAmount": float(payload.get("taxAmount", 0)),
        "total": float(payload.get("total", 0)),
        "status": "Posted",
        "notes": payload.get("notes", ""),
        "createdBy": user_name,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("sales_invoices").insert_one(inv)

    total = inv["total"]
    tax = inv["taxAmount"]
    net = total - tax

    lines = [
        {"accountId": "1100", "debit": round(total, 2), "credit": 0},
        {"accountId": "4000", "debit": 0, "credit": round(net, 2)},
    ]
    if tax > 0:
        vat_acct = _get_account(ws, "acct-vat-payable")
        lines.append({"accountId": vat_acct["accountId"], "debit": 0, "credit": round(tax, 2)})

    journal = _post_journal(ws, user_id, user_name, inv["invoiceDate"],
                           f"Sales Invoice {inv['invoiceNumber']} - {inv['customerName']}",
                           "Sale", inv["id"], lines)

    # Post COGS if items have cost info
    total_cogs = sum(float(i.get("quantity", 0)) * float(i.get("costPrice", 0)) for i in inv["items"])
    if total_cogs > 0:
        cogs_journal = _post_journal(ws, user_id, user_name, inv["invoiceDate"],
                                    f"COGS for Invoice {inv['invoiceNumber']}",
                                    "Sale", inv["id"], [
                                        {"accountId": "acct-cogs", "debit": round(total_cogs, 2), "credit": 0},
                                        {"accountId": "acct-inventory", "debit": 0, "credit": round(total_cogs, 2)},
                                    ])

    result = {"salesInvoice": strip_mongo_id(inv), "journalEntry": journal}
    if total_cogs > 0:
        result["cogsJournalEntry"] = cogs_journal
    return result


def list_sales_invoices(ws, page=1, page_size=50):
    c = collection("sales_invoices")
    total = c.count_documents({"workspaceId": ws})
    items = list(c.find({"workspaceId": ws}).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"salesInvoices": [strip_mongo_id(i) for i in items], "pagination": {"page": page, "pageSize": page_size, "total": total}}


def get_sales_invoice(ws, inv_id):
    inv = collection("sales_invoices").find_one({"workspaceId": ws, "id": inv_id})
    if not inv: raise AppError(404, "Sales invoice not found")
    return strip_mongo_id(inv)


# ═══════════════════════════════════════════════════════════════════════════
# SECTION I: ADJUSTED TRIAL BALANCE
# ═══════════════════════════════════════════════════════════════════════════

def adjusted_trial_balance(ws, as_at=None, include_adjustments=True):
    """Generate Trial Balance AFTER all adjusting entries are posted.
    Shows: Account → Unadjusted Balance → Adjustments → Adjusted Balance"""
    as_at = as_at or _now()[:10]

    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}).sort("code", 1))
    jrn = collection("journal_entries")

    def _balance_from_entries(account_id, date_filter=None):
        match = {"workspaceId": ws, "lines.accountId": account_id}
        if date_filter: match["date"] = date_filter
        pipeline = [
            {"$match": match},
            {"$unwind": "$lines"},
            {"$match": {"lines.accountId": account_id}},
            {"$group": {"_id": None, "dr": {"$sum": "$lines.debit"}, "cr": {"$sum": "$lines.credit"}}},
        ]
        result = list(jrn.aggregate(pipeline))
        if result:
            return result[0].get("dr", 0), result[0].get("cr", 0)
        return 0.0, 0.0

    adjusting_sources = {"Adjustment", "Depreciation", "FX Revaluation", "ECL Provision",
                         "Bad Debt Write-off", "Closing"}

    rows = []
    total_una_dr = 0.0
    total_una_cr = 0.0
    total_adj_dr = 0.0
    total_adj_cr = 0.0
    total_adj_dr_final = 0.0
    total_adj_cr_final = 0.0

    for a in accounts:
        aid = a["accountId"]
        normal = a.get("normalBalance", "D")
        opn = float(a.get("openingBalance", 0))

        # All entries up to as_at
        all_dr, all_cr = _balance_from_entries(aid, {"$lte": as_at})
        # Adjusting entries only
        adj_match = {"workspaceId": ws, "lines.accountId": aid,
                     "date": {"$lte": as_at}, "source": {"$in": list(adjusting_sources)}}
        adj_pipe = [
            {"$match": adj_match},
            {"$unwind": "$lines"},
            {"$match": {"lines.accountId": aid}},
            {"$group": {"_id": None, "dr": {"$sum": "$lines.debit"}, "cr": {"$sum": "$lines.credit"}}},
        ]
        adj_result = list(jrn.aggregate(adj_pipe))
        adj_dr = adj_result[0]["dr"] if adj_result else 0.0
        adj_cr = adj_result[0]["cr"] if adj_result else 0.0

        una_dr = all_dr - adj_dr if normal == "D" else all_cr - adj_cr
        una_cr = all_cr - adj_cr if normal == "D" else all_dr - adj_dr

        if normal == "D":
            una_bal = opn + una_dr - una_cr
            adj_net = adj_dr - adj_cr
            final_bal = opn + all_dr - all_cr
        else:
            una_bal = opn + una_cr - una_dr
            adj_net = adj_cr - adj_dr
            final_bal = opn + all_cr - all_dr

        # Determine debit/credit columns for each balance
        if una_bal >= 0:
            una_dr_col, una_cr_col = una_bal, 0
        else:
            una_dr_col, una_cr_col = 0, abs(una_bal)

        if adj_net >= 0:
            adj_dr_col, adj_cr_col = adj_net, 0
        else:
            adj_dr_col, adj_cr_col = 0, abs(adj_net)

        if final_bal >= 0:
            fin_dr_col, fin_cr_col = final_bal, 0
        else:
            fin_dr_col, fin_cr_col = 0, abs(final_bal)

        rows.append({
            "accountId": aid,
            "code": a.get("code", ""),
            "name": a.get("name", ""),
            "groupName": a.get("groupName", ""),
            "nature": a.get("nature", ""),
            "unadjustedDebit": round(una_dr_col, 2),
            "unadjustedCredit": round(una_cr_col, 2),
            "adjustmentDebit": round(adj_dr_col, 2),
            "adjustmentCredit": round(adj_cr_col, 2),
            "adjustedDebit": round(fin_dr_col, 2),
            "adjustedCredit": round(fin_cr_col, 2),
        })
        total_una_dr += una_dr_col
        total_una_cr += una_cr_col
        total_adj_dr += adj_dr_col
        total_adj_cr += adj_cr_col
        total_adj_dr_final += fin_dr_col
        total_adj_cr_final += fin_cr_col

    return {
        "asAt": as_at,
        "rows": rows,
        "unadjusted": {"totalDebit": round(total_una_dr, 2), "totalCredit": round(total_una_cr, 2)},
        "adjustments": {"totalDebit": round(total_adj_dr, 2), "totalCredit": round(total_adj_cr, 2)},
        "adjusted": {"totalDebit": round(total_adj_dr_final, 2), "totalCredit": round(total_adj_cr_final, 2)},
        "isBalanced": abs(total_adj_dr_final - total_adj_cr_final) < 0.01,
    }


# ═══════════════════════════════════════════════════════════════════════════
# SECTION J: OPERATIONAL MODULE ACCOUNTING INTEGRATION
# ═══════════════════════════════════════════════════════════════════════════

def post_inventory_adjustment(ws, user_id, user_name, payload):
    """Post journal entry for inventory adjustment (write-up/write-down).
    Dr Inventory (if increase) / Cr Inventory (if decrease)
    Contra entry goes to Inventory Loss or COGS."""
    product_id = payload.get("productId", "")
    old_qty = float(payload.get("oldQuantity", 0))
    new_qty = float(payload.get("newQuantity", 0))
    unit_cost = float(payload.get("unitCost", 0))
    reason = payload.get("reason", "Adjustment")
    date = payload.get("date", _now()[:10])

    diff_qty = new_qty - old_qty
    amount = round(abs(diff_qty) * unit_cost, 2)
    if amount <= 0: raise AppError(400, "No material difference to adjust")

    adjust_id = _make_id("INVADJ")
    inv_acct = _get_account(ws, "acct-inventory")
    loss_acct = _get_account(ws, "5500")

    if diff_qty > 0:
        lines = [
            {"accountId": inv_acct["accountId"], "debit": amount, "credit": 0},
            {"accountId": loss_acct["accountId"], "debit": 0, "credit": amount},
        ]
        memo_suffix = "write-up"
    else:
        lines = [
            {"accountId": loss_acct["accountId"], "debit": amount, "credit": 0},
            {"accountId": inv_acct["accountId"], "debit": 0, "credit": amount},
        ]
        memo_suffix = "write-down"

    record = {"workspaceId": ws, "id": adjust_id, "type": "Inventory Adjustment",
              "date": date, "productId": product_id, "oldQuantity": old_qty,
              "newQuantity": new_qty, "amount": amount, "reason": reason,
              "createdBy": user_name, "createdAt": _now()}
    collection("inventory_adjustments").insert_one(record)

    journal = _post_journal(ws, user_id, user_name, date,
                           f"Inventory {memo_suffix} - {reason} ({product_id})",
                           "Inventory Adjustment", adjust_id, lines)
    return {"adjustmentId": adjust_id, "journalEntry": journal}


def post_grn_accounting(ws, user_id, user_name, grn_id):
    """Post accounting for an existing GRN (can be called from manufacturing_service)."""
    grn = collection("grns").find_one({"workspaceId": ws, "id": grn_id})
    if not grn: raise AppError(404, "GRN not found")

    total_amount = sum(float(i.get("quantity", 0)) * float(i.get("unitPrice", 0)) for i in grn.get("items", []))
    if total_amount <= 0: raise AppError(400, "GRN has zero value items")

    ap_acct = _get_account(ws, "2000")
    inv_acct = _get_account(ws, "acct-inventory")

    journal = _post_journal(ws, user_id, user_name, grn.get("receivedDate", _now()[:10]),
                           f"GRN Accounting - {grn.get('grnNumber', grn_id)}",
                           "GRN", grn_id, [
                               {"accountId": inv_acct["accountId"], "debit": round(total_amount, 2), "credit": 0},
                               {"accountId": ap_acct["accountId"], "debit": 0, "credit": round(total_amount, 2)},
                           ])
    collection("grns").update_one({"id": grn_id}, {"$set": {"accountingPosted": True, "updatedAt": _now()}})
    return {"journalEntry": journal}


def post_gdn_accounting(ws, user_id, user_name, gdn_id):
    """Post accounting for an existing GDN (can be called from manufacturing_service)."""
    gdn = collection("gdns").find_one({"workspaceId": ws, "id": gdn_id})
    if not gdn:
        gdn = collection("gdns_dispatch").find_one({"workspaceId": ws, "id": gdn_id})
    if not gdn: raise AppError(404, "GDN not found")

    total_cogs = sum(float(i.get("quantity", 0)) * float(i.get("costPrice", 0)) for i in gdn.get("items", []))
    if total_cogs <= 0: raise AppError(400, "GDN has zero cost items")

    cogs_acct = _get_account(ws, "acct-cogs")
    inv_acct = _get_account(ws, "acct-inventory")

    journal = _post_journal(ws, user_id, user_name, gdn.get("dispatchDate", _now()[:10]),
                           f"GDN Accounting - {gdn.get('gdnNumber', gdn_id)}",
                           "GDN", gdn_id, [
                               {"accountId": cogs_acct["accountId"], "debit": round(total_cogs, 2), "credit": 0},
                               {"accountId": inv_acct["accountId"], "debit": 0, "credit": round(total_cogs, 2)},
                           ])
    coll = collection("gdns") if gdn.get("gdnNumber") else collection("gdns_dispatch")
    coll.update_one({"id": gdn_id}, {"$set": {"accountingPosted": True, "updatedAt": _now()}})
    return {"journalEntry": journal}


def post_manufacturing_completion_accounting(ws, user_id, user_name, payload):
    """Full manufacturing completion accounting: moves WIP → Finished Goods
    and records variances. To be called when a work order / batch is completed."""
    work_order_id = payload.get("workOrderId", "")
    product_id = payload.get("productId", "")
    quantity = float(payload.get("quantity", 0))
    unit_cost = float(payload.get("unitCost", 0))
    standard_cost = float(payload.get("standardCost", 0))
    date = payload.get("date", _now()[:10])

    if quantity <= 0: raise AppError(400, "Quantity must be > 0")
    actual_total = round(quantity * unit_cost, 2)
    standard_total = round(quantity * standard_cost, 2)
    variance = round(actual_total - standard_total, 2)

    wip_acct = _get_account(ws, "acct-wip")
    inv_acct = _get_account(ws, "acct-inventory")

    # WIP → Finished Goods
    completion_journal = _post_journal(ws, user_id, user_name, date,
                                      f"Production completion - WO {work_order_id}",
                                      "Manufacturing", work_order_id or _make_id("MFG"), [
                                          {"accountId": inv_acct["accountId"], "debit": standard_total, "credit": 0},
                                          {"accountId": wip_acct["accountId"], "debit": 0, "credit": standard_total},
                                      ])

    # Post variance if material
    result = {"completionJournal": completion_journal}
    if abs(variance) >= 0.50:
        mfg_var_acct = _get_account(ws, "acct-mfg-variance")
        if variance > 0:
            var_lines = [
                {"accountId": mfg_var_acct["accountId"], "debit": abs(variance), "credit": 0},
                {"accountId": wip_acct["accountId"], "debit": 0, "credit": abs(variance)},
            ]
        else:
            var_lines = [
                {"accountId": wip_acct["accountId"], "debit": abs(variance), "credit": 0},
                {"accountId": mfg_var_acct["accountId"], "debit": 0, "credit": abs(variance)},
            ]
        var_journal = _post_journal(ws, user_id, user_name, date,
                                   f"Manufacturing variance - WO {work_order_id} ({'+' if variance > 0 else ''}{variance})",
                                   "Manufacturing", work_order_id or _make_id("MFG"), var_lines)
        result["varianceJournal"] = var_journal

    result.update({"actualTotal": actual_total, "standardTotal": standard_total, "variance": variance})
    return result


# ═══════════════════════════════════════════════════════════════════════════
# SECTION K: VAT / TAX REPORTING ENHANCEMENTS
# ═══════════════════════════════════════════════════════════════════════════

def vat_register(ws, from_date=None, to_date=None):
    """Detailed VAT register showing all taxable transactions."""
    from_date = from_date or _now()[:10]
    to_date = to_date or _now()[:10]
    q = {"workspaceId": ws, "date": {"$gte": from_date, "$lte": to_date}}
    entries = list(collection("journal_entries").find(q))

    output_entries = []
    input_entries = []
    total_output = 0.0
    total_input = 0.0

    for entry in entries:
        for line in entry.get("lines", []):
            acct_code = line.get("accountCode", "")
            amt = float(line.get("credit", 0)) or float(line.get("debit", 0))
            if acct_code == "2200" and line.get("credit", 0) > 0:
                output_entries.append({
                    "journalId": entry.get("journalId"),
                    "date": entry.get("date"),
                    "memo": entry.get("memo"),
                    "amount": round(amt, 2),
                })
                total_output += amt
            elif acct_code in ("2210",) and line.get("debit", 0) > 0:
                input_entries.append({
                    "journalId": entry.get("journalId"),
                    "date": entry.get("date"),
                    "memo": entry.get("memo"),
                    "amount": round(amt, 2),
                })
                total_input += amt

    return {
        "fromDate": from_date, "toDate": to_date,
        "outputVAT": {"entries": output_entries, "total": round(total_output, 2)},
        "inputVAT": {"entries": input_entries, "total": round(total_input, 2)},
        "netPayable": round(max(0, total_output - total_input), 2),
        "netRefundable": round(max(0, total_input - total_output), 2),
    }


# ═══════════════════════════════════════════════════════════════════════════
# SECTION L: FINANCIAL STATEMENT DRILL-DOWN ENHANCEMENTS
# ═══════════════════════════════════════════════════════════════════════════

def financial_statement_detail(ws, statement_type, account_id=None, from_date=None, to_date=None):
    """Get detailed breakdown for any line item in financial statements.
    statement_type: 'profit_loss', 'balance_sheet', 'cash_flow'
    Returns ledgers and journal entries that make up the balance."""
    from apps.rhinokhata.services.accounting_service import profit_loss, balance_sheet, ledger_to_journal

    result = {"statementType": statement_type, "fromDate": from_date, "toDate": to_date or _now()[:10]}

    if statement_type == "profit_loss":
        pl = profit_loss(ws, from_date, to_date)
        result["statement"] = pl
        if account_id:
            result["accountDetail"] = ledger_to_journal(ws, account_id, page=1, page_size=100)
            acct = collection("accounts").find_one({"workspaceId": ws, "accountId": account_id})
            result["accountName"] = acct.get("name", "") if acct else ""

    elif statement_type == "balance_sheet":
        bs = balance_sheet(ws, to_date)
        result["statement"] = bs
        if account_id:
            result["accountDetail"] = ledger_to_journal(ws, account_id, page=1, page_size=100)
            acct = collection("accounts").find_one({"workspaceId": ws, "accountId": account_id})
            result["accountName"] = acct.get("name", "") if acct else ""

    return result
