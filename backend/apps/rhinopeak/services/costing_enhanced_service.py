"""
Enhanced Costing Service — AVCO (Moving Average) & FIFO Cost Layer Tracking
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id

def _now():
    return datetime.now(timezone.utc).isoformat()

def _cid(prefix="COST"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

def _get_product(ws, product_id):
    doc = collection("records").find_one({
        "workspaceId": ws, "kind": "inventory",
        "payload.id": product_id, "deletedAt": None,
    })
    return dict(doc.get("payload", {})) if doc else None

def _put_product(ws, product_id, payload):
    now = _now()
    payload["updatedAt"] = now
    collection("records").update_one(
        {"workspaceId": ws, "kind": "inventory", "payload.id": product_id},
        {"$set": {"workspaceId": ws, "kind": "inventory", "id": product_id, "payload": payload, "updatedAt": now}},
    )

def _put_layer(ws, layer_id, payload):
    now = _now()
    payload.setdefault("createdAt", now)
    payload["updatedAt"] = now
    collection("records").update_one(
        {"workspaceId": ws, "kind": "cost_layers", "id": layer_id},
        {"$set": {"workspaceId": ws, "kind": "cost_layers", "id": layer_id, "payload": payload, "updatedAt": now},
         "$setOnInsert": {"createdAt": now}},
        upsert=True,
    )

# ─── AVCO: Moving Average Cost Calculator ──────────────────────────

def avco_on_inbound(ws, product_id, incoming_qty, incoming_unit_cost):
    """
    Update product's moving average cost after a stock inbound.
    Formula: new_avco = (existing_cost * existing_qty + incoming_cost * incoming_qty) / total_qty
    """
    product = _get_product(ws, product_id)
    if not product:
        raise AppError(404, "Product not found.")
    existing_stock = float(product.get("stock", 0))
    existing_cost = float(product.get("costPrice", 0))
    total_qty = existing_stock + incoming_qty
    if total_qty <= 0:
        return {"movingAverageCost": existing_cost, "totalQty": 0}
    new_avg_cost = round(
        (existing_cost * existing_stock + incoming_unit_cost * incoming_qty) / total_qty, 2
    )
    product["costPrice"] = new_avg_cost
    product["stock"] = total_qty
    product["movingAverageCost"] = new_avg_cost
    _put_product(ws, product_id, product)
    return {
        "movingAverageCost": new_avg_cost,
        "previousCost": existing_cost,
        "previousStock": existing_stock,
        "incomingQty": incoming_qty,
        "totalQty": total_qty,
        "method": "AVCO",
    }

def avco_on_outbound(ws, product_id, outbound_qty):
    """
    Deduct stock using current moving average. No cost change — just reduces qty.
    """
    product = _get_product(ws, product_id)
    if not product:
        raise AppError(404, "Product not found.")
    existing_stock = float(product.get("stock", 0))
    if outbound_qty > existing_stock:
        raise AppError(400, f"Insufficient stock. Have {existing_stock}, need {outbound_qty}.")
    new_stock = existing_stock - outbound_qty
    product["stock"] = new_stock
    _put_product(ws, product_id, product)
    return {
        "remainingStock": new_stock,
        "consumedCost": round(float(product.get("costPrice", 0)) * outbound_qty, 2),
        "method": "AVCO",
    }

def get_avco_status(ws, product_id):
    product = _get_product(ws, product_id)
    if not product:
        raise AppError(404, "Product not found.")
    return {
        "productId": product_id,
        "productName": product.get("name", ""),
        "currentStock": float(product.get("stock", 0)),
        "movingAverageCost": float(product.get("costPrice", 0)),
        "totalValue": round(float(product.get("stock", 0)) * float(product.get("costPrice", 0)), 2),
        "method": "AVCO",
    }

# ─── FIFO Cost Layer Tracker ───────────────────────────────────────

def fifo_add_layer(ws, product_id, batch_id, qty, unit_cost):
    """
    Add a cost layer on inbound. Layers are consumed oldest-first on outbound.
    """
    layer = {
        "id": _cid("CL"),
        "productId": product_id,
        "batchId": batch_id,
        "quantity": qty,
        "remainingQty": qty,
        "unitCost": unit_cost,
        "receivedAt": _now(),
        "createdAt": _now(),
    }
    _put_layer(ws, layer["id"], layer)
    return layer

def fifo_consume(ws, product_id, required_qty):
    """
    Consume stock from oldest cost layers (FIFO).
    Returns list of {layerId, consumedQty, unitCost, subtotal}.
    """
    layers = list(collection("records").find({
        "workspaceId": ws, "kind": "cost_layers",
        "payload.productId": product_id,
        "payload.remainingQty": {"$gt": 0},
        "deletedAt": None,
    }).sort("payload.receivedAt", 1))
    if not layers:
        raise AppError(400, "No cost layers available for FIFO consumption.")
    consumption = []
    remaining = required_qty
    for layer_doc in layers:
        if remaining <= 0:
            break
        lp = layer_doc.get("payload", {})
        available = float(lp.get("remainingQty", 0))
        if available <= 0:
            continue
        take = min(available, remaining)
        consumption.append({
            "layerId": lp.get("id", ""),
            "batchId": lp.get("batchId", ""),
            "consumedQty": take,
            "unitCost": float(lp.get("unitCost", 0)),
            "subtotal": round(take * float(lp.get("unitCost", 0)), 2),
        })
        new_remaining = available - take
        collection("records").update_one(
            {"_id": layer_doc["_id"]},
            {"$set": {"payload.remainingQty": new_remaining, "payload.updatedAt": _now()}},
        )
        remaining -= take
    if remaining > 0:
        raise AppError(400, f"Insufficient cost layers. Short by {remaining} units.")
    total_cost = round(sum(c["subtotal"] for c in consumption), 2)
    return {"consumption": consumption, "totalCost": total_cost, "method": "FIFO"}

def get_fifo_layers(ws, product_id):
    """Return all cost layers for a product."""
    layers = list(collection("records").find({
        "workspaceId": ws, "kind": "cost_layers",
        "payload.productId": product_id, "deletedAt": None,
    }).sort("payload.receivedAt", 1))
    return {
        "productId": product_id,
        "layers": [dict(l.get("payload", {})) for l in layers],
        "totalLayers": len(layers),
    }

def get_cost_layers_summary(ws, product_id):
    """Get a summary of AVCO + FIFO layers for margin analysis."""
    product = _get_product(ws, product_id)
    if not product:
        raise AppError(404, "Product not found.")
    avco = float(product.get("costPrice", 0))
    sale_price = float(product.get("price", 0))
    layers_raw = list(collection("records").find({
        "workspaceId": ws, "kind": "cost_layers",
        "payload.productId": product_id,
        "payload.remainingQty": {"$gt": 0},
        "deletedAt": None,
    }).sort("payload.receivedAt", 1))
    current_layers = [dict(l.get("payload", {})) for l in layers_raw]
    active_qty = sum(float(l.get("remainingQty", 0)) for l in current_layers)
    fifo_val = sum(float(l.get("remainingQty", 0)) * float(l.get("unitCost", 0)) for l in current_layers)
    return {
        "productId": product_id,
        "productName": product.get("name", ""),
        "sellingPrice": sale_price,
        "movingAverageCost": avco,
        "avcoMargin": round(sale_price - avco, 2) if sale_price else 0,
        "avcoMarginPercent": round((sale_price - avco) / sale_price * 100, 1) if sale_price else 0,
        "fifoActiveLayers": len(current_layers),
        "fifoActiveQuantity": active_qty,
        "fifoAverageCost": round(fifo_val / active_qty, 2) if active_qty else 0,
        "fifoValuation": round(fifo_val, 2),
        "fifoLayers": current_layers,
    }
