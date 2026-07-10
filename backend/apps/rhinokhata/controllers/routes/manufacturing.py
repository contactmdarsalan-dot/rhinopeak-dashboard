"""
Manufacturing ERP Routes — Phase 1: Foundation
===============================================
Exposes CRUD endpoints for WorkCenter, BOM, Routing, WorkOrder,
BatchRecord (BMR), StandardCostCard, GRN, and GDN.
"""
from __future__ import annotations

from typing import Any

from django.http import HttpRequest

from apps.rhinokhata.controllers.shared import _query_int
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.services.approval_service import (
    get_approval_config, set_approval_config,
    submit_for_approval, approve_document, reject_document,
    get_approval_status, list_pending_approvals, list_approval_history,
)
from apps.rhinokhata.services.manufacturing_service import (
    # Work Center
    create_work_center, list_work_centers, get_work_center,
    update_work_center, delete_work_center,
    # BOM
    create_bom, list_boms, get_bom, update_bom, delete_bom,
    where_used, cost_rollup,
    # Routing
    create_routing, list_routings, get_routing, update_routing, delete_routing,
    # Work Order
    create_work_order, list_work_orders, get_work_order, update_work_order, delete_work_order,
    # Batch Record (BMR)
    create_batch_record, list_batch_records, get_batch_record, update_batch_record, delete_batch_record,
    batch_genealogy,
    # Standard Cost Card
    create_standard_cost_card, list_standard_cost_cards, get_standard_cost_card,
    update_standard_cost_card, delete_standard_cost_card,
    # GRN
    create_grn, list_grns, get_grn, update_grn, delete_grn,
    # GDN
    create_gdn, list_gdns, get_gdn, update_gdn, delete_gdn,
    # OEE / KPI
    record_oee_metrics, list_oee_metrics, get_oee_summary,
    record_downtime_entry, list_downtime_entries,
    # Audit
    list_manufacturing_audit_logs,
)
from apps.rhinokhata.services.ird_compliance_service import (
    generate_ird_sales_report, generate_ird_purchase_report,
    generate_vat_return_summary, generate_tds_certificate,
    get_ird_compliance_status,
)
from apps.rhinokhata.services.costing_service import (
    calculate_marginal_cost, calculate_absorption_cost,
    calculate_variance_analysis, list_variance_analyses,
    calculate_break_even, calculate_scrap_cost,
    list_scrap_analyses, allocate_byproduct_cost,
)
from apps.rhinokhata.services.mrp_service import (
    mrp_calculate, capacity_planning, generate_purchase_requisitions,
    mrp_explode,
)
from apps.rhinokhata.services.qms_service import (
    create_ncr, list_ncrs, get_ncr, update_ncr, delete_ncr,
    create_capa, list_capas, get_capa, update_capa, delete_capa,
    create_inspection_plan, list_inspection_plans, get_inspection_plan,
    update_inspection_plan, delete_inspection_plan, get_qms_dashboard,
    close_ncr, close_capa, add_ncr_note, update_ncr_status,
)
from apps.rhinokhata.services.compliance_service import (
    create_document, list_documents, get_document, update_document, delete_document,
    create_esignature, list_esignatures,
    create_checklist, list_checklists, get_checklist,
    submit_checklist_result, list_audit_results, get_compliance_dashboard,
)
from apps.rhinokhata.services.iot_service import (
    register_machine, list_machines, get_machine, update_machine, delete_machine,
    ingest_sensor_data, get_machine_readings, stream_sensor_events,
    record_production_counter, list_production_counters, get_iot_dashboard,
)
from . import delete as route_delete, get, patch, post


# ═══════════════════════════════════════════════════════════════════════
# 1. WORK CENTERS
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "work-centers"])
def mfg_work_centers_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_work_centers(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "work-centers"])
def mfg_work_centers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_work_center(user["workspaceId"], body)


@get(["manufacturing", "work-centers", ":wc_id"])
def mfg_work_centers_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wc_id: str, **kw: Any) -> dict[str, Any]:
    return get_work_center(user["workspaceId"], wc_id)


