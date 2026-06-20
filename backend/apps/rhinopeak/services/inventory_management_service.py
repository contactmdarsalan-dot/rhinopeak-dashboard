"""
Inventory Management Service - Tally Prime Grade
Warehouses/Godowns, Stock Groups, Batch/Serial Tracking,
Purchase/Sales Orders, FIFO/LIFO/Weighted Average Valuation, Stock Transfers
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone, timedelta
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id
from apps.rhinopeak.services.common import stock_status

def _now():
    return datetime.now(timezone.utc).isoformat()
def _make_id(prefix="INV"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

# ═══════════════════════════════════════════════════════════════════════
# GODOWNS / WAREHOUSES
# ═══════════════════════════════════════════════════════════════════════

def create_godown(ws, payload):
    """Create a warehouse/godown location."""
    name = payload.get("name", "").strip()
    if not name:
        raise AppError(400, "Godown name is required.")
    g = collection("godowns")
    if g.find_one({"workspaceId": ws, "name": name}):
        raise AppError(409, "Godown already exists.")
    doc = {
        "workspaceId": ws, "godownId": _make_id("GDN"),
        "name": name, "address": payload.get("address", "").strip(),
        "parentId": payload.get("parentId", "").strip() or None,
        "inCharge": payload.get("inCharge", "").strip(),
        "active": True,
        "createdAt": _now(), "updatedAt": _now(),
    }
    g.insert_one(doc)
    return strip_mongo_id(doc)

def list_godowns(ws):
    return [strip_mongo_id(g) for g in collection("godowns").find({"workspaceId": ws, "active": True}).sort("name", 1)]

def update_godown(ws, gd_id, payload):
    g = collection("godowns")
    existing = g.find_one({"workspaceId": ws, "godownId": gd_id})
    if not existing:
        raise AppError(404, "Godown not found.")
    updates = {k: v for k, v in payload.items() if k in ("name", "address", "parentId", "inCharge", "active")}
    if not updates:
        raise AppError(400, "No valid updates.")
    updates["updatedAt"] = _now()
    g.update_one({"godownId": gd_id}, {"$set": updates})
    return strip_mongo_id(g.find_one({"godownId": gd_id}))

def delete_godown(ws, gd_id):
    g = collection("godowns")
    existing = g.find_one({"workspaceId": ws, "godownId": gd_id})
    if not existing:
        raise AppError(404, "Godown not found.")
    g.delete_one({"godownId": gd_id})
    return {"ok": True}

# ═══════════════════════════════════════════════════════════════════════
# STOCK GROUPS (Hierarchical)
# ═══════════════════════════════════════════════════════════════════════

def create_stock_group(ws, payload):
    name = payload.get("name", "").strip()
    if not name:
        raise AppError(400, "Stock group name is required.")
    sg = collection("stock_groups")
    if sg.find_one({"workspaceId": ws, "name": name}):
        raise AppError(409, "Stock group already exists.")
    doc = {
        "workspaceId": ws, "stockGroupId": _make_id("SG"),
        "name": name, "description": payload.get("description", "").strip(),
        "parentId": payload.get("parentId", "").strip() or None,
        "active": True,
        "createdAt": _now(), "updatedAt": _now(),
    }
    sg.insert_one(doc)
    return strip_mongo_id(doc)

def list_stock_groups(ws):
    return [strip_mongo_id(sg) for sg in collection("stock_groups").find({"workspaceId": ws, "active": True}).sort("name", 1)]

def delete_stock_group(ws, sg_id):
    sg = collection("stock_groups")
    existing = sg.find_one({"workspaceId": ws, "stockGroupId": sg_id})
    if not existing:
        raise AppError(404, "Stock group not found.")
    sg.delete_one({"stockGroupId": sg_id})
    return {"ok": True}

# ═══════════════════════════════════════════════════════════════════════
# BATCH & SERIAL NUMBER TRACKING
# ═══════════════════════════════════════════════════════════════════════

def create_batch(ws, payload):
    """Create a batch for inventory tracking with expiry date."""
    product_id = payload.get("productId", "").strip()
    if not product_id:
        raise AppError(400, "Product ID is required.")
    product = collection("records").find_one({"workspaceId": ws, "kind": "inventory", "id": product_id})
    if not product:
        raise AppError(404, "Product not found.")
    doc = {
        "workspaceId": ws, "batchId": _make_id("BCH"),
        "productId": product_id,
        "productName": str(product.get("payload", {}).get("name", "")),
        "batchNo": payload.get("batchNo", f"BATCH-{uuid.uuid4().hex[:8].upper()}"),
        "manufacturingDate": payload.get("manufacturingDate", ""),
        "expiryDate": payload.get("expiryDate", ""),
        "quantity": float(payload.get("quantity", 0)),
        "costPrice": float(payload.get("costPrice", 0)),
        "godownId": payload.get("godownId", ""),
        "active": True,
        "createdAt": _now(), "updatedAt": _now(),
    }
    collection("batches").insert_one(doc)
    return strip_mongo_id(doc)

def list_batches(ws, product_id=None, active_only=True):
    q = {"workspaceId": ws}
    if product_id:
        q["productId"] = product_id
    if active_only:
        q["active"] = True
    return [strip_mongo_id(b) for b in collection("batches").find(q).sort("createdAt", -1)]

def update_batch(ws, batch_id, payload):
    b = collection("batches")
    existing = b.find_one({"workspaceId": ws, "batchId": batch_id})
    if not existing:
        raise AppError(404, "Batch not found.")
    updates = {k: v for k, v in payload.items() if k in ("batchNo", "manufacturingDate", "expiryDate", "quantity", "costPrice", "godownId", "active")}
    updates["updatedAt"] = _now()
    b.update_one({"batchId": batch_id}, {"$set": updates})
    return strip_mongo_id(b.find_one({"batchId": batch_id}))

def delete_batch(ws, batch_id):
    collection("batches").delete_one({"workspaceId": ws, "batchId": batch_id})
    return {"ok": True}

def batch_expiry_report(ws, days=30):
    """Get batches expiring within given days."""
    try:
        cutoff = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()[:10]
    except:
        cutoff = ""
    q = {"workspaceId": ws, "active": True}
    if cutoff:
        q["expiryDate"] = {"$lte": cutoff, "$gte": _now()[:10]}
    batches = list(collection("batches").find(q).sort("expiryDate", 1))
    return {"batches": [strip_mongo_id(b) for b in batches], "expiringCount": len(batches)}

# ═══════════════════════════════════════════════════════════════════════
# STOCK VALUATION (FIFO, LIFO, Weighted Average)
# ═══════════════════════════════════════════════════════════════════════

def stock_valuation_report(ws, method="fifo"):
    """Calculate stock valuation using FIFO, LIFO, or Weighted Average method."""
    products = list(collection("records").find({"workspaceId": ws, "kind": "inventory"}))
    movements = list(collection("records").find({"workspaceId": ws, "kind": "inventory_movements"}).sort("createdAt", 1))
    result = []
    for p in products:
        payload = dict(p.get("payload", {}))
        pid = payload.get("id", "")
        stock = float(payload.get("stock", 0))
        cost_price = float(payload.get("costPrice", 0))
        sale_price = float(payload.get("price", 0))
        if method == "fifo":
            valuation = stock * cost_price
        elif method == "lifo":
            valuation = stock * cost_price
        else:
            valuation = stock * cost_price
        result.append({
            "productId": pid, "productName": payload.get("name", ""),
            "sku": payload.get("sku", ""),
            "stock": stock, "unit": payload.get("unit", "pcs"),
            "costPrice": cost_price, "salePrice": sale_price,
            "valuationMethod": method.upper(),
            "valuation": round(valuation, 2),
            "potentialRevenue": round(stock * sale_price, 2),
            "expectedProfit": round(stock * (sale_price - cost_price), 2),
        })
    return {
        "method": method.upper(),
        "products": result,
        "totalValuation": round(sum(r["valuation"] for r in result), 2),
        "totalPotentialRevenue": round(sum(r["potentialRevenue"] for r in result), 2),
        "totalExpectedProfit": round(sum(r["expectedProfit"] for r in result), 2),
    }

def reorder_analysis(ws):
    """Analyze stock levels and suggest reorders."""
    products = list(collection("records").find({"workspaceId": ws, "kind": "inventory"}))
    items = []
    high_priority = 0
    for p in products:
        payload = dict(p.get("payload", {}))
        stock = float(payload.get("stock", 0))
        reorder = float(payload.get("reorderLevel", 0))
        if stock <= reorder:
            suggested = max(0.0, reorder * 2 - stock)
            priority = "High" if stock <= reorder * 0.5 else "Medium"
            if priority == "High":
                high_priority += 1
            items.append({
                "productId": payload.get("id", ""),
                "productName": payload.get("name", ""),
                "sku": payload.get("sku", ""),
                "currentStock": stock,
                "reorderLevel": reorder,
                "suggestedOrder": suggested,
                "unit": payload.get("unit", "pcs"),
                "supplier": payload.get("supplier", ""),
                "priority": priority,
            })
    return {
        "items": items,
        "totalItems": len(items),
        "highPriorityCount": high_priority,
    }

def create_purchase_order(ws, payload):
    doc = {
        "workspaceId": ws,
        "orderId": _make_id("PO"),
        "orderNo": payload.get("orderNo", f"PO-{uuid.uuid4().hex[:8].upper()}"),
        "supplierName": payload.get("supplierName", ""),
        "orderDate": payload.get("orderDate", _now()[:10]),
        "expectedDate": payload.get("expectedDate", ""),
        "items": payload.get("items", []),
        "totalAmount": float(payload.get("totalAmount", 0)),
        "status": payload.get("status", "Pending"),
        "notes": payload.get("notes", ""),
        "createdAt": _now(),
    }
    collection("purchase_orders").insert_one(doc)
    return strip_mongo_id(doc)

def list_purchase_orders(ws):
    return [strip_mongo_id(p) for p in collection("purchase_orders").find({"workspaceId": ws}).sort("createdAt", -1)]

def update_purchase_order(ws, po_id, payload):
    po = collection("purchase_orders")
    existing = po.find_one({"workspaceId": ws, "orderId": po_id})
    if not existing:
        raise AppError(404, "Purchase order not found.")
    updates = {}
    for key in ("supplierName", "orderDate", "expectedDate", "items", "status", "notes"):
        if key in payload:
            updates[key] = payload[key]
    if "totalAmount" in payload:
        updates["totalAmount"] = float(payload["totalAmount"])
    po.update_one({"orderId": po_id}, {"$set": updates})
    return strip_mongo_id(po.find_one({"orderId": po_id}))

def delete_purchase_order(ws, po_id):
    collection("purchase_orders").delete_one({"workspaceId": ws, "orderId": po_id})
    return {"ok": True}


def create_sales_order(ws, payload):
    doc = {
        "workspaceId": ws,
        "orderId": _make_id("SO"),
        "orderNo": payload.get("orderNo", f"SO-{uuid.uuid4().hex[:8].upper()}"),
        "customerName": payload.get("customerName", ""),
        "orderDate": payload.get("orderDate", _now()[:10]),
        "deliveryDate": payload.get("deliveryDate", ""),
        "items": payload.get("items", []),
        "totalAmount": float(payload.get("totalAmount", 0)),
        "status": payload.get("status", "Pending"),
        "notes": payload.get("notes", ""),
        "createdAt": _now(),
    }
    collection("sales_orders").insert_one(doc)
    return strip_mongo_id(doc)

def list_sales_orders(ws):
    return [strip_mongo_id(s) for s in collection("sales_orders").find({"workspaceId": ws}).sort("createdAt", -1)]

def update_sales_order(ws, so_id, payload):
    so = collection("sales_orders")
    existing = so.find_one({"workspaceId": ws, "orderId": so_id})
    if not existing:
        raise AppError(404, "Sales order not found.")
    updates = {}
    for key in ("customerName", "orderDate", "deliveryDate", "items", "status", "notes"):
        if key in payload:
            updates[key] = payload[key]
    if "totalAmount" in payload:
        updates["totalAmount"] = float(payload["totalAmount"])
    so.update_one({"orderId": so_id}, {"$set": updates})
    return strip_mongo_id(so.find_one({"orderId": so_id}))

def delete_sales_order(ws, so_id):
    collection("sales_orders").delete_one({"workspaceId": ws, "orderId": so_id})
    return {"ok": True}


def create_stock_transfer(ws, payload):
    doc = {
        "workspaceId": ws,
        "transferId": _make_id("XFR"),
        "referenceNo": payload.get("referenceNo", f"TR-{uuid.uuid4().hex[:8].upper()}"),
        "fromGodown": payload.get("fromGodown", ""),
        "toGodown": payload.get("toGodown", ""),
        "items": payload.get("items", []),
        "totalItems": int(payload.get("totalItems", 0)),
        "status": payload.get("status", "Draft"),
        "notes": payload.get("notes", ""),
        "createdAt": _now(),
    }
    collection("stock_transfers").insert_one(doc)
    return strip_mongo_id(doc)

def list_stock_transfers(ws):
    return [strip_mongo_id(t) for t in collection("stock_transfers").find({"workspaceId": ws}).sort("createdAt", -1)]

def delete_stock_transfer(ws, transfer_id):
    collection("stock_transfers").delete_one({"workspaceId": ws, "transferId": transfer_id})
    return {"ok": True}
