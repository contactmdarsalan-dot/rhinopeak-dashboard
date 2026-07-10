"""
IoT & Machine Integration Service — Machine registration, sensor data, OEE from counters
"""
from __future__ import annotations
from typing import Any
from datetime import datetime, timezone
from uuid import uuid4

from apps.rhinokhata.lib.mongo import collection

def _now():
    return datetime.now(timezone.utc).isoformat()

def _iot_id(prefix="IOT"):
    return f"{prefix}-{uuid4().hex[:8].upper()}"

# ─── Machine Registration ────────────────────────────────────────────

def register_machine(ws, body):
    machine = {
        "id": _iot_id("MACH"),
        "name": body.get("name", ""),
        "machineCode": body.get("machineCode", ""),
        "workCenterId": body.get("workCenterId", ""),
        "workCenterName": body.get("workCenterName", ""),
        "type": body.get("type", "CNC"),
        "manufacturer": body.get("manufacturer", ""),
        "model": body.get("model", ""),
        "serialNumber": body.get("serialNumber", ""),
        "installationDate": body.get("installationDate", ""),
        "status": body.get("status", "Active"),
        "specifications": body.get("specifications", {}),
        "sensors": body.get("sensors", []),
        "connectionType": body.get("connectionType", "MQTT"),
        "connectionEndpoint": body.get("connectionEndpoint", ""),
        "apiKey": body.get("apiKey", ""),
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("records").update_one(
        {"workspaceId": ws, "kind": "iot_machine", "id": machine["id"]},
        {"$set": {"workspaceId": ws, "kind": "iot_machine", "id": machine["id"], "payload": machine, "createdAt": _now(), "updatedAt": _now(), "deletedAt": None}},
        upsert=True,
    )
    return {"machine": machine}

def list_machines(ws, work_center_id=None, page=1, page_size=50):
    query = {"workspaceId": ws, "kind": "iot_machine", "deletedAt": None}
    if work_center_id: query["payload.workCenterId"] = work_center_id
    total = collection("records").count_documents(query)
    items = list(collection("records").find(query).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"machines": [r.get("payload", {}) for r in items], "total": total, "page": page, "pageSize": page_size}

def get_machine(ws, machine_id):
    doc = collection("records").find_one({"workspaceId": ws, "kind": "iot_machine", "id": machine_id, "deletedAt": None})
    return doc.get("payload", {}) if doc else {"error": "Machine not found"}

def update_machine(ws, machine_id, body):
    doc = collection("records").find_one({"workspaceId": ws, "kind": "iot_machine", "id": machine_id, "deletedAt": None})
    if not doc: return {"error": "Machine not found"}
    p = doc.get("payload", {})
    for k in ("name", "status", "sensors", "connectionEndpoint", "specifications"):
        if k in body: p[k] = body[k]
    p["updatedAt"] = _now()
    collection("records").update_one({"_id": doc["_id"]}, {"$set": {"payload": p, "updatedAt": _now()}})
    return {"machine": p}

def delete_machine(ws, machine_id):
    collection("records").update_one(
        {"workspaceId": ws, "kind": "iot_machine", "id": machine_id},
        {"$set": {"deletedAt": _now()}},
    )
    return {"ok": True}

# ─── Sensor Data Ingestion ───────────────────────────────────────────

def ingest_sensor_data(ws, body):
    """Receives real-time sensor readings. body = {machineId, readings: [{sensorId, value, timestamp}]}"""
    machine_id = body.get("machineId", "")
    readings = body.get("readings", [])
    if not machine_id or not readings:
        return {"error": "machineId and readings required"}

    stored = []
    for r in readings:
        reading = {
            "id": _iot_id("SENS"),
            "machineId": machine_id,
            "sensorId": r.get("sensorId", ""),
            "value": float(r.get("value", 0)),
            "unit": r.get("unit", ""),
            "timestamp": r.get("timestamp", _now()),
            "createdAt": _now(),
        }
        collection("records").insert_one({"workspaceId": ws, "kind": "iot_sensor_reading", "id": reading["id"], "payload": reading, "createdAt": _now(), "updatedAt": _now(), "deletedAt": None})
        stored.append(reading)

    # Also update machine status
    machine = get_machine(ws, machine_id)
    if machine and not machine.get("error"):
        machine["lastReadingAt"] = _now()
        collection("records").update_one(
            {"workspaceId": ws, "kind": "iot_machine", "id": machine_id},
            {"$set": {"payload.lastReadingAt": _now(), "payload.lastValue": readings[-1].get("value", 0) if readings else 0}},
        )

    return {"readingsStored": len(stored), "machineId": machine_id}

def get_machine_readings(ws, machine_id, sensor_id=None, limit=100):
    query = {"workspaceId": ws, "kind": "iot_sensor_reading", "payload.machineId": machine_id, "deletedAt": None}
    if sensor_id: query["payload.sensorId"] = sensor_id
    readings = list(collection("records").find(query).sort("createdAt", -1).limit(limit))
    return {"readings": [r.get("payload", {}) for r in readings]}

# ─── Production Counters ─────────────────────────────────────────────

def record_production_counter(ws, body):
    """Record production count from a machine (manual or automatic)."""
    counter = {
        "id": _iot_id("CNTR"),
        "machineId": body.get("machineId", ""),
        "goodCount": int(body.get("goodCount", 0)),
        "rejectCount": int(body.get("rejectCount", 0)),
        "totalCount": int(body.get("goodCount", 0)) + int(body.get("rejectCount", 0)),
        "runTimeMinutes": float(body.get("runTimeMinutes", 0)),
        "downtimeMinutes": float(body.get("downtimeMinutes", 0)),
        "timestamp": body.get("timestamp", _now()),
        "shift": body.get("shift", ""),
        "operator": body.get("operator", ""),
        "createdAt": _now(),
    }
    collection("records").insert_one({"workspaceId": ws, "kind": "iot_production_counter", "id": counter["id"], "payload": counter, "createdAt": _now(), "updatedAt": _now(), "deletedAt": None})
    return {"counter": counter}

def list_production_counters(ws, machine_id=None, page=1, page_size=50):
    query = {"workspaceId": ws, "kind": "iot_production_counter", "deletedAt": None}
    if machine_id: query["payload.machineId"] = machine_id
    total = collection("records").count_documents(query)
    items = list(collection("records").find(query).sort("createdAt", -1).skip((page-1)*page_size).limit(page_size))
    return {"counters": [r.get("payload", {}) for r in items], "total": total, "page": page, "pageSize": page_size}

def stream_sensor_events(ws: str, machine_id: str, after_id: str = ""):
    """
    Poll-based sensor event stream for SSE endpoint.
    Returns new readings created after the given id.
    """
    query = {
        "workspaceId": ws,
        "kind": "iot_sensor_reading",
        "payload.machineId": machine_id,
        "deletedAt": None,
    }
    if after_id:
        # Find all docs created after the one with this id
        after_doc = collection("records").find_one({
            "workspaceId": ws, "kind": "iot_sensor_reading", "id": after_id
        })
        if after_doc:
            query["createdAt"] = {"$gt": after_doc.get("createdAt", "")}

    readings = list(
        collection("records")
        .find(query)
        .sort("createdAt", 1)
        .limit(50)
    )
    return {
        "events": [r.get("payload", {}) for r in readings],
        "count": len(readings),
        "lastId": readings[-1].get("id", "") if readings else after_id,
    }


def get_iot_dashboard(ws):
    """Dashboard stats for IoT module."""
    machines = list(collection("records").find({"workspaceId": ws, "kind": "iot_machine", "deletedAt": None}))
    active = sum(1 for m in machines if m.get("payload", {}).get("status") == "Active")
    idle = sum(1 for m in machines if m.get("payload", {}).get("status") == "Idle")
    down = sum(1 for m in machines if m.get("payload", {}).get("status") == "Down")

    counters = list(collection("records").find({"workspaceId": ws, "kind": "iot_production_counter", "deletedAt": None}).sort("createdAt", -1).limit(200))
    total_good = sum(c.get("payload", {}).get("goodCount", 0) for c in counters)
    total_reject = sum(c.get("payload", {}).get("rejectCount", 0) for c in counters)
    total_run = sum(c.get("payload", {}).get("runTimeMinutes", 0) for c in counters)

    return {
        "totalMachines": len(machines),
        "activeMachines": active,
        "idleMachines": idle,
        "downMachines": down,
        "totalGoodCount": total_good,
        "totalRejectCount": total_reject,
        "totalRunMinutes": total_run,
        "yieldPercent": round(total_good/(total_good+total_reject)*100, 1) if (total_good+total_reject) else 100,
    }