@patch(["manufacturing", "work-centers", ":wc_id"])
def mfg_work_centers_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wc_id: str, **kw: Any) -> dict[str, Any]:
    return update_work_center(user["workspaceId"], wc_id, body)


@route_delete(["manufacturing", "work-centers", ":wc_id"])
def mfg_work_centers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wc_id: str, **kw: Any) -> dict[str, Any]:
    return delete_work_center(user["workspaceId"], wc_id)


# ═══════════════════════════════════════════════════════════════════════
# 2. BILL OF MATERIALS (BOM)
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "boms"])
def mfg_boms_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_boms(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "boms"])
def mfg_boms_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_bom(user["workspaceId"], body)


@get(["manufacturing", "boms", ":bom_id"])
def mfg_boms_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bom_id: str, **kw: Any) -> dict[str, Any]:
    return get_bom(user["workspaceId"], bom_id)


@patch(["manufacturing", "boms", ":bom_id"])
def mfg_boms_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bom_id: str, **kw: Any) -> dict[str, Any]:
    return update_bom(user["workspaceId"], bom_id, body)


@route_delete(["manufacturing", "boms", ":bom_id"])
def mfg_boms_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bom_id: str, **kw: Any) -> dict[str, Any]:
    return delete_bom(user["workspaceId"], bom_id)


@get(["manufacturing", "boms", ":bom_id", "cost-rollup"])
def mfg_boms_cost_rollup(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bom_id: str, **kw: Any) -> dict[str, Any]:
    return {"rollup": cost_rollup(user["workspaceId"], bom_id)}


@get(["manufacturing", "where-used", ":component_id"])
def mfg_where_used(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], component_id: str, **kw: Any) -> dict[str, Any]:
    result = where_used(user["workspaceId"], component_id)
    return {"whereUsed": result.get("usedIn", [])}


# ═══════════════════════════════════════════════════════════════════════
# 3. ROUTING
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "routings"])
def mfg_routings_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_routings(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "routings"])
def mfg_routings_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_routing(user["workspaceId"], body)


@get(["manufacturing", "routings", ":routing_id"])
def mfg_routings_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], routing_id: str, **kw: Any) -> dict[str, Any]:
    return get_routing(user["workspaceId"], routing_id)


@patch(["manufacturing", "routings", ":routing_id"])
def mfg_routings_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], routing_id: str, **kw: Any) -> dict[str, Any]:
    return update_routing(user["workspaceId"], routing_id, body)


@route_delete(["manufacturing", "routings", ":routing_id"])
def mfg_routings_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], routing_id: str, **kw: Any) -> dict[str, Any]:
    return delete_routing(user["workspaceId"], routing_id)


# ═══════════════════════════════════════════════════════════════════════
# 4. WORK ORDERS
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "work-orders"])
def mfg_work_orders_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    status = str(request.GET.get("status", "")) or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_work_orders(user["workspaceId"], status=status, page=page, page_size=page_size)


@post(["manufacturing", "work-orders"])
def mfg_work_orders_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_work_order(user["workspaceId"], body)


@get(["manufacturing", "work-orders", ":wo_id"])
def mfg_work_orders_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wo_id: str, **kw: Any) -> dict[str, Any]:
    return get_work_order(user["workspaceId"], wo_id)


@patch(["manufacturing", "work-orders", ":wo_id"])
def mfg_work_orders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wo_id: str, **kw: Any) -> dict[str, Any]:
    return update_work_order(user["workspaceId"], wo_id, body)


@route_delete(["manufacturing", "work-orders", ":wo_id"])
def mfg_work_orders_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wo_id: str, **kw: Any) -> dict[str, Any]:
    return delete_work_order(user["workspaceId"], wo_id)


# ═══════════════════════════════════════════════════════════════════════
# 5. BATCH RECORDS (BMR)
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "batch-records"])
def mfg_batch_records_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_batch_records(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "batch-records"])
def mfg_batch_records_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_batch_record(user["workspaceId"], body)


