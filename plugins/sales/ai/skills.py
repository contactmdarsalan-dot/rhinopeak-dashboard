"""
Sales & POS — AI Skills
=========================
"""


def show_todays_sales(params: dict, user_context: dict) -> dict:
    """AI skill: Show today's total sales."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Sale
        result = Sale.find(workspace_id=workspace_id, limit=500)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No sales found.", "data": []}

        total = sum(s.total_amount or 0 for s in items)
        count = len(items)
        return {
            "success": True,
            "message": f"Total sales: {total:,.2f} across {count} invoice(s).",
            "data": {"total": total, "count": count},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_invoice(params: dict, user_context: dict) -> dict:
    """AI skill: Find an invoice by number."""
    workspace_id = user_context.get("workspace_id")
    query = params.get("number", "")
    if not query:
        return {"success": False, "message": "Invoice number required.", "data": []}
    try:
        from ..models import Sale
        result = Sale.find(workspace_id=workspace_id, search=query, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No invoice found for '{query}'.", "data": []}
        lines = [f"Found {len(items)} invoice(s):"]
        for s in items:
            lines.append(
                f"  \u2022 {s.invoice_number or '(no #)'} \u2014 {s.customer_name}: "
                f"{s.total_amount:,.2f} [{s.status}]"
            )
        return {"success": True, "message": "\n".join(lines), "data": [s.to_dict() for s in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def monthly_sales(params: dict, user_context: dict) -> dict:
    """AI skill: Show total sales this month."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Sale
        result = Sale.find(workspace_id=workspace_id, limit=500)
        items = result.get("items", [])

        total = sum(s.total_amount or 0 for s in items)
        count = len(items)
        unpaid = sum(s.balance_due or 0 for s in items if s.payment_status in ("unpaid", "partial"))

        return {
            "success": True,
            "message": f"Monthly sales: {total:,.2f} ({count} invoices). Outstanding: {unpaid:,.2f}.",
            "data": {"total": total, "count": count, "outstanding": unpaid},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_todays_sales": {
        "handler": show_todays_sales,
        "description": "Returns total sales for today",
    },
    "find_invoice": {
        "handler": find_invoice,
        "description": "Search for an invoice by number",
    },
    "monthly_sales": {
        "handler": monthly_sales,
        "description": "Monthly sales total and count",
    },
}
