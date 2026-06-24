"""
WMS Service — Multi-Tier Warehouse Management
Warehouses -> Zones -> Aisles -> Bins, FIFO/FEFO allocation, bin transfers
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id

def _now():
    return datetime.now(timezone.utc).isoformat()

def _wid(prefix="WMS"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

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

def _delete(ws, kind, record_id):
    collection("records").update_one(
        {"workspaceId": ws, "kind": kind, "id": record_id},
        {"$set": {"deletedAt": _now(), "updatedAt": _now()}},
    )

# ─── Warehouse ─────────────────────────────────────────────────────

def create_warehouse(ws, payload):
    name = str(payload.get("name", "")).strip()
    if not name:
        raise AppError(400, "Warehouse name is required.")
    code = str(payload.get("code", "")).strip() or f"WH-{uuid.uuid4().hex[:6].upper()}"
    doc = {
        "id": _wid("WH"), "name": name, "code": code,
        "address": str(payload.get("address", "")).strip(),
        "inCharge": str(payload.get("inCharge", "")).strip(),
        "description": str(payload.get("description", "")).strip(),
        "phone": str(payload.get("phone", "")).strip(),
        "email": str(payload.get("email", "")).strip(),
        "active": True, "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "warehouses", doc["id"], doc)
    return {"warehouse": doc}

def list_warehouses(ws, page=1, page_size=50):
    return _paginated(ws, "warehouses", "warehouses", page=page, page_size=page_size)

def get_warehouse(ws, wh_id):
    doc = _get(ws, "warehouses", wh_id)
    if not doc:
        raise AppError(404, "Warehouse not found.")
    return {"warehouse": doc}

def update_warehouse(ws, wh_id, payload):
    existing = _get(ws, "warehouses", wh_id)
    if not existing:
        raise AppError(404, "Warehouse not found.")
    allowed = {"name", "code", "address", "inCharge", "description", "phone", "email", "active"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put(ws, "warehouses", wh_id, updated)
    return {"warehouse": updated}

def delete_warehouse(ws, wh_id):
    _delete(ws, "warehouses", wh_id)
    return {"ok": True}

# ─── Zone ──────────────────────────────────────────────────────────

def create_zone(ws, payload):
    name = str(payload.get("name", "")).strip()
    wh_id = str(payload.get("warehouseId", "")).strip()
    if not name or not wh_id:
        raise AppError(400, "Zone name and warehouseId are required.")
    warehouse = _get(ws, "warehouses", wh_id)
    if not warehouse:
        raise AppError(404, "Warehouse not found.")
    zone_type = str(payload.get("zoneType", "storage")).strip()
    if zone_type not in ("storage", "picking", "quarantine", "returns", "bulk"):
        raise AppError(400, "Invalid zoneType. Must be: storage, picking, quarantine, returns, bulk.")
    code = str(payload.get("code", "")).strip() or f"ZN-{uuid.uuid4().hex[:6].upper()}"
    doc = {
        "id": _wid("ZN"), "warehouseId": wh_id, "name": name, "code": code,
        "zoneType": zone_type, "description": str(payload.get("description", "")).strip(),
        "active": True, "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "zones", doc["id"], doc)
    return {"zone": doc}

def list_zones(ws, warehouse_id=None, page=1, page_size=50):
    filt = {}
    if warehouse_id:
        filt["payload.warehouseId"] = warehouse_id
    return _paginated(ws, "zones", "zones", page=page, page_size=page_size, extra_filter=filt)

def get_zone(ws, zone_id):
    doc = _get(ws, "zones", zone_id)
    if not doc:
        raise AppError(404, "Zone not found.")
    return {"zone": doc}

def update_zone(ws, zone_id, payload):
    existing = _get(ws, "zones", zone_id)
    if not existing:
        raise AppError(404, "Zone not found.")
    allowed = {"name", "code", "warehouseId", "zoneType", "description", "active"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put(ws, "zones", zone_id, updated)
    return {"zone": updated}

def delete_zone(ws, zone_id):
    _delete(ws, "zones", zone_id)
    return {"ok": True}

# ─── Aisle ─────────────────────────────────────────────────────────

def create_aisle(ws, payload):
    name = str(payload.get("name", "")).strip()
    zone_id = str(payload.get("zoneId", "")).strip()
    if not name or not zone_id:
        raise AppError(400, "Aisle name and zoneId are required.")
    zone = _get(ws, "zones", zone_id)
    if not zone:
        raise AppError(404, "Zone not found.")
    code = str(payload.get("code", "")).strip() or f"AS-{uuid.uuid4().hex[:6].upper()}"
    doc = {
        "id": _wid("AS"), "zoneId": zone_id, "name": name, "code": code,
        "description": str(payload.get("description", "")).strip(),
        "active": True, "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "aisles", doc["id"], doc)
    return {"aisle": doc}

def list_aisles(ws, zone_id=None, page=1, page_size=50):
    filt = {}
    if zone_id:
        filt["payload.zoneId"] = zone_id
    return _paginated(ws, "aisles", "aisles", page=page, page_size=page_size, extra_filter=filt)

def get_aisle(ws, aisle_id):
    doc = _get(ws, "aisles", aisle_id)
    if not doc:
        raise AppError(404, "Aisle not found.")
    return {"aisle": doc}

def update_aisle(ws, aisle_id, payload):
    existing = _get(ws, "aisles", aisle_id)
    if not existing:
        raise AppError(404, "Aisle not found.")
    allowed = {"name", "code", "zoneId", "description", "active"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put(ws, "aisles", aisle_id, updated)
    return {"aisle": updated}

def delete_aisle(ws, aisle_id):
    _delete(ws, "aisles", aisle_id)
    return {"ok": True}

# ─── Bin ───────────────────────────────────────────────────────────

def create_bin(ws, payload):
    name = str(payload.get("name", "")).strip()
    aisle_id = str(payload.get("aisleId", "")).strip()
    if not name or not aisle_id:
        raise AppError(400, "Bin name and aisleId are required.")
    aisle = _get(ws, "aisles", aisle_id)
    if not aisle:
        raise AppError(404, "Aisle not found.")
    bin_type = str(payload.get("binType", "storage")).strip()
    if bin_type not in ("storage", "picking", "quarantine", "returns", "damage"):
        raise AppError(400, "Invalid binType.")
    code = str(payload.get("code", "")).strip() or f"BN-{uuid.uuid4().hex[:6].upper()}"
    doc = {
        "id": _wid("BN"), "aisleId": aisle_id, "name": name, "code": code,
        "binType": bin_type, "capacity": float(payload.get("capacity", 0)),
        "currentWeight": float(payload.get("currentWeight", 0)),
        "barcode": str(payload.get("barcode", "")).strip(),
        "active": True, "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "bins", doc["id"], doc)
    return {"bin": doc}

def list_bins(ws, aisle_id=None, bin_type=None, page=1, page_size=50):
    filt = {}
    if aisle_id:
        filt["payload.aisleId"] = aisle_id
    if bin_type:
        filt["payload.binType"] = bin_type
    return _paginated(ws, "bins", "bins", page=page, page_size=page_size, extra_filter=filt)

def get_bin(ws, bin_id):
    doc = _get(ws, "bins", bin_id)
    if not doc:
        raise AppError(404, "Bin not found.")
    return {"bin": doc}

def update_bin(ws, bin_id, payload):
    existing = _get(ws, "bins", bin_id)
    if not existing:
        raise AppError(404, "Bin not found.")
    allowed = {"name", "code", "aisleId", "binType", "capacity", "currentWeight", "barcode", "active"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put(ws, "bins", bin_id, updated)
    return {"bin": updated}

def delete_bin(ws, bin_id):
    _delete(ws, "bins", bin_id)
    return {"ok": True}

def get_warehouse_hierarchy(ws, wh_id):
    """Return full hierarchy: warehouse -> zones -> aisles -> bins."""
    warehouse = _get(ws, "warehouses", wh_id)
    if not warehouse:
        raise AppError(404, "Warehouse not found.")
    zones_raw = list(collection("records").find({
        "workspaceId": ws, "kind": "zones",
        "payload.warehouseId": wh_id, "deletedAt": None,
    }))
    zones_out = []
    for z in zones_raw:
        zp = z.get("payload", {})
        zid = zp.get("id", "")
        aisles_raw = list(collection("records").find({
            "workspaceId": ws, "kind": "aisles",
            "payload.zoneId": zid, "deletedAt": None,
        }))
        aisles_out = []
        for a in aisles_raw:
            ap = a.get("payload", {})
            aid = ap.get("id", "")
            bins_raw = list(collection("records").find({
                "workspaceId": ws, "kind": "bins",
                "payload.aisleId": aid, "deletedAt": None,
            }))
            aisles_out.append({
                **dict(ap),
                "bins": [dict(b.get("payload", {})) for b in bins_raw],
            })
        zones_out.append({**dict(zp), "aisles": aisles_out})
    return {"warehouse": warehouse, "zones": zones_out}

# ─── Bin Transfer (Picklist) ───────────────────────────────────────

def create_bin_transfer(ws, payload):
    items = payload.get("items", [])
    if not items:
        raise AppError(400, "At least one item required for transfer.")
    doc = {
        "id": _wid("XFR"),
        "referenceNo": str(payload.get("referenceNo", f"XFR-{uuid.uuid4().hex[:8].upper()}")),
        "fromBinId": str(payload.get("fromBinId", "")).strip(),
        "toBinId": str(payload.get("toBinId", "")).strip(),
        "items": items,
        "status": str(payload.get("status", "Draft")).strip(),
        "notes": str(payload.get("notes", "")).strip(),
        "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "bin_transfers", doc["id"], doc)
    return {"binTransfer": doc}

def list_bin_transfers(ws, page=1, page_size=50):
    return _paginated(ws, "bin_transfers", "binTransfers", page=page, page_size=page_size)

# ─── FIFO / FEFO Allocation ────────────────────────────────────────

def allocate_fifo_fefo(ws, product_id, required_qty, method="fefo"):
    """
    Allocate stock from batches using FIFO (oldest receipt) or FEFO (earliest expiry).
    Returns list of {batchId, batchNo, allocatedQty, unitCost}.
    """
    import re
    product = collection("records").find_one({
        "workspaceId": ws, "kind": "inventory", "payload.id": product_id, "deletedAt": None,
    })
    if not product:
        raise AppError(404, "Product not found.")
    batches = list(collection("batches").find({
        "workspaceId": ws, "productId": product_id,
        "active": True, "quantity": {"$gt": 0},
    }))
    if not batches:
        raise AppError(400, "No available stock batches for this product.")
    sort_key = "expiryDate" if method == "fefo" else "createdAt"
    batches.sort(key=lambda b: b.get(sort_key, ""))
    allocation = []
    remaining = required_qty
    for batch in batches:
        if remaining <= 0:
            break
        available = float(batch.get("quantity", 0))
        if available <= 0:
            continue
        take = min(available, remaining)
        allocation.append({
            "batchId": batch.get("batchId", ""),
            "batchNo": batch.get("batchNo", ""),
            "allocatedQty": take,
            "unitCost": float(batch.get("costPrice", 0)),
        })
        remaining -= take
    if remaining > 0:
        raise AppError(400, f"Insufficient stock. Short by {remaining} units.")
    return {"allocations": allocation, "method": method.upper()}


def check_expiring_batches(ws, days=30):
    """Find all inventory batches expiring within N days for FEFO enforcement."""
    from datetime import datetime, timedelta
    warning_date = (datetime.utcnow() + timedelta(days=days)).strftime("%Y-%m-%d")
    expiring = []
    items = collection("records").find(
        {"workspaceId": ws, "kind": "inventory", "payload.deletedAt": {"$exists": False}},
    )
    for item in items:
        payload = item.get("payload", {})
        batches = payload.get("batches") or []
        for batch in batches:
            expiry = batch.get("expiryDate")
            if expiry and expiry <= warning_date:
                expiring.append({
                    "productId": payload.get("productId"),
                    "productName": payload.get("productName"),
                    "batchNo": batch.get("batchNo"),
                    "batchId": batch.get("batchId"),
                    "expiryDate": expiry,
                    "quantity": batch.get("qty", 0),
                    "daysUntilExpiry": (datetime.strptime(expiry, "%Y-%m-%d") - datetime.utcnow()).days,
                })
    return {"expiringBatches": sorted(expiring, key=lambda x: x["daysUntilExpiry"]), "total": len(expiring)}