@get(["manufacturing", "batch-records", ":bmr_id"])
def mfg_batch_records_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bmr_id: str, **kw: Any) -> dict[str, Any]:
    return get_batch_record(user["workspaceId"], bmr_id)


@patch(["manufacturing", "batch-records", ":bmr_id"])
def mfg_batch_records_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bmr_id: str, **kw: Any) -> dict[str, Any]:
    return update_batch_record(user["workspaceId"], bmr_id, body)


@route_delete(["manufacturing", "batch-records", ":bmr_id"])
def mfg_batch_records_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bmr_id: str, **kw: Any) -> dict[str, Any]:
    return delete_batch_record(user["workspaceId"], bmr_id)


@get(["manufacturing", "batch-records", ":bmr_id", "genealogy"])
def mfg_batch_genealogy(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bmr_id: str, **kw: Any) -> dict[str, Any]:
    return {"genealogy": batch_genealogy(user["workspaceId"], bmr_id)}


# ═══════════════════════════════════════════════════════════════════════
# 6. STANDARD COST CARDS
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "standard-cost-cards"])
def mfg_standard_cost_cards_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_standard_cost_cards(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "standard-cost-cards"])
def mfg_standard_cost_cards_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_standard_cost_card(user["workspaceId"], body)


@get(["manufacturing", "standard-cost-cards", ":scc_id"])
def mfg_standard_cost_cards_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], scc_id: str, **kw: Any) -> dict[str, Any]:
    return get_standard_cost_card(user["workspaceId"], scc_id)


@patch(["manufacturing", "standard-cost-cards", ":scc_id"])
def mfg_standard_cost_cards_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], scc_id: str, **kw: Any) -> dict[str, Any]:
    return update_standard_cost_card(user["workspaceId"], scc_id, body)


@route_delete(["manufacturing", "standard-cost-cards", ":scc_id"])
def mfg_standard_cost_cards_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], scc_id: str, **kw: Any) -> dict[str, Any]:
    return delete_standard_cost_card(user["workspaceId"], scc_id)


# ═══════════════════════════════════════════════════════════════════════
# 7. GOODS RECEIPT NOTE (GRN)
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "grns"])
def mfg_grns_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_grns(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "grns"])
def mfg_grns_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_grn(user["workspaceId"], body)


@get(["manufacturing", "grns", ":grn_id"])
def mfg_grns_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], grn_id: str, **kw: Any) -> dict[str, Any]:
    return get_grn(user["workspaceId"], grn_id)


@patch(["manufacturing", "grns", ":grn_id"])
def mfg_grns_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], grn_id: str, **kw: Any) -> dict[str, Any]:
    return update_grn(user["workspaceId"], grn_id, body)


@route_delete(["manufacturing", "grns", ":grn_id"])
def mfg_grns_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], grn_id: str, **kw: Any) -> dict[str, Any]:
    return delete_grn(user["workspaceId"], grn_id)


# ═══════════════════════════════════════════════════════════════════════
# 8. GOODS DISPATCH NOTE (GDN)
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "gdns"])
def mfg_gdns_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_gdns(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "gdns"])
def mfg_gdns_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_gdn(user["workspaceId"], body)


@get(["manufacturing", "gdns", ":gdn_id"])
def mfg_gdns_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], gdn_id: str, **kw: Any) -> dict[str, Any]:
    return get_gdn(user["workspaceId"], gdn_id)


@patch(["manufacturing", "gdns", ":gdn_id"])
def mfg_gdns_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], gdn_id: str, **kw: Any) -> dict[str, Any]:
    return update_gdn(user["workspaceId"], gdn_id, body)


@route_delete(["manufacturing", "gdns", ":gdn_id"])
def mfg_gdns_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], gdn_id: str, **kw: Any) -> dict[str, Any]:
    return delete_gdn(user["workspaceId"], gdn_id)


