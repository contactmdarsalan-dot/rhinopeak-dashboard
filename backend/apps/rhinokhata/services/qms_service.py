"""
QMS Service — Non-Conformance Reports, CAPA, Inspection Plans, Document Control
"""
from __future__ import annotations
from typing import Any
from datetime import datetime, timezone
from uuid import uuid4

from apps.rhinokhata.lib.mongo import collection

def _now() -> str:
    return datetime.now(timezone.utc).isoformat()

def _qms_id(prefix: str = "QMS") -> str:
    return f"{prefix}-{uuid4().hex[:8].upper()}"

def _paginated(ws, kind, extra_filter=None, page=1, page_size=50):
    query = {"workspaceId": ws, "kind": kind, "deletedAt": None}
    if extra_filter:
        query.update(extra_filter)
    total = collection("records").count_documents(query)
    docs = list(collection("records").find(query).sort("createdAt", -1).skip((page - 1) * page_size).limit(page_size))
    items = [r.get("payload", {}) for r in docs]
    return {f"{kind}s": items, "total": total, "page": page, "pageSize": page_size}

def _get_one(ws, kind, doc_id):
    doc = collection("records").find_one({"workspaceId": ws, "kind": kind, "id": doc_id, "deletedAt": None})
    if not doc:
        return None
    return doc.get("payload", {})

def _put(ws, kind, record_id, payload):
    now = _now()
    doc = {"workspaceId": ws, "kind": kind, "id": record_id, "payload": payload, "createdAt": now, "updatedAt": now, "deletedAt": None}
    collection("records").update_one(
        {"workspaceId": ws, "kind": kind, "id": record_id},
        {"$set": doc},
        upsert=True,
    )
    return {kind: payload}

def _delete(ws, kind, doc_id):
    collection("records").update_one(
        {"workspaceId": ws, "kind": kind, "id": doc_id},
        {"$set": {"deletedAt": _now(), "updatedAt": _now()}},
    )
    return {"ok": True}

# ─── NCR (Non-Conformance Report) ────────────────────────────────────

