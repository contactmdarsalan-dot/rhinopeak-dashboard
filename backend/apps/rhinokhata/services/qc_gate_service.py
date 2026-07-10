"""
QC Gatekeeping Service — Quarantine workflow, QC tickets, pass/fail disposition
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection

def _now():
    return datetime.now(timezone.utc).isoformat()

def _qid(prefix="QC"):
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

def _find_quarantine_bin(ws):
    """Find the workspace's quarantine bin. Create one if none exists."""
    bin_doc = collection("records").find_one({
        "workspaceId": ws, "kind": "bins",
        "payload.binType": "quarantine", "deletedAt": None,
    })
    if bin_doc:
        return dict(bin_doc.get("payload", {}))
    return None

def _update_batch_qc_status(ws, batch_id, qc_status):
    collection("batches").update_one(
        {"workspaceId": ws, "batchId": batch_id},
        {"$set": {"qcStatus": qc_status, "updatedAt": _now()}},
    )

# ─── GRN arrives -> quarantine ─────────────────────────────────────

def grn_receive_to_quarantine(ws, grn_payload):
    """
    When GRN is created, route incoming goods to quarantine.
    Returns the GRN with qcStatus=quarantined.
    """
    grn_id = grn_payload.get("id", "")
    if not grn_id:
        raise AppError(400, "GRN ID required.")
    quarantine_bin = _find_quarantine_bin(ws)
    if not quarantine_bin:
        raise AppError(400, "No quarantine bin configured. Create a zone with zoneType=quarantine first.")
    grn_payload["qcStatus"] = "quarantined"
    grn_payload["quarantineBinId"] = quarantine_bin.get("id", "")
    grn_payload["updatedAt"] = _now()
    _put(ws, "grns", grn_id, grn_payload)
    for item in grn_payload.get("items", []):
        batch_id = item.get("batchId", "")
        if batch_id:
            _update_batch_qc_status(ws, batch_id, "quarantined")
    return {"grn": grn_payload, "status": "quarantined"}

# ─── QC Ticket ─────────────────────────────────────────────────────

def create_qc_ticket(ws, payload):
    grn_id = str(payload.get("grnId", "")).strip()
    batch_id = str(payload.get("batchId", "")).strip()
    product_id = str(payload.get("productId", "")).strip()
    if not grn_id or not batch_id or not product_id:
        raise AppError(400, "grnId, batchId, and productId are required.")
    doc = {
        "id": _qid("QT"),
        "grnId": grn_id,
        "batchId": batch_id,
        "productId": product_id,
        "productName": str(payload.get("productName", "")).strip(),
        "inspector": str(payload.get("inspector", "")).strip(),
        "sampleSize": float(payload.get("sampleSize", 0)),
        "testResults": payload.get("testResults", []),
        "status": "Open",
        "disposition": "",
        "rejectedQty": 0,
        "passedQty": float(payload.get("sampleSize", 0)),
        "notes": str(payload.get("notes", "")).strip(),
        "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "qc_tickets", doc["id"], doc)
    return {"qcTicket": doc}

def list_qc_tickets(ws, status=None, page=1, page_size=50):
    filt = {}
    if status:
        filt["payload.status"] = status
    return _paginated(ws, "qc_tickets", "qcTickets", page=page, page_size=page_size, extra_filter=filt)

def get_qc_ticket(ws, ticket_id):
    doc = _get(ws, "qc_tickets", ticket_id)
    if not doc:
        raise AppError(404, "QC ticket not found.")
    return {"qcTicket": doc}

def update_qc_ticket(ws, ticket_id, payload):
    existing = _get(ws, "qc_tickets", ticket_id)
    if not existing:
        raise AppError(404, "QC ticket not found.")
    allowed = {"inspector", "sampleSize", "testResults", "notes"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put(ws, "qc_tickets", ticket_id, updated)
    return {"qcTicket": updated}

def close_qc_ticket(ws, ticket_id, disposition, payload=None):
    existing = _get(ws, "qc_tickets", ticket_id)
    if not existing:
        raise AppError(404, "QC ticket not found.")
    payload = payload or {}
    if disposition not in ("Passed", "Rejected", "Partial"):
        raise AppError(400, "Disposition must be Passed, Rejected, or Partial.")
    batch_id = existing.get("batchId", "")
    product_id = existing.get("productId", "")
    if disposition == "Passed":
        _update_batch_qc_status(ws, batch_id, "approved")
        grn_id = existing.get("grnId", "")
        _update_grn_qc_status(ws, grn_id, "approved")
    elif disposition == "Rejected":
        _update_batch_qc_status(ws, batch_id, "rejected")
        grn_id = existing.get("grnId", "")
        _update_grn_qc_status(ws, grn_id, "rejected")
        rejected_qty = float(existing.get("sampleSize", 0))
        _update_batch_quantity(ws, batch_id, -rejected_qty, "qc_rejection")
    else:
        passed = float(payload.get("passedQty", 0))
        rejected = float(payload.get("rejectedQty", 0))
        _update_batch_qc_status(ws, batch_id, "partial")
        if rejected > 0:
            _update_batch_quantity(ws, batch_id, -rejected, "qc_partial_rejection")
    updated = {
        **existing, "status": "Closed", "disposition": disposition,
        "closedAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "qc_tickets", ticket_id, updated)
    return {"qcTicket": updated, "disposition": disposition}

def _update_grn_qc_status(ws, grn_id, qc_status):
    grn = _get(ws, "grns", grn_id) if grn_id else None
    if grn:
        grn["qcStatus"] = qc_status
        grn["updatedAt"] = _now()
        _put(ws, "grns", grn_id, grn)

def _update_batch_quantity(ws, batch_id, delta, reason):
    batch = collection("batches").find_one({"workspaceId": ws, "batchId": batch_id})
    if batch:
        new_qty = max(0, float(batch.get("quantity", 0)) + delta)
        collection("batches").update_one(
            {"batchId": batch_id},
            {"$set": {"quantity": new_qty, "updatedAt": _now()}},
        )

def get_qc_dashboard(ws):
    """Overview stats for QC."""
    total = collection("records").count_documents({"workspaceId": ws, "kind": "qc_tickets", "deletedAt": None})
    open_qty = collection("records").count_documents({"workspaceId": ws, "kind": "qc_tickets", "payload.status": "Open", "deletedAt": None})
    passed = collection("records").count_documents({"workspaceId": ws, "kind": "qc_tickets", "payload.disposition": "Passed", "deletedAt": None})
    rejected = collection("records").count_documents({"workspaceId": ws, "kind": "qc_tickets", "payload.disposition": "Rejected", "deletedAt": None})
    quarantined = collection("batches").count_documents({"workspaceId": ws, "qcStatus": "quarantined"})
    return {
        "totalTickets": total, "openTickets": open_qty,
        "passed": passed, "rejected": rejected,
        "quarantinedBatches": quarantined,
    }
