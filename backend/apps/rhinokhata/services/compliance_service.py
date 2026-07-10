"""
ISO/GMP Compliance Service — Document control, e-signatures, audit trails
"""
from __future__ import annotations
from typing import Any
from datetime import datetime, timezone
from uuid import uuid4

from apps.rhinokhata.lib.mongo import collection

def _now():
    return datetime.now(timezone.utc).isoformat()

def _comp_id(prefix="COMP"):
    return f"{prefix}-{uuid4().hex[:8].upper()}"

# ─── Document Control ────────────────────────────────────────────────

def create_document(ws, body):
    doc = {
        "id": _comp_id("DOC"),
        "title": body.get("title", ""),
        "documentType": body.get("documentType", "SOP"),
        "documentNumber": body.get("documentNumber", ""),
        "revision": int(body.get("revision", 1)),
        "department": body.get("department", "Production"),
        "description": body.get("description", ""),
        "content": body.get("content", ""),
        "status": body.get("status", "Draft"),
        "author": body.get("author", ""),
        "reviewer": body.get("reviewer", ""),
        "approver": body.get("approver", ""),
        "effectiveDate": body.get("effectiveDate", ""),
        "reviewDate": body.get("reviewDate", ""),
        "tags": body.get("tags", []),
        "changeHistory": [{"revision": 1, "date": _now(), "change": "Initial version", "author": body.get("author", "")}],
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("records").update_one(
        {"workspaceId": ws, "kind": "compliance_document", "id": doc["id"]},
        {"$set": {"workspaceId": ws, "kind": "compliance_document", "id": doc["id"], "payload": doc, "createdAt": _now(), "updatedAt": _now(), "deletedAt": None}},
        upsert=True,
    )
    return {"document": doc}

def list_documents(ws, doc_type=None, status=None, page=1, page_size=50):
    query = {"workspaceId": ws, "kind": "compliance_document", "deletedAt": None}
    if doc_type: query["payload.documentType"] = doc_type
    if status: query["payload.status"] = status
    total = collection("records").count_documents(query)
    docs = list(collection("records").find(query).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    items = [r.get("payload", {}) for r in docs]
    return {"documents": items, "total": total, "page": page, "pageSize": page_size}

def get_document(ws, doc_id):
    doc = collection("records").find_one({"workspaceId": ws, "kind": "compliance_document", "id": doc_id, "deletedAt": None})
    return doc.get("payload", {}) if doc else {"error": "Document not found"}

def update_document(ws, doc_id, body):
    doc = collection("records").find_one({"workspaceId": ws, "kind": "compliance_document", "id": doc_id, "deletedAt": None})
    if not doc: return {"error": "Document not found"}
    p = doc.get("payload", {})
    for k in ("title", "documentType", "description", "content", "status", "reviewer", "approver", "tags", "department"):
        if k in body: p[k] = body[k]
    if "revision" in body and body["revision"] != p.get("revision"):
        p["revision"] = int(body["revision"])
        p["changeHistory"].append({"revision": p["revision"], "date": _now(), "change": body.get("changeDescription", "Updated"), "author": body.get("updatedBy", "")})
    p["updatedAt"] = _now()
    collection("records").update_one(
        {"_id": doc["_id"]},
        {"$set": {"payload": p, "updatedAt": _now()}},
    )
    return {"document": p}

def delete_document(ws, doc_id):
    collection("records").update_one(
        {"workspaceId": ws, "kind": "compliance_document", "id": doc_id},
        {"$set": {"deletedAt": _now(), "updatedAt": _now()}},
    )
    return {"ok": True}

# ─── E-Signatures ────────────────────────────────────────────────────

def create_esignature(ws, body):
    sig = {
        "id": _comp_id("ESIG"),
        "documentId": body.get("documentId", ""),
        "documentTitle": body.get("documentTitle", ""),
        "signerName": body.get("signerName", ""),
        "signerRole": body.get("signerRole", ""),
        "signatureType": body.get("signatureType", "Review"),
        "comments": body.get("comments", ""),
        "signedAt": _now(),
        "ipAddress": body.get("ipAddress", ""),
        "createdAt": _now(),
    }
    collection("records").update_one(
        {"workspaceId": ws, "kind": "esignature", "id": sig["id"]},
        {"$set": {"workspaceId": ws, "kind": "esignature", "id": sig["id"], "payload": sig, "createdAt": _now(), "updatedAt": _now(), "deletedAt": None}},
        upsert=True,
    )
    return {"esignature": sig}

def list_esignatures(ws, document_id=None, page=1, page_size=50):
    query = {"workspaceId": ws, "kind": "esignature", "deletedAt": None}
    if document_id: query["payload.documentId"] = document_id
    total = collection("records").count_documents(query)
    sigs = list(collection("records").find(query).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"esignatures": [r.get("payload", {}) for r in sigs], "total": total, "page": page, "pageSize": page_size}

# ─── Compliance Checklists ───────────────────────────────────────────

def create_checklist(ws, body):
    cl = {
        "id": _comp_id("CHKL"),
        "title": body.get("title", ""),
        "area": body.get("area", "GMP"),
        "items": body.get("items", []),
        "status": "Active",
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("records").update_one(
        {"workspaceId": ws, "kind": "compliance_checklist", "id": cl["id"]},
        {"$set": {"workspaceId": ws, "kind": "compliance_checklist", "id": cl["id"], "payload": cl, "createdAt": _now(), "updatedAt": _now(), "deletedAt": None}},
        upsert=True,
    )
    return {"checklist": cl}

def list_checklists(ws, area=None, page=1, page_size=50):
    query = {"workspaceId": ws, "kind": "compliance_checklist", "deletedAt": None}
    if area: query["payload.area"] = area
    total = collection("records").count_documents(query)
    items = list(collection("records").find(query).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"checklists": [r.get("payload", {}) for r in items], "total": total, "page": page, "pageSize": page_size}

def get_checklist(ws, checklist_id):
    doc = collection("records").find_one({"workspaceId": ws, "kind": "compliance_checklist", "id": checklist_id, "deletedAt": None})
    return doc.get("payload", {}) if doc else {"error": "Checklist not found"}

def submit_checklist_result(ws, checklist_id, body):
    """Submit an audit/checklist result (completed checklist with pass/fail)."""
    result_id = _comp_id("AUDR")
    result = {
        "id": result_id,
        "checklistId": checklist_id,
        "checklistTitle": body.get("checklistTitle", ""),
        "area": body.get("area", ""),
        "auditor": body.get("auditor", ""),
        "auditDate": body.get("auditDate", _now().split("T")[0]),
        "department": body.get("department", ""),
        "responses": body.get("responses", []),
        "overallStatus": body.get("overallStatus", "Pass"),
        "correctiveActions": body.get("correctiveActions", ""),
        "score": float(body.get("score", 100)),
        "createdAt": _now(),
    }
    collection("records").update_one(
        {"workspaceId": ws, "kind": "compliance_audit", "id": result_id},
        {"$set": {"workspaceId": ws, "kind": "compliance_audit", "id": result_id, "payload": result, "createdAt": _now(), "updatedAt": _now(), "deletedAt": None}},
        upsert=True,
    )
    return {"auditResult": result}

def list_audit_results(ws, area=None, page=1, page_size=50):
    query = {"workspaceId": ws, "kind": "compliance_audit", "deletedAt": None}
    if area: query["payload.area"] = area
    total = collection("records").count_documents(query)
    items = list(collection("records").find(query).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"auditResults": [r.get("payload", {}) for r in items], "total": total, "page": page, "pageSize": page_size}

# ─── Compliance Dashboard ────────────────────────────────────────────

def get_compliance_dashboard(ws):
    """Overview stats for compliance."""
    docs = list(collection("records").find({"workspaceId": ws, "kind": "compliance_document", "deletedAt": None}))
    audits = list(collection("records").find({"workspaceId": ws, "kind": "compliance_audit", "deletedAt": None}))
    sop_count = sum(1 for d in docs if d.get("payload", {}).get("documentType") == "SOP")
    approved_docs = sum(1 for d in docs if d.get("payload", {}).get("status") == "Approved")
    draft_docs = sum(1 for d in docs if d.get("payload", {}).get("status") == "Draft")
    passed_audits = sum(1 for a in audits if a.get("payload", {}).get("overallStatus") == "Pass")
    total_audits = len(audits)
    return {
        "totalDocuments": len(docs),
        "sopCount": sop_count,
        "approvedDocuments": approved_docs,
        "draftDocuments": draft_docs,
        "totalAudits": total_audits,
        "passedAudits": passed_audits,
        "auditPassRate": round(passed_audits/total_audits*100, 1) if total_audits else 100,
    }
