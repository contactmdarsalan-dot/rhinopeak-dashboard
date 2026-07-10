"""
Manufacturing — AI Skills
===========================
"""


def show_active_work_orders(params: dict, user_context: dict) -> dict:
    """AI skill: Show active/in-progress work orders."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import WorkOrder
        result = WorkOrder.find(workspace_id=workspace_id, status="in_progress", limit=500)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No active work orders.", "data": []}
        lines = [f"Found {len(items)} active work order(s):"]
        for wo in items[:10]:
            lines.append(
                f"  \u2022 {wo.wo_number or '(no #)'} \u2014 {wo.product_name}: "
                f"produced {wo.quantity_produced}/{wo.quantity_ordered} [{wo.priority}]"
            )
        return {"success": True, "message": "\n".join(lines), "data": [wo.to_dict() for wo in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_bom_for_product(params: dict, user_context: dict) -> dict:
    """AI skill: Find BOM for a product by name or SKU."""
    workspace_id = user_context.get("workspace_id")
    query = params.get("product", "")
    if not query:
        return {"success": False, "message": "Product name or SKU required.", "data": []}
    try:
        from ..models import BillOfMaterial
        result = BillOfMaterial.find(workspace_id=workspace_id, search=query, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No BOM found for '{query}'.", "data": []}
        lines = [f"Found {len(items)} BOM(s):"]
        for b in items:
            lines.append(
                f"  \u2022 {b.name or b.product_name} v{b.version}: "
                f"{b.total_cost:,.2f} cost ({b.product_sku})"
            )
        return {"success": True, "message": "\n".join(lines), "data": [b.to_dict() for b in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_quality_failures(params: dict, user_context: dict) -> dict:
    """AI skill: Show quality failures summary."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import QualityCheck
        result = QualityCheck.find(workspace_id=workspace_id, limit=9999)
        items = result.get("items", [])
        failed = [q for q in items if q.status == "failed"]
        if not failed:
            return {"success": True, "message": "No quality failures found.", "data": []}
        total_defects = sum(q.defects_found or 0 for q in failed)
        lines = [f"Found {len(failed)} quality failure(s):"]
        for q in failed[:10]:
            lines.append(
                f"  \u2022 {q.ticket_number} \u2014 {q.product_name}: "
                f"{q.defects_found}/{q.sample_size} defects ({q.defect_rate}%)"
            )
        return {"success": True, "message": "\n".join(lines), "data": [q.to_dict() for q in failed]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_active_work_orders": {
        "handler": show_active_work_orders,
        "description": "Returns list of in-progress work orders",
    },
    "find_bom_for_product": {
        "handler": find_bom_for_product,
        "description": "Search for a BOM by product name or SKU",
    },
    "show_quality_failures": {
        "handler": show_quality_failures,
        "description": "Returns summary of QC failures",
    },
}