def create_ncr(ws, body):
    ncr = {
        "id": _qms_id("NCR"),
        "title": body.get("title", ""),
        "description": body.get("description", ""),
        "source": body.get("source", "Internal"),
        "severity": body.get("severity", "Minor"),
        "category": body.get("category", "Material"),
        "productId": body.get("productId", ""),
        "productName": body.get("productName", ""),
        "batchNo": body.get("batchNo", ""),
        "detectedBy": body.get("detectedBy", ""),
        "detectedAt": body.get("detectedAt", _now()),
        "status": "Open",
        "rootCause": body.get("rootCause", ""),
        "correctiveAction": body.get("correctiveAction", ""),
        "preventiveAction": body.get("preventiveAction", ""),
        "closedBy": "",
        "closedAt": "",
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    return _put(ws, "ncr", ncr["id"], ncr)

def list_ncrs(ws, status=None, page=1, page_size=50):
    filt = {}
    if status:
        filt["payload.status"] = status
    return _paginated(ws, "ncr", filt, page, page_size)

def get_ncr(ws, ncr_id):
    return _get_one(ws, "ncr", ncr_id)

def update_ncr(ws, ncr_id, body):
    existing = _get_one(ws, "ncr", ncr_id)
    if not existing:
        return {"error": "NCR not found"}
    existing.update({k: v for k, v in body.items() if v is not None})
    existing["updatedAt"] = _now()
    return _put(ws, "ncr", ncr_id, existing)

def delete_ncr(ws, ncr_id):
    return _delete(ws, "ncr", ncr_id)


def update_ncr_status(ws, ncr_id, status):
    existing = _get_one(ws, "ncr", ncr_id)
    if not existing:
        return {"error": "NCR not found"}
    existing["status"] = status
    existing["updatedAt"] = _now()
    return _put(ws, "ncr", ncr_id, existing)


def close_ncr(ws, ncr_id, body):
    existing = _get_one(ws, "ncr", ncr_id)
    if not existing:
        return {"error": "NCR not found"}
    existing["status"] = "Closed"
    existing["closedBy"] = body.get("closedBy", "")
    existing["closedAt"] = _now()
    if "correctiveAction" in body:
        existing["correctiveAction"] = body["correctiveAction"]
    if "preventiveAction" in body:
        existing["preventiveAction"] = body["preventiveAction"]
    existing["updatedAt"] = _now()
    return _put(ws, "ncr", ncr_id, existing)


def add_ncr_note(ws, ncr_id, note):
    existing = _get_one(ws, "ncr", ncr_id)
    if not existing:
        return {"error": "NCR not found"}
    notes = existing.get("notes", [])
    notes.append({
        "text": note.get("text", ""),
        "author": note.get("author", ""),
        "createdAt": _now(),
    })
    existing["notes"] = notes
    existing["updatedAt"] = _now()
    return _put(ws, "ncr", ncr_id, existing)


# ─── CAPA (Corrective & Preventive Action) ───────────────────────────

def create_capa(ws, body):
    capa = {
        "id": _qms_id("CAPA"),
        "title": body.get("title", ""),
        "description": body.get("description", ""),
        "ncrId": body.get("ncrId", ""),
        "rootCause": body.get("rootCause", ""),
        "actionType": body.get("actionType", "Corrective"),
        "assignedTo": body.get("assignedTo", ""),
        "dueDate": body.get("dueDate", ""),
        "priority": body.get("priority", "Medium"),
        "status": "Open",
        "implementation": body.get("implementation", ""),
        "verification": body.get("verification", ""),
        "effectivenessCheck": body.get("effectivenessCheck", ""),
        "closedBy": "",
        "closedAt": "",
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    return _put(ws, "capa", capa["id"], capa)

def list_capas(ws, status=None, page=1, page_size=50):
    filt = {}
    if status:
        filt["payload.status"] = status
    return _paginated(ws, "capa", filt, page, page_size)

def get_capa(ws, capa_id):
    return _get_one(ws, "capa", capa_id)

def update_capa(ws, capa_id, body):
    existing = _get_one(ws, "capa", capa_id)
    if not existing:
        return {"error": "CAPA not found"}
    existing.update({k: v for k, v in body.items() if v is not None})
    existing["updatedAt"] = _now()
    return _put(ws, "capa", capa_id, existing)

def delete_capa(ws, capa_id):
    return _delete(ws, "capa", capa_id)


def close_capa(ws, capa_id, body):
    existing = _get_one(ws, "capa", capa_id)
    if not existing:
        return {"error": "CAPA not found"}
    existing["status"] = "Closed"
    existing["closedBy"] = body.get("closedBy", "")
    existing["closedAt"] = _now()
    if "effectivenessCheck" in body:
        existing["effectivenessCheck"] = body["effectivenessCheck"]
    existing["updatedAt"] = _now()
    return _put(ws, "capa", capa_id, existing)


# ─── Inspection Plan Templates ────────────────────────────────────────

def create_inspection_plan(ws, body):
    plan = {
        "id": _qms_id("INSP"),
        "title": body.get("title", ""),
        "productId": body.get("productId", ""),
        "productName": body.get("productName", ""),
        "checks": body.get("checks", []),
        "status": "Active",
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    return _put(ws, "inspection_plan", plan["id"], plan)

def list_inspection_plans(ws, page=1, page_size=50):
    return _paginated(ws, "inspection_plan", None, page, page_size)

def get_inspection_plan(ws, plan_id):
    return _get_one(ws, "inspection_plan", plan_id)

def update_inspection_plan(ws, plan_id, body):
    existing = _get_one(ws, "inspection_plan", plan_id)
    if not existing:
        return {"error": "Plan not found"}
    existing.update({k: v for k, v in body.items() if v is not None})
    existing["updatedAt"] = _now()
    return _put(ws, "inspection_plan", plan_id, existing)

def delete_inspection_plan(ws, plan_id):
    return _delete(ws, "inspection_plan", plan_id)

# ─── QMS Dashboard ───────────────────────────────────────────────────

def get_qms_dashboard(ws):
    """Return overview stats for QMS."""
    ncrs = list(collection("records").find({"workspaceId": ws, "kind": "ncr", "deletedAt": None}))
    capas = list(collection("records").find({"workspaceId": ws, "kind": "capa", "deletedAt": None}))

    open_ncrs = sum(1 for n in ncrs if n.get("payload", {}).get("status") == "Open")
    critical_ncrs = sum(1 for n in ncrs if n.get("payload", {}).get("severity") == "Critical")
    open_capas = sum(1 for c in capas if c.get("payload", {}).get("status") == "Open")
    overdue_capas = sum(1 for c in capas if c.get("payload", {}).get("status") in ("Open", "In Progress") and c.get("payload", {}).get("dueDate", "") < _now().split("T")[0])

    return {
        "totalNCRs": len(ncrs),
        "openNCRs": open_ncrs,
        "criticalNCRs": critical_ncrs,
        "totalCAPAs": len(capas),
        "openCAPAs": open_capas,
        "overdueCAPAs": overdue_capas,
        "complianceRate": round((len(ncrs) - open_ncrs) / len(ncrs) * 100, 1) if ncrs else 100,
    }
