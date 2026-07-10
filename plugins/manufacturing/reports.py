"""
Manufacturing — Report Generators
====================================
"""


def production_summary_report(workspace_id: str, **params) -> dict:
    """Generate production summary report."""
    from .models import ProductionBatch, WorkOrder

    orders = WorkOrder.find(workspace_id=workspace_id, limit=9999).get("items", [])
    batches = ProductionBatch.find(workspace_id=workspace_id, limit=9999).get("items", [])

    total_ordered = sum(o.quantity_ordered or 0 for o in orders)
    total_produced = sum(o.quantity_produced or 0 for o in orders)
    total_rejected = sum(o.quantity_rejected or 0 for o in orders)
    total_estimated = sum(o.total_estimated_cost or 0 for o in orders)
    total_actual = sum(o.total_actual_cost or 0 for o in orders)
    efficiency = (total_estimated / total_actual * 100) if total_actual > 0 else 0

    by_status = {}
    for o in orders:
        s = o.status or "unknown"
        by_status.setdefault(s, {"count": 0, "ordered": 0, "produced": 0})
        by_status[s]["count"] += 1
        by_status[s]["ordered"] += o.quantity_ordered or 0
        by_status[s]["produced"] += o.quantity_produced or 0

    batch_status = {}
    for b in batches:
        s = b.status or "unknown"
        batch_status.setdefault(s, {"count": 0, "qty": 0})
        batch_status[s]["count"] += 1
        batch_status[s]["qty"] += b.quantity_produced or 0

    return {
        "title": "Production Summary Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_orders": len(orders),
            "total_batches": len(batches),
            "total_ordered": total_ordered,
            "total_produced": total_produced,
            "total_rejected": total_rejected,
            "total_estimated_cost": total_estimated,
            "total_actual_cost": total_actual,
            "cost_efficiency_percent": round(efficiency, 2),
        },
        "by_order_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_status.items(), key=lambda x: -x[1]["count"])
        ],
        "by_batch_status": [
            {"status": s, **stats} for s, stats in
            sorted(batch_status.items(), key=lambda x: -x[1]["count"])
        ],
    }


def oee_summary_report(workspace_id: str, **params) -> dict:
    """Generate OEE (Overall Equipment Effectiveness) summary."""
    from .models import WorkCenter, WorkOrder

    centers = WorkCenter.find(workspace_id=workspace_id, limit=9999).get("items", [])
    orders = WorkOrder.find(workspace_id=workspace_id, limit=9999).get("items", [])

    return {
        "title": "OEE Summary Report",
        "workspace_id": workspace_id,
        "work_centers": [
            {
                "name": wc.name,
                "code": wc.code,
                "hourly_rate": wc.hourly_machine_rate,
                "capacity_per_shift": wc.capacity_per_shift,
            }
            for wc in centers if wc.is_active
        ],
        "work_orders_summary": {
            "total": len(orders),
            "estimated_hours": sum(o.estimated_hours or 0 for o in orders),
            "actual_hours": sum(o.actual_hours or 0 for o in orders),
        },
    }


def cost_variance_report(workspace_id: str, **params) -> dict:
    """Generate cost variance report comparing estimated vs actual costs."""
    from .models import WorkOrder

    orders = WorkOrder.find(workspace_id=workspace_id, limit=9999).get("items", [])
    completed = [o for o in orders if o.status == "completed" and o.total_actual_cost > 0]

    variances = []
    for wo in completed:
        var = wo.total_estimated_cost - wo.total_actual_cost
        var_pct = (var / wo.total_estimated_cost * 100) if wo.total_estimated_cost > 0 else 0
        variances.append({
            "wo_number": wo.wo_number,
            "product_name": wo.product_name,
            "estimated_cost": wo.total_estimated_cost,
            "actual_cost": wo.total_actual_cost,
            "variance": round(var, 2),
            "variance_percent": round(var_pct, 2),
        })

    total_est = sum(v["estimated_cost"] for v in variances)
    total_act = sum(v["actual_cost"] for v in variances)
    total_var = total_est - total_act
    total_var_pct = (total_var / total_est * 100) if total_est > 0 else 0

    return {
        "title": "Cost Variance Report",
        "workspace_id": workspace_id,
        "summary": {
            "completed_orders": len(completed),
            "total_estimated_cost": total_est,
            "total_actual_cost": total_act,
            "total_variance": round(total_var, 2),
            "variance_percent": round(total_var_pct, 2),
        },
        "variances": sorted(variances, key=lambda x: abs(x["variance_percent"]), reverse=True),
    }
