"""
CRM — Data Models
==================
Contact:   Customer/Party record (wraps monolith customer and party services)
Lead:      Potential customer in the sales pipeline
Deal:      Active sales opportunity
Activity:  Task, call, email, meeting logged against a contact/lead/deal
Pipeline:  Pipeline stage definitions
"""

from typing import Optional

from apps.rhinokhata.plugin_manager.sdk import Field, Model
from apps.rhinokhata.services.mongo_service import (
    create_customer as _create_customer,
    update_customer as _update_customer,
    create_party as _create_party,
    update_party as _update_party,
    delete_party as _delete_party,
    create_party_ledger_entry as _create_party_ledger_entry,
)

LEAD_STATUSES = ["new", "contacted", "qualified", "converted", "lost"]
DEAL_STAGES = ["qualification", "proposal", "negotiation", "closed_won", "closed_lost"]
ACTIVITY_TYPES = ["call", "email", "meeting", "note", "task", "demo", "follow_up"]
CONTACT_TYPES = ["customer", "supplier", "lead", "partner"]


# ── Contact ──────────────────────────────────────────────

class Contact(Model):
    """Customer/supplier/partner contact record.

    Wraps the monolith's customer and party services for synchronization.
    """

    __collection__ = "crm_contacts"
    __search_fields__ = ["name", "email", "phone", "company"]

    name: str = Field(str, required=True)
    email: str = Field(str, default="")
    phone: str = Field(str, default="")
    contact_type: str = Field(str, default="customer")  # customer, supplier, lead, partner
    company: str = Field(str, default="")
    designation: str = Field(str, default="")
    address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    country: str = Field(str, default="")
    pincode: str = Field(str, default="")
    gstin: str = Field(str, default="")
    pan: str = Field(str, default="")
    website: str = Field(str, default="")
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    assigned_to: str = Field(str, default="")  # user_id
    source: str = Field(str, default="")  # website, referral, walk_in, social, etc.
    monolith_party_id: str = Field(str, default="")
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

    def sync_to_monolith(self, user: dict) -> dict:
        """Sync this contact to the monolith party/customer collection."""
        payload = {
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "address": self.address,
            "city": self.city,
            "state": self.state,
            "country": self.country,
            "gstin": self.gstin,
            "pan": self.pan,
        }
        if self.contact_type == "customer":
            if self.monolith_party_id:
                return _update_customer(user, self.monolith_party_id, payload)
            result = _create_customer(user, payload)
            self.monolith_party_id = result.get("id", result.get("_id", ""))
            self.save()
            return result
        else:
            payload["partyType"] = self.contact_type
            if self.monolith_party_id:
                return _update_party(user, self.monolith_party_id, payload)
            result = _create_party(user, payload)
            self.monolith_party_id = result.get("id", result.get("_id", ""))
            self.save()
            return result


# ── Lead ─────────────────────────────────────────────────

class Lead(Model):
    """A potential customer in the sales pipeline."""

    __collection__ = "crm_leads"
    __search_fields__ = ["name", "email", "phone", "company"]

    name: str = Field(str, required=True)
    email: str = Field(str, default="")
    phone: str = Field(str, default="")
    company: str = Field(str, default="")
    designation: str = Field(str, default="")
    source: str = Field(str, default="")  # website, referral, cold_call, social, event, other
    status: str = Field(str, default="new")  # new, contacted, qualified, converted, lost
    score: int = Field(int, default=0)  # lead score 0-100
    budget: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    assigned_to: str = Field(str, default="")  # user_id
    converted_to_contact: str = Field(str, default="")  # contact_id if converted
    converted_to_deal: str = Field(str, default="")  # deal_id if converted
    lost_reason: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Deal ─────────────────────────────────────────────────

class Deal(Model):
    """An active sales opportunity/deal in the pipeline."""

    __collection__ = "crm_deals"
    __search_fields__ = ["name", "contact_name", "company"]

    name: str = Field(str, required=True)
    contact_id: str = Field(str, default="")
    contact_name: str = Field(str, default="")
    company: str = Field(str, default="")
    stage: str = Field(str, default="qualification")
    amount: float = Field(float, default=0.0)
    probability: int = Field(int, default=10)  # 0-100
    expected_close_date: str = Field(str, default="")
    actual_close_date: str = Field(str, default="")
    lead_source: str = Field(str, default="")
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    assigned_to: str = Field(str, default="")  # user_id
    lost_reason: str = Field(str, default="")
    pipeline_id: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

    @property
    def weighted_amount(self) -> float:
        """Calculate weighted pipeline value."""
        return self.amount * (self.probability / 100.0)


# ── Activity ─────────────────────────────────────────────

class Activity(Model):
    """A logged activity (call, email, meeting, task) against a CRM entity."""

    __collection__ = "crm_activities"
    __search_fields__ = ["subject", "type", "notes"]

    subject: str = Field(str, required=True)
    activity_type: str = Field(str, required=True)  # call, email, meeting, note, task, demo, follow_up
    status: str = Field(str, default="pending")  # pending, completed, cancelled
    priority: str = Field(str, default="normal")  # low, normal, high, urgent
    contact_id: str = Field(str, default="")
    lead_id: str = Field(str, default="")
    deal_id: str = Field(str, default="")
    assigned_to: str = Field(str, default="")  # user_id
    notes: str = Field(str, default="")
    due_date: str = Field(str, default="")
    completed_at: str = Field(str, default="")
    duration_minutes: int = Field(int, default=0)
    outcome: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Pipeline ─────────────────────────────────────────────

class Pipeline(Model):
    """Sales pipeline / stage configuration."""

    __collection__ = "crm_pipelines"
    __search_fields__ = ["name"]

    name: str = Field(str, required=True)
    stages: list = Field(list, default=[
        {"key": "qualification", "label": "Qualification", "probability": 10, "order": 1},
        {"key": "proposal", "label": "Proposal", "probability": 30, "order": 2},
        {"key": "negotiation", "label": "Negotiation", "probability": 60, "order": 3},
        {"key": "closed_won", "label": "Closed Won", "probability": 100, "order": 4, "is_terminal": True},
        {"key": "closed_lost", "label": "Closed Lost", "probability": 0, "order": 5, "is_terminal": True},
    ])
    is_default: bool = Field(bool, default=False)
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
