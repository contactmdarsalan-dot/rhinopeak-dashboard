"""
Manufacturing ERP Service — Phase 1: Foundation
================================================
Data models: WorkCenter, BOM (Bill of Materials), Routing,
WorkOrder, BatchRecord (BMR), StandardCostCard, GRN, GDN.
"""
from __future__ import annotations

import uuid
from datetime import date, datetime, timezone
from typing import Any

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.errors import AppError


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _parse_date_str(s: str | None) -> date | None:
    if not s:
        return None
    try:
        return datetime.strptime(s.strip(), "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


def _mfg_id(prefix: str = "MFG") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:12]}"


def _get_record(ws: str, kind: str, record_id: str) -> dict[str, Any] | None:
    doc = collection("records").find_one({"workspaceId": ws, "kind": kind, "id": record_id, "deletedAt": None})
    return dict(doc.get("payload", {})) if doc else None


def _audit_log(ws: str, kind: str, record_id: str, action: str, changes: dict[str, Any] | None = None) -> None:
    collection("records").insert_one({
        "workspaceId": ws,
        "kind": "manufacturing_audit",
        "id": f"AUDIT-{uuid.uuid4().hex[:12]}",
        "payload": {
            "targetKind": kind,
            "targetId": record_id,
            "action": action,
            "changes": changes or {},
            "timestamp": _now(),
        },
        "createdAt": _now(),
        "updatedAt": _now(),
    })


def _put_record(ws: str, kind: str, payload: dict[str, Any]) -> dict[str, Any]:
    now = _now()
    record_id = str(payload.get("id") or _mfg_id())
    existing = collection("records").find_one({"workspaceId": ws, "kind": kind, "id": record_id})
    if existing:
        payload.setdefault("createdAt", existing.get("payload", {}).get("createdAt", now))
    payload["id"] = record_id
    payload["updatedAt"] = now
    payload.setdefault("createdAt", now)
    collection("records").update_one(
        {"workspaceId": ws, "kind": kind, "id": record_id},
        {
            "$set": {
                "workspaceId": ws,
                "kind": kind,
                "id": record_id,
                "payload": payload,
                "updatedAt": now,
            },
            "$setOnInsert": {"createdAt": now},
        },
        upsert=True,
    )
    _audit_log(ws, kind, record_id, "created" if not existing else "updated", {k: v for k, v in payload.items() if k in ("status", "revisionNo", "version")})
    return payload


def _list_records(ws: str, kind: str) -> list[dict[str, Any]]:
    return [
        dict(row.get("payload", {}))
        for row in collection("records")
        .find({"workspaceId": ws, "kind": kind, "deletedAt": None})
        .sort("createdAt", -1)
    ]


def _get_records_by_kind_and_id_list(ws: str, kind: str, ids: list[str]) -> list[dict[str, Any]]:
    if not ids:
        return []
    rows = list(
        collection("records")
        .find({"workspaceId": ws, "kind": kind, "id": {"$in": ids}, "deletedAt": None})
    )
    return [dict(r.get("payload", {})) for r in rows]


def _delete_record(ws: str, kind: str, record_id: str) -> None:
    collection("records").update_one(
        {"workspaceId": ws, "kind": kind, "id": record_id},
        {"$set": {"deletedAt": _now()}},
    )


def _paginated(ws: str, kind: str, data_key: str | None = None,
                page: int = 1, page_size: int = 50,
                extra_filter: dict[str, Any] | None = None) -> dict[str, Any]:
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


# ═══ Work Center ═════════════════════════════════════════════════════

