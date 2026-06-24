"""
Labor & Machine Tracking Service — Time clock, labor cost allocation,
machine runtime recording for Work Orders
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone, timedelta
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id

def _now():
    return datetime.now(timezone.utc).isoformat()

def _lid(prefix="LAB"):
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

# ─── Work Order Labor Tracking ─────────────────────────────────────

def clock_in(ws, payload):
    """Clock in an employee to a work order."""
    work_order_id = str(payload.get("workOrderId", "")).strip()
    employee_name = str(payload.get("employeeName", "")).strip()
    if not work_order_id or not employee_name:
        raise AppError(400, "workOrderId and employeeName are required.")
    hourly_rate = float(payload.get("hourlyRate", 0))
    if hourly_rate <= 0:
        wo = _get(ws, "work_orders", work_order_id)
        if wo:
            wc_id = wo.get("workCenterId", "")
            if wc_id:
                wc = _get(ws, "work_centers", wc_id)
                if wc:
                    hourly_rate = float(wc.get("hourlyRate", 0))
    if hourly_rate <= 0:
        hourly_rate = 100
    doc = {
        "id": _lid("WOL"),
        "workOrderId": work_order_id,
        "employeeName": employee_name,
        "employeeId": str(payload.get("employeeId", "")).strip(),
        "task": str(payload.get("task", "")).strip(),
        "hourlyRate": hourly_rate,
        "hoursWorked": 0,
        "totalCost": 0,
        "clockedInAt": _now(),
        "status": "Active",
        "createdAt": _now(),
    }
    _put(ws, "work_order_labors", doc["id"], doc)
    return {"workOrderLabor": doc}

def clock_out(ws, labor_id):
    """Clock out and calculate hours worked and cost."""
    existing = _get(ws, "work_order_labors", labor_id)
    if not existing:
        raise AppError(404, "Labor entry not found.")
    if existing.get("status") != "Active":
        raise AppError(400, "Labor entry is not active.")
    clocked_in = existing.get("clockedInAt", _now())
    try:
        start = datetime.fromisoformat(clocked_in)
    except Exception:
        start = datetime.now(timezone.utc) - timedelta(hours=1)
    end = datetime.now(timezone.utc)
    hours_worked = round(max((end - start).total_seconds() / 3600, 0), 2)
    total_cost = round(hours_worked * float(existing.get("hourlyRate", 0)), 2)
    updated = {
        **existing,
        "clockedOutAt": _now(),
        "hoursWorked": hours_worked,
        "totalCost": total_cost,
        "status": "Completed",
        "updatedAt": _now(),
    }
    _put(ws, "work_order_labors", labor_id, updated)
    _recalculate_work_order_labor_costs(ws, existing.get("workOrderId", ""))
    return {"workOrderLabor": updated}

def list_work_order_labors(ws, work_order_id=None, page=1, page_size=50):
    filt = {}
    if work_order_id:
        filt["payload.workOrderId"] = work_order_id
    return _paginated(ws, "work_order_labors", "workOrderLabors", page=page, page_size=page_size, extra_filter=filt)

def get_work_order_labor(ws, labor_id):
    doc = _get(ws, "work_order_labors", labor_id)
    if not doc:
        raise AppError(404, "Work order labor not found.")
    return {"workOrderLabor": doc}

def delete_work_order_labor(ws, labor_id):
    existing = _get(ws, "work_order_labors", labor_id)
    if existing:
        _put(ws, "work_order_labors", labor_id, {**existing, "deletedAt": _now(), "updatedAt": _now()})
    return {"ok": True}

# ─── Machine Run Log ───────────────────────────────────────────────

def record_machine_run(ws, payload):
    """Record machine runtime against a work order."""
    work_order_id = str(payload.get("workOrderId", "")).strip()
    machine_name = str(payload.get("machineName", "")).strip()
    if not work_order_id or not machine_name:
        raise AppError(400, "workOrderId and machineName are required.")
    doc = {
        "id": _lid("MRL"),
        "machineId": str(payload.get("machineId", "")).strip(),
        "machineName": machine_name,
        "workOrderId": work_order_id,
        "runtimeHours": float(payload.get("runtimeHours", 0)),
        "downtimeHours": float(payload.get("downtimeHours", 0)),
        "operatorName": str(payload.get("operatorName", "")).strip(),
        "notes": str(payload.get("notes", "")).strip(),
        "recordedAt": _now(),
        "createdAt": _now(),
    }
    _put(ws, "machine_run_logs", doc["id"], doc)
    _recalculate_work_order_machine_costs(ws, work_order_id)
    return {"machineRunLog": doc}

def list_machine_run_logs(ws, work_order_id=None, machine_id=None, page=1, page_size=50):
    filt = {}
    if work_order_id:
        filt["payload.workOrderId"] = work_order_id
    if machine_id:
        filt["payload.machineId"] = machine_id
    return _paginated(ws, "machine_run_logs", "machineRunLogs", page=page, page_size=page_size, extra_filter=filt)

def get_machine_run_log(ws, log_id):
    doc = _get(ws, "machine_run_logs", log_id)
    if not doc:
        raise AppError(404, "Machine run log not found.")
    return {"machineRunLog": doc}

def delete_machine_run_log(ws, log_id):
    existing = _get(ws, "machine_run_logs", log_id)
    if existing:
        _put(ws, "machine_run_logs", log_id, {**existing, "deletedAt": _now(), "updatedAt": _now()})
    return {"ok": True}

# ─── Cost Recalculation ────────────────────────────────────────────

def _recalculate_work_order_labor_costs(ws, work_order_id):
    """Recalculate total actual labor cost on the work order."""
    labors = list(collection("records").find({
        "workspaceId": ws, "kind": "work_order_labors",
        "payload.workOrderId": work_order_id, "deletedAt": None,
    }))
    total_labor = sum(float(l.get("payload", {}).get("totalCost", 0)) for l in labors)
    wo = _get(ws, "work_orders", work_order_id)
    if wo:
        wo["actualLaborCost"] = round(total_labor, 2)
        wo["updatedAt"] = _now()
        _put(ws, "work_orders", work_order_id, wo)

def _recalculate_work_order_machine_costs(ws, work_order_id):
    """Recalculate total overhead/machine cost on the work order."""
    logs = list(collection("records").find({
        "workspaceId": ws, "kind": "machine_run_logs",
        "payload.workOrderId": work_order_id, "deletedAt": None,
    }))
    total_runtime = sum(float(l.get("payload", {}).get("runtimeHours", 0)) for l in logs)
    wo = _get(ws, "work_orders", work_order_id)
    if wo:
        wo["actualOverheadCost"] = round(total_runtime * float(wo.get("overheadRate", 50)), 2)
        wo["totalMachineHours"] = round(total_runtime, 2)
        wo["updatedAt"] = _now()
        _put(ws, "work_orders", work_order_id, wo)

def get_work_order_cost_summary(ws, work_order_id):
    """Get full labor + machine cost breakdown for a work order."""
    wo = _get(ws, "work_orders", work_order_id)
    if not wo:
        raise AppError(404, "Work order not found.")
    labors = list(collection("records").find({
        "workspaceId": ws, "kind": "work_order_labors",
        "payload.workOrderId": work_order_id, "deletedAt": None,
    }))
    machines = list(collection("records").find({
        "workspaceId": ws, "kind": "machine_run_logs",
        "payload.workOrderId": work_order_id, "deletedAt": None,
    }))
    total_labor_cost = sum(float(l.get("payload", {}).get("totalCost", 0)) for l in labors)
    total_machine_hours = sum(float(m.get("payload", {}).get("runtimeHours", 0)) for m in machines)
    total_machine_cost = sum(
        float(m.get("payload", {}).get("runtimeHours", 0)) * float(wo.get("overheadRate", 50))
        for m in machines
    )
    material_cost = float(wo.get("totalMaterialCost", 0))
    total_cost = material_cost + total_labor_cost + total_machine_cost
    return {
        "workOrderId": work_order_id,
        "workOrderNo": wo.get("orderNo", ""),
        "productName": wo.get("productName", ""),
        "materialCost": round(material_cost, 2),
        "laborCost": round(total_labor_cost, 2),
        "laborEntries": len(labors),
        "machineCost": round(total_machine_cost, 2),
        "machineHours": round(total_machine_hours, 2),
        "machineEntries": len(machines),
        "totalCost": round(total_cost, 2),
        "overheadRate": float(wo.get("overheadRate", 50)),
    }
