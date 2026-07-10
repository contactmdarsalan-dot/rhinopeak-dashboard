"""
Advanced ERP Routes — WMS, QC, Costing, Procurement, Bank Feeds, e-Invoice, Labor
"""
from __future__ import annotations
from typing import Any
from django.http import HttpRequest
from apps.rhinokhata.controllers.shared import _query_int
from . import delete as route_delete, get, patch, post

# ─── WMS: Warehouses ───────────────────────────────────────────────
from apps.rhinokhata.services.wms_service import (
    create_warehouse, list_warehouses, get_warehouse, update_warehouse, delete_warehouse,
    create_zone, list_zones, get_zone, update_zone, delete_zone,
    create_aisle, list_aisles, get_aisle, update_aisle, delete_aisle,
    create_bin, list_bins, get_bin, update_bin, delete_bin,
    get_warehouse_hierarchy, create_bin_transfer, list_bin_transfers,
    allocate_fifo_fefo, check_expiring_batches,
)

@get(["wms", "warehouses"])
def wms_warehouses_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_warehouses(user["workspaceId"], page=page, page_size=ps)

@post(["wms", "warehouses"])
def wms_warehouses_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return create_warehouse(user["workspaceId"], body)

@get(["wms", "warehouses", ":wh_id"])
def wms_warehouses_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wh_id: str, **kw):
    return get_warehouse(user["workspaceId"], wh_id)

@patch(["wms", "warehouses", ":wh_id"])
def wms_warehouses_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wh_id: str, **kw):
    return update_warehouse(user["workspaceId"], wh_id, body)

@route_delete(["wms", "warehouses", ":wh_id"])
def wms_warehouses_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wh_id: str, **kw):
    return delete_warehouse(user["workspaceId"], wh_id)

@get(["wms", "warehouses", ":wh_id", "hierarchy"])
def wms_warehouses_hierarchy(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], wh_id: str, **kw):
    return get_warehouse_hierarchy(user["workspaceId"], wh_id)

# ─── WMS: Zones ────────────────────────────────────────────────────

@get(["wms", "zones"])
def wms_zones_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    wh_id = request.GET.get("warehouseId", "")
    return list_zones(user["workspaceId"], warehouse_id=wh_id, page=page, page_size=ps)

@post(["wms", "zones"])
def wms_zones_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return create_zone(user["workspaceId"], body)

@get(["wms", "zones", ":zone_id"])
def wms_zones_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], zone_id: str, **kw):
    return get_zone(user["workspaceId"], zone_id)

@patch(["wms", "zones", ":zone_id"])
def wms_zones_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], zone_id: str, **kw):
    return update_zone(user["workspaceId"], zone_id, body)

@route_delete(["wms", "zones", ":zone_id"])
def wms_zones_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], zone_id: str, **kw):
    return delete_zone(user["workspaceId"], zone_id)

# ─── WMS: Aisles ───────────────────────────────────────────────────

@get(["wms", "aisles"])
def wms_aisles_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    zone_id = request.GET.get("zoneId", "")
    return list_aisles(user["workspaceId"], zone_id=zone_id, page=page, page_size=ps)

@post(["wms", "aisles"])
def wms_aisles_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return create_aisle(user["workspaceId"], body)

@get(["wms", "aisles", ":aisle_id"])
def wms_aisles_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], aisle_id: str, **kw):
    return get_aisle(user["workspaceId"], aisle_id)

@patch(["wms", "aisles", ":aisle_id"])
def wms_aisles_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], aisle_id: str, **kw):
    return update_aisle(user["workspaceId"], aisle_id, body)

@route_delete(["wms", "aisles", ":aisle_id"])
def wms_aisles_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], aisle_id: str, **kw):
    return delete_aisle(user["workspaceId"], aisle_id)

# ─── WMS: Bins ─────────────────────────────────────────────────────

@get(["wms", "bins"])
def wms_bins_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    aisle_id = request.GET.get("aisleId", "")
    bin_type = request.GET.get("binType", "")
    return list_bins(user["workspaceId"], aisle_id=aisle_id, bin_type=bin_type, page=page, page_size=ps)

@post(["wms", "bins"])
def wms_bins_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return create_bin(user["workspaceId"], body)

@get(["wms", "bins", ":bin_id"])
def wms_bins_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bin_id: str, **kw):
    return get_bin(user["workspaceId"], bin_id)

@patch(["wms", "bins", ":bin_id"])
def wms_bins_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bin_id: str, **kw):
    return update_bin(user["workspaceId"], bin_id, body)

