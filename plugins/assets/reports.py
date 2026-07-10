"""
Asset Management — Report Generators
======================================
"""


def asset_register_report(workspace_id: str, **params) -> dict:
    """Generate asset register report."""
    from .models import Asset

    assets = Asset.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_category = {}
    for a in assets:
        cat = a.category_name or "Uncategorized"
        by_category.setdefault(cat, {"count": 0, "purchase_cost": 0, "current_value": 0})
        by_category[cat]["count"] += 1
        by_category[cat]["purchase_cost"] += a.purchase_cost or 0
        by_category[cat]["current_value"] += a.current_value or 0

    by_status = {}
    for a in assets:
        s = a.status or "unknown"
        by_status.setdefault(s, {"count": 0, "value": 0})
        by_status[s]["count"] += 1
        by_status[s]["value"] += a.current_value or 0

    total_purchase = sum(a.purchase_cost or 0 for a in assets)
    total_current = sum(a.current_value or 0 for a in assets)
    total_depreciation = sum(a.accumulated_depreciation or 0 for a in assets)

    return {
        "title": "Asset Register Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_assets": len(assets),
            "total_purchase_cost": total_purchase,
            "total_current_value": total_current,
            "total_depreciation": total_depreciation,
        },
        "by_category": [
            {"category": cat, **stats} for cat, stats in
            sorted(by_category.items(), key=lambda x: -x[1]["current_value"])
        ],
        "by_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_status.items(), key=lambda x: -x[1]["value"])
        ],
    }


def depreciation_schedule_report(workspace_id: str, **params) -> dict:
    """Generate depreciation schedule report."""
    from .models import Asset, AssetDepreciation

    assets = Asset.find(workspace_id=workspace_id, is_depreciable=True, limit=9999).get("items", [])
    entries = AssetDepreciation.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_asset = {}
    for e in entries:
        aid = e.asset_id or "unknown"
        by_asset.setdefault(aid, {
            "asset_code": e.asset_code or "",
            "asset_name": e.asset_name or "Unknown",
            "entries_count": 0,
            "total_depreciation": 0,
        })
        by_asset[aid]["entries_count"] += 1
        by_asset[aid]["total_depreciation"] += e.depreciation_amount or 0

    depreciable_assets = [
        {
            "asset_id": a._id, "asset_code": a.asset_code, "name": a.name,
            "category": a.category_name, "purchase_cost": a.purchase_cost,
            "current_value": a.current_value, "salvage_value": a.salvage_value,
            "accumulated_depreciation": a.accumulated_depreciation,
            "depreciation_method": a.depreciation_method,
            "useful_life_years": a.useful_life_years,
            "last_depreciation_date": a.last_depreciation_date,
        }
        for a in assets
    ]

    return {
        "title": "Depreciation Schedule",
        "workspace_id": workspace_id,
        "summary": {
            "depreciable_assets": len(assets),
            "total_purchase_cost": sum(a.purchase_cost or 0 for a in assets),
            "total_current_value": sum(a.current_value or 0 for a in assets),
            "total_accumulated_depreciation": sum(a.accumulated_depreciation or 0 for a in assets),
        },
        "assets": sorted(depreciable_assets, key=lambda x: -x["purchase_cost"]),
        "depreciation_by_asset": sorted(by_asset.values(), key=lambda x: -x["total_depreciation"]),
    }


def asset_audit_report(workspace_id: str, **params) -> dict:
    """Generate asset audit report."""
    from .models import Asset, AssetAudit

    audits = AssetAudit.find(workspace_id=workspace_id, limit=9999).get("items", [])
    assets = Asset.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_audit_status = {}
    for a in audits:
        s = a.status or "scheduled"
        by_audit_status.setdefault(s, {"count": 0, "discrepancies": 0})
        by_audit_status[s]["count"] += 1
        if a.discrepancy_notes:
            by_audit_status[s]["discrepancies"] += 1

    pending_audits = [a for a in audits if a.status in ("scheduled", "in_progress")]
    discrepancy_audits = [a for a in audits if a.discrepancy_notes]

    return {
        "title": "Asset Audit Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_audits": len(audits),
            "total_assets": len(assets),
            "completed_audits": len([a for a in audits if a.status == "completed"]),
            "pending_audits": len(pending_audits),
            "discrepancies_found": len(discrepancy_audits),
        },
        "by_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_audit_status.items(), key=lambda x: -x[1]["count"])
        ],
        "pending_audits": [
            {"audit_id": a._id, "asset_name": a.asset_name,
             "asset_code": a.asset_code, "scheduled_date": a.scheduled_date,
             "audit_type": a.audit_type}
            for a in pending_audits
        ],
        "discrepancies": [
            {"audit_id": a._id, "asset_name": a.asset_name,
             "asset_code": a.asset_code, "discrepancy": a.discrepancy_notes,
             "action_taken": a.action_taken}
            for a in discrepancy_audits
        ],
    }
