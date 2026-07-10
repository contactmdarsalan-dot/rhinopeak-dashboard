"""
CRM — Report Generators
=========================
"""


def pipeline_forecast_report(workspace_id: str, **params) -> dict:
    """Generate sales pipeline forecast report."""
    from .models import Deal
    result = Deal.find(workspace_id=workspace_id, limit=9999)
    deals = result.get("items", [])

    stages = {}
    total_weighted = 0.0
    total_amount = 0.0
    by_person = {}

    for d in deals:
        stage = d.stage
        stages.setdefault(stage, {"count": 0, "amount": 0.0, "weighted": 0.0})
        stages[stage]["count"] += 1
        stages[stage]["amount"] += d.amount
        stages[stage]["weighted"] += d.weighted_amount
        total_weighted += d.weighted_amount
        total_amount += d.amount

        assignee = d.assigned_to or "Unassigned"
        by_person.setdefault(assignee, {"count": 0, "amount": 0.0, "weighted": 0.0})
        by_person[assignee]["count"] += 1
        by_person[assignee]["amount"] += d.amount
        by_person[assignee]["weighted"] += d.weighted_amount

    return {
        "title": "Pipeline Forecast",
        "workspace_id": workspace_id,
        "summary": {
            "total_deals": len(deals),
            "total_amount": total_amount,
            "total_weighted": total_weighted,
        },
        "by_stage": [
            {"stage": s, **stats} for s, stats in
            sorted(stages.items(), key=lambda x: -x[1]["amount"])
        ],
        "by_assignee": [
            {"assignee": a, **stats} for a, stats in
            sorted(by_person.items(), key=lambda x: -x[1]["amount"])
        ],
    }


def lead_conversion_report(workspace_id: str, **params) -> dict:
    """Generate lead conversion analytics report."""
    from .models import Lead
    result = Lead.find(workspace_id=workspace_id, limit=9999)
    leads = result.get("items", [])

    by_source = {}
    by_status = {}
    converted = 0
    lost = 0

    for l in leads:
        by_status.setdefault(l.status, 0)
        by_status[l.status] += 1
        src = l.source or "unknown"
        by_source.setdefault(src, {"total": 0, "converted": 0})
        by_source[src]["total"] += 1
        if l.status == "converted":
            converted += 1
            by_source[src]["converted"] += 1
        elif l.status == "lost":
            lost += 1

    return {
        "title": "Lead Conversion Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_leads": len(leads),
            "converted": converted,
            "lost": lost,
            "conversion_rate": round((converted / len(leads) * 100), 1) if leads else 0,
        },
        "by_status": by_status,
        "by_source": [
            {"source": s, **stats} for s, stats in
            sorted(by_source.items(), key=lambda x: -x[1]["total"])
        ],
    }


def activity_summary_report(workspace_id: str, **params) -> dict:
    """Generate activity summary report."""
    from .models import Activity
    result = Activity.find(workspace_id=workspace_id, limit=9999)
    activities = result.get("items", [])

    by_type = {}
    by_status = {}
    by_person = {}

    for a in activities:
        by_type.setdefault(a.activity_type, 0)
        by_type[a.activity_type] += 1
        by_status.setdefault(a.status, 0)
        by_status[a.status] += 1
        assignee = a.assigned_to or "Unassigned"
        by_person.setdefault(assignee, 0)
        by_person[assignee] += 1

    return {
        "title": "Activity Summary",
        "workspace_id": workspace_id,
        "total_activities": len(activities),
        "by_type": sorted(by_type.items(), key=lambda x: -x[1]),
        "by_status": by_status,
        "by_assignee": sorted(by_person.items(), key=lambda x: -x[1]),
    }
