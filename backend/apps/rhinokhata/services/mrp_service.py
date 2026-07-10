"""
MRP Engine Service — Time-phased netting, capacity planning, purchase requisition generation
"""
from __future__ import annotations
from typing import Any
from datetime import datetime, timezone, timedelta
from uuid import uuid4

from apps.rhinokhata.lib.mongo import collection

def _now() -> str:
    return datetime.now(timezone.utc).isoformat()

def _mrp_id(prefix: str = "MRP") -> str:
    return f"{prefix}-{uuid4().hex[:8].upper()}"

def mrp_calculate(ws: str, product_id: str, demand_qty: float = 0, horizon_weeks: int = 12) -> dict[str, Any]:
    """
    Time-phased MRP calculation:
    - Get BOM → find all component requirements
    - Get on-hand inventory
    - Calculate net requirements per week
    - Generate planned order releases
    Returns the MRP grid.
    """
    bom = collection("records").find_one({
        "workspaceId": ws, "kind": "boms",
        "payload.productId": product_id, "deletedAt": None
    })
    if not bom:
        return {"productId": product_id, "error": "No BOM found"}

    bp = bom.get("payload", {})
    items = bp.get("items", [])

    product = collection("records").find_one({
        "workspaceId": ws, "kind": "product",
        "payload.id": product_id, "deletedAt": None
    })
    on_hand = 0
    lead_time_days = 7
    safety_stock = 0
    if product:
        pp = product.get("payload", {})
        on_hand = float(pp.get("stockQty", pp.get("quantity", 0)))
        lead_time_days = int(pp.get("leadTimeDays", 7))

    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    periods = []

    cumulative_on_hand = on_hand
    cumulative_planned_receipts = 0

    for week in range(horizon_weeks):
        week_start = today + timedelta(weeks=week)
        week_end = week_start + timedelta(days=6)
        period_label = f"Week {week + 1} ({week_start.strftime('%b %d')} - {week_end.strftime('%b %d')})"

        gross_req = demand_qty if week == 0 else 0
        scheduled_receipts = 0

        work_orders = list(collection("records").find({
            "workspaceId": ws, "kind": "work_orders",
            "payload.productId": product_id,
            "payload.status": {"$in": ["Released", "In Progress"]},
            "deletedAt": None,
        }))
        for wo in work_orders:
            wp = wo.get("payload", {})
            wo_date = wp.get("scheduledStartDate", "")
            if wo_date:
                try:
                    wo_dt = datetime.fromisoformat(wo_date)
                    if week_start <= wo_dt.replace(tzinfo=timezone.utc) <= week_end:
                        scheduled_receipts += float(wp.get("quantity", 0))
                except (ValueError, TypeError):
                    pass

        projected_on_hand = cumulative_on_hand + scheduled_receipts - gross_req
        net_req = max(0, safety_stock - projected_on_hand) if projected_on_hand < safety_stock else max(0, -projected_on_hand)

        lead_time_weeks = max(1, (lead_time_days + 6) // 7)
        planned_release = net_req
        release_week = max(0, week - lead_time_weeks)

        periods.append({
            "period": period_label,
            "weekStart": week_start.isoformat(),
            "weekEnd": week_end.isoformat(),
            "grossRequirements": gross_req,
            "scheduledReceipts": scheduled_receipts,
            "projectedOnHand": max(0, projected_on_hand),
            "netRequirements": net_req,
            "plannedOrderRelease": planned_release if release_week >= 0 else 0,
        })

        cumulative_on_hand = projected_on_hand
        cumulative_planned_receipts += scheduled_receipts

    components = []
    for item in items:
        comp_id = item.get("componentId", "")
        comp_qty = float(item.get("quantity", 1))
        total_required = demand_qty * comp_qty

        comp_product = collection("records").find_one({
            "workspaceId": ws, "kind": "product",
            "payload.id": comp_id, "deletedAt": None
        })
        comp_on_hand = 0
        if comp_product:
            comp_on_hand = float(comp_product.get("payload", {}).get("stockQty", 0))

        comp_net_req = max(0, total_required - comp_on_hand)

        components.append({
            "componentId": comp_id,
            "componentName": item.get("componentName", ""),
            "qtyPerUnit": comp_qty,
            "totalRequired": total_required,
            "onHand": comp_on_hand,
            "netRequirement": comp_net_req,
            "unit": item.get("unit", "pcs"),
        })

    return {
        "productId": product_id,
        "productName": bp.get("productName", ""),
        "bomVersion": bp.get("version", ""),
        "horizonWeeks": horizon_weeks,
        "demandQty": demand_qty,
        "onHand": on_hand,
        "leadTimeDays": lead_time_days,
        "safetyStock": safety_stock,
        "periods": periods,
        "components": components,
    }


def capacity_planning(ws: str, period_start: str = "", period_end: str = "") -> dict[str, Any]:
    """
    Calculate capacity load vs available for all work centers.
    """
    work_centers = list(collection("records").find({
        "workspaceId": ws, "kind": "work_center", "deletedAt": None
    }))

    work_orders = list(collection("records").find({
        "workspaceId": ws, "kind": "work_orders",
        "payload.status": {"$in": ["Released", "In Progress", "Completed"]},
        "deletedAt": None,
    }))

    centers = []
    for wc in work_centers:
        wcp = wc.get("payload", {})
        wc_id = wcp.get("id", "") or wc.get("id", "")
        capacity_per_shift = float(wcp.get("capacityPerShift", 8))
        shifts_per_day = int(wcp.get("shiftsPerDay", 1))
        operating_days = int(wcp.get("operatingDaysPerWeek", 6))
        available_hours = capacity_per_shift * shifts_per_day * operating_days

        total_load = 0.0
        wo_count = 0
        for wo in work_orders:
            wp = wo.get("payload", {})
            for op in wp.get("operations", []):
                if op.get("workCenterId") == wc_id or op.get("workCenter") == wcp.get("name", ""):
                    setup = float(op.get("setupTime", 0))
                    run = float(op.get("runTimePerUnit", 0)) * float(wp.get("quantity", 0))
                    total_load += setup + run
                    wo_count += 1

        utilization = (total_load / available_hours * 100) if available_hours > 0 else 0

        centers.append({
            "workCenterId": wc_id,
            "workCenterName": wcp.get("name", ""),
            "availableHours": available_hours,
            "loadHours": round(total_load, 1),
            "utilization": round(utilization, 1),
            "status": "Overloaded" if utilization > 100 else "At Risk" if utilization > 85 else "Normal",
            "workOrderCount": wo_count,
        })

    return {
        "period": f"{period_start or 'current'} to {period_end or 'current'}",
        "workCenters": centers,
        "overallUtilization": round(sum(c["utilization"] for c in centers) / len(centers), 1) if centers else 0,
        "overloadedCount": sum(1 for c in centers if c["utilization"] > 100),
    }


# ─── Multi-Level MRP Explosion ──────────────────────────────────────

def _explode_bom(
    ws: str,
    product_id: str,
    demand_qty: float,
    visited: set | None = None,
    depth: int = 0,
    max_depth: int = 10,
) -> list[dict[str, Any]]:
    """Recursively walk the BOM tree to compute multi-level net requirements."""
    if visited is None:
        visited = set()
    if depth > max_depth or product_id in visited:
        return []
    visited.add(product_id)

    bom = collection("records").find_one({
        "workspaceId": ws, "kind": "boms",
        "payload.productId": product_id, "deletedAt": None
    })
    if not bom:
        return []

    bp = bom.get("payload", {})
    items = bp.get("items", [])
    result = []

    for item in items:
        comp_id = item.get("componentId", "")
        comp_qty = float(item.get("quantity", 1))
        total_needed = demand_qty * comp_qty

        comp_product = collection("records").find_one({
            "workspaceId": ws, "kind": "product",
            "payload.id": comp_id, "deletedAt": None
        })
        on_hand = float(comp_product.get("payload", {}).get("stockQty", 0)) if comp_product else 0
        net_req = max(0, total_needed - on_hand)

        children = _explode_bom(ws, comp_id, net_req, visited, depth + 1, max_depth)

        result.append({
            "componentId": comp_id,
            "componentName": item.get("componentName", ""),
            "qtyPerUnit": comp_qty,
            "demandQty": total_needed,
            "onHand": on_hand,
            "netRequirement": net_req,
            "unit": item.get("unit", "pcs"),
            "hasChildren": len(children) > 0,
            "level": depth + 1,
            "children": children,
        })

    return result


def mrp_explode(ws: str, product_id: str, demand_qty: float = 0) -> dict[str, Any]:
    """
    Multi-level MRP explosion.
    Recursively walks the BOM tree and returns a nested tree of requirements.
    """
    bom = collection("records").find_one({
        "workspaceId": ws, "kind": "boms",
        "payload.productId": product_id, "deletedAt": None
    })
    if not bom:
        return {"productId": product_id, "error": "No BOM found"}

    bp = bom.get("payload", {})
    tree = _explode_bom(ws, product_id, demand_qty)

    def _count_leaves(nodes):
        count = 0
        for n in nodes:
            if n["children"]:
                count += _count_leaves(n["children"])
            else:
                count += 1
        return count

    return {
        "productId": product_id,
        "productName": bp.get("productName", ""),
        "bomVersion": bp.get("version", ""),
        "demandQty": demand_qty,
        "levels": max((n["level"] for n in _flatten(tree)), default=1) if _flatten(tree) else 1,
        "totalComponents": len(_flatten(tree)),
        "leafComponents": _count_leaves(tree),
        "tree": tree,
    }


def _flatten(nodes: list) -> list:
    result = []
    for n in nodes:
        result.append(n)
        result.extend(_flatten(n.get("children", [])))
    return result


def generate_purchase_requisitions(ws: str, product_id: str = "") -> dict[str, Any]:
    """
    Generate purchase requisitions from MRP net requirements.
    """
    cost_cards = list(collection("records").find({
        "workspaceId": ws, "kind": "standard_cost_cards", "deletedAt": None
    }))

    requisitions = []
    for cc in cost_cards:
        pid = cc.get("payload", {}).get("productId", "")
        if product_id and pid != product_id:
            continue

        mrp_result = mrp_calculate(ws, pid, demand_qty=100)
        if mrp_result.get("error"):
            continue

        for comp in mrp_result.get("components", []):
            net_req = comp["netRequirement"]
            if net_req > 0:
                existing_po = collection("records").find_one({
                    "workspaceId": ws, "kind": "purchase_order",
                    "payload.productId": comp["componentId"],
                    "payload.status": {"$in": ["Draft", "Pending"]},
                    "deletedAt": None,
                })

                requisitions.append({
                    "id": _mrp_id("REQ"),
                    "componentId": comp["componentId"],
                    "componentName": comp["componentName"],
                    "quantity": net_req,
                    "unit": comp["unit"],
                    "alreadyOnOrder": bool(existing_po),
                    "existingPOReference": (existing_po.get("payload", {}) or {}).get("poNo", "") if existing_po else "",
                    "priority": "High" if net_req > 1000 else "Medium" if net_req > 100 else "Low",
                })

    return {
        "requisitions": requisitions,
        "count": len(requisitions),
        "totalValue": round(sum(r["quantity"] * 10 for r in requisitions), 2),
    }