# ═══════════════════════════════════════════════════════════════════════
# 9. OEE / KPI
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "oee"])
def mfg_oee_list(request, body, user, **kw):
    wc = request.GET.get("workCenterId") or None
    df = request.GET.get("dateFrom") or None
    dt = request.GET.get("dateTo") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return {"oeeMetrics": list_oee_metrics(user["workspaceId"], work_center_id=wc, date_from=df, date_to=dt, page=page, page_size=page_size)}


@post(["manufacturing", "oee"])
def mfg_oee_create(request, body, user, **kw):
    return {"oeeMetric": record_oee_metrics(user["workspaceId"], body)}


@get(["manufacturing", "oee", "summary"])
def mfg_oee_summary(request, body, user, **kw):
    df = request.GET.get("dateFrom") or None
    dt = request.GET.get("dateTo") or None
    return get_oee_summary(user["workspaceId"], date_from=df, date_to=dt)


@get(["manufacturing", "downtime"])
def mfg_downtime_list(request, body, user, **kw):
    wc = request.GET.get("workCenterId") or None
    df = request.GET.get("dateFrom") or None
    dt = request.GET.get("dateTo") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return {"downtimeEntries": list_downtime_entries(user["workspaceId"], work_center_id=wc, date_from=df, date_to=dt, page=page, page_size=page_size)}


@post(["manufacturing", "downtime"])
def mfg_downtime_create(request, body, user, **kw):
    return {"downtimeEntry": record_downtime_entry(user["workspaceId"], body)}


# ═══════════════════════════════════════════════════════════════════════
# 10. AUDIT LOGS
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "audit"])
def mfg_audit_list(request, body, user, **kw):
    target_kind = request.GET.get("targetKind") or None
    target_id = request.GET.get("targetId") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return {"auditLogs": list_manufacturing_audit_logs(user["workspaceId"], target_kind=target_kind, target_id=target_id, page=page, page_size=page_size)}


# ═══════════════════════════════════════════════════════════════════════
# 11. APPROVAL WORKFLOW
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "approval", "config", ":doc_type"])
def mfg_approval_config_get(request, body, user, doc_type, **kw):
    return {"config": get_approval_config(user["workspaceId"], doc_type)}


@post(["manufacturing", "approval", "config"])
def mfg_approval_config_set(request, body, user, **kw):
    doc_type = body.get("documentType")
    if not doc_type:
        raise AppError(400, "documentType is required")
    return {"config": set_approval_config(user["workspaceId"], doc_type, body)}


@post(["manufacturing", "approval", "submit"])
def mfg_approval_submit(request, body, user, **kw):
    doc_type = body.get("documentType")
    doc_id = body.get("documentId")
    if not doc_type:
        raise AppError(400, "documentType is required")
    if not doc_id:
        raise AppError(400, "documentId is required")
    return {"approval": submit_for_approval(user["workspaceId"], doc_type, doc_id, user.get("id", ""))}


@post(["manufacturing", "approval", ":approval_id", "approve"])
def mfg_approval_approve(request, body, user, approval_id, **kw):
    return {"approval": approve_document(user["workspaceId"], approval_id, user.get("id", ""), body.get("comments", ""))}


@post(["manufacturing", "approval", ":approval_id", "reject"])
def mfg_approval_reject(request, body, user, approval_id, **kw):
    return {"approval": reject_document(user["workspaceId"], approval_id, user.get("id", ""), body.get("reason", ""))}


@get(["manufacturing", "approval", "status", ":doc_type", ":doc_id"])
def mfg_approval_status(request, body, user, doc_type, doc_id, **kw):
    status = get_approval_status(user["workspaceId"], doc_type, doc_id)
    return {"status": status}


@get(["manufacturing", "approval", "pending"])
def mfg_approval_pending(request, body, user, **kw):
    role = request.GET.get("role") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return {"pendingApprovals": list_pending_approvals(user["workspaceId"], role=role, page=page, page_size=page_size)}


@get(["manufacturing", "approval", "history"])
def mfg_approval_history(request, body, user, **kw):
    doc_type = request.GET.get("documentType") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return {"history": list_approval_history(user["workspaceId"], document_type=doc_type, page=page, page_size=page_size)}


