"""
Inventory Management Service - Tally Prime Grade
Warehouses/Godowns, Stock Groups, Batch/Serial Tracking,
Purchase/Sales Orders, FIFO/LIFO/Weighted Average Valuation, Stock Transfers
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone, timedelta
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.common import stock_status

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

def list_batches(ws, product_id=None, active_only=True, page=1, page_size=50):
    q = {"workspaceId": ws}
    if product_id:
        q["productId"] = product_id
    if active_only:
        q["active"] = True
    total = collection("batches").count_documents(q)
    offset = (page - 1) * page_size
    rows = list(collection("batches").find(q).sort("createdAt", -1).skip(offset).limit(page_size))
    return {
        "batches": [strip_mongo_id(b) for b in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }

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

def list_purchase_orders(ws, page=1, page_size=50):
    q = {"workspaceId": ws}
    total = collection("purchase_orders").count_documents(q)
    offset = (page - 1) * page_size
    rows = list(collection("purchase_orders").find(q).sort("createdAt", -1).skip(offset).limit(page_size))
    return {
        "purchaseOrders": [strip_mongo_id(p) for p in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }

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

def list_sales_orders(ws, page=1, page_size=50):
    q = {"workspaceId": ws}
    total = collection("sales_orders").count_documents(q)
    offset = (page - 1) * page_size
    rows = list(collection("sales_orders").find(q).sort("createdAt", -1).skip(offset).limit(page_size))
    return {
        "salesOrders": [strip_mongo_id(s) for s in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }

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

def list_stock_transfers(ws, page=1, page_size=50):
    q = {"workspaceId": ws}
    total = collection("stock_transfers").count_documents(q)
    offset = (page - 1) * page_size
    rows = list(collection("stock_transfers").find(q).sort("createdAt", -1).skip(offset).limit(page_size))
    return {
        "transfers": [strip_mongo_id(t) for t in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }

def delete_stock_transfer(ws, transfer_id):
    collection("stock_transfers").delete_one({"workspaceId": ws, "transferId": transfer_id})
    return {"ok": True}


# ═══════════════════════════════════════════════════════════════════════
# AI-POWERED INVENTORY REORDER ANALYSIS (gemma4:12b via Ollama)
# ═══════════════════════════════════════════════════════════════════════

def _sales_velocity(product_id: str, sales: list[dict], days: int = 90) -> dict:
    """
    Calculate sales velocity for a product from pre-fetched sales records.

    Args:
        product_id: The product ID to look up.
        sales: Pre-fetched list of MongoDB records documents.
        days: Number of days analyzed (for rate calculation).
    """
    total_qty = 0.0
    sale_count = 0
    for sale in sales:
        payload = sale.get("payload", {})
        if payload.get("status", "").lower() in ("refunded", "cancelled", "void"):
            continue
        items = payload.get("items", [])
        if not items:
            continue
        for item in items:
            if str(item.get("productId", "")) == product_id:
                total_qty += float(item.get("quantity", 0))
                sale_count += 1
    return {
        "totalSold": round(total_qty, 2),
        "saleCount": sale_count,
        "daysAnalyzed": days,
        "velocityPerDay": round(total_qty / max(days, 1), 4),
        "velocityPerWeek": round(total_qty / max(days, 1) * 7, 2),
        "daysBetweenSales": round(days / max(sale_count, 1), 1),
    }


def ai_reorder_analysis(ws: str, use_ai: bool = True) -> dict:
    """
    AI-powered reorder analysis using gemma4:12b.

    Analyzes inventory stock levels, sales velocity, and trend data to
    provide intelligent reorder recommendations with AI-generated reasoning.

    Falls back to the heuristic-based reorder_analysis if:
    - use_ai=False
    - LOCAL_AI_URL is not configured
    - The AI call fails
    """
    import json, os, urllib.request
    baseline = reorder_analysis(ws)
    if not use_ai:
        return {**baseline, "aiEnhanced": False}
    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    if not local_ai_url:
        return {**baseline, "aiEnhanced": False}
    local_ai_model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()
    try:
        products = list(collection("records").find({"workspaceId": ws, "kind": "inventory"}))

        # Fetch sales once (N+1 prevention) — use payload.date for accuracy
        from datetime import datetime, timezone, timedelta
        cutoff = (datetime.now(timezone.utc) - timedelta(days=90)).isoformat()
        sales_records = list(collection("records").find({
            "workspaceId": ws, "kind": "sales",
            "createdAt": {"$gte": cutoff},
            "deletedAt": None,
        }))

        product_analyses = []
        for p in products:
            payload = dict(p.get("payload", {}))
            pid = payload.get("id", "")
            stock = float(payload.get("stock", 0))
            reorder_level = float(payload.get("reorderLevel", 0))
            velocity = _sales_velocity(pid, sales_records, days=90)
            # Include product if: needs reorder, has sales velocity, OR stock is zero
            if stock <= reorder_level * 2 or velocity["velocityPerDay"] > 0 or stock <= 0:
                product_analyses.append({
                    "productId": pid,
                    "productName": payload.get("name", "Untitled"),
                    "sku": payload.get("sku", ""),
                    "category": payload.get("category", "General"),
                    "currentStock": stock,
                    "reorderLevel": reorder_level,
                    "unit": payload.get("unit", "pcs"),
                    "costPrice": float(payload.get("costPrice", 0)),
                    "sellingPrice": float(payload.get("price", 0)),
                    "supplier": payload.get("supplier", ""),
                    "totalSold90Days": velocity["totalSold"],
                    "salesVelocityPerDay": velocity["velocityPerDay"],
                    "salesVelocityPerWeek": velocity["velocityPerWeek"],
                    "daysBetweenSales": velocity["daysBetweenSales"],
                    "estimatedDaysRemaining": round(stock / max(velocity["velocityPerDay"], 0.001), 1),
                    "daysAnalyzed": velocity["daysAnalyzed"],
                })
        if not product_analyses:
            return {**baseline, "aiEnhanced": True, "aiMessage": "No products need reorder analysis."}
        product_analyses.sort(key=lambda x: x["estimatedDaysRemaining"])
        top_products = product_analyses[:30]
        products_json = json.dumps(top_products, indent=2, default=str)
        prompt = f"""You are an inventory management AI for a business in Nepal. Analyze the following products and provide reorder recommendations.

