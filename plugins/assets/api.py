"""
Asset Management — REST API
=============================
Asset register, categories, depreciation, transfers,
audits, maintenance, and documents.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import (
    Asset,
    AssetAudit,
    AssetCategory,
    AssetDepreciation,
    AssetDocument,
    AssetMaintenance,
    AssetTransfer,
)


# ═══════════════════════════════════════════════════════════
# Asset Categories
# ═══════════════════════════════════════════════════════════

@api.get("/assets/categories", permission="assets.category.view")
def list_categories(request):
    workspace_id = request.GET.get("workspace_id", "")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if search:
        kwargs["search"] = search
    result = AssetCategory.find(**kwargs)
    return response.ok(
        [c.to_dict() for c in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/assets/categories", permission="assets.category.create")
def create_category(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    cat = AssetCategory.create(
        name=data.get("name", ""),
        description=data.get("description", ""),
        parent_category_id=data.get("parent_category_id", ""),
        depreciation_method=data.get("depreciation_method", "straight_line"),
        default_useful_life_years=data.get("default_useful_life_years", 5),
        default_depreciation_rate=data.get("default_depreciation_rate", 10.0),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(cat.to_dict())


@api.put("/assets/categories/{cat_id}", permission="assets.category.edit")
def update_category(request, cat_id):
    data = json.loads(request.body)
    cat = AssetCategory.find_by_id(cat_id)
    if not cat:
        return response.not_found("Category not found")

    for key in ("name", "description", "depreciation_method",
                 "default_useful_life_years", "default_depreciation_rate",
                 "parent_category_id", "is_active"):
        if key in data:
            setattr(cat, key, data[key])
    cat.save()
    return response.ok(cat.to_dict())


@api.delete("/assets/categories/{cat_id}", permission="assets.category.delete")
def delete_category(request, cat_id):
    cat = AssetCategory.find_by_id(cat_id)
    if not cat:
        return response.not_found("Category not found")
    cat.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Assets (Register)
# ═══════════════════════════════════════════════════════════

@api.get("/assets", permission="assets.asset.view")
def list_assets(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    category_id = request.GET.get("category_id")
    condition = request.GET.get("condition")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if category_id:
        kwargs["category_id"] = category_id
    if condition:
        kwargs["condition"] = condition
    if search:
        kwargs["search"] = search
    result = Asset.find(**kwargs)
    return response.ok(
        [a.to_dict() for a in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/assets/{asset_id}", permission="assets.asset.view")
def get_asset(request, asset_id):
    asset = Asset.find_by_id(asset_id)
    if not asset:
        return response.not_found("Asset not found")

    # Fetch related records
    depr = AssetDepreciation.find(asset_id=asset_id, limit=9999).get("items", [])
    transfers = AssetTransfer.find(asset_id=asset_id, limit=9999).get("items", [])
    audits = AssetAudit.find(asset_id=asset_id, limit=9999).get("items", [])
    maintenance = AssetMaintenance.find(asset_id=asset_id, limit=9999).get("items", [])
    docs = AssetDocument.find(asset_id=asset_id, limit=9999).get("items", [])

    data = asset.to_dict()
    data["depreciation_entries"] = [d.to_dict() for d in depr]
    data["transfers"] = [t.to_dict() for t in transfers]
    data["audits"] = [a.to_dict() for a in audits]
    data["maintenance_records"] = [m.to_dict() for m in maintenance]
    data["documents"] = [d.to_dict() for d in docs]
    return response.ok(data)


@api.post("/assets", permission="assets.asset.create")
def create_asset(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    purchase_cost = data.get("purchase_cost", 0)
    salvage_value = data.get("salvage_value", 0)

    # Initial current_value defaults to purchase_cost
    current_value = purchase_cost

    asset = Asset.create(
        asset_code=data.get("asset_code", ""),
        name=data.get("name", ""),
        description=data.get("description", ""),
        category_id=data.get("category_id", ""),
        category_name=data.get("category_name", ""),
        serial_number=data.get("serial_number", ""),
        model=data.get("model", ""),
        brand=data.get("brand", ""),
        manufacturer=data.get("manufacturer", ""),
        year_of_purchase=data.get("year_of_purchase", 0),
        purchase_date=data.get("purchase_date", ""),
        purchase_cost=purchase_cost,
        purchase_from=data.get("purchase_from", ""),
        invoice_number=data.get("invoice_number", ""),
        warranty_expiry_date=data.get("warranty_expiry_date", ""),
        current_value=current_value,
        salvage_value=salvage_value,
        depreciation_method=data.get("depreciation_method", "straight_line"),
        useful_life_years=data.get("useful_life_years", 5),
        depreciation_rate=data.get("depreciation_rate", 10.0),
        location=data.get("location", ""),
        department=data.get("department", ""),
        custodian_id=data.get("custodian_id", ""),
        custodian_name=data.get("custodian_name", ""),
        status=data.get("status", "active"),
        condition=data.get("condition", "good"),
        is_depreciable=data.get("is_depreciable", True),
        image_url=data.get("image_url", ""),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("assets.asset.created", {
        "asset_id": asset._id, "asset_code": asset.asset_code,
        "name": asset.name, "workspace_id": ws,
    })
    return response.created(asset.to_dict())


@api.put("/assets/{asset_id}", permission="assets.asset.edit")
def update_asset(request, asset_id):
    data = json.loads(request.body)
    asset = Asset.find_by_id(asset_id)
    if not asset:
        return response.not_found("Asset not found")

    for key in ("asset_code", "name", "description", "category_id", "category_name",
                 "serial_number", "model", "brand", "manufacturer",
                 "year_of_purchase", "purchase_date", "purchase_cost",
                 "purchase_from", "invoice_number", "warranty_expiry_date",
                 "current_value", "salvage_value", "accumulated_depreciation",
                 "last_depreciation_date", "depreciation_method",
                 "useful_life_years", "depreciation_rate",
                 "location", "department", "custodian_id", "custodian_name",
                 "status", "condition", "is_active", "is_depreciable",
                 "image_url", "notes", "tags"):
        if key in data:
            setattr(asset, key, data[key])
    asset.save()

    if asset.status in ("retired", "disposed", "sold"):
        event.publish("assets.asset.retired", {
            "asset_id": asset_id, "asset_code": asset.asset_code,
            "workspace_id": asset.workspace_id,
        })

    return response.ok(asset.to_dict())


@api.delete("/assets/{asset_id}", permission="assets.asset.delete")
def delete_asset(request, asset_id):
    asset = Asset.find_by_id(asset_id)
    if not asset:
        return response.not_found("Asset not found")
    asset.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Depreciation
# ═══════════════════════════════════════════════════════════

@api.get("/assets/{asset_id}/depreciation", permission="assets.asset.view")
def list_depreciation(request, asset_id):
    result = AssetDepreciation.find(asset_id=asset_id, limit=9999)
    return response.ok([d.to_dict() for d in result.get("items", [])])


@api.post("/assets/{asset_id}/depreciation", permission="assets.asset.edit")
def calculate_depreciation(request, asset_id):
    """Calculate and record depreciation for an asset."""
    data = json.loads(request.body)
    asset = Asset.find_by_id(asset_id)
    if not asset:
        return response.not_found("Asset not found")

    if not asset.is_depreciable:
        return response.bad_request("Asset is not depreciable")

    ws = asset.workspace_id
    period_name = data.get("period_name", "")
    depreciation_date = data.get("depreciation_date", "")

    opening_value = asset.current_value or asset.purchase_cost
    salvage = asset.salvage_value or 0
    useful_life = asset.useful_life_years or 5
    accumulated = asset.accumulated_depreciation or 0

    method = data.get("method", asset.depreciation_method or "straight_line")

    if method == "straight_line":
        depreciable_base = opening_value - salvage
        monthly_dep = depreciable_base / (useful_life * 12) if useful_life > 0 else 0
        depreciation_amount = round(monthly_dep, 2)
    elif method == "declining_balance":
        rate = (asset.depreciation_rate or 10) / 100
        depreciation_amount = round(opening_value * rate / 12, 2)
    else:
        # Default straight-line
        depreciable_base = opening_value - salvage
        monthly_dep = depreciable_base / (useful_life * 12) if useful_life > 0 else 0
        depreciation_amount = round(monthly_dep, 2)

    closing_value = max(opening_value - depreciation_amount, salvage)
    new_accumulated = accumulated + depreciation_amount

    entry = AssetDepreciation.create(
        asset_id=asset_id,
        asset_code=asset.asset_code,
        asset_name=asset.name,
        period_name=period_name,
        period_start=data.get("period_start", ""),
        period_end=data.get("period_end", ""),
        depreciation_date=depreciation_date,
        opening_value=opening_value,
        depreciation_amount=depreciation_amount,
        closing_value=closing_value,
        accumulated_depreciation=new_accumulated,
        method=method,
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Update asset values
    asset.current_value = closing_value
    asset.accumulated_depreciation = new_accumulated
    asset.last_depreciation_date = depreciation_date
    asset.save()

    return response.created(entry.to_dict())


# ═══════════════════════════════════════════════════════════
# Transfers
# ═══════════════════════════════════════════════════════════

@api.get("/assets/transfers", permission="assets.transfer.view")
def list_transfers(request):
    workspace_id = request.GET.get("workspace_id", "")
    asset_id = request.GET.get("asset_id")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if asset_id:
        kwargs["asset_id"] = asset_id
    result = AssetTransfer.find(**kwargs)
    return response.ok(
        [t.to_dict() for t in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/assets/transfers", permission="assets.transfer.create")
def create_transfer(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    asset_id = data.get("asset_id", "")

    transfer = AssetTransfer.create(
        asset_id=asset_id,
        asset_code=data.get("asset_code", ""),
        asset_name=data.get("asset_name", ""),
        transfer_date=data.get("transfer_date", ""),
        transfer_type=data.get("transfer_type", "location"),
        from_location=data.get("from_location", ""),
        to_location=data.get("to_location", ""),
        from_department=data.get("from_department", ""),
        to_department=data.get("to_department", ""),
        from_custodian=data.get("from_custodian", ""),
        to_custodian=data.get("to_custodian", ""),
        reason=data.get("reason", ""),
        authorized_by=data.get("authorized_by", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Update asset location if applicable
    if asset_id:
        asset = Asset.find_by_id(asset_id)
        if asset:
            if data.get("to_location"):
                asset.location = data["to_location"]
            if data.get("to_department"):
                asset.department = data["to_department"]
            if data.get("to_custodian"):
                asset.custodian_name = data["to_custodian"]
            asset.save()

            event.publish("assets.asset.transferred", {
                "asset_id": asset_id, "asset_code": asset.asset_code,
                "transfer_type": data.get("transfer_type"),
                "workspace_id": ws,
            })

    return response.created(transfer.to_dict())


# ═══════════════════════════════════════════════════════════
# Audits
# ═══════════════════════════════════════════════════════════

@api.get("/assets/audits", permission="assets.audit.view")
def list_audits(request):
    workspace_id = request.GET.get("workspace_id", "")
    asset_id = request.GET.get("asset_id")
    status = request.GET.get("status")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if asset_id:
        kwargs["asset_id"] = asset_id
    if status:
        kwargs["status"] = status
    result = AssetAudit.find(**kwargs)
    return response.ok(
        [a.to_dict() for a in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/assets/audits", permission="assets.audit.create")
def create_audit(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    audit = AssetAudit.create(
        asset_id=data.get("asset_id", ""),
        asset_code=data.get("asset_code", ""),
        asset_name=data.get("asset_name", ""),
        audit_date=data.get("audit_date", ""),
        scheduled_date=data.get("scheduled_date", ""),
        audit_type=data.get("audit_type", "physical"),
        status=data.get("status", "scheduled"),
        audited_by=data.get("audited_by", ""),
        audited_by_name=data.get("audited_by_name", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(audit.to_dict())


@api.put("/assets/audits/{audit_id}", permission="assets.audit.edit")
def update_audit(request, audit_id):
    data = json.loads(request.body)
    audit = AssetAudit.find_by_id(audit_id)
    if not audit:
        return response.not_found("Audit record not found")

    for key in ("status", "audit_date", "verified_location", "verified_condition",
                 "is_physically_verified", "discrepancy_notes", "action_taken",
                 "audited_by", "audited_by_name", "notes"):
        if key in data:
            setattr(audit, key, data[key])
    audit.save()

    if audit.status == "completed":
        # Update asset condition based on audit
        if audit.asset_id and audit.verified_condition:
            asset = Asset.find_by_id(audit.asset_id)
            if asset:
                asset.condition = audit.verified_condition
                if audit.verified_location:
                    asset.location = audit.verified_location
                asset.save()

        event.publish("assets.audit.completed", {
            "audit_id": audit_id, "asset_id": audit.asset_id,
            "verified_condition": audit.verified_condition,
            "discrepancy_notes": audit.discrepancy_notes,
            "workspace_id": audit.workspace_id,
        })

    return response.ok(audit.to_dict())


# ═══════════════════════════════════════════════════════════
# Maintenance
# ═══════════════════════════════════════════════════════════

@api.get("/assets/maintenance", permission="assets.maintenance.view")
def list_maintenance(request):
    workspace_id = request.GET.get("workspace_id", "")
    asset_id = request.GET.get("asset_id")
    status = request.GET.get("status")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if asset_id:
        kwargs["asset_id"] = asset_id
    if status:
        kwargs["status"] = status
    result = AssetMaintenance.find(**kwargs)
    return response.ok(
        [m.to_dict() for m in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/assets/maintenance", permission="assets.maintenance.create")
def create_maintenance(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    maint = AssetMaintenance.create(
        asset_id=data.get("asset_id", ""),
        asset_code=data.get("asset_code", ""),
        asset_name=data.get("asset_name", ""),
        maintenance_type=data.get("maintenance_type", ""),
        description=data.get("description", ""),
        service_provider=data.get("service_provider", ""),
        service_provider_contact=data.get("service_provider_contact", ""),
        date=data.get("date", ""),
        cost=data.get("cost", 0),
        invoice_number=data.get("invoice_number", ""),
        next_due_date=data.get("next_due_date", ""),
        status=data.get("status", "scheduled"),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    if maint.status == "scheduled":
        event.publish("assets.maintenance.due", {
            "maintenance_id": maint._id, "asset_id": data.get("asset_id"),
            "workspace_id": ws,
        })
    return response.created(maint.to_dict())


@api.put("/assets/maintenance/{maint_id}", permission="assets.maintenance.edit")
def update_maintenance(request, maint_id):
    data = json.loads(request.body)
    maint = AssetMaintenance.find_by_id(maint_id)
    if not maint:
        return response.not_found("Maintenance record not found")

    for key in ("maintenance_type", "description", "service_provider",
                 "service_provider_contact", "date", "completed_date",
                 "cost", "invoice_number", "next_due_date",
                 "status", "notes"):
        if key in data:
            setattr(maint, key, data[key])
    maint.save()

    if maint.status == "completed":
        event.publish("assets.maintenance.completed", {
            "maintenance_id": maint_id, "asset_id": maint.asset_id,
            "workspace_id": maint.workspace_id,
        })

    return response.ok(maint.to_dict())


# ═══════════════════════════════════════════════════════════
# Documents
# ═══════════════════════════════════════════════════════════

@api.get("/assets/{asset_id}/documents", permission="assets.document.view")
def list_documents(request, asset_id):
    result = AssetDocument.find(asset_id=asset_id, limit=9999)
    return response.ok([d.to_dict() for d in result.get("items", [])])


@api.post("/assets/{asset_id}/documents", permission="assets.document.edit")
def create_document(request, asset_id):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    doc = AssetDocument.create(
        asset_id=asset_id,
        asset_code=data.get("asset_code", ""),
        asset_name=data.get("asset_name", ""),
        document_type=data.get("document_type", ""),
        document_number=data.get("document_number", ""),
        title=data.get("title", ""),
        description=data.get("description", ""),
        file_url=data.get("file_url", ""),
        issue_date=data.get("issue_date", ""),
        expiry_date=data.get("expiry_date", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(doc.to_dict())


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/assets/summary", permission="assets.asset.view")
def assets_summary(request):
    workspace_id = request.GET.get("workspace_id", "")

    total_assets = Asset.find(workspace_id=workspace_id, limit=1).get("total", 0)
    active_assets = Asset.find(workspace_id=workspace_id, status="active", limit=1).get("total", 0)
    in_maintenance = Asset.find(workspace_id=workspace_id, status="in_maintenance", limit=1).get("total", 0)
    disposed = Asset.find(workspace_id=workspace_id, status="disposed", limit=1).get("total", 0)

    all_assets = Asset.find(workspace_id=workspace_id, limit=9999).get("items", [])
    total_purchase_cost = sum(a.purchase_cost or 0 for a in all_assets)
    total_current_value = sum(a.current_value or 0 for a in all_assets)
    total_depreciation = sum(a.accumulated_depreciation or 0 for a in all_assets)

    pending_audits = AssetAudit.find(
        workspace_id=workspace_id, status="scheduled", limit=1
    ).get("total", 0)
    pending_maintenance = AssetMaintenance.find(
        workspace_id=workspace_id, status="scheduled", limit=1
    ).get("total", 0)

    return response.ok({
        "total_assets": total_assets,
        "active_assets": active_assets,
        "assets_in_maintenance": in_maintenance,
        "disposed_assets": disposed,
        "total_purchase_cost": total_purchase_cost,
        "total_current_value": total_current_value,
        "total_accumulated_depreciation": total_depreciation,
        "pending_audits": pending_audits,
        "pending_maintenance": pending_maintenance,
    })
