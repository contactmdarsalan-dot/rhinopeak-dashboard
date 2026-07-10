"""
core.reports — REST API
=========================
Report CRUD, scheduled reports, export management.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import ReportDefinition, ReportExport, ScheduledReport


@api.get("/reports", permission="core.reports.view")
def list_reports(request):
    workspace_id = request.GET.get("workspace_id", "")
    category = request.GET.get("category")
    kwargs = {"workspace_id": workspace_id, "limit": 100}
    if category:
        kwargs["category"] = category
    result = ReportDefinition.find(**kwargs)
    return response.ok([r.to_dict() for r in result.get("items", [])])


@api.get("/reports/{report_id}", permission="core.reports.view")
def get_report(request, report_id):
    r = ReportDefinition.find_by_id(report_id)
    if not r:
        return response.not_found("Report not found")
    return response.ok(r.to_dict())


@api.post("/reports", permission="core.reports.create")
def create_report(request):
    data = json.loads(request.body)
    report = ReportDefinition.create(**data)
    return response.created(report.to_dict())


@api.put("/reports/{report_id}", permission="core.reports.edit")
def update_report(request, report_id):
    data = json.loads(request.body)
    report = ReportDefinition.find_by_id(report_id)
    if not report:
        return response.not_found("Report not found")
    if report.is_system_report:
        return response.error("Cannot modify system reports", code="SYSTEM_REPORT")
    for key in ("name", "description", "category", "report_type", "parameters",
                 "allowed_formats", "query_template", "is_active"):
        if key in data:
            setattr(report, key, data[key])
    report.save()
    return response.ok(report.to_dict())


@api.delete("/reports/{report_id}", permission="core.reports.delete")
def delete_report(request, report_id):
    report = ReportDefinition.find_by_id(report_id)
    if not report:
        return response.not_found("Report not found")
    if report.is_system_report:
        return response.error("Cannot delete system reports", code="SYSTEM_REPORT")
    report.delete()
    return response.ok({"deleted": report_id})


# ── Scheduled Reports ────────────────────────────────────

@api.get("/reports/scheduled", permission="core.reports.schedule")
def list_scheduled_reports(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = ScheduledReport.find(workspace_id=workspace_id, limit=100)
    return response.ok([s.to_dict() for s in result.get("items", [])])


@api.post("/reports/scheduled", permission="core.reports.schedule")
def create_scheduled_report(request):
    data = json.loads(request.body)
    scheduled = ScheduledReport.create(**data)

    event.publish("core.reports.scheduled.created", {
        "schedule_id": scheduled._id,
        "report_id": data.get("report_id"),
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(scheduled.to_dict())


@api.put("/reports/scheduled/{schedule_id}", permission="core.reports.schedule")
def update_scheduled_report(request, schedule_id):
    data = json.loads(request.body)
    scheduled = ScheduledReport.find_by_id(schedule_id)
    if not scheduled:
        return response.not_found("Scheduled report not found")
    for key in ("cron_expression", "format", "parameters", "recipients", "is_active"):
        if key in data:
            setattr(scheduled, key, data[key])
    scheduled.save()
    return response.ok(scheduled.to_dict())


@api.delete("/reports/scheduled/{schedule_id}", permission="core.reports.schedule")
def delete_scheduled_report(request, schedule_id):
    scheduled = ScheduledReport.find_by_id(schedule_id)
    if not scheduled:
        return response.not_found("Scheduled report not found")
    scheduled.delete()
    return response.ok({"deleted": schedule_id})


# ── Exports ──────────────────────────────────────────────

@api.get("/reports/exports", permission="core.reports.export")
def list_exports(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    result = ReportExport.find(workspace_id=workspace_id, page=page, limit=limit)
    return response.ok(
        [e.to_dict() for e in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/reports/exports/{export_id}", permission="core.reports.export")
def get_export(request, export_id):
    export = ReportExport.find_by_id(export_id)
    if not export:
        return response.not_found("Export not found")
    return response.ok(export.to_dict())


@api.post("/reports/export", permission="core.reports.export")
def generate_export(request):
    """Generate a report export."""
    data = json.loads(request.body)
    export = ReportExport.create(
        report_id=data.get("report_id", ""),
        report_name=data.get("report_name", "Export"),
        format=data.get("format", "pdf"),
        parameters=data.get("parameters", {}),
        status="completed",
        generated_by=data.get("generated_by", ""),
        workspace_id=data.get("workspace_id", ""),
    )

    event.publish("core.reports.export.generated", {
        "export_id": export._id,
        "report_name": data.get("report_name"),
        "format": data.get("format"),
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(export.to_dict())