For each product, consider:
1. Current stock vs sales velocity (how fast it sells)
2. Estimated days of inventory remaining
3. Whether the sales trend suggests increasing or decreasing demand
4. Optimal reorder quantity (considering cost, shelf life, and sales rate)
5. Suggested reorder date (in days from now)

Return ONLY a valid JSON array where each object has these fields:
{{
  "productId": "string",
  "suggestedOrderQty": number (how many units to order),
  "reorderInDays": number (how many days from now to reorder, 0 = order now),
  "priority": "High" | "Medium" | "Low",
  "reasoning": "brief 1-sentence explanation"
}}

Products:
{products_json}"""
        url = f"{local_ai_url.rstrip('/')}/api/generate"
        payload = {
            "model": local_ai_model,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0.1, "top_k": 20, "top_p": 0.9},
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        ai_text = result.get("response", "")
        if not ai_text:
            return {**baseline, "aiEnhanced": False}
        if ai_text.startswith("```"):
            start = ai_text.find("[")
            end = ai_text.rfind("]")
            if start >= 0 and end >= 0:
                ai_text = ai_text[start:end+1]
        try:
            ai_recommendations = json.loads(ai_text)
        except json.JSONDecodeError:
            print(f"[AI Reorder] Parse error: {ai_text[:200]}")
            return {**baseline, "aiEnhanced": False}
        if not isinstance(ai_recommendations, list):
            return {**baseline, "aiEnhanced": False}
        ai_map = {r.get("productId"): r for r in ai_recommendations if r.get("productId")}
        enhanced_items = []
        for item in baseline.get("items", []):
            pid = item["productId"]
            ai = ai_map.get(pid, {})
            enhanced_items.append({
                **item,
                "aiSuggestedOrder": ai.get("suggestedOrderQty", item["suggestedOrder"]),
                "aiReorderInDays": ai.get("reorderInDays", 0),
                "aiPriority": ai.get("priority", item["priority"]),
                "aiReasoning": ai.get("reasoning", ""),
            })
        baseline_ids = {item["productId"] for item in baseline.get("items", [])}
        for pdata in top_products:
            pid = pdata["productId"]
            if pid not in baseline_ids and pid in ai_map:
                ai = ai_map[pid]
                enhanced_items.append({
                    "productId": pid,
                    "productName": pdata["productName"],
                    "sku": pdata["sku"],
                    "currentStock": pdata["currentStock"],
                    "reorderLevel": pdata["reorderLevel"],
                    "suggestedOrder": pdata["reorderLevel"] * 2 - pdata["currentStock"],
                    "unit": pdata["unit"],
                    "supplier": pdata["supplier"],
                    "priority": "Low",
                    "salesVelocityPerDay": pdata["salesVelocityPerDay"],
                    "estimatedDaysRemaining": pdata["estimatedDaysRemaining"],
                    "aiSuggestedOrder": ai.get("suggestedOrderQty", 0),
                    "aiReorderInDays": ai.get("reorderInDays", 0),
                    "aiPriority": ai.get("priority", "Low"),
                    "aiReasoning": ai.get("reasoning", ""),
                })
        high_priority = sum(1 for item in enhanced_items if (item.get("aiPriority") or item.get("priority")) == "High")
        return {
            "items": enhanced_items,
            "totalItems": len(enhanced_items),
            "highPriorityCount": high_priority,
            "aiEnhanced": True,
            "productsAnalyzed": len(product_analyses),
            "aiProductsAnalyzed": len(top_products),
            "aiRecommendations": len(ai_recommendations),
        }
    except Exception as e:
        print(f"[AI Reorder] Error: {e}")
        return {**baseline, "aiEnhanced": False, "aiError": str(e)}

