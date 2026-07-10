"""
CRM — REST API
===============
CRUD for contacts (wrapping monolith), leads, deals, activities, pipelines.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response
from apps.rhinokhata.services.mongo_service import (
    authenticate_access_token as _authenticate_access_token,
    create_customer as _create_customer,
    update_customer as _update_customer,
    create_party as _create_party,
    update_party as _update_party,
    delete_party as _delete_party,
)

from .models import Activity, Contact, Deal, Lead, Pipeline


# ── Contacts ─────────────────────────────────────────────

@api.get("/crm/contacts", permission="crm.contact.view")
def list_contacts(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    contact_type = request.GET.get("contact_type")
    search = request.GET.get("search", "")
    assigned_to = request.GET.get("assigned_to")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if contact_type:
        kwargs["contact_type"] = contact_type
    if assigned_to:
        kwargs["assigned_to"] = assigned_to
    if search:
        kwargs["search"] = search

    result = Contact.find(**kwargs)
    return response.ok(
        [c.to_dict() for c in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/crm/contacts/{contact_id}", permission="crm.contact.view")
def get_contact(request, contact_id):
    contact = Contact.find_by_id(contact_id)
    if not contact:
        return response.not_found("Contact not found")
    return response.ok(contact.to_dict())


@api.post("/crm/contacts", permission="crm.contact.create")
def create_contact(request):
    data = json.loads(request.body)
    contact = Contact.create(**data)

    # Sync to monolith if requested
    if data.get("sync_to_monolith", True):
        try:
            token = data.get("accessToken", "")
            user = _authenticate_access_token(token)
            contact.sync_to_monolith(user)
        except Exception as e:
            pass  # Non-critical: plugin model exists regardless

    event.publish("crm.contact.created", {
        "contact_id": contact._id,
        "name": contact.name,
        "contact_type": contact.contact_type,
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(contact.to_dict())


@api.put("/crm/contacts/{contact_id}", permission="crm.contact.edit")
def update_contact(request, contact_id):
    data = json.loads(request.body)
    contact = Contact.find_by_id(contact_id)
    if not contact:
        return response.not_found("Contact not found")

    for key in ("name", "email", "phone", "contact_type", "company", "designation",
                 "address", "city", "state", "country", "pincode", "gstin", "pan",
                 "website", "notes", "tags", "assigned_to", "source", "is_active"):
        if key in data:
            setattr(contact, key, data[key])
    contact.save()

    if data.get("sync_to_monolith", True) and contact.monolith_party_id:
        try:
            token = data.get("accessToken", "")
            user = _authenticate_access_token(token)
            contact.sync_to_monolith(user)
        except Exception:
            pass

    event.publish("crm.contact.updated", {
        "contact_id": contact_id,
        "workspace_id": contact.workspace_id,
    })
    return response.ok(contact.to_dict())


@api.delete("/crm/contacts/{contact_id}", permission="crm.contact.delete")
def delete_contact(request, contact_id):
    contact = Contact.find_by_id(contact_id)
    if not contact:
        return response.not_found("Contact not found")
    contact.is_active = False
    contact.save()

    event.publish("crm.contact.deleted", {
        "contact_id": contact_id,
        "workspace_id": contact.workspace_id,
    })
    return response.ok({"deactivated": contact_id})


# ── Leads ────────────────────────────────────────────────

@api.get("/crm/leads", permission="crm.lead.view")
def list_leads(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    assigned_to = request.GET.get("assigned_to")
    search = request.GET.get("search", "")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    if assigned_to:
        kwargs["assigned_to"] = assigned_to
    if search:
        kwargs["search"] = search

    result = Lead.find(**kwargs)
    return response.ok(
        [l.to_dict() for l in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/crm/leads/{lead_id}", permission="crm.lead.view")
def get_lead(request, lead_id):
    lead = Lead.find_by_id(lead_id)
    if not lead:
        return response.not_found("Lead not found")
    return response.ok(lead.to_dict())


@api.post("/crm/leads", permission="crm.lead.create")
def create_lead(request):
    data = json.loads(request.body)
    lead = Lead.create(**data)

    event.publish("crm.lead.created", {
        "lead_id": lead._id,
        "name": lead.name,
        "source": lead.source,
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(lead.to_dict())


@api.put("/crm/leads/{lead_id}", permission="crm.lead.edit")
def update_lead(request, lead_id):
    data = json.loads(request.body)
    lead = Lead.find_by_id(lead_id)
    if not lead:
        return response.not_found("Lead not found")

    old_status = lead.status
    for key in ("name", "email", "phone", "company", "source", "status",
                 "score", "budget", "notes", "tags", "assigned_to", "lost_reason"):
        if key in data:
            setattr(lead, key, data[key])
    lead.save()

    if old_status != lead.status:
        event.publish("crm.lead.status_changed", {
            "lead_id": lead_id,
            "old_status": old_status,
            "new_status": lead.status,
            "workspace_id": lead.workspace_id,
        })

    return response.ok(lead.to_dict())


@api.post("/crm/leads/{lead_id}/convert", permission="crm.lead.edit")
def convert_lead(request, lead_id):
    """Convert a qualified lead to a contact and optionally a deal."""
    data = json.loads(request.body)
    lead = Lead.find_by_id(lead_id)
    if not lead:
        return response.not_found("Lead not found")

    # Create contact from lead
    contact = Contact.create(
        name=lead.name,
        email=lead.email,
        phone=lead.phone,
        company=lead.company,
        contact_type="customer",
        source=lead.source,
        notes=lead.notes,
        tags=lead.tags,
        assigned_to=lead.assigned_to,
        workspace_id=lead.workspace_id,
    )

    # Optionally create a deal
    deal_id = ""
    deal_amount = data.get("deal_amount", lead.budget)
    if data.get("create_deal", False) and deal_amount > 0:
        deal = Deal.create(
            name=data.get("deal_name", f"Deal - {lead.name}"),
            contact_id=contact._id,
            contact_name=lead.name,
            company=lead.company,
            amount=deal_amount,
            lead_source=lead.source,
            assigned_to=lead.assigned_to,
            workspace_id=lead.workspace_id,
        )
        deal_id = deal._id

    # Update lead
    lead.status = "converted"
    lead.converted_to_contact = contact._id
    lead.converted_to_deal = deal_id
    lead.save()

    event.publish("crm.lead.status_changed", {
        "lead_id": lead_id,
        "new_status": "converted",
        "contact_id": contact._id,
        "deal_id": deal_id or None,
        "workspace_id": lead.workspace_id,
    })
    return response.ok({
        "lead": lead.to_dict(),
        "contact": contact.to_dict(),
        "deal_id": deal_id or None,
    })


# ── Deals ────────────────────────────────────────────────

@api.get("/crm/deals", permission="crm.deal.view")
def list_deals(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    stage = request.GET.get("stage")
    assigned_to = request.GET.get("assigned_to")
    search = request.GET.get("search", "")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if stage:
        kwargs["stage"] = stage
    if assigned_to:
        kwargs["assigned_to"] = assigned_to
    if search:
        kwargs["search"] = search

    result = Deal.find(**kwargs)
    return response.ok(
        [d.to_dict() for d in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/crm/deals/{deal_id}", permission="crm.deal.view")
def get_deal(request, deal_id):
    deal = Deal.find_by_id(deal_id)
    if not deal:
        return response.not_found("Deal not found")
    return response.ok(deal.to_dict())


@api.post("/crm/deals", permission="crm.deal.create")
def create_deal(request):
    data = json.loads(request.body)
    deal = Deal.create(**data)

    event.publish("crm.deal.created", {
        "deal_id": deal._id,
        "name": deal.name,
        "amount": deal.amount,
        "stage": deal.stage,
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(deal.to_dict())


@api.put("/crm/deals/{deal_id}", permission="crm.deal.edit")
def update_deal(request, deal_id):
    data = json.loads(request.body)
    deal = Deal.find_by_id(deal_id)
    if not deal:
        return response.not_found("Deal not found")

    old_stage = deal.stage
    for key in ("name", "contact_id", "contact_name", "company", "stage",
                 "amount", "probability", "expected_close_date", "actual_close_date",
                 "notes", "tags", "assigned_to", "lost_reason"):
        if key in data:
            setattr(deal, key, data[key])
    deal.save()

    # Fire stage change events
    if old_stage != deal.stage:
        event.publish("crm.deal.stage_changed", {
            "deal_id": deal_id,
            "old_stage": old_stage,
            "new_stage": deal.stage,
            "workspace_id": deal.workspace_id,
        })
    if deal.stage == "closed_won":
        event.publish("crm.deal.won", {
            "deal_id": deal_id,
            "amount": deal.amount,
            "workspace_id": deal.workspace_id,
        })
    elif deal.stage == "closed_lost":
        event.publish("crm.deal.lost", {
            "deal_id": deal_id,
            "amount": deal.amount,
            "lost_reason": deal.lost_reason,
            "workspace_id": deal.workspace_id,
        })

    return response.ok(deal.to_dict())


@api.get("/crm/deals/pipeline/value", permission="crm.deal.view")
def pipeline_value(request):
    """Get total pipeline value by stage."""
    workspace_id = request.GET.get("workspace_id", "")
    result = Deal.find(workspace_id=workspace_id, limit=500)
    deals = result.get("items", [])

    stages = {}
    total_weighted = 0.0
    total_amount = 0.0
    for d in deals:
        stage = d.stage
        stages.setdefault(stage, {"count": 0, "amount": 0.0, "weighted": 0.0})
        stages[stage]["count"] += 1
        stages[stage]["amount"] += d.amount
        stages[stage]["weighted"] += d.weighted_amount
        total_weighted += d.weighted_amount
        total_amount += d.amount

    return response.ok({
        "stages": stages,
        "total_amount": total_amount,
        "total_weighted": total_weighted,
        "total_deals": len(deals),
    })


# ── Activities ───────────────────────────────────────────

@api.get("/crm/activities", permission="crm.activity.view")
def list_activities(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    activity_type = request.GET.get("activity_type")
    status = request.GET.get("status")
    assigned_to = request.GET.get("assigned_to")
    contact_id = request.GET.get("contact_id")
    deal_id = request.GET.get("deal_id")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if activity_type:
        kwargs["activity_type"] = activity_type
    if status:
        kwargs["status"] = status
    if assigned_to:
        kwargs["assigned_to"] = assigned_to
    if contact_id:
        kwargs["contact_id"] = contact_id
    if deal_id:
        kwargs["deal_id"] = deal_id

    result = Activity.find(**kwargs)
    return response.ok(
        [a.to_dict() for a in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/crm/activities/{activity_id}", permission="crm.activity.view")
def get_activity(request, activity_id):
    activity = Activity.find_by_id(activity_id)
    if not activity:
        return response.not_found("Activity not found")
    return response.ok(activity.to_dict())


@api.post("/crm/activities", permission="crm.activity.create")
def create_activity(request):
    data = json.loads(request.body)
    activity = Activity.create(**data)
    return response.created(activity.to_dict())


@api.put("/crm/activities/{activity_id}", permission="crm.activity.create")
def update_activity(request, activity_id):
    data = json.loads(request.body)
    activity = Activity.find_by_id(activity_id)
    if not activity:
        return response.not_found("Activity not found")

    was_completed = activity.status == "completed"
    for key in ("subject", "activity_type", "status", "priority", "contact_id",
                 "lead_id", "deal_id", "assigned_to", "notes", "due_date",
                 "duration_minutes", "outcome"):
        if key in data:
            setattr(activity, key, data[key])
    activity.save()

    if not was_completed and activity.status == "completed":
        from apps.rhinokhata.services.normalization_service import iso_now
        activity.completed_at = iso_now()
        activity.save()
        event.publish("crm.activity.completed", {
            "activity_id": activity_id,
            "activity_type": activity.activity_type,
            "contact_id": activity.contact_id,
            "deal_id": activity.deal_id,
            "workspace_id": activity.workspace_id,
        })

    return response.ok(activity.to_dict())


# ── Pipelines ────────────────────────────────────────────

@api.get("/crm/pipelines", permission="crm.pipeline.manage")
def list_pipelines(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = Pipeline.find(workspace_id=workspace_id, limit=20)
    return response.ok([p.to_dict() for p in result.get("items", [])])


@api.post("/crm/pipelines", permission="crm.pipeline.manage")
def create_pipeline(request):
    data = json.loads(request.body)
    pipeline = Pipeline.create(**data)
    return response.created(pipeline.to_dict())


@api.put("/crm/pipelines/{pipeline_id}", permission="crm.pipeline.manage")
def update_pipeline(request, pipeline_id):
    data = json.loads(request.body)
    pipeline = Pipeline.find_by_id(pipeline_id)
    if not pipeline:
        return response.not_found("Pipeline not found")
    for key in ("name", "stages", "is_default", "is_active"):
        if key in data:
            setattr(pipeline, key, data[key])
    pipeline.save()
    return response.ok(pipeline.to_dict())


# ── Dashboard Data ───────────────────────────────────────

@api.get("/crm/summary", permission="crm.contact.view")
def crm_summary(request):
    """Get CRM dashboard summary counts."""
    workspace_id = request.GET.get("workspace_id", "")
    contacts = Contact.find(workspace_id=workspace_id, limit=1).get("total", 0)
    leads_new = Lead.find(workspace_id=workspace_id, status="new", limit=1).get("total", 0)
    deals_open = len(Deal.find(workspace_id=workspace_id, limit=500).get("items", []))
    activities_pending = Activity.find(
        workspace_id=workspace_id, status="pending", limit=1
    ).get("total", 0)

    return response.ok({
        "total_contacts": contacts,
        "new_leads": leads_new,
        "open_deals": deals_open,
        "pending_activities": activities_pending,
    })