@route_delete(["wms", "bins", ":bin_id"])
def wms_bins_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], bin_id: str, **kw):
    return delete_bin(user["workspaceId"], bin_id)

# ─── WMS: Bin Transfers ────────────────────────────────────────────

@post(["wms", "bin-transfers"])
def wms_bin_transfers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return create_bin_transfer(user["workspaceId"], body)

@get(["wms", "bin-transfers"])
def wms_bin_transfers_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_bin_transfers(user["workspaceId"], page=page, page_size=ps)

# ─── WMS: FIFO/FEFO Allocation ─────────────────────────────────────

@post(["wms", "allocate"])
def wms_allocate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    product_id = body.get("productId", "")
    qty = float(body.get("quantity", 0))
    method = str(body.get("method", "fefo")).strip()
    return allocate_fifo_fefo(user["workspaceId"], product_id, qty, method)

# ═══════════════════════════════════════════════════════════════════════
# QC GATEKEEPING
# ═══════════════════════════════════════════════════════════════════════

from apps.rhinokhata.services.qc_gate_service import (
    create_qc_ticket, list_qc_tickets, get_qc_ticket,
    update_qc_ticket, close_qc_ticket, get_qc_dashboard,
)

@post(["qc", "tickets"])
def qc_tickets_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return create_qc_ticket(user["workspaceId"], body)

@get(["qc", "tickets"])
def qc_tickets_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    status = request.GET.get("status", "")
    return list_qc_tickets(user["workspaceId"], status=status, page=page, page_size=ps)

@get(["qc", "tickets", ":ticket_id"])
def qc_tickets_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ticket_id: str, **kw):
    return get_qc_ticket(user["workspaceId"], ticket_id)

@patch(["qc", "tickets", ":ticket_id"])
def qc_tickets_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ticket_id: str, **kw):
    return update_qc_ticket(user["workspaceId"], ticket_id, body)

@post(["qc", "tickets", ":ticket_id", "close"])
def qc_tickets_close(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], ticket_id: str, **kw):
    disposition = str(body.get("disposition", "Passed")).strip()
    return close_qc_ticket(user["workspaceId"], ticket_id, disposition, payload=body)

@get(["qc", "dashboard"])
def qc_dashboard(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return get_qc_dashboard(user["workspaceId"])

# ═══════════════════════════════════════════════════════════════════════
# ENHANCED COSTING (AVCO / FIFO Layers)
# ═══════════════════════════════════════════════════════════════════════

from apps.rhinokhata.services.costing_enhanced_service import (
    avco_on_inbound, avco_on_outbound, get_avco_status,
    fifo_add_layer, fifo_consume, get_fifo_layers,
    get_cost_layers_summary,
)

@post(["costing", "avco", "inbound"])
def costing_avco_inbound(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return avco_on_inbound(user["workspaceId"], body.get("productId", ""),
                           float(body.get("quantity", 0)), float(body.get("unitCost", 0)))

@post(["costing", "avco", "outbound"])
def costing_avco_outbound(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return avco_on_outbound(user["workspaceId"], body.get("productId", ""),
                            float(body.get("quantity", 0)))

@get(["costing", "avco", ":product_id"])
def costing_avco_status(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw):
    return get_avco_status(user["workspaceId"], product_id)

@post(["costing", "fifo", "layers"])
def costing_fifo_add_layer(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return fifo_add_layer(user["workspaceId"], body.get("productId", ""),
                          body.get("batchId", ""), float(body.get("quantity", 0)),
                          float(body.get("unitCost", 0)))

@post(["costing", "fifo", "consume"])
def costing_fifo_consume(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return fifo_consume(user["workspaceId"], body.get("productId", ""),
                        float(body.get("quantity", 0)))

@get(["costing", "fifo", "layers", ":product_id"])
def costing_fifo_layers(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw):
    return get_fifo_layers(user["workspaceId"], product_id)

@get(["costing", "summary", ":product_id"])
def costing_summary(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw):
    return get_cost_layers_summary(user["workspaceId"], product_id)

# ═══════════════════════════════════════════════════════════════════════
# PREDICTIVE PROCUREMENT
# ═══════════════════════════════════════════════════════════════════════

from apps.rhinokhata.services.procurement_engine_service import (
    calculate_reorder, generate_procurement_proposals,
    list_procurement_proposals, get_procurement_proposal,
    approve_procurement_proposal, reject_procurement_proposal,
    convert_proposal_to_po,
)

@post(["procurement", "analyze", ":product_id"])
def procurement_analyze(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], product_id: str, **kw):
    days = int(body.get("days", 90))
    sl = float(body.get("serviceLevel", 0.95))
    return calculate_reorder(user["workspaceId"], product_id, days, sl)

@post(["procurement", "generate"])
def procurement_generate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    days = int(body.get("days", 90))
    sl = float(body.get("serviceLevel", 0.95))
    return generate_procurement_proposals(user["workspaceId"], days, sl)

@get(["procurement", "proposals"])
def procurement_proposals_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    status = request.GET.get("status", "")
    return list_procurement_proposals(user["workspaceId"], status=status, page=page, page_size=ps)

@get(["procurement", "proposals", ":proposal_id"])
def procurement_proposals_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], proposal_id: str, **kw):
    return get_procurement_proposal(user["workspaceId"], proposal_id)

@post(["procurement", "proposals", ":proposal_id", "approve"])
def procurement_proposals_approve(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], proposal_id: str, **kw):
    return approve_procurement_proposal(user["workspaceId"], proposal_id, body.get("approvedBy", ""))

@post(["procurement", "proposals", ":proposal_id", "reject"])
def procurement_proposals_reject(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], proposal_id: str, **kw):
    return reject_procurement_proposal(user["workspaceId"], proposal_id)