# ═══════════════════════════════════════════════════════════════════════
# 12. IRD COMPLIANCE
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "ird", "compliance-status"])
def mfg_ird_compliance_status(request, body, user, **kw):
    return get_ird_compliance_status(user["workspaceId"])


@get(["manufacturing", "ird", "sales-report"])
def mfg_ird_sales_report(request, body, user, **kw):
    fiscal_year = request.GET.get("fiscalYear", "")
    from_date = request.GET.get("fromDate") or None
    to_date = request.GET.get("toDate") or None
    return generate_ird_sales_report(user["workspaceId"], fiscal_year, from_date, to_date)


@get(["manufacturing", "ird", "purchase-report"])
def mfg_ird_purchase_report(request, body, user, **kw):
    fiscal_year = request.GET.get("fiscalYear", "")
    from_date = request.GET.get("fromDate") or None
    to_date = request.GET.get("toDate") or None
    return generate_ird_purchase_report(user["workspaceId"], fiscal_year, from_date, to_date)


@get(["manufacturing", "ird", "vat-return"])
def mfg_ird_vat_return(request, body, user, **kw):
    fiscal_year = request.GET.get("fiscalYear", "")
    period = request.GET.get("period", "")
    return generate_vat_return_summary(user["workspaceId"], fiscal_year, period)


@get(["manufacturing", "ird", "tds-certificate"])
def mfg_ird_tds_certificate(request, body, user, **kw):
    fiscal_year = request.GET.get("fiscalYear", "")
    pan = request.GET.get("panNumber", "")
    return generate_tds_certificate(user["workspaceId"], pan, fiscal_year)


# ═══════════════════════════════════════════════════════════════════════
# 13. COSTING ENGINE — Marginal, Absorption, Variance, Break-even, Scrap
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "costing", "marginal", ":product_id"])
def mfg_costing_marginal(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw: Any) -> dict[str, Any]:
    return {"marginalCost": calculate_marginal_cost(user["workspaceId"], product_id)}


@get(["manufacturing", "costing", "absorption", ":product_id"])
def mfg_costing_absorption(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw: Any) -> dict[str, Any]:
    rate = float(request.GET.get("overheadRate", 0))
    return {"absorptionCost": calculate_absorption_cost(user["workspaceId"], product_id, overhead_rate=rate)}


@get(["manufacturing", "costing", "variance", ":product_id"])
def mfg_costing_variance(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw: Any) -> dict[str, Any]:
    period = request.GET.get("period", "current")
    return {"varianceAnalysis": calculate_variance_analysis(user["workspaceId"], product_id, period)}


@get(["manufacturing", "costing", "variances"])
def mfg_costing_variances_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    period = request.GET.get("period", "current")
    return list_variance_analyses(user["workspaceId"], period)


@get(["manufacturing", "costing", "break-even", ":product_id"])
def mfg_costing_break_even(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw: Any) -> dict[str, Any]:
    period_fixed = float(request.GET.get("periodFixedCosts", 0))
    return {"breakEven": calculate_break_even(user["workspaceId"], product_id, period_fixed_costs=period_fixed)}


@get(["manufacturing", "costing", "scrap", ":product_id"])
def mfg_costing_scrap(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw: Any) -> dict[str, Any]:
    period = request.GET.get("period", "current")
    return {"scrapCost": calculate_scrap_cost(user["workspaceId"], product_id, period)}


@get(["manufacturing", "costing", "scrap-analyses"])
def mfg_costing_scrap_analyses(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    period = request.GET.get("period", "current")
    return list_scrap_analyses(user["workspaceId"], period)


@post(["manufacturing", "costing", "byproduct"])
def mfg_costing_byproduct(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    product_id = body.get("productId", "")
    byproduct_value = float(body.get("byproductValue", 0))
    return {"byproductAllocation": allocate_byproduct_cost(user["workspaceId"], product_id, byproduct_value)}


# ═══════════════════════════════════════════════════════════════════════
# 14. MRP ENGINE — Time-phased netting, capacity, purchase requisitions
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "mrp", "calculate", ":product_id"])
def mfg_mrp_calculate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw: Any) -> dict[str, Any]:
    demand_qty = float(request.GET.get("demandQty", 0))
    horizon_weeks = int(request.GET.get("horizonWeeks", 12))
    return {"mrpResult": mrp_calculate(user["workspaceId"], product_id, demand_qty=demand_qty, horizon_weeks=horizon_weeks)}


