"""
Purchasing — AI Skills
========================
"""


def show_pending_orders(params: dict, user_context: dict) -> dict:
    """AI skill: Show pending purchase orders."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import PurchaseOrder
        result = PurchaseOrder.find(workspace_id=workspace_id, limit=500)
        items = result.get("items", [])
        pending = [po for po in items if po.status in ("draft", "confirmed")]

        if not pending:
            return {"success": True, "message": "No pending purchase orders found.", "data": []}

        total = sum(po.total_amount or 0 for po in pending)
        lines = [f"Found {len(pending)} pending purchase order(s):"]
        for po in pending:
            lines.append(
                f"  \u2022 {po.po_number or '(no #)'} \u2014 {po.supplier_name}: "
                f"{po.total_amount:,.2f} [{po.status}]"
            )
        lines.append(f"\nTotal pending value: {total:,.2f}")
        return {"success": True, "message": "\n".join(lines), "data": [po.to_dict() for po in pending]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_purchase_order(params: dict, user_context: dict) -> dict:
    """AI skill: Find a purchase order by PO number."""
    workspace_id = user_context.get("workspace_id")
    query = params.get("number", "")
    if not query:
        return {"success": False, "message": "PO number required.", "data": []}
    try:
        from ..models import PurchaseOrder
        result = PurchaseOrder.find(workspace_id=workspace_id, search=query, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No purchase order found for '{query}'.", "data": []}
        lines = [f"Found {len(items)} purchase order(s):"]
        for po in items:
            lines.append(
                f"  \u2022 {po.po_number or '(no #)'} \u2014 {po.supplier_name}: "
                f"{po.total_amount:,.2f} [{po.status}]"
            )
        return {"success": True, "message": "\n".join(lines), "data": [po.to_dict() for po in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_due_bills(params: dict, user_context: dict) -> dict:
    """AI skill: Show bills due for payment."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Bill
        result = Bill.find(workspace_id=workspace_id, limit=500)
        items = result.get("items", [])
        due = [b for b in items if b.payment_status in ("unpaid", "partial")]

        if not due:
            return {"success": True, "message": "No due bills found.", "data": []}

        total_due = sum(b.balance_due or 0 for b in due)
        lines = [f"Found {len(due)} due bill(s):"]
        for b in due:
            lines.append(
                f"  \u2022 {b.bill_number or '(no #)'} \u2014 {b.supplier_name}: "
                f"{b.balance_due:,.2f} due [Status: {b.payment_status}]"
            )
        lines.append(f"\nTotal payable: {total_due:,.2f}")
        return {"success": True, "message": "\n".join(lines), "data": [b.to_dict() for b in due]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_pending_orders": {
        "handler": show_pending_orders,
        "description": "Returns list of pending/confirmed purchase orders",
    },
    "find_purchase_order": {
        "handler": find_purchase_order,
        "description": "Search for a purchase order by PO number",
    },
    "show_due_bills": {
        "handler": show_due_bills,
        "description": "Returns bills due for payment",
    },
}