@post(["procurement", "proposals", ":proposal_id", "convert"])
def procurement_proposals_convert(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], proposal_id: str, **kw):
    return convert_proposal_to_po(user["workspaceId"], proposal_id)

# ═══════════════════════════════════════════════════════════════════════
# BANK FEEDS & FUZZY RECONCILIATION
# ═══════════════════════════════════════════════════════════════════════

from apps.rhinokhata.services.bank_feed_service import (
    create_bank_feed_connection, list_bank_feed_connections,
    get_bank_feed_connection, update_bank_feed_connection, delete_bank_feed_connection,
    parse_mt940, auto_reconcile_with_fuzzy,
)

@post(["bank-feeds", "connections"])
def bank_feeds_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return create_bank_feed_connection(user["workspaceId"], body)

@get(["bank-feeds", "connections"])
def bank_feeds_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_bank_feed_connections(user["workspaceId"], page=page, page_size=ps)

@get(["bank-feeds", "connections", ":conn_id"])
def bank_feeds_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], conn_id: str, **kw):
    return get_bank_feed_connection(user["workspaceId"], conn_id)

@patch(["bank-feeds", "connections", ":conn_id"])
def bank_feeds_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], conn_id: str, **kw):
    return update_bank_feed_connection(user["workspaceId"], conn_id, body)

@route_delete(["bank-feeds", "connections", ":conn_id"])
def bank_feeds_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], conn_id: str, **kw):
    return delete_bank_feed_connection(user["workspaceId"], conn_id)

@post(["bank-feeds", "parse-mt940"])
def bank_feeds_parse_mt940(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return parse_mt940(body.get("mt940Text", ""))

@post(["bank-feeds", "auto-reconcile", ":statement_id"])
def bank_feeds_auto_reconcile(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], statement_id: str, **kw):
    return auto_reconcile_with_fuzzy(user["workspaceId"], statement_id)

# ═══════════════════════════════════════════════════════════════════════
# E-INVOICING & FOREX
# ═══════════════════════════════════════════════════════════════════════

from apps.rhinokhata.services.e_invoice_service import (
    queue_einvoice, list_einvoice_logs,
    mark_einvoice_dispatched, mark_einvoice_failed,
    calculate_unrealized_forex, list_forex_valuations, get_forex_summary,
)

@post(["einvoice", "queue"])
def einvoice_queue(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return queue_einvoice(user["workspaceId"], body.get("referenceType", "sales"),
                          body.get("referenceId", ""), body.get("jurisdiction", "nepal"))

@get(["einvoice", "logs"])
def einvoice_logs_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    status = request.GET.get("status", "")
    return list_einvoice_logs(user["workspaceId"], status=status, page=page, page_size=ps)

@post(["einvoice", "logs", ":log_id", "dispatch"])
def einvoice_logs_dispatch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], log_id: str, **kw):
    return mark_einvoice_dispatched(user["workspaceId"], log_id, body.get("gatewayResponse", ""))

@post(["einvoice", "logs", ":log_id", "fail"])
def einvoice_logs_fail(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], log_id: str, **kw):
    return mark_einvoice_failed(user["workspaceId"], log_id, body.get("errorMessage", ""))