@get(["manufacturing", "mrp", "capacity"])
def mfg_mrp_capacity(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    period_start = request.GET.get("periodStart", "")
    period_end = request.GET.get("periodEnd", "")
    return {"capacityPlanning": capacity_planning(user["workspaceId"], period_start, period_end)}


@get(["manufacturing", "mrp", "requisitions"])
def mfg_mrp_requisitions(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    product_id = request.GET.get("productId", "")
    return generate_purchase_requisitions(user["workspaceId"], product_id)


@get(["manufacturing", "mrp", "explode", ":product_id"])
def mfg_mrp_explode(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw: Any) -> dict[str, Any]:
    demand_qty = float(request.GET.get("demandQty", 0))
    return {"mrpExplosion": mrp_explode(user["workspaceId"], product_id, demand_qty=demand_qty)}


# ═══════════════════════════════════════════════════════════════════════
# 15. QMS — NCR, CAPA, Inspection Plans, Dashboard
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "qms", "dashboard"])
def mfg_qms_dashboard(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"qmsDashboard": get_qms_dashboard(user["workspaceId"])}


# ─── NCR ──────────────────────────────────────────────────────────────

@get(["manufacturing", "qms", "ncrs"])
def mfg_qms_ncrs_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    status = request.GET.get("status") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_ncrs(user["workspaceId"], status=status, page=page, page_size=page_size)


@post(["manufacturing", "qms", "ncrs"])
def mfg_qms_ncrs_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_ncr(user["workspaceId"], body)


@get(["manufacturing", "qms", "ncrs", ":ncr_id"])
def mfg_qms_ncrs_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ncr_id: str, **kw: Any) -> dict[str, Any]:
    result = get_ncr(user["workspaceId"], ncr_id)
    if result is None:
        return {"error": "NCR not found"}
    return {"ncr": result}


@patch(["manufacturing", "qms", "ncrs", ":ncr_id"])
def mfg_qms_ncrs_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ncr_id: str, **kw: Any) -> dict[str, Any]:
    return update_ncr(user["workspaceId"], ncr_id, body)


@route_delete(["manufacturing", "qms", "ncrs", ":ncr_id"])
def mfg_qms_ncrs_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ncr_id: str, **kw: Any) -> dict[str, Any]:
    return delete_ncr(user["workspaceId"], ncr_id)


# ─── CAPA ─────────────────────────────────────────────────────────────

@get(["manufacturing", "qms", "capas"])
def mfg_qms_capas_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    status = request.GET.get("status") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_capas(user["workspaceId"], status=status, page=page, page_size=page_size)


@post(["manufacturing", "qms", "capas"])
def mfg_qms_capas_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_capa(user["workspaceId"], body)


@get(["manufacturing", "qms", "capas", ":capa_id"])
def mfg_qms_capas_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], capa_id: str, **kw: Any) -> dict[str, Any]:
    result = get_capa(user["workspaceId"], capa_id)
    if result is None:
        return {"error": "CAPA not found"}
    return {"capa": result}


@patch(["manufacturing", "qms", "capas", ":capa_id"])
def mfg_qms_capas_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], capa_id: str, **kw: Any) -> dict[str, Any]:
    return update_capa(user["workspaceId"], capa_id, body)


@route_delete(["manufacturing", "qms", "capas", ":capa_id"])
def mfg_qms_capas_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], capa_id: str, **kw: Any) -> dict[str, Any]:
    return delete_capa(user["workspaceId"], capa_id)


# ─── Inspection Plans ─────────────────────────────────────────────────

