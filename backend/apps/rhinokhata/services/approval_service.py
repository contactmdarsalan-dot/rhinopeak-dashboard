"""
Manufacturing Approval Workflow Service
========================================
Multi-authorisation approval chains for manufacturing documents:
Work Orders, BMR, Cost Cards, GRN, GDN.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.errors import AppError


VALID_DOC_TYPES = frozenset({
    "work_order", "bmr", "cost_card", "grn", "gdn",
})

DEFAULT_LEVELS = [
    {"level": 1, "role": "manager", "label": "Manager Approval"},
]


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _mfg_id(prefix: str = "APPR") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:12]}"


# ── helpers ──────────────────────────────────────────────────────────

def _next_level(approval: dict[str, Any]) -> int:
    levels = approval.get("levels", [])
    for i, level in enumerate(levels):
        if i >= 0 and not level.get("approved", False):
            return level.get("level", i + 1)
    return len(levels)


def _all_levels_approved(approval: dict[str, Any]) -> bool:
    return all(lvl.get("approved", False) for lvl in approval.get("levels", []))


def _current_level_info(approval: dict[str, Any]) -> dict[str, Any]:
    target = _next_level(approval)
    for level in approval.get("levels", []):
        if level["level"] == target:
            return dict(level)
    return {}


def _default_config(document_type: str) -> dict[str, Any]:
    return {
        "documentType": document_type,
        "enabled": True,
        "levels": [dict(lvl) for lvl in DEFAULT_LEVELS],
    }


# ── config ───────────────────────────────────────────────────────────

def get_approval_config(ws: str, document_type: str) -> dict[str, Any]:
    if document_type not in VALID_DOC_TYPES:
        raise AppError(400, f"Invalid document type '{document_type}'. Valid: {', '.join(sorted(VALID_DOC_TYPES))}.")
    doc = collection("records").find_one({
        "workspaceId": ws,
        "kind": "approval_configs",
        "payload.documentType": document_type,
        "deletedAt": None,
    })
    if not doc:
        return _default_config(document_type)
    return dict(doc.get("payload", {}))


def set_approval_config(ws: str, document_type: str, config: dict[str, Any]) -> dict[str, Any]:
    if document_type not in VALID_DOC_TYPES:
        raise AppError(400, f"Invalid document type '{document_type}'. Valid: {', '.join(sorted(VALID_DOC_TYPES))}.")
    levels_raw = config.get("levels", [])
    if not levels_raw:
        raise AppError(400, "At least one approval level is required.")
    levels = []
    for i, lvl in enumerate(levels_raw):
        role = str(lvl.get("role", "")).strip()
        label = str(lvl.get("label", "")).strip()
        if not role:
            raise AppError(400, f"Level {i + 1} is missing 'role'.")
        levels.append({
            "level": int(lvl.get("level", i + 1)),
            "role": role,
            "label": label or f"{role.title()} Approval",
        })
    payload = {
        "documentType": document_type,
        "enabled": bool(config.get("enabled", True)),
        "levels": levels,
    }
    now = _now()
    existing = collection("records").find_one({
        "workspaceId": ws,
        "kind": "approval_configs",
        "payload.documentType": document_type,
        "deletedAt": None,
    })
    if existing:
        record_id = existing["id"]
        payload.setdefault("createdAt", existing.get("payload", {}).get("createdAt", now))
    else:
        record_id = _mfg_id("CFG")
        payload["createdAt"] = now
    payload["id"] = record_id
    payload["updatedAt"] = now
    collection("records").update_one(
        {"workspaceId": ws, "kind": "approval_configs", "payload.documentType": document_type},
        {
            "$set": {
                "workspaceId": ws,
                "kind": "approval_configs",
                "id": record_id,
                "payload": payload,
                "updatedAt": now,
            },
            "$setOnInsert": {"createdAt": now},
        },
        upsert=True,
    )
    return payload


# ── approval records ─────────────────────────────────────────────────

def submit_for_approval(ws: str, document_type: str, document_id: str, submitted_by: str) -> dict[str, Any]:
    if document_type not in VALID_DOC_TYPES:
        raise AppError(400, f"Invalid document type '{document_type}'.")
    if not document_id:
        raise AppError(400, "documentId is required.")
    config = get_approval_config(ws, document_type)
    if not config.get("enabled", True):
        raise AppError(400, f"Approval workflow is disabled for '{document_type}'.")
    existing = collection("records").find_one({
        "workspaceId": ws,
        "kind": "approval_records",
        "payload.documentType": document_type,
        "payload.documentId": document_id,
        "payload.status": {"$in": ["Pending", "Approved"]},
        "deletedAt": None,
    })
    if existing:
        raise AppError(409, f"An active approval record already exists for this {document_type} ({existing['id']}).")
    levels = []
    for lvl in config.get("levels", []):
        levels.append({
            "level": lvl["level"],
            "role": lvl["role"],
            "label": lvl.get("label", ""),
            "approved": False,
            "approvedBy": None,
            "approvedAt": None,
            "comments": "",
        })
    now = _now()
    payload = {
        "id": _mfg_id("APPR"),
        "workspaceId": ws,
        "documentType": document_type,
        "documentId": document_id,
        "status": "Pending",
        "submittedBy": submitted_by,
        "submittedAt": now,
        "levels": levels,
        "currentLevel": 1,
        "rejectedBy": None,
        "rejectedAt": None,
        "rejectionReason": "",
        "createdAt": now,
        "updatedAt": now,
    }
    collection("records").insert_one({
        "workspaceId": ws,
        "kind": "approval_records",
        "id": payload["id"],
        "payload": payload,
        "createdAt": now,
        "updatedAt": now,
    })
    return payload


def approve_document(ws: str, approval_id: str, approved_by: str, comments: str = "") -> dict[str, Any]:
    doc = collection("records").find_one({"workspaceId": ws, "kind": "approval_records", "id": approval_id, "deletedAt": None})
    if not doc:
        raise AppError(404, "Approval record not found.")
    payload = dict(doc.get("payload", {}))
    if payload.get("status") == "Approved":
        raise AppError(400, "Document is already fully approved.")
    if payload.get("status") == "Rejected":
        raise AppError(400, "Document has been rejected and cannot be approved.")
    current = _next_level(payload)
    if current >= len(payload.get("levels", [])):
        raise AppError(400, "All levels are already approved.")
    now = _now()
    result = collection("records").update_one(
        {"workspaceId": ws, "kind": "approval_records", "id": approval_id, "payload.status": "Pending", "deletedAt": None},
        {"$set": {
            f"payload.levels.{current - 1}.approved": True,
            f"payload.levels.{current - 1}.approvedBy": approved_by,
            f"payload.levels.{current - 1}.approvedAt": now,
            f"payload.levels.{current - 1}.comments": comments,
            "payload.updatedAt": now,
        }},
    )
    if result.modified_count == 0:
        raise AppError(400, "Could not approve; the document may have been updated concurrently.")
    updated = collection("records").find_one({"workspaceId": ws, "kind": "approval_records", "id": approval_id, "deletedAt": None})
    payload = dict(updated.get("payload", {})) if updated else {}
    if _all_levels_approved(payload):
        collection("records").update_one(
            {"workspaceId": ws, "kind": "approval_records", "id": approval_id},
            {"$set": {"payload.status": "Approved", "payload.currentLevel": len(payload.get("levels", [])), "payload.updatedAt": now}},
        )
        payload["status"] = "Approved"
        payload["currentLevel"] = len(payload.get("levels", []))
    else:
        next_lvl = _next_level(payload)
        collection("records").update_one(
            {"workspaceId": ws, "kind": "approval_records", "id": approval_id},
            {"$set": {"payload.currentLevel": next_lvl, "payload.updatedAt": now}},
        )
        payload["currentLevel"] = next_lvl
    payload["updatedAt"] = now
    return payload


def reject_document(ws: str, approval_id: str, rejected_by: str, reason: str) -> dict[str, Any]:
    if not reason:
        raise AppError(400, "Rejection reason is required.")
    now = _now()
    result = collection("records").update_one(
        {"workspaceId": ws, "kind": "approval_records", "id": approval_id, "payload.status": "Pending", "deletedAt": None},
        {"$set": {"payload.status": "Rejected", "payload.rejectedBy": rejected_by, "payload.rejectedAt": now, "payload.rejectionReason": reason, "payload.updatedAt": now}},
    )
    if result.modified_count == 0:
        doc = collection("records").find_one({"workspaceId": ws, "kind": "approval_records", "id": approval_id, "deletedAt": None})
        if not doc:
            raise AppError(404, "Approval record not found.")
        payload = dict(doc.get("payload", {}))
        if payload.get("status") == "Approved":
            raise AppError(400, "Document is already approved and cannot be rejected.")
        if payload.get("status") == "Rejected":
            raise AppError(400, "Document has already been rejected.")
        raise AppError(400, "Could not reject; the document may have been modified concurrently.")
    doc = collection("records").find_one({"workspaceId": ws, "kind": "approval_records", "id": approval_id, "deletedAt": None})
    return dict(doc.get("payload", {})) if doc else {}


def get_approval_status(ws: str, document_type: str, document_id: str) -> dict[str, Any]:
    if document_type not in VALID_DOC_TYPES:
        raise AppError(400, f"Invalid document type '{document_type}'.")
    doc = collection("records").find_one({
        "workspaceId": ws,
        "kind": "approval_records",
        "payload.documentType": document_type,
        "payload.documentId": document_id,
        "deletedAt": None,
    })
    if not doc:
        return {
            "documentType": document_type,
            "documentId": document_id,
            "status": "Not Submitted",
            "approvalRecord": None,
        }
    payload = dict(doc.get("payload", {}))
    return {
        "documentType": document_type,
        "documentId": document_id,
        "status": payload.get("status", "Unknown"),
        "currentLevel": payload.get("currentLevel"),
        "levels": payload.get("levels", []),
        "approvalRecord": {
            "id": payload.get("id", ""),
            "submittedBy": payload.get("submittedBy", ""),
            "submittedAt": payload.get("submittedAt", ""),
            "rejectedBy": payload.get("rejectedBy"),
            "rejectedAt": payload.get("rejectedAt"),
            "rejectionReason": payload.get("rejectionReason", ""),
        },
    }


def list_pending_approvals(ws: str, role: str | None = None,
                           page: int = 1, page_size: int = 50) -> dict[str, Any]:
    page = max(1, int(page or 1))
    page_size = min(200, max(1, int(page_size or 50)))
    match: dict[str, Any] = {
        "workspaceId": ws,
        "kind": "approval_records",
        "payload.status": "Pending",
        "deletedAt": None,
    }
    if role:
        match["payload.levels"] = {
            "$elemMatch": {"role": role, "approved": False},
        }
    total = collection("records").count_documents(match)
    offset = (page - 1) * page_size
    rows = list(
        collection("records")
        .find(match)
        .sort("createdAt", -1)
        .skip(offset)
        .limit(page_size)
    )
    return {
        "approvals": [dict(r.get("payload", {})) for r in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": (total + page_size - 1) // page_size if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }


def list_approval_history(ws: str, document_type: str | None = None,
                          page: int = 1, page_size: int = 50) -> dict[str, Any]:
    page = max(1, int(page or 1))
    page_size = min(200, max(1, int(page_size or 50)))
    match: dict[str, Any] = {
        "workspaceId": ws,
        "kind": "approval_records",
        "deletedAt": None,
    }
    if document_type:
        if document_type not in VALID_DOC_TYPES:
            raise AppError(400, f"Invalid document type '{document_type}'.")
        match["payload.documentType"] = document_type
    total = collection("records").count_documents(match)
    offset = (page - 1) * page_size
    rows = list(
        collection("records")
        .find(match)
        .sort("updatedAt", -1)
        .skip(offset)
        .limit(page_size)
    )
    return {
        "approvals": [dict(r.get("payload", {})) for r in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": (total + page_size - 1) // page_size if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }
