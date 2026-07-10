"""
Costing Engine Service — Marginal, Absorption, Variance, Break-even, Scrap/By-product
"""
from __future__ import annotations
import json
from typing import Any
from datetime import datetime, timezone
from uuid import uuid4

from apps.rhinokhata.lib.mongo import collection

def _now() -> str:
    return datetime.now(timezone.utc).isoformat()

def _cost_id(prefix: str = "COST") -> str:
    return f"{prefix}-{uuid4().hex[:8].upper()}"

def _sum_cost_card_field(p: dict[str, Any], field: str) -> float:
    val = p.get(field, 0)
    if isinstance(val, (int, float)):
        return float(val)
    total = 0.0
    for item in val:
        amt = item.get("totalCost", item.get("amount", 0))
        total += float(amt)
    return total

# ─── Marginal Costing ────────────────────────────────────────────────

def calculate_marginal_cost(ws: str, product_id: str) -> dict[str, Any]:
    """
    Splits Standard Cost Card into variable vs fixed components.
    Variable: direct materials, direct labor, variable overhead
    Fixed: fixed overhead
    Returns contribution margin per unit if selling price is available.
    """
    cost_card = collection("records").find_one({
        "workspaceId": ws, "kind": "standard_cost_cards",
        "payload.productId": product_id, "deletedAt": None
    })
    if not cost_card:
        return {"productId": product_id, "error": "No cost card found", "variableCost": 0, "fixedCost": 0}

    p = cost_card.get("payload", {})

    direct_materials = _sum_cost_card_field(p, "directMaterials")
    direct_labor = _sum_cost_card_field(p, "directLabor")
    variable_overhead = _sum_cost_card_field(p, "variableOverhead")
    fixed_overhead = _sum_cost_card_field(p, "fixedOverhead")

    variable_cost = direct_materials + direct_labor + variable_overhead
    fixed_cost = fixed_overhead
    total_cost = variable_cost + fixed_cost

    selling_price = float(p.get("sellingPrice", 0))
    contribution_margin = selling_price - variable_cost if selling_price > 0 else 0
    contribution_ratio = (contribution_margin / selling_price * 100) if selling_price > 0 else 0

    return {
        "productId": product_id,
        "productName": p.get("productName", ""),
        "version": p.get("version", ""),
        "directMaterials": direct_materials,
        "directLabor": direct_labor,
        "variableOverhead": variable_overhead,
        "fixedOverhead": fixed_overhead,
        "variableCost": round(variable_cost, 2),
        "fixedCost": round(fixed_cost, 2),
        "totalCost": round(total_cost, 2),
        "sellingPrice": selling_price,
        "contributionMargin": round(contribution_margin, 2),
        "contributionRatio": round(contribution_ratio, 2),
    }


def calculate_break_even(ws: str, product_id: str, period_fixed_costs: float = 0) -> dict[str, Any]:
    """
    Calculate break-even point in units and revenue.
    If period_fixed_costs is 0, uses fixed overhead from cost card.
    """
    marginal = calculate_marginal_cost(ws, product_id)
    if marginal.get("error"):
        return marginal

    fixed = marginal["fixedCost"] + period_fixed_costs
    cm = marginal["contributionMargin"]

    if cm <= 0:
        return {**marginal, "breakEvenUnits": 0, "breakEvenRevenue": 0, "error": "No contribution margin"}

    bep_units = fixed / cm
    bep_revenue = bep_units * marginal["sellingPrice"] if marginal["sellingPrice"] > 0 else 0

    return {
        **marginal,
        "periodFixedCosts": period_fixed_costs,
        "breakEvenUnits": round(bep_units, 0),
        "breakEvenRevenue": round(bep_revenue, 2),
        "marginOfSafety": f"{round((1 - bep_units / (bep_units + 100)) * 100, 1)}%" if bep_units > 0 else "0%",
    }


# ─── Absorption Costing ──────────────────────────────────────────────

def calculate_absorption_cost(ws: str, product_id: str, overhead_rate: float = 0) -> dict[str, Any]:
    """
    Allocate fixed overhead using an overhead rate.
    If overhead_rate is 0, calculates from total fixed overhead / expected units.
    """
    cost_card = collection("records").find_one({
        "workspaceId": ws, "kind": "standard_cost_cards",
        "payload.productId": product_id, "deletedAt": None
    })
    if not cost_card:
        return {"productId": product_id, "error": "No cost card found"}

    p = cost_card.get("payload", {})

    dm = _sum_cost_card_field(p, "directMaterials")
    dl = _sum_cost_card_field(p, "directLabor")
    voh = _sum_cost_card_field(p, "variableOverhead")
    foh = _sum_cost_card_field(p, "fixedOverhead")

    if overhead_rate <= 0:
        overhead_rate = foh / 1000 if foh > 0 else 0

    absorbed_overhead = overhead_rate
    total_absorption_cost = dm + dl + voh + absorbed_overhead
    under_over_absorption = foh - absorbed_overhead

    return {
        "productId": product_id,
        "productName": p.get("productName", ""),
        "directMaterials": dm,
        "directLabor": dl,
        "variableOverhead": voh,
        "fixedOverhead": foh,
        "overheadRate": round(overhead_rate, 2),
        "absorbedOverhead": round(absorbed_overhead, 2),
        "totalAbsorptionCost": round(total_absorption_cost, 2),
        "underOverAbsorption": round(under_over_absorption, 2),
        "sellingPrice": float(p.get("sellingPrice", 0)),
        "profitPerUnit": round(float(p.get("sellingPrice", 0)) - total_absorption_cost, 2),
    }


# ─── Variance Analysis ───────────────────────────────────────────────

def calculate_variance_analysis(ws: str, product_id: str, period: str) -> dict[str, Any]:
    """
    Calculate variances: Material Price, Material Usage, Labor Rate, Labor Efficiency, Overhead.
    Compares standard (from cost card) vs actual (from batch records).
    """
    cost_card = collection("records").find_one({
        "workspaceId": ws, "kind": "standard_cost_cards",
        "payload.productId": product_id, "deletedAt": None
    })
    if not cost_card:
        return {"productId": product_id, "error": "No cost card found"}

    p = cost_card.get("payload", {})

    batch_records = list(collection("records").find({
        "workspaceId": ws, "kind": "batch_records",
        "payload.productId": product_id,
        "payload.status": "Completed",
        "deletedAt": None,
    }))

    std_material_cost = _sum_cost_card_field(p, "directMaterials")
    std_labor_cost = _sum_cost_card_field(p, "directLabor")
    std_voh_cost = _sum_cost_card_field(p, "variableOverhead")
    std_foh_cost = _sum_cost_card_field(p, "fixedOverhead")
    std_total = std_material_cost + std_labor_cost + std_voh_cost + std_foh_cost

    actual_material_cost = 0.0
    actual_labor_cost = 0.0
    actual_overhead_cost = 0.0
    total_produced = 0

    for br in batch_records:
        brp = br.get("payload", {})
        for mat in brp.get("materials", []):
            qty = float(mat.get("actualQty", mat.get("quantity", 0)))
            cost = float(mat.get("cost", 0))
            actual_material_cost += qty * cost
        actual_labor_cost += float(brp.get("actualLaborCost", 0))
        actual_overhead_cost += float(brp.get("actualOverheadCost", 0))
        total_produced += float(brp.get("producedQty", brp.get("quantity", 0)))

    if total_produced == 0:
        total_produced = 1

    actual_material_per_unit = actual_material_cost / total_produced if total_produced > 0 else 0
    actual_labor_per_unit = actual_labor_cost / total_produced if total_produced > 0 else 0
    actual_overhead_per_unit = actual_overhead_cost / total_produced if total_produced > 0 else 0
    actual_total_per_unit = actual_material_per_unit + actual_labor_per_unit + actual_overhead_per_unit

    material_variance = round(std_material_cost - actual_material_per_unit, 2)
    labor_variance = round(std_labor_cost - actual_labor_per_unit, 2)
    overhead_variance = round((std_voh_cost + std_foh_cost) - actual_overhead_per_unit, 2)
    total_variance = round(std_total - actual_total_per_unit, 2)

    return {
        "productId": product_id,
        "productName": p.get("productName", ""),
        "period": period,
        "batchCount": len(batch_records),
        "totalProduced": total_produced,
        "standard": {
            "materialCost": std_material_cost,
            "laborCost": std_labor_cost,
            "variableOverhead": std_voh_cost,
            "fixedOverhead": std_foh_cost,
            "totalCost": std_total,
        },
        "actual": {
            "materialCost": round(actual_material_per_unit, 2),
            "laborCost": round(actual_labor_per_unit, 2),
            "overheadCost": round(actual_overhead_per_unit, 2),
            "totalCost": round(actual_total_per_unit, 2),
        },
        "variances": {
            "materialVariance": material_variance,
            "laborVariance": labor_variance,
            "overheadVariance": overhead_variance,
            "totalVariance": total_variance,
            "favorable": total_variance >= 0,
        },
        "variancePercent": round(abs(total_variance) / std_total * 100, 1) if std_total > 0 else 0,
    }