@get(["manufacturing", "qms", "inspection-plans"])
def mfg_qms_inspection_plans_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_inspection_plans(user["workspaceId"], page=page, page_size=page_size)


@post(["manufacturing", "qms", "inspection-plans"])
def mfg_qms_inspection_plans_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_inspection_plan(user["workspaceId"], body)


@get(["manufacturing", "qms", "inspection-plans", ":plan_id"])
def mfg_qms_inspection_plans_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], plan_id: str, **kw: Any) -> dict[str, Any]:
    result = get_inspection_plan(user["workspaceId"], plan_id)
    if result is None:
        return {"error": "Inspection plan not found"}
    return {"inspectionPlan": result}


@patch(["manufacturing", "qms", "inspection-plans", ":plan_id"])
def mfg_qms_inspection_plans_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], plan_id: str, **kw: Any) -> dict[str, Any]:
    return update_inspection_plan(user["workspaceId"], plan_id, body)


@route_delete(["manufacturing", "qms", "inspection-plans", ":plan_id"])
def mfg_qms_inspection_plans_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], plan_id: str, **kw: Any) -> dict[str, Any]:
    return delete_inspection_plan(user["workspaceId"], plan_id)


# ═══════════════════════════════════════════════════════════════════════
# 16. ISO/GMP COMPLIANCE — Doc control, e-signatures, checklists, audits
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "compliance", "dashboard"])
def mfg_compliance_dashboard(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"complianceDashboard": get_compliance_dashboard(user["workspaceId"])}


# ─── Documents ────────────────────────────────────────────────────────

@get(["manufacturing", "compliance", "documents"])
def mfg_compliance_documents_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    doc_type = request.GET.get("documentType") or None
    status = request.GET.get("status") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_documents(user["workspaceId"], doc_type=doc_type, status=status, page=page, page_size=page_size)


@post(["manufacturing", "compliance", "documents"])
def mfg_compliance_documents_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_document(user["workspaceId"], body)


@get(["manufacturing", "compliance", "documents", ":doc_id"])
def mfg_compliance_documents_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], doc_id: str, **kw: Any) -> dict[str, Any]:
    return get_document(user["workspaceId"], doc_id)


@patch(["manufacturing", "compliance", "documents", ":doc_id"])
def mfg_compliance_documents_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], doc_id: str, **kw: Any) -> dict[str, Any]:
    return update_document(user["workspaceId"], doc_id, body)


@route_delete(["manufacturing", "compliance", "documents", ":doc_id"])
def mfg_compliance_documents_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], doc_id: str, **kw: Any) -> dict[str, Any]:
    return delete_document(user["workspaceId"], doc_id)


# ─── E-Signatures ─────────────────────────────────────────────────────

@get(["manufacturing", "compliance", "esignatures"])
def mfg_compliance_esignatures_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    document_id = request.GET.get("documentId") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_esignatures(user["workspaceId"], document_id=document_id, page=page, page_size=page_size)


@post(["manufacturing", "compliance", "esignatures"])
def mfg_compliance_esignatures_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_esignature(user["workspaceId"], body)


# ─── Checklists ───────────────────────────────────────────────────────

@get(["manufacturing", "compliance", "checklists"])
def mfg_compliance_checklists_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    area = request.GET.get("area") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_checklists(user["workspaceId"], area=area, page=page, page_size=page_size)


@post(["manufacturing", "compliance", "checklists"])
def mfg_compliance_checklists_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_checklist(user["workspaceId"], body)


@get(["manufacturing", "compliance", "checklists", ":checklist_id"])
def mfg_compliance_checklists_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], checklist_id: str, **kw: Any) -> dict[str, Any]:
    return get_checklist(user["workspaceId"], checklist_id)


# ─── Audit Results ────────────────────────────────────────────────────

@post(["manufacturing", "compliance", "audit-results"])
def mfg_compliance_audit_results_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    checklist_id = body.get("checklistId", "")
    return submit_checklist_result(user["workspaceId"], checklist_id, body)


