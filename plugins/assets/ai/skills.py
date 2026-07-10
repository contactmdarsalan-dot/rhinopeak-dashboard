"""
Asset Management — AI Skills
==============================
"""


def show_total_assets(params: dict, user_context: dict) -> dict:
    """AI skill: Show count and total value of all assets."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Asset
        result = Asset.find(workspace_id=workspace_id, limit=1)
        total = result.get("total", 0)
        all_assets = Asset.find(workspace_id=workspace_id, limit=9999).get("items", [])
        total_value = sum(a.current_value or 0 for a in all_assets)
        active = len([a for a in all_assets if a.status == "active"])
        return {
            "success": True,
            "message": f"Total assets: {total} (Active: {active}) — "
                       f"Total current value: \u20b9{total_value:,.2f}",
            "data": {"total": total, "active": active, "total_value": total_value},
        }
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_asset(params: dict, user_context: dict) -> dict:
    """AI skill: Search for an asset by name, code, or serial number."""
    workspace_id = user_context.get("workspace_id")
    name = params.get("name", "")
    if not workspace_id or not name:
        return {"success": False, "message": "Asset name/code and Workspace ID are required."}
    try:
        from ..models import Asset
        result = Asset.find(workspace_id=workspace_id, search=name, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No assets found matching '{name}'.", "data": []}
        lines = [f"Found {len(items)} asset(s):"]
        for a in items:
            lines.append(
                f"  \u2022 {a.asset_code or 'N/A'} — {a.name} | "
                f"Cost: \u20b9{a.purchase_cost:,.2f} | Current: \u20b9{a.current_value:,.2f} | "
                f"Status: {a.status} | {a.location or ''}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [a.to_dict() for a in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_assets_due_for_audit(params: dict, user_context: dict) -> dict:
    """AI skill: Show assets pending or scheduled for audit."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import AssetAudit
        pending = AssetAudit.find(
            workspace_id=workspace_id, status="scheduled", limit=500
        ).get("items", [])
        in_progress = AssetAudit.find(
            workspace_id=workspace_id, status="in_progress", limit=500
        ).get("items", [])
        all_pending = pending + in_progress

        if not all_pending:
            return {"success": True, "message": "No assets due for audit.", "data": []}
        lines = [f"Found {len(all_pending)} audit(s) pending:"]
        for a in all_pending:
            lines.append(
                f"  \u2022 {a.asset_code or 'N/A'} — {a.asset_name or 'N/A'} | "
                f"Type: {a.audit_type} | Scheduled: {a.scheduled_date or a.audit_date or 'N/A'} | [{a.status}]"
            )
        return {"success": True, "message": "\n".join(lines), "data": [a.to_dict() for a in all_pending]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_total_assets": {
        "handler": show_total_assets,
        "description": "Returns count and total value of all assets",
    },
    "find_asset": {
        "handler": find_asset,
        "description": "Search for an asset by name, code, or serial number",
    },
    "show_assets_due_for_audit": {
        "handler": show_assets_due_for_audit,
        "description": "Returns assets pending or scheduled for audit",
    },
}