def create_work_center(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    name = str(payload.get("name", "")).strip()
    if not name:
        raise AppError(400, "Work center name is required.")
    code = str(payload.get("code", "")).strip() or f"WC-{uuid.uuid4().hex[:6].upper()}"
    doc = {
        "id": _mfg_id("WC"), "code": code, "name": name,
        "department": str(payload.get("department", "")).strip(),
        "location": str(payload.get("location", "")).strip(),
        "description": str(payload.get("description", "")).strip(),
        "capacityPerShift": float(payload.get("capacityPerShift", 0)),
        "capacityUnit": str(payload.get("capacityUnit", "hours")).strip(),
        "active": True, "createdAt": _now(), "updatedAt": _now(),
    }
    _put_record(ws, "work_centers", doc)
    return {"workCenter": doc}


def list_work_centers(ws: str, page: int = 1, page_size: int = 50) -> dict[str, Any]:
    return _paginated(ws, "work_centers", "workCenters", page=page, page_size=page_size)


def get_work_center(ws: str, wc_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "work_centers", wc_id)
    if not doc:
        raise AppError(404, "Work center not found.")
    return {"workCenter": doc}


def update_work_center(ws: str, wc_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "work_centers", wc_id)
    if not existing:
        raise AppError(404, "Work center not found.")
    allowed = {"code", "name", "department", "location", "description",
               "capacityPerShift", "capacityUnit", "active"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "work_centers", updated)
    return {"workCenter": updated}


def delete_work_center(ws: str, wc_id: str) -> dict[str, bool]:
    _delete_record(ws, "work_centers", wc_id)
    return {"ok": True}


# ═══ BOM ═══════════════════════════════════════════════════════════════

def create_bom(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    product_id = str(payload.get("productId", "")).strip()
    if not product_id:
        raise AppError(400, "Product ID is required.")
    product_name = str(payload.get("productName", "")).strip() or product_id
    version = str(payload.get("version", "1.0")).strip()
    items = []
    for i, item in enumerate(payload.get("items", [])):
        if not str(item.get("componentId", "")).strip():
            raise AppError(400, f"BOM item #{i + 1} is missing componentId.")
        items.append({
            "componentId": str(item.get("componentId", "")).strip(),
            "componentName": str(item.get("componentName", str(item.get("componentId", "")))).strip(),
            "quantity": float(item.get("quantity", 1)),
            "unit": str(item.get("unit", "pcs")).strip(),
            "scrapPercent": float(item.get("scrapPercent", 0)),
        })
    doc = {
        "id": _mfg_id("BOM"), "productId": product_id,
        "productName": product_name, "version": version,
        "description": str(payload.get("description", "")).strip(),
        "items": items, "revisionNo": int(payload.get("revisionNo", 1)),
        "status": str(payload.get("status", "Draft")).strip(),
        "effectiveDate": str(payload.get("effectiveDate", "")).strip(),
        "createdAt": _now(), "updatedAt": _now(),
    }
    _put_record(ws, "boms", doc)
    return {"bom": doc}


def list_boms(ws: str, page: int = 1, page_size: int = 50) -> dict[str, Any]:
    return _paginated(ws, "boms", "boms", page=page, page_size=page_size)


def get_bom(ws: str, bom_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "boms", bom_id)
    if not doc:
        raise AppError(404, "BOM not found.")
    return {"bom": doc}


def update_bom(ws: str, bom_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "boms", bom_id)
    if not existing:
        raise AppError(404, "BOM not found.")
    allowed = {"productId", "productName", "version", "description",
               "items", "revisionNo", "status", "effectiveDate"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "boms", updated)
    return {"bom": updated}


def delete_bom(ws: str, bom_id: str) -> dict[str, bool]:
    _delete_record(ws, "boms", bom_id)
    return {"ok": True}


def where_used(ws: str, component_id: str) -> dict[str, Any]:
    if not component_id:
        raise AppError(400, "Component ID is required.")
    result = []
    for bom in _list_records(ws, "boms"):
        for item in bom.get("items", []):
            if str(item.get("componentId", "")) == component_id:
                result.append({
                    "bomId": bom["id"],
                    "productId": bom["productId"],
                    "productName": bom["productName"],
                    "version": bom.get("version", ""),
                    "qtyPerUnit": item.get("quantity", 1),
                    "unit": item.get("unit", "pcs"),
                })
    return {"componentId": component_id, "usedIn": result}


# ═══ Routing ═══════════════════════════════════════════════════════════

def create_routing(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    product_id = str(payload.get("productId", "")).strip()
    if not product_id:
        raise AppError(400, "Product ID is required.")
    product_name = str(payload.get("productName", "")).strip() or product_id
    version = str(payload.get("version", "1.0")).strip()
    operations = []
    for i, op in enumerate(payload.get("operations", [])):
        if not str(op.get("operationId", "")).strip():
            raise AppError(400, f"Routing operation #{i + 1} is missing operationId.")
        operations.append({
            "operationId": str(op.get("operationId", "")).strip(),
            "operationName": str(op.get("operationName", "")).strip(),
            "workCenterId": str(op.get("workCenterId", "")).strip(),
            "workCenterName": str(op.get("workCenterName", "")).strip(),
            "setupTime": float(op.get("setupTime", 0)),
            "runTimePerUnit": float(op.get("runTimePerUnit", 0)),
            "queueTime": float(op.get("queueTime", 0)),
            "waitTime": float(op.get("waitTime", 0)),
            "description": str(op.get("description", "")).strip(),
        })
    doc = {
        "id": _mfg_id("RTG"), "productId": product_id,
        "productName": product_name, "version": version,
        "description": str(payload.get("description", "")).strip(),
        "operations": operations,
        "revisionNo": int(payload.get("revisionNo", 1)),
        "status": str(payload.get("status", "Draft")).strip(),
        "effectiveDate": str(payload.get("effectiveDate", "")).strip(),
        "active": True, "createdAt": _now(), "updatedAt": _now(),
    }
    _put_record(ws, "routings", doc)
    return {"routing": doc}


def list_routings(ws: str, page: int = 1, page_size: int = 50) -> dict[str, Any]:
    return _paginated(ws, "routings", "routings", page=page, page_size=page_size)


def get_routing(ws: str, routing_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "routings", routing_id)
    if not doc:
        raise AppError(404, "Routing not found.")
    return {"routing": doc}


def update_routing(ws: str, routing_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "routings", routing_id)
    if not existing:
        raise AppError(404, "Routing not found.")
    allowed = {"productId", "productName", "version", "description",
               "operations", "revisionNo", "status", "effectiveDate", "active"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "routings", updated)
    return {"routing": updated}


def delete_routing(ws: str, routing_id: str) -> dict[str, bool]:
    _delete_record(ws, "routings", routing_id)
    return {"ok": True}


# ═══ Work Order ════════════════════════════════════════════════════════

def create_work_order(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    wo_number = str(payload.get("woNumber", "")).strip()
    if not wo_number:
        raise AppError(400, "Work order number is required.")
    product_id = str(payload.get("productId", "")).strip()
    if not product_id:
        raise AppError(400, "Product ID is required.")
    product_name = str(payload.get("productName", "")).strip() or product_id
    operations = []
    for i, op in enumerate(payload.get("operations", [])):
        operations.append({
            "operationId": str(op.get("operationId", "")).strip(),
            "operationName": str(op.get("operationName", "")).strip(),
            "workCenterId": str(op.get("workCenterId", "")).strip(),
            "workCenterName": str(op.get("workCenterName", "")).strip(),
            "setupTime": float(op.get("setupTime", 0)),
            "runTimePerUnit": float(op.get("runTimePerUnit", 0)),
            "queueTime": float(op.get("queueTime", 0)),
            "waitTime": float(op.get("waitTime", 0)),
            "status": str(op.get("status", "Pending")).strip(),
        })
    now = _now()
    doc = {
        "id": _mfg_id("WO"), "woNumber": wo_number,
        "productId": product_id, "productName": product_name,
        "quantity": float(payload.get("quantity", 1)),
        "unit": str(payload.get("unit", "pcs")).strip(),
        "bomId": str(payload.get("bomId", "")).strip(),
        "routingId": str(payload.get("routingId", "")).strip(),
        "dueDate": str(payload.get("dueDate", "")).strip(),
        "startDate": str(payload.get("startDate", "")).strip(),
        "priority": str(payload.get("priority", "Medium")).strip(),
        "status": str(payload.get("status", "Draft")).strip(),
        "assignedTo": str(payload.get("assignedTo", "")).strip(),
        "notes": str(payload.get("notes", "")).strip(),
        "operations": operations,
        "createdAt": now, "updatedAt": now,
    }
    _put_record(ws, "work_orders", doc)
    return {"workOrder": doc}


def list_work_orders(ws: str, status: str | None = None,
                     page: int = 1, page_size: int = 50) -> dict[str, Any]:
    extra_filter: dict[str, Any] = {}
    if status:
        extra_filter["payload.status"] = status
    return _paginated(ws, "work_orders", "workOrders", page=page, page_size=page_size, extra_filter=extra_filter)


def get_work_order(ws: str, wo_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "work_orders", wo_id)
    if not doc:
        raise AppError(404, "Work order not found.")
    return {"workOrder": doc}


def update_work_order(ws: str, wo_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "work_orders", wo_id)
    if not existing:
        raise AppError(404, "Work order not found.")
    allowed = {"woNumber", "productId", "productName", "quantity", "unit",
               "bomId", "routingId", "dueDate", "startDate", "priority",
               "status", "assignedTo", "notes", "operations"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "work_orders", updated)
    return {"workOrder": updated}


def delete_work_order(ws: str, wo_id: str) -> dict[str, bool]:
    _delete_record(ws, "work_orders", wo_id)
    return {"ok": True}


# ═══ Batch Record (BMR) ════════════════════════════════════════════════

def create_batch_record(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    batch_no = str(payload.get("batchNo", "")).strip()
    if not batch_no:
        raise AppError(400, "Batch number is required.")
    product_id = str(payload.get("productId", "")).strip()
    if not product_id:
        raise AppError(400, "Product ID is required.")
    product_name = str(payload.get("productName", "")).strip() or product_id
    materials = []
    for i, mat in enumerate(payload.get("materials", [])):
        if not str(mat.get("materialId", "")).strip():
            raise AppError(400, f"BMR material #{i + 1} is missing materialId.")
        materials.append({
            "materialId": str(mat.get("materialId", "")).strip(),
            "materialName": str(mat.get("materialName", "")).strip(),
            "lotNo": str(mat.get("lotNo", "")).strip(),
            "expectedQty": float(mat.get("expectedQty", 0)),
            "actualQty": float(mat.get("actualQty", 0)),
            "unit": str(mat.get("unit", "kg")).strip(),
            "issuedBy": str(mat.get("issuedBy", "")).strip(),
            "issuedAt": str(mat.get("issuedAt", "")).strip(),
            "checkedBy": str(mat.get("checkedBy", "")).strip(),
        })
    signoffs = []
    for so in payload.get("signoffs", []):
        signoffs.append({
            "stepName": str(so.get("stepName", "")).strip(),
            "signedBy": str(so.get("signedBy", "")).strip(),
            "role": str(so.get("role", "")).strip(),
            "signedAt": str(so.get("signedAt", "")).strip(),
            "notes": str(so.get("notes", "")).strip(),
        })
    ipc_results = []
    for ipc in payload.get("ipcResults", []):
        ipc_results.append({
            "parameter": str(ipc.get("parameter", "")).strip(),
            "specification": str(ipc.get("specification", "")).strip(),
            "result": str(ipc.get("result", "")).strip(),
            "method": str(ipc.get("method", "")).strip(),
            "testedBy": str(ipc.get("testedBy", "")).strip(),
            "testedAt": str(ipc.get("testedAt", "")).strip(),
        })
    qa_holds = []
    for qh in payload.get("qaHolds", []):
        qa_holds.append({
            "holdDate": str(qh.get("holdDate", "")).strip(),
            "reason": str(qh.get("reason", "")).strip(),
            "releasedBy": str(qh.get("releasedBy", "")).strip(),
            "releasedAt": str(qh.get("releasedAt", "")).strip(),
            "notes": str(qh.get("notes", "")).strip(),
        })
    now = _now()
    doc = {
        "id": _mfg_id("BMR"), "batchNo": batch_no,
        "productId": product_id, "productName": product_name,
        "workOrderId": str(payload.get("workOrderId", "")).strip(),
        "batchSize": float(payload.get("batchSize", 0)),
        "unit": str(payload.get("unit", "kg")).strip(),
        "status": str(payload.get("status", "Draft")).strip(),
        "startDate": str(payload.get("startDate", "")).strip(),
        "endDate": str(payload.get("endDate", "")).strip(),
        "materials": materials, "signoffs": signoffs,
        "ipcResults": ipc_results, "qaHolds": qa_holds,
        "certificateOfAnalysis": str(payload.get("certificateOfAnalysis", "")).strip(),
        "createdAt": now, "updatedAt": now,
    }
    _put_record(ws, "batch_records", doc)
    return {"batchRecord": doc}


def list_batch_records(ws: str, page: int = 1, page_size: int = 50) -> dict[str, Any]:
    return _paginated(ws, "batch_records", "batchRecords", page=page, page_size=page_size)


def get_batch_record(ws: str, bmr_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "batch_records", bmr_id)
    if not doc:
        raise AppError(404, "Batch record not found.")
    return {"batchRecord": doc}


def update_batch_record(ws: str, bmr_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "batch_records", bmr_id)
    if not existing:
        raise AppError(404, "Batch record not found.")
    allowed = {"batchNo", "productId", "productName", "workOrderId",
               "batchSize", "unit", "status", "startDate", "endDate",
               "materials", "signoffs", "ipcResults", "qaHolds",
               "certificateOfAnalysis"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "batch_records", updated)
    return {"batchRecord": updated}


def delete_batch_record(ws: str, bmr_id: str) -> dict[str, bool]:
    _delete_record(ws, "batch_records", bmr_id)
    return {"ok": True}


# ═══ Standard Cost Card ════════════════════════════════════════════════

def create_standard_cost_card(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    product_id = str(payload.get("productId", "")).strip()
    if not product_id:
        raise AppError(400, "Product ID is required.")
    product_name = str(payload.get("productName", "")).strip() or product_id
    direct_materials = []
    for dm in payload.get("directMaterials", []):
        direct_materials.append({
            "materialId": str(dm.get("materialId", "")).strip(),
            "materialName": str(dm.get("materialName", "")).strip(),
            "quantity": float(dm.get("quantity", 0)),
            "unit": str(dm.get("unit", "pcs")).strip(),
            "unitCost": float(dm.get("unitCost", 0)),
            "totalCost": float(dm.get("totalCost", 0)),
        })
    now = _now()
    doc = {
        "id": _mfg_id("SCC"), "productId": product_id,
        "productName": product_name,
        "version": str(payload.get("version", "1.0")).strip(),
        "revisionNo": int(payload.get("revisionNo", 1)),
        "status": str(payload.get("status", "Draft")).strip(),
        "effectiveDate": str(payload.get("effectiveDate", "")).strip(),
        "directMaterials": direct_materials,
        "directLabor": float(payload.get("directLabor", 0)),
        "variableOverhead": float(payload.get("variableOverhead", 0)),
        "fixedOverhead": float(payload.get("fixedOverhead", 0)),
        "totalStandardCost": float(payload.get("totalStandardCost", 0)),
        "marginPercent": float(payload.get("marginPercent", 0)),
        "sellingPrice": float(payload.get("sellingPrice", 0)),
        "notes": str(payload.get("notes", "")).strip(),
        "createdAt": now, "updatedAt": now,
    }
    _put_record(ws, "standard_cost_cards", doc)
    return {"standardCostCard": doc}


def list_standard_cost_cards(ws: str, page: int = 1, page_size: int = 50) -> dict[str, Any]:
    return _paginated(ws, "standard_cost_cards", "standardCostCards", page=page, page_size=page_size)


def get_standard_cost_card(ws: str, scc_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "standard_cost_cards", scc_id)
    if not doc:
        raise AppError(404, "Standard cost card not found.")
    return {"standardCostCard": doc}


def update_standard_cost_card(ws: str, scc_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "standard_cost_cards", scc_id)
    if not existing:
        raise AppError(404, "Standard cost card not found.")
    allowed = {"productId", "productName", "version", "revisionNo", "status",
               "effectiveDate", "directMaterials", "directLabor",
               "variableOverhead", "fixedOverhead", "totalStandardCost",
               "marginPercent", "sellingPrice", "notes"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "standard_cost_cards", updated)
    return {"standardCostCard": updated}


def delete_standard_cost_card(ws: str, scc_id: str) -> dict[str, bool]:
    _delete_record(ws, "standard_cost_cards", scc_id)
    return {"ok": True}


# ═══ GRN ═══════════════════════════════════════════════════════════════

def create_grn(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    grn_number = str(payload.get("grnNumber", "")).strip()
    if not grn_number:
        raise AppError(400, "GRN number is required.")
    items = []
    for i, item in enumerate(payload.get("items", [])):
        if not str(item.get("productId", "")).strip():
            raise AppError(400, f"GRN item #{i + 1} is missing productId.")
        items.append({
            "productId": str(item.get("productId", "")).strip(),
            "productName": str(item.get("productName", "")).strip(),
            "quantity": float(item.get("quantity", 0)),
            "unit": str(item.get("unit", "pcs")).strip(),
            "quantityAccepted": float(item.get("quantityAccepted", 0)),
            "quantityRejected": float(item.get("quantityRejected", 0)),
            "inspectionStatus": str(item.get("inspectionStatus", "Pending")).strip(),
            "lotNo": str(item.get("lotNo", "")).strip(),
            "notes": str(item.get("notes", "")).strip(),
        })
    now = _now()
    doc = {
        "id": _mfg_id("GRN"), "grnNumber": grn_number,
        "poReference": str(payload.get("poReference", "")).strip(),
        "supplierName": str(payload.get("supplierName", "")).strip(),
        "supplierId": str(payload.get("supplierId", "")).strip(),
        "receivedDate": str(payload.get("receivedDate", "")).strip(),
        "status": str(payload.get("status", "Draft")).strip(),
        "deliveryNote": str(payload.get("deliveryNote", "")).strip(),
        "items": items,
        "inspectionNotes": str(payload.get("inspectionNotes", "")).strip(),
        "inspectionResult": str(payload.get("inspectionResult", "")).strip(),
        "inspectedBy": str(payload.get("inspectedBy", "")).strip(),
        "inspectedAt": str(payload.get("inspectedAt", "")).strip(),
        "createdAt": now, "updatedAt": now,
    }
    _put_record(ws, "grns", doc)
    return {"grn": doc}


def list_grns(ws: str, page: int = 1, page_size: int = 50) -> dict[str, Any]:
    return _paginated(ws, "grns", "grns", page=page, page_size=page_size)


def get_grn(ws: str, grn_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "grns", grn_id)
    if not doc:
        raise AppError(404, "GRN not found.")
    return {"grn": doc}


def update_grn(ws: str, grn_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "grns", grn_id)
    if not existing:
        raise AppError(404, "GRN not found.")
    allowed = {"grnNumber", "poReference", "supplierName", "supplierId",
               "receivedDate", "status", "deliveryNote", "items",
               "inspectionNotes", "inspectionResult", "inspectedBy", "inspectedAt"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "grns", updated)
    return {"grn": updated}


def delete_grn(ws: str, grn_id: str) -> dict[str, bool]:
    _delete_record(ws, "grns", grn_id)
    return {"ok": True}


# ═══ GDN ═══════════════════════════════════════════════════════════════

def create_gdn(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    gdn_number = str(payload.get("gdnNumber", "")).strip()
    if not gdn_number:
        raise AppError(400, "GDN number is required.")
    items = []
    for i, item in enumerate(payload.get("items", [])):
        if not str(item.get("productId", "")).strip():
            raise AppError(400, f"GDN item #{i + 1} is missing productId.")
        items.append({
            "productId": str(item.get("productId", "")).strip(),
            "productName": str(item.get("productName", "")).strip(),
            "quantity": float(item.get("quantity", 0)),
            "unit": str(item.get("unit", "pcs")).strip(),
            "lotNo": str(item.get("lotNo", "")).strip(),
            "notes": str(item.get("notes", "")).strip(),
        })
    now = _now()
    doc = {
        "id": _mfg_id("GDN"), "gdnNumber": gdn_number,
        "dispatchType": str(payload.get("dispatchType", "Customer Dispatch")).strip(),
        "customerName": str(payload.get("customerName", "")).strip(),
        "customerId": str(payload.get("customerId", "")).strip(),
        "deliveryAddress": str(payload.get("deliveryAddress", "")).strip(),
        "dispatchDate": str(payload.get("dispatchDate", "")).strip(),
        "status": str(payload.get("status", "Draft")).strip(),
        "items": items,
        "transporterName": str(payload.get("transporterName", "")).strip(),
        "vehicleNo": str(payload.get("vehicleNo", "")).strip(),
        "driverName": str(payload.get("driverName", "")).strip(),
        "driverContact": str(payload.get("driverContact", "")).strip(),
        "notes": str(payload.get("notes", "")).strip(),
        "createdAt": now, "updatedAt": now,
    }
    _put_record(ws, "gdns", doc)
    return {"gdn": doc}


def list_gdns(ws: str, page: int = 1, page_size: int = 50) -> dict[str, Any]:
    return _paginated(ws, "gdns", "gdns", page=page, page_size=page_size)


def get_gdn(ws: str, gdn_id: str) -> dict[str, Any]:
    doc = _get_record(ws, "gdns", gdn_id)
    if not doc:
        raise AppError(404, "GDN not found.")
    return {"gdn": doc}


def update_gdn(ws: str, gdn_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    existing = _get_record(ws, "gdns", gdn_id)
    if not existing:
        raise AppError(404, "GDN not found.")
    allowed = {"gdnNumber", "dispatchType", "customerName", "customerId",
               "deliveryAddress", "dispatchDate", "status", "items",
               "transporterName", "vehicleNo", "driverName", "driverContact",
               "notes"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put_record(ws, "gdns", updated)
    return {"gdn": updated}


def delete_gdn(ws: str, gdn_id: str) -> dict[str, bool]:
    _delete_record(ws, "gdns", gdn_id)
    return {"ok": True}


# ═══ Cost Rollup ═══════════════════════════════════════════════════════

def cost_rollup(ws: str, bom_id: str) -> dict[str, Any]:
    bom = _get_record(ws, "boms", bom_id)
    if not bom:
        raise AppError(404, "BOM not found.")
    product_id = bom.get("productId", "")
    product_name = bom.get("productName", "")
    cost_index = {
        cc.get("productId"): float(cc.get("totalStandardCost", 0))
        for cc in _list_records(ws, "standard_cost_cards")
        if cc.get("productId")
    }
    level_costs = []
    total_cost = 0.0
    warnings = []
    for item in bom.get("items", []):
        comp_id = item.get("componentId", "")
        qty = float(item.get("quantity", 1))
        comp_cost = cost_index.get(comp_id, 0.0)
        line_total = qty * comp_cost
        total_cost += line_total
        level_costs.append({
            "componentId": comp_id,
            "componentName": item.get("componentName", comp_id),
            "quantity": qty,
            "unit": item.get("unit", "pcs"),
            "unitCost": comp_cost,
            "totalCost": line_total,
        })
        if comp_cost == 0.0:
            warnings.append(f"Component '{comp_id}' ({item.get('componentName', comp_id)}) has no cost card — costed at 0.")
    result = {
        "bomId": bom_id,
        "productId": product_id,
        "productName": product_name,
        "totalCost": round(total_cost, 2),
        "levelCosts": level_costs,
    }
    if warnings:
        result["warnings"] = warnings
    return result


# ═══ Batch Genealogy ═══════════════════════════════════════════════════

def batch_genealogy(ws: str, batch_record_id: str) -> dict[str, Any]:
    bmr = _get_record(ws, "batch_records", batch_record_id)
    if not bmr:
        raise AppError(404, "Batch record not found.")
    materials = []
    grns = [dict(r.get("payload", {})) for r in collection("records").find({"workspaceId": ws, "kind": "grns", "deletedAt": None}).limit(5000)]
    for mat in bmr.get("materials", []):
        material_id = mat.get("materialId", "")
        lot_no = mat.get("lotNo", "")
        genealogy = {
            "materialId": material_id,
            "materialName": mat.get("materialName", ""),
            "lotNo": lot_no,
            "expectedQty": mat.get("expectedQty", 0),
            "actualQty": mat.get("actualQty", 0),
            "unit": mat.get("unit", "kg"),
            "issuedBy": mat.get("issuedBy", ""),
            "issuedAt": mat.get("issuedAt", ""),
            "source": None,
        }
        for grn in grns:
            for grn_item in grn.get("items", []):
                if (grn_item.get("productId") == material_id
                        and grn_item.get("lotNo", "") == lot_no):
                    genealogy["source"] = {
                        "type": "GRN",
                        "grnNumber": grn.get("grnNumber", ""),
                        "supplierName": grn.get("supplierName", ""),
                        "receivedDate": grn.get("receivedDate", ""),
                    }
                    break
            if genealogy["source"]:
                break
        materials.append(genealogy)
    return {
        "batchRecordId": batch_record_id,
        "batchNo": bmr.get("batchNo", ""),
        "productName": bmr.get("productName", ""),
        "materials": materials,
    }


# ═══ OEE / KPI ════════════════════════════════════════════════════════════

def record_oee_metrics(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    required = {"workCenterId", "date", "shift"}
    missing = required - set(payload.keys())
    if missing:
        raise AppError(400, f"Missing required fields: {', '.join(sorted(missing))}")
    availability = float(payload.get("availability", 0))
    performance = float(payload.get("performance", 0))
    quality = float(payload.get("quality", 0))
    oee = float(payload.get("oee", 0))
    computed_oee = availability * performance * quality
    if abs(oee - computed_oee) >= 0.01:
        oee = computed_oee
    doc = {
        "id": _mfg_id("OEE"),
        "workCenterId": str(payload.get("workCenterId", "")),
        "date": str(payload.get("date", "")),
        "shift": str(payload.get("shift", "")),
        "availability": availability,
        "performance": performance,
        "quality": quality,
        "oee": oee,
        "output": int(payload.get("output", 0)),
        "goodUnits": int(payload.get("goodUnits", 0)),
        "rejectUnits": int(payload.get("rejectUnits", 0)),
        "plannedTime": float(payload.get("plannedTime", 0)),
        "runTime": float(payload.get("runTime", 0)),
        "idealCycleTime": float(payload.get("idealCycleTime", 0)),
        "totalUnits": int(payload.get("totalUnits", 0)),
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    _put_record(ws, "oee_metrics", doc)
    return {"oeeMetrics": doc}


def list_oee_metrics(ws: str, work_center_id: str | None = None,
                     date_from: str | None = None, date_to: str | None = None,
                     page: int = 1, page_size: int = 50) -> dict[str, Any]:
    query: dict[str, Any] = {"workspaceId": ws, "kind": "oee_metrics"}
    if work_center_id:
        query["payload.workCenterId"] = work_center_id
    if date_from or date_to:
        date_filter: dict[str, str] = {}
        if date_from:
            date_filter["$gte"] = date_from
        if date_to:
            date_filter["$lte"] = date_to
        if date_filter:
            query["payload.date"] = date_filter
    return _paginated(ws, "oee_metrics", "oeeMetrics", page=page, page_size=page_size)


def get_oee_summary(ws: str, date_from: str | None = None, date_to: str | None = None) -> dict[str, Any]:
    all_records = _list_records(ws, "oee_metrics")
    parsed_from = _parse_date_str(date_from)
    parsed_to = _parse_date_str(date_to)
    if parsed_from or parsed_to:
        filtered = []
        for r in all_records:
            d = _parse_date_str(r.get("date", ""))
            if d is None:
                continue
            if parsed_from and d < parsed_from:
                continue
            if parsed_to and d > parsed_to:
                continue
            filtered.append(r)
        all_records = filtered
    n = len(all_records)
    if n == 0:
        return {
            "avgOEE": 0, "avgAvailability": 0, "avgPerformance": 0, "avgQuality": 0,
            "totalOutput": 0, "totalDowntime": 0, "count": 0,
        }
    total_availability = sum(r.get("availability", 0) for r in all_records)
    total_performance = sum(r.get("performance", 0) for r in all_records)
    total_quality = sum(r.get("quality", 0) for r in all_records)
    total_oee = sum(r.get("oee", 0) for r in all_records)
    total_output = sum(r.get("output", 0) for r in all_records)
    total_planned = sum(r.get("plannedTime", 0) for r in all_records)
    total_run = sum(r.get("runTime", 0) for r in all_records)
    total_downtime = total_planned - total_run
    return {
        "avgOEE": round(total_oee / n, 2),
        "avgAvailability": round(total_availability / n, 2),
        "avgPerformance": round(total_performance / n, 2),
        "avgQuality": round(total_quality / n, 2),
        "totalOutput": total_output,
        "totalDowntime": round(max(total_downtime, 0), 2),
        "count": n,
    }


def record_downtime_entry(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    required = {"workCenterId", "date", "reason", "duration"}
    missing = required - set(payload.keys())
    if missing:
        raise AppError(400, f"Missing required fields: {', '.join(sorted(missing))}")
    valid_categories = {"Mechanical", "Electrical", "Tooling", "Material", "Maintenance", "Quality", "Operator", "Other"}
    category = str(payload.get("category", "Other"))
    if category not in valid_categories:
        raise AppError(400, f"Invalid category '{category}'. Must be one of: {', '.join(sorted(valid_categories))}")
    doc = {
        "id": _mfg_id("DT"),
        "date": str(payload.get("date", "")),
        "workCenterId": str(payload.get("workCenterId", "")),
        "reason": str(payload.get("reason", "")),
        "duration": float(payload.get("duration", 0)),
        "category": category,
        "operator": str(payload.get("operator", "")),
        "shift": str(payload.get("shift", "")),
        "notes": str(payload.get("notes", "")),
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    _put_record(ws, "downtime_entries", doc)
    return {"downtimeEntry": doc}


def list_downtime_entries(ws: str, work_center_id: str | None = None,
                          date_from: str | None = None, date_to: str | None = None,
                          page: int = 1, page_size: int = 50) -> dict[str, Any]:
    query: dict[str, Any] = {"workspaceId": ws, "kind": "downtime_entries"}
    if work_center_id:
        query["payload.workCenterId"] = work_center_id
    if date_from or date_to:
        date_filter: dict[str, str] = {}
        if date_from:
            date_filter["$gte"] = date_from
        if date_to:
            date_filter["$lte"] = date_to
        if date_filter:
            query["payload.date"] = date_filter
    return _paginated(ws, "downtime_entries", "downtimeEntries", page=page, page_size=page_size)


# ═══ Audit Logs ════════════════════════════════════════════════════════════

def list_manufacturing_audit_logs(ws: str, target_kind: str | None = None,
                                  target_id: str | None = None,
                                  page: int = 1, page_size: int = 50) -> dict[str, Any]:
    query: dict[str, Any] = {"workspaceId": ws, "kind": "manufacturing_audit"}
    if target_kind:
        query["payload.targetKind"] = target_kind
    if target_id:
        query["payload.targetId"] = target_id
    return _paginated(ws, "manufacturing_audit", "auditLogs", page=page, page_size=page_size)