@get(["manufacturing", "compliance", "audit-results"])
def mfg_compliance_audit_results_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    area = request.GET.get("area") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_audit_results(user["workspaceId"], area=area, page=page, page_size=page_size)


# ═══════════════════════════════════════════════════════════════════════
# 17. IoT & MACHINE INTEGRATION — Machines, sensors, production counters
# ═══════════════════════════════════════════════════════════════════════

@get(["manufacturing", "iot", "dashboard"])
def mfg_iot_dashboard(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"iotDashboard": get_iot_dashboard(user["workspaceId"])}


# ─── Machines ─────────────────────────────────────────────────────────

@get(["manufacturing", "iot", "machines"])
def mfg_iot_machines_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    work_center_id = request.GET.get("workCenterId") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_machines(user["workspaceId"], work_center_id=work_center_id, page=page, page_size=page_size)


@post(["manufacturing", "iot", "machines"])
def mfg_iot_machines_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return register_machine(user["workspaceId"], body)


@get(["manufacturing", "iot", "machines", ":machine_id"])
def mfg_iot_machines_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], machine_id: str, **kw: Any) -> dict[str, Any]:
    return get_machine(user["workspaceId"], machine_id)


@patch(["manufacturing", "iot", "machines", ":machine_id"])
def mfg_iot_machines_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], machine_id: str, **kw: Any) -> dict[str, Any]:
    return update_machine(user["workspaceId"], machine_id, body)


@route_delete(["manufacturing", "iot", "machines", ":machine_id"])
def mfg_iot_machines_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], machine_id: str, **kw: Any) -> dict[str, Any]:
    return delete_machine(user["workspaceId"], machine_id)


@get(["manufacturing", "iot", "machines", ":machine_id", "readings"])
def mfg_iot_machines_readings(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], machine_id: str, **kw: Any) -> dict[str, Any]:
    sensor_id = request.GET.get("sensorId") or None
    limit = _query_int(request, "limit", 100, minimum=1, maximum=1000)
    return get_machine_readings(user["workspaceId"], machine_id, sensor_id=sensor_id, limit=limit)


# ─── Sensor Data ──────────────────────────────────────────────────────

@post(["manufacturing", "iot", "sensor-data"])
def mfg_iot_sensor_data(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return ingest_sensor_data(user["workspaceId"], body)


@get(["manufacturing", "iot", "stream", ":machine_id"])
def mfg_iot_stream(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], machine_id: str, **kw: Any) -> dict[str, Any]:
    after_id = request.GET.get("afterId", "")
    return {"stream": stream_sensor_events(user["workspaceId"], machine_id, after_id)}


# ─── Production Counters ──────────────────────────────────────────────

@get(["manufacturing", "iot", "counters"])
def mfg_iot_counters_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    machine_id = request.GET.get("machineId") or None
    page = _query_int(request, "page", 1, minimum=1)
    page_size = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_production_counters(user["workspaceId"], machine_id=machine_id, page=page, page_size=page_size)


@post(["manufacturing", "iot", "counters"])
def mfg_iot_counters_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return record_production_counter(user["workspaceId"], body)


# ═══════════════════════════════════════════════════════════════════════
# 18. QMS ENHANCED — Close NCR/CAPA, status update, NCR notes
# ═══════════════════════════════════════════════════════════════════════

@post(["manufacturing", "qms", "ncrs", ":ncr_id", "close"])
def mfg_qms_ncrs_close(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ncr_id: str, **kw: Any) -> dict[str, Any]:
    return close_ncr(user["workspaceId"], ncr_id, body)


@post(["manufacturing", "qms", "ncrs", ":ncr_id", "note"])
def mfg_qms_ncrs_note(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ncr_id: str, **kw: Any) -> dict[str, Any]:
    return add_ncr_note(user["workspaceId"], ncr_id, body)


@post(["manufacturing", "qms", "capas", ":capa_id", "close"])
def mfg_qms_capas_close(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], capa_id: str, **kw: Any) -> dict[str, Any]:
    return close_capa(user["workspaceId"], capa_id, body)