def list_variance_analyses(ws: str, period: str = "") -> dict[str, Any]:
    """List variance analyses for all products with cost cards."""
    cost_cards = list(collection("records").find({
        "workspaceId": ws, "kind": "standard_cost_cards", "deletedAt": None
    }))
    results = []
    for cc in cost_cards:
        pid = cc.get("payload", {}).get("productId", "")
        if pid:
            results.append(calculate_variance_analysis(ws, pid, period or "current"))
    return {"analyses": results, "count": len(results)}


# ─── Scrap & By-product Costing ──────────────────────────────────────

def calculate_scrap_cost(ws: str, product_id: str, period: str = "") -> dict[str, Any]:
    """
    Calculate scrap costs from batch records.
    Scrap value = (standard cost per unit) * (rejected quantity)
    Yield variance = (expected yield - actual yield) * standard cost
    """
    cost_card = collection("records").find_one({
        "workspaceId": ws, "kind": "standard_cost_cards",
        "payload.productId": product_id, "deletedAt": None
    })
    std_cost = 0
    if cost_card:
        p = cost_card.get("payload", {})
        std_cost = float(p.get("totalStandardCost", 0))

    batch_records = list(collection("records").find({
        "workspaceId": ws, "kind": "batch_records",
        "payload.productId": product_id,
        "deletedAt": None,
    }))

    total_produced = 0
    total_rejected = 0
    total_input_qty = 0
    scrap_value = 0.0

    for br in batch_records:
        brp = br.get("payload", {})
        produced = float(brp.get("producedQty", brp.get("quantity", 0)))
        rejected = float(brp.get("rejectedQty", 0))
        total_produced += produced
        total_rejected += rejected
        scrap_value += rejected * std_cost

        for mat in brp.get("materials", []):
            total_input_qty += float(mat.get("actualQty", mat.get("quantity", 0)))

    expected_yield = total_input_qty * 0.95
    actual_yield = total_produced
    yield_variance = (expected_yield - actual_yield) * std_cost

    scrap_rate = (total_rejected / (total_produced + total_rejected) * 100) if (total_produced + total_rejected) > 0 else 0

    return {
        "productId": product_id,
        "period": period,
        "totalProduced": total_produced,
        "totalRejected": total_rejected,
        "standardCostPerUnit": std_cost,
        "scrapValue": round(scrap_value, 2),
        "scrapRate": round(scrap_rate, 2),
        "yieldVariance": round(max(yield_variance, 0), 2),
        "expectedYield": round(expected_yield, 0),
        "actualYield": total_produced,
    }


def allocate_byproduct_cost(ws: str, product_id: str, byproduct_value: float = 0) -> dict[str, Any]:
    """
    Allocate joint costs when by-products are produced.
    Deducts by-product value from total production cost.
    """
    marginal = calculate_marginal_cost(ws, product_id)
    if marginal.get("error"):
        return marginal

    net_cost = marginal["totalCost"] - byproduct_value
    return {
        **marginal,
        "byproductValue": byproduct_value,
        "netProductionCost": round(max(net_cost, 0), 2),
        "costReduction": round(byproduct_value / marginal["totalCost"] * 100, 1) if marginal["totalCost"] > 0 else 0,
    }


def list_scrap_analyses(ws: str, period: str = "") -> dict[str, Any]:
    """List scrap analysis for all products."""
    cost_cards = list(collection("records").find({
        "workspaceId": ws, "kind": "standard_cost_cards", "deletedAt": None
    }))
    results = []
    for cc in cost_cards:
        pid = cc.get("payload", {}).get("productId", "")
        if pid:
            results.append(calculate_scrap_cost(ws, pid, period or "current"))
    return {"scrapAnalyses": results, "count": len(results)}
