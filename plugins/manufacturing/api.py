"""
Manufacturing — REST API
==========================
BOMs, work orders, work centers, production batches, routings,
quality control, and standard cost cards.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import (
    BillOfMaterial, BOMItem, ProductionBatch, QualityCheck,
    Routing, RoutingStep, StandardCostCard, WorkCenter,
    WorkOrder, WorkOrderItem,
)


# ═══════════════════════════════════════════════════════════
# Work Centers
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/work-centers", permission="manufacturing.workcenter.view")
def list_work_centers(request):
    workspace_id = request.GET.get("workspace_id", "")
    search = request.GET.get("search", "")
    result = WorkCenter.find(workspace_id=workspace_id, search=search,
                              page=int(request.GET.get("page", 1)),
                              limit=int(request.GET.get("limit", 50)))
    return response.ok([w.to_dict() for w in result.get("items", [])],
                        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
                              "total": result.get("total")})


@api.get("/manufacturing/work-centers/{wc_id}", permission="manufacturing.workcenter.view")
def get_work_center(request, wc_id):
    wc = WorkCenter.find_by_id(wc_id)
    if not wc:
        return response.not_found("Work center not found")
    return response.ok(wc.to_dict())


@api.post("/manufacturing/work-centers", permission="manufacturing.workcenter.create")
def create_work_center(request):
    data = json.loads(request.body)
    wc = WorkCenter.create(
        name=data.get("name", ""), code=data.get("code", ""),
        type=data.get("type", "machine"), department=data.get("department", ""),
        description=data.get("description", ""), location=data.get("location", ""),
        hourly_labor_rate=data.get("hourly_labor_rate", 0),
        hourly_overhead_rate=data.get("hourly_overhead_rate", 0),
        hourly_machine_rate=data.get("hourly_machine_rate", 0),
        capacity_per_shift=data.get("capacity_per_shift", 0),
        uom=data.get("uom", "hours"), notes=data.get("notes", ""),
        workspace_id=data.get("workspace_id", ""),
        created_by=data.get("created_by", ""),
    )
    return response.created(wc.to_dict())


@api.put("/manufacturing/work-centers/{wc_id}", permission="manufacturing.workcenter.edit")
def update_work_center(request, wc_id):
    data = json.loads(request.body)
    wc = WorkCenter.find_by_id(wc_id)
    if not wc:
        return response.not_found("Work center not found")
    for key in ("name", "code", "type", "department", "description", "location",
                 "is_active", "hourly_labor_rate", "hourly_overhead_rate",
                 "hourly_machine_rate", "capacity_per_shift", "uom", "notes"):
        if key in data:
            setattr(wc, key, data[key])
    wc.save()
    return response.ok(wc.to_dict())


# ═══════════════════════════════════════════════════════════
# Bill of Materials
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/boms", permission="manufacturing.bom.view")
def list_boms(request):
    workspace_id = request.GET.get("workspace_id", "")
    search = request.GET.get("search", "")
    result = BillOfMaterial.find(workspace_id=workspace_id, search=search,
                                  page=int(request.GET.get("page", 1)),
                                  limit=int(request.GET.get("limit", 50)))
    return response.ok(
        [b.to_dict() for b in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/manufacturing/boms/{bom_id}", permission="manufacturing.bom.view")
def get_bom(request, bom_id):
    bom = BillOfMaterial.find_by_id(bom_id)
    if not bom:
        return response.not_found("BOM not found")
    items = BOMItem.find(bom_id=bom_id, limit=9999).get("items", [])
    data = bom.to_dict()
    data["items"] = [i.to_dict() for i in items]
    return response.ok(data)


@api.post("/manufacturing/boms", permission="manufacturing.bom.create")
def create_bom(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    items_data = data.get("items", [])

    # Calculate BOM costs from items
    total_mat = sum(i.get("total_cost", i.get("quantity", 0) * i.get("unit_cost", 0))
                    for i in items_data)

    bom = BillOfMaterial.create(
        name=data.get("name", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        product_sku=data.get("product_sku", ""),
        product_uom=data.get("product_uom", "pcs"),
        version=data.get("version", "1.0"),
        quantity=data.get("quantity", 1.0),
        total_material_cost=total_mat,
        total_cost=total_mat,
        wastage_percent=data.get("wastage_percent", 0),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Create BOM items
    for item in items_data:
        qty = item.get("quantity", 0)
        unit_cost = item.get("unit_cost", 0)
        BOMItem.create(
            bom_id=bom._id,
            product_id=item.get("product_id", ""),
            product_name=item.get("product_name", ""),
            product_sku=item.get("product_sku", ""),
            quantity=qty,
            uom=item.get("uom", "pcs"),
            unit_cost=unit_cost,
            total_cost=qty * unit_cost,
            is_scrap=item.get("is_scrap", False),
            scrap_percent=item.get("scrap_percent", 0),
            notes=item.get("notes", ""),
            workspace_id=ws,
        )

    event.publish("manufacturing.bom.created", {
        "bom_id": bom._id, "product_name": bom.product_name,
        "workspace_id": ws,
    })
    return response.created(bom.to_dict())


@api.put("/manufacturing/boms/{bom_id}", permission="manufacturing.bom.edit")
def update_bom(request, bom_id):
    data = json.loads(request.body)
    bom = BillOfMaterial.find_by_id(bom_id)
    if not bom:
        return response.not_found("BOM not found")
    for key in ("name", "product_id", "product_name", "product_sku", "product_uom",
                 "version", "quantity", "status", "is_default", "total_material_cost",
                 "total_cost", "wastage_percent", "notes"):
        if key in data:
            setattr(bom, key, data[key])
    bom.save()

    # Update items if provided
    if "items" in data:
        existing = BOMItem.find(bom_id=bom_id, limit=9999).get("items", [])
        for e in existing:
            e.delete()
        for item in data["items"]:
            qty = item.get("quantity", 0)
            unit_cost = item.get("unit_cost", 0)
            BOMItem.create(
                bom_id=bom_id,
                product_id=item.get("product_id", ""),
                product_name=item.get("product_name", ""),
                product_sku=item.get("product_sku", ""),
                quantity=qty,
                uom=item.get("uom", "pcs"),
                unit_cost=unit_cost,
                total_cost=qty * unit_cost,
                is_scrap=item.get("is_scrap", False),
                scrap_percent=item.get("scrap_percent", 0),
                notes=item.get("notes", ""),
                workspace_id=bom.workspace_id,
            )

    return response.ok(bom.to_dict())


# ═══════════════════════════════════════════════════════════
# Work Orders
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/work-orders", permission="manufacturing.workorder.view")
def list_work_orders(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if search:
        kwargs["search"] = search
    result = WorkOrder.find(**kwargs)
    return response.ok([w.to_dict() for w in result.get("items", [])],
                        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
                              "total": result.get("total")})


@api.get("/manufacturing/work-orders/{wo_id}", permission="manufacturing.workorder.view")
def get_work_order(request, wo_id):
    wo = WorkOrder.find_by_id(wo_id)
    if not wo:
        return response.not_found("Work order not found")
    items = WorkOrderItem.find(work_order_id=wo_id, limit=9999).get("items", [])
    batches = ProductionBatch.find(work_order_id=wo_id, limit=9999).get("items", [])
    data = wo.to_dict()
    data["operations"] = [i.to_dict() for i in items]
    data["batches"] = [b.to_dict() for b in batches]
    return response.ok(data)


@api.post("/manufacturing/work-orders", permission="manufacturing.workorder.create")
def create_work_order(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    qty = data.get("quantity_ordered", 0)

    wo = WorkOrder.create(
        wo_number=data.get("wo_number", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        product_sku=data.get("product_sku", ""),
        bom_id=data.get("bom_id", ""),
        bom_name=data.get("bom_name", ""),
        work_center_id=data.get("work_center_id", ""),
        work_center_name=data.get("work_center_name", ""),
        routing_id=data.get("routing_id", ""),
        quantity_ordered=qty,
        uom=data.get("uom", "pcs"),
        scheduled_start_date=data.get("scheduled_start_date", ""),
        scheduled_end_date=data.get("scheduled_end_date", ""),
        priority=data.get("priority", "medium"),
        assigned_to=data.get("assigned_to", ""),
        assigned_name=data.get("assigned_name", ""),
        estimated_hours=data.get("estimated_hours", 0),
        estimated_material_cost=data.get("estimated_material_cost", 0),
        estimated_labor_cost=data.get("estimated_labor_cost", 0),
        estimated_overhead_cost=data.get("estimated_overhead_cost", 0),
        total_estimated_cost=data.get("total_estimated_cost", 0),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Create work order items/operations if provided
    for op in data.get("operations", []):
        WorkOrderItem.create(
            work_order_id=wo._id,
            operation_name=op.get("operation_name", ""),
            operation_order=op.get("operation_order", 0),
            work_center_id=op.get("work_center_id", ""),
            work_center_name=op.get("work_center_name", ""),
            estimated_hours=op.get("estimated_hours", 0),
            workspace_id=ws,
        )

    event.publish("manufacturing.workorder.created", {
        "wo_id": wo._id, "wo_number": wo.wo_number,
        "product_name": wo.product_name, "workspace_id": ws,
    })
    return response.created(wo.to_dict())


@api.post("/manufacturing/work-orders/{wo_id}/start", permission="manufacturing.workorder.edit")
def start_work_order(request, wo_id):
    wo = WorkOrder.find_by_id(wo_id)
    if not wo:
        return response.not_found("Work order not found")
    data = json.loads(request.body)
    wo.status = "in_progress"
    wo.actual_start_date = data.get("actual_start_date", "")
    wo.save()
    event.publish("manufacturing.workorder.started", {
        "wo_id": wo_id, "workspace_id": wo.workspace_id,
    })
    return response.ok(wo.to_dict())


@api.post("/manufacturing/work-orders/{wo_id}/complete", permission="manufacturing.workorder.edit")
def complete_work_order(request, wo_id):
    data = json.loads(request.body)
    wo = WorkOrder.find_by_id(wo_id)
    if not wo:
        return response.not_found("Work order not found")
    wo.status = "completed"
    wo.actual_end_date = data.get("actual_end_date", "")
    wo.quantity_produced = data.get("quantity_produced", wo.quantity_produced)
    wo.quantity_rejected = data.get("quantity_rejected", wo.quantity_rejected)
    wo.actual_hours = data.get("actual_hours", wo.actual_hours)
    wo.actual_material_cost = data.get("actual_material_cost", wo.actual_material_cost)
    wo.actual_labor_cost = data.get("actual_labor_cost", wo.actual_labor_cost)
    wo.actual_overhead_cost = data.get("actual_overhead_cost", wo.actual_overhead_cost)
    wo.total_actual_cost = wo.actual_material_cost + wo.actual_labor_cost + wo.actual_overhead_cost
    wo.save()
    event.publish("manufacturing.workorder.completed", {
        "wo_id": wo_id, "wo_number": wo.wo_number,
        "quantity_produced": wo.quantity_produced, "workspace_id": wo.workspace_id,
    })
    return response.ok(wo.to_dict())


@api.post("/manufacturing/work-orders/{wo_id}/cancel", permission="manufacturing.workorder.delete")
def cancel_work_order(request, wo_id):
    wo = WorkOrder.find_by_id(wo_id)
    if not wo:
        return response.not_found("Work order not found")
    wo.status = "cancelled"
    wo.save()
    return response.ok(wo.to_dict())


# ═══════════════════════════════════════════════════════════
# Production Batches
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/batches", permission="manufacturing.batch.view")
def list_batches(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    wo_id = request.GET.get("work_order_id")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status: kwargs["status"] = status
    if wo_id: kwargs["work_order_id"] = wo_id
    result = ProductionBatch.find(**kwargs)
    return response.ok([b.to_dict() for b in result.get("items", [])],
                        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
                              "total": result.get("total")})


@api.post("/manufacturing/batches", permission="manufacturing.batch.create")
def create_batch(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    batch = ProductionBatch.create(
        batch_number=data.get("batch_number", ""),
        work_order_id=data.get("work_order_id", ""),
        wo_number=data.get("wo_number", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        product_sku=data.get("product_sku", ""),
        quantity_produced=data.get("quantity_produced", 0),
        uom=data.get("uom", "pcs"),
        manufacture_date=data.get("manufacture_date", ""),
        expiry_date=data.get("expiry_date", ""),
        warehouse_id=data.get("warehouse_id", ""),
        warehouse_name=data.get("warehouse_name", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    event.publish("manufacturing.batch.created", {
        "batch_id": batch._id, "batch_number": batch.batch_number,
        "workspace_id": ws,
    })
    return response.created(batch.to_dict())


@api.post("/manufacturing/batches/{batch_id}/complete", permission="manufacturing.batch.edit")
def complete_batch(request, batch_id):
    data = json.loads(request.body)
    batch = ProductionBatch.find_by_id(batch_id)
    if not batch:
        return response.not_found("Batch not found")
    batch.status = "completed"
    batch.quantity_passed = data.get("quantity_passed", batch.quantity_produced)
    batch.quantity_rejected = data.get("quantity_rejected", 0)
    batch.batch_cost = data.get("batch_cost", 0)
    batch.unit_cost = data.get("unit_cost", 0)
    batch.save()
    event.publish("manufacturing.batch.completed", {
        "batch_id": batch_id, "batch_number": batch.batch_number,
        "workspace_id": batch.workspace_id,
    })
    return response.ok(batch.to_dict())


# ═══════════════════════════════════════════════════════════
# Routings
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/routings", permission="manufacturing.routing.view")
def list_routings(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = Routing.find(workspace_id=workspace_id,
                           search=request.GET.get("search", ""),
                           page=int(request.GET.get("page", 1)),
                           limit=int(request.GET.get("limit", 50)))
    return response.ok([r.to_dict() for r in result.get("items", [])],
                        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
                              "total": result.get("total")})


@api.get("/manufacturing/routings/{routing_id}", permission="manufacturing.routing.view")
def get_routing(request, routing_id):
    routing = Routing.find_by_id(routing_id)
    if not routing:
        return response.not_found("Routing not found")
    steps = RoutingStep.find(routing_id=routing_id, limit=9999).get("items", [])
    data = routing.to_dict()
    data["steps"] = [s.to_dict() for s in sorted(steps, key=lambda x: x.step_order)]
    return response.ok(data)


@api.post("/manufacturing/routings", permission="manufacturing.routing.edit")
def create_routing(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    routing = Routing.create(
        name=data.get("name", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        product_sku=data.get("product_sku", ""),
        version=data.get("version", "1.0"),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    for step in data.get("steps", []):
        RoutingStep.create(
            routing_id=routing._id,
            operation_name=step.get("operation_name", ""),
            step_order=step.get("step_order", 0),
            work_center_id=step.get("work_center_id", ""),
            work_center_name=step.get("work_center_name", ""),
            description=step.get("description", ""),
            setup_time_minutes=step.get("setup_time_minutes", 0),
            run_time_per_unit=step.get("run_time_per_unit", 0),
            estimated_hours=step.get("estimated_hours", 0),
            estimated_cost=step.get("estimated_cost", 0),
            workspace_id=ws,
        )
    return response.created(routing.to_dict())


# ═══════════════════════════════════════════════════════════
# Quality Control
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/quality", permission="manufacturing.quality.view")
def list_quality_checks(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    batch_id = request.GET.get("batch_id")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status: kwargs["status"] = status
    if batch_id: kwargs["batch_id"] = batch_id
    result = QualityCheck.find(**kwargs)
    return response.ok([q.to_dict() for q in result.get("items", [])],
                        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
                              "total": result.get("total")})


@api.post("/manufacturing/quality", permission="manufacturing.quality.edit")
def create_quality_check(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    sample = data.get("sample_size", 0)
    defects = data.get("defects_found", 0)
    defect_rate = (defects / sample * 100) if sample > 0 else 0

    qc = QualityCheck.create(
        ticket_number=data.get("ticket_number", ""),
        batch_id=data.get("batch_id", ""),
        batch_number=data.get("batch_number", ""),
        work_order_id=data.get("work_order_id", ""),
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        inspector_name=data.get("inspector_name", ""),
        inspection_date=data.get("inspection_date", ""),
        sample_size=sample,
        defects_found=defects,
        defect_rate=round(defect_rate, 2),
        parameters=data.get("parameters", []),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(qc.to_dict())


@api.post("/manufacturing/quality/{qc_id}/close", permission="manufacturing.quality.edit")
def close_quality_check(request, qc_id):
    data = json.loads(request.body)
    qc = QualityCheck.find_by_id(qc_id)
    if not qc:
        return response.not_found("QC ticket not found")
    qc.status = data.get("status", "passed")
    qc.result = data.get("result", "")
    qc.action_taken = data.get("action_taken", "")
    qc.save()

    event_key = "manufacturing.quality.passed" if qc.status == "passed" else "manufacturing.quality.failed"
    event.publish(event_key, {
        "qc_id": qc_id, "batch_id": qc.batch_id,
        "status": qc.status, "workspace_id": qc.workspace_id,
    })

    # Update batch QC status
    if qc.batch_id:
        batch = ProductionBatch.find_by_id(qc.batch_id)
        if batch:
            batch.qc_status = qc.status
            if qc.status == "passed":
                batch.status = "released"
            elif qc.status == "failed":
                batch.status = "quarantined"
            batch.save()

    return response.ok(qc.to_dict())


# ═══════════════════════════════════════════════════════════
# Standard Cost Cards
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/cost-cards", permission="manufacturing.costcard.view")
def list_cost_cards(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = StandardCostCard.find(workspace_id=workspace_id,
                                    search=request.GET.get("search", ""),
                                    page=int(request.GET.get("page", 1)),
                                    limit=int(request.GET.get("limit", 50)))
    return response.ok([c.to_dict() for c in result.get("items", [])],
                        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
                              "total": result.get("total")})


@api.post("/manufacturing/cost-cards", permission="manufacturing.costcard.edit")
def create_cost_card(request):
    data = json.loads(request.body)
    mat = data.get("material_cost", 0)
    lab = data.get("labor_cost", 0)
    ovh = data.get("overhead_cost", 0)
    pkg = data.get("packaging_cost", 0)
    trn = data.get("transport_cost", 0)
    total = mat + lab + ovh + pkg + trn
    price = data.get("standard_price", 0)
    margin = ((price - total) / price * 100) if price > 0 else 0

    card = StandardCostCard.create(
        product_id=data.get("product_id", ""),
        product_name=data.get("product_name", ""),
        product_sku=data.get("product_sku", ""),
        version=data.get("version", "1.0"),
        effective_from=data.get("effective_from", ""),
        effective_to=data.get("effective_to", ""),
        material_cost=mat, labor_cost=lab, overhead_cost=ovh,
        packaging_cost=pkg, transport_cost=trn,
        total_standard_cost=total,
        standard_price=price, margin_percent=round(margin, 2),
        notes=data.get("notes", ""),
        workspace_id=data.get("workspace_id", ""),
        created_by=data.get("created_by", ""),
    )
    event.publish("manufacturing.cost.updated", {
        "cost_card_id": card._id, "product_name": card.product_name,
        "total_cost": total, "workspace_id": data.get("workspace_id"),
    })
    return response.created(card.to_dict())


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/manufacturing/summary", permission="manufacturing.workorder.view")
def manufacturing_summary(request):
    workspace_id = request.GET.get("workspace_id", "")

    active_orders = WorkOrder.find(
        workspace_id=workspace_id, status="in_progress", limit=1).get("total", 0)
    scheduled_orders = WorkOrder.find(
        workspace_id=workspace_id, status="scheduled", limit=1).get("total", 0)
    draft_orders = WorkOrder.find(
        workspace_id=workspace_id, status="draft", limit=1).get("total", 0)
    active_batches = ProductionBatch.find(
        workspace_id=workspace_id, status="in_progress", limit=1).get("total", 0)
    pending_qc = QualityCheck.find(
        workspace_id=workspace_id, status="pending", limit=1).get("total", 0)
    total_boms = BillOfMaterial.find(workspace_id=workspace_id, limit=1).get("total", 0)

    return response.ok({
        "active_work_orders": active_orders,
        "scheduled_orders": scheduled_orders,
        "draft_orders": draft_orders,
        "active_batches": active_batches,
        "pending_qc_checks": pending_qc,
        "total_boms": total_boms,
    })
