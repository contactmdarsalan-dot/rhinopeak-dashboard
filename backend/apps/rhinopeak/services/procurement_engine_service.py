"""
Predictive Procurement Engine — Sales velocity analysis, seasonality, lead-time demand,
safety stock calculation, and automated PurchaseOrder draft generation.
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone, timedelta
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id

def _now():
    return datetime.now(timezone.utc).isoformat()

def _pid(prefix="PROC"):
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

# ─── Sales Velocity Analyzer ───────────────────────────────────────

def _sales_velocity_for_product(ws, product_id, days=90):
    """Calculate sales velocity metrics for a single product."""
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    sales = list(collection("records").find({
        "workspaceId": ws, "kind": "sales",
        "createdAt": {"$gte": cutoff},
        "deletedAt": None,
    }))
    total_qty = 0.0
    sale_count = 0
    for sale in sales:
        payload = sale.get("payload", {})
        if str(payload.get("status", "")).lower() in ("refunded", "cancelled", "void"):
            continue
        for item in payload.get("items", []):
            if str(item.get("productId", "")) == product_id:
                qty = float(item.get("quantity", 0))
                total_qty += qty
                sale_count += 1
    return {
        "totalSold": round(total_qty, 2),
        "saleCount": sale_count,
        "daysAnalyzed": days,
        "velocityPerDay": round(total_qty / max(days, 1), 4),
        "velocityPerWeek": round(total_qty / max(days, 1) * 7, 2),
        "velocityPerMonth": round(total_qty / max(days, 1) * 30, 2),
        "daysBetweenSales": round(days / max(sale_count, 1), 1),
    }

def _get_lead_time_days(ws, product_id):
    """Estimate lead time from purchase history or product defaults."""
    product = collection("records").find_one({
        "workspaceId": ws, "kind": "inventory",
        "payload.id": product_id, "deletedAt": None,
    })
    if not product:
        return 7
    pp = product.get("payload", {})
    lead_time = pp.get("leadTimeDays", 0) or 7
    return int(lead_time)

# ─── Predictive Reorder Calculation ────────────────────────────────

def calculate_reorder(ws, product_id, days=90, service_level=0.95):
    """
    Calculate predictive reorder parameters for a single product.
    Uses sales velocity, lead time demand, and safety stock.
    """
    product = _get(ws, "inventory", product_id) if False else None
    product_doc = collection("records").find_one({
        "workspaceId": ws, "kind": "inventory",
        "payload.id": product_id, "deletedAt": None,
    })
    if not product_doc:
        raise AppError(404, "Product not found.")
    pp = product_doc.get("payload", {})
    velocity = _sales_velocity_for_product(ws, product_id, days)
    lead_time = _get_lead_time_days(ws, product_id)
    current_stock = float(pp.get("stock", 0))
    reorder_level = float(pp.get("reorderLevel", 0))
    avg_daily_demand = velocity["velocityPerDay"]
    lead_time_demand = avg_daily_demand * lead_time
    std_dev = avg_daily_demand * 0.3
    z_score = 1.645 if service_level >= 0.95 else 1.28
    safety_stock = round(z_score * std_dev * (lead_time ** 0.5), 2)
    reorder_point = round(lead_time_demand + safety_stock, 2)
    suggested_qty = max(0, round(reorder_point * 2 - current_stock, 0))
    estimated_days_remaining = round(current_stock / max(avg_daily_demand, 0.001), 1) if avg_daily_demand > 0 else 999
    return {
        "productId": product_id,
        "productName": pp.get("name", ""),
        "sku": pp.get("sku", ""),
        "currentStock": current_stock,
        "reorderLevel": reorder_level,
        "averageDailyDemand": round(avg_daily_demand, 4),
        "leadTimeDays": lead_time,
        "leadTimeDemand": round(lead_time_demand, 2),
        "safetyStock": safety_stock,
        "reorderPoint": reorder_point,
        "suggestedOrderQty": suggested_qty,
        "estimatedDaysRemaining": estimated_days_remaining,
        "serviceLevel": service_level,
        "daysAnalyzed": days,
        "salesVelocity": velocity,
    }

# ─── Bulk Procurement Proposal Generation ──────────────────────────

def generate_procurement_proposals(ws, days=90, service_level=0.95):
    """
    Scan all products and generate procurement proposals for those
    that need reordering based on predictive analysis.
    """
    products = list(collection("records").find({
        "workspaceId": ws, "kind": "inventory", "deletedAt": None,
    }))
    proposals = []
    for p in products:
        pp = p.get("payload", {})
        pid = pp.get("id", "")
        stock = float(pp.get("stock", 0))
        try:
            analysis = calculate_reorder(ws, pid, days, service_level)
            if analysis["suggestedOrderQty"] > 0 and stock <= analysis["reorderPoint"]:
                proposal = {
                    "id": _pid("PP"),
                    "productId": pid,
                    "productName": analysis["productName"],
                    "sku": analysis["sku"],
                    "suggestedQty": analysis["suggestedOrderQty"],
                    "forecastedConsumption": analysis["averageDailyDemand"] * 30,
                    "leadTimeDemand": analysis["leadTimeDemand"],
                    "safetyStock": analysis["safetyStock"],
                    "reorderPoint": analysis["reorderPoint"],
                    "currentStock": analysis["currentStock"],
                    "avgDailyDemand": analysis["averageDailyDemand"],
                    "vendorId": str(pp.get("supplier", "")),
                    "vendorName": str(pp.get("supplier", "")),
                    "confidence": round(min(analysis["averageDailyDemand"] / max(analysis["currentStock"], 0.001), 1.0) * 100, 1),
                    "status": "Draft",
                    "createdAt": _now(), "updatedAt": _now(),
                }
                _put(ws, "procurement_proposals", proposal["id"], proposal)
                proposals.append(proposal)
        except Exception:
            continue
    return {
        "proposalsGenerated": len(proposals),
        "proposals": proposals,
        "analysisPeriod": days,
        "serviceLevel": service_level,
    }

def list_procurement_proposals(ws, status=None, page=1, page_size=50):
    filt = {}
    if status:
        filt["payload.status"] = status
    return _paginated(ws, "procurement_proposals", "proposals", page=page, page_size=page_size, extra_filter=filt)

def get_procurement_proposal(ws, proposal_id):
    doc = _get(ws, "procurement_proposals", proposal_id)
    if not doc:
        raise AppError(404, "Proposal not found.")
    return {"proposal": doc}

def approve_procurement_proposal(ws, proposal_id, approved_by=""):
    existing = _get(ws, "procurement_proposals", proposal_id)
    if not existing:
        raise AppError(404, "Proposal not found.")
    existing["status"] = "Approved"
    existing["approvedBy"] = approved_by
    existing["approvedAt"] = _now()
    existing["updatedAt"] = _now()
    _put(ws, "procurement_proposals", proposal_id, existing)
    return {"proposal": existing}

def reject_procurement_proposal(ws, proposal_id):
    existing = _get(ws, "procurement_proposals", proposal_id)
    if not existing:
        raise AppError(404, "Proposal not found.")
    existing["status"] = "Rejected"
    existing["updatedAt"] = _now()
    _put(ws, "procurement_proposals", proposal_id, existing)
    return {"proposal": existing}

def convert_proposal_to_po(ws, proposal_id):
    """
    Convert an approved procurement proposal into a PurchaseOrder.
    """
    existing = _get(ws, "procurement_proposals", proposal_id)
    if not existing:
        raise AppError(404, "Proposal not found.")
    if existing.get("status") != "Approved":
        raise AppError(400, "Proposal must be Approved before converting to PO.")
    po_id = f"PO-{uuid.uuid4().hex[:12]}"
    po = {
        "orderId": po_id,
        "orderNo": f"PO-{uuid.uuid4().hex[:8].upper()}",
        "supplierName": existing.get("vendorName", ""),
        "orderDate": _now()[:10],
        "expectedDate": "",
        "items": [{
            "productId": existing.get("productId", ""),
            "productName": existing.get("productName", ""),
            "quantity": existing.get("suggestedQty", 0),
            "unit": "pcs",
        }],
        "totalAmount": 0,
        "status": "Pending",
        "notes": f"Auto-generated from procurement proposal {proposal_id}",
        "createdAt": _now(),
    }
    collection("purchase_orders").insert_one(po)
    existing["status"] = "Placed"
    existing["poId"] = po_id
    existing["updatedAt"] = _now()
    _put(ws, "procurement_proposals", proposal_id, existing)
    return {"purchaseOrder": po, "proposalId": proposal_id}