@post(["forex", "calculate"])
def forex_calculate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return calculate_unrealized_forex(user["workspaceId"])

@get(["forex", "valuations"])
def forex_valuations_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    return list_forex_valuations(user["workspaceId"], page=page, page_size=ps)

@get(["forex", "summary"])
def forex_summary(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return get_forex_summary(user["workspaceId"])

# ═══════════════════════════════════════════════════════════════════════
# LABOR & MACHINE TRACKING
# ═══════════════════════════════════════════════════════════════════════

from apps.rhinokhata.services.labor_tracking_service import (
    clock_in, clock_out, list_work_order_labors, get_work_order_labor, delete_work_order_labor,
    record_machine_run, list_machine_run_logs, get_machine_run_log, delete_machine_run_log,
    get_work_order_cost_summary,
)

@post(["labor", "clock-in"])
def labor_clock_in(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return clock_in(user["workspaceId"], body)

@post(["labor", "clock-out", ":labor_id"])
def labor_clock_out(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], labor_id: str, **kw):
    return clock_out(user["workspaceId"], labor_id)

@get(["labor", "entries"])
def labor_entries_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    wo_id = request.GET.get("workOrderId", "")
    return list_work_order_labors(user["workspaceId"], work_order_id=wo_id, page=page, page_size=ps)

@get(["labor", "entries", ":labor_id"])
def labor_entries_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], labor_id: str, **kw):
    return get_work_order_labor(user["workspaceId"], labor_id)

@route_delete(["labor", "entries", ":labor_id"])
def labor_entries_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], labor_id: str, **kw):
    return delete_work_order_labor(user["workspaceId"], labor_id)

@post(["labor", "machine-runs"])
def labor_machine_runs_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return record_machine_run(user["workspaceId"], body)

@get(["labor", "machine-runs"])
def labor_machine_runs_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    page = _query_int(request, "page", 1, minimum=1)
    ps = _query_int(request, "pageSize", 50, minimum=1, maximum=200)
    wo_id = request.GET.get("workOrderId", "")
    machine_id = request.GET.get("machineId", "")
    return list_machine_run_logs(user["workspaceId"], work_order_id=wo_id, machine_id=machine_id, page=page, page_size=ps)

@get(["labor", "machine-runs", ":log_id"])
def labor_machine_runs_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], log_id: str, **kw):
    return get_machine_run_log(user["workspaceId"], log_id)

@route_delete(["labor", "machine-runs", ":log_id"])
def labor_machine_runs_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], log_id: str, **kw):
    return delete_machine_run_log(user["workspaceId"], log_id)

@get(["labor", "work-order-cost", ":work_order_id"])
def labor_work_order_cost(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], work_order_id: str, **kw):
    return get_work_order_cost_summary(user["workspaceId"], work_order_id)


# ─── Batch Expiry (FEFO) ────────────────────────────────────────────

@get(["wms", "expiring-batches"])
def wms_expiring_batches(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    days = _query_int(request, "days", 30, minimum=1, maximum=365)
    return check_expiring_batches(user["workspaceId"], days=days)


# ─── E-Invoice Webhook Receiver ─────────────────────────────────────

from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from apps.rhinokhata.services.e_invoice_service import _get, _put, _now

@csrf_exempt
@require_POST
def einvoice_webhook(request: HttpRequest):
    """Receive e-invoice gateway callbacks (dispatch confirmation / failure)."""
    try:
        import json
        payload = json.loads(request.body)
    except Exception:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    log_id = payload.get("logId") or payload.get("id")
    status = payload.get("status", "").lower()
    if not log_id or status not in ("dispatched", "failed"):
        return JsonResponse({"error": "logId and status (dispatched|failed) required"}, status=400)
    ws = request.GET.get("workspaceId")
    if not ws:
        return JsonResponse({"error": "workspaceId query param required"}, status=400)
    existing = _get(ws, "e_invoice_logs", log_id)
    if not existing:
        return JsonResponse({"error": "Log not found"}, status=404)
    existing["invoiceStatus"] = status
    existing["gatewayResponse"] = payload.get("gatewayResponse") or payload.get("response")
    existing["dispatchedAt"] = _now() if status == "dispatched" else existing.get("dispatchedAt")
    existing["updatedAt"] = _now()
    _put(ws, "e_invoice_logs", log_id, existing)
    return JsonResponse({"ok": True, "status": status})


@get(["einvoice", "webhook-url"])
def einvoice_webhook_info(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw):
    return {"webhookUrl": f"/api/einvoice/webhook?workspaceId={user['workspaceId']}"}
