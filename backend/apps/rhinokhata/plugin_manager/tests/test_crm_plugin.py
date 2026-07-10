"""Integration tests for CRM plugin."""

import importlib.util
import sys
from pathlib import Path

import pytest

from apps.rhinokhata.plugin_manager.sdk import (
    InMemoryStorageBackend,
    set_storage_backend,
    reset_storage_backend,
)
from apps.rhinokhata.plugin_manager.event_bus import reset_event_bus
from apps.rhinokhata.plugin_manager.cron import reset_scheduler
from apps.rhinokhata.plugin_manager.registry import registry


def _load_plugin_module(module_path: str):
    safe_name = module_path.replace("/", ".").replace("\\", ".").replace(".py", "")
    full_path = Path(__file__).resolve().parents[5] / module_path
    spec = importlib.util.spec_from_file_location(safe_name, str(full_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load module: {module_path}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = mod
    spec.loader.exec_module(mod)
    return mod


_models = _load_plugin_module("plugins/crm/models.py")
Contact = _models.Contact
Lead = _models.Lead
Deal = _models.Deal
Activity = _models.Activity
Pipeline = _models.Pipeline


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Contact ─────────────────────────────────────────────

class TestContact:
    def test_create(self):
        c = Contact.create(
            name="Alice Smith", email="alice@test.com",
            phone="+91-9876543210", contact_type="customer",
            company="Acme Corp", workspace_id="ws_1",
        )
        assert c.name == "Alice Smith"
        assert c.contact_type == "customer"
        assert c.is_active

    def test_find_by_type(self):
        Contact.create(name="A", contact_type="customer", workspace_id="ws_1")
        Contact.create(name="B", contact_type="supplier", workspace_id="ws_1")
        result = Contact.find(workspace_id="ws_1", contact_type="customer")
        assert result["total"] == 1

    def test_search(self):
        Contact.create(name="Alice", email="alice@test.com", workspace_id="ws_1")
        result = Contact.find(workspace_id="ws_1", search="Alice")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Contact.create(name="A", workspace_id="ws_1")
        Contact.create(name="B", workspace_id="ws_2")
        assert Contact.find(workspace_id="ws_1")["total"] == 1

    def test_assigned_to(self):
        Contact.create(name="A", assigned_to="u1", workspace_id="ws_1")
        Contact.create(name="B", assigned_to="u2", workspace_id="ws_1")
        result = Contact.find(workspace_id="ws_1", assigned_to="u1")
        assert result["total"] == 1

    def test_tags(self):
        c = Contact.create(name="A", tags=["vip", "partner"], workspace_id="ws_1")
        assert "vip" in c.tags
        assert len(c.tags) == 2


# ── Lead ────────────────────────────────────────────────

class TestLead:
    def test_create(self):
        l = Lead.create(
            name="Bob Prospect", email="bob@test.com",
            source="website", status="new",
            score=50, workspace_id="ws_1",
        )
        assert l.name == "Bob Prospect"
        assert l.status == "new"
        assert l.score == 50

    def test_find_by_status(self):
        Lead.create(name="A", status="new", workspace_id="ws_1")
        Lead.create(name="B", status="contacted", workspace_id="ws_1")
        result = Lead.find(workspace_id="ws_1", status="new")
        assert result["total"] == 1

    def test_convert(self):
        l = Lead.create(name="A", status="qualified", workspace_id="ws_1")
        l.status = "converted"
        l.save()
        found = Lead.find_by_id(l._id)
        assert found.status == "converted"

    def test_assigned(self):
        Lead.create(name="A", assigned_to="u1", workspace_id="ws_1")
        result = Lead.find(workspace_id="ws_1", assigned_to="u1")
        assert result["total"] == 1


# ── Deal ─────────────────────────────────────────────────

class TestDeal:
    def test_create(self):
        d = Deal.create(
            name="Enterprise Deal", contact_name="Acme Corp",
            amount=500000, stage="qualification",
            probability=10, workspace_id="ws_1",
        )
        assert d.name == "Enterprise Deal"
        assert d.amount == 500000
        assert d.probability == 10

    def test_weighted_amount(self):
        d = Deal.create(name="A", amount=100000, probability=50, workspace_id="ws_1")
        assert d.weighted_amount == 50000.0

    def test_find_by_stage(self):
        Deal.create(name="A", stage="qualification", workspace_id="ws_1")
        Deal.create(name="B", stage="negotiation", workspace_id="ws_1")
        result = Deal.find(workspace_id="ws_1", stage="qualification")
        assert result["total"] == 1

    def test_close_deal(self):
        d = Deal.create(name="A", stage="negotiation", workspace_id="ws_1")
        d.stage = "closed_won"
        d.save()
        found = Deal.find_by_id(d._id)
        assert found.stage == "closed_won"

    def test_workspace_isolation(self):
        Deal.create(name="A", workspace_id="ws_1")
        Deal.create(name="B", workspace_id="ws_2")
        assert Deal.find(workspace_id="ws_1")["total"] == 1


# ── Activity ─────────────────────────────────────────────

class TestActivity:
    def test_create(self):
        a = Activity.create(
            subject="Call with Alice",
            activity_type="call",
            priority="high",
            contact_id="c1",
            workspace_id="ws_1",
        )
        assert a.subject == "Call with Alice"
        assert a.status == "pending"

    def test_find_by_type(self):
        Activity.create(subject="A", activity_type="call", workspace_id="ws_1")
        Activity.create(subject="B", activity_type="email", workspace_id="ws_1")
        result = Activity.find(workspace_id="ws_1", activity_type="call")
        assert result["total"] == 1

    def test_complete(self):
        a = Activity.create(subject="A", status="pending", workspace_id="ws_1")
        a.status = "completed"
        a.save()
        found = Activity.find_by_id(a._id)
        assert found.status == "completed"

    def test_find_by_status(self):
        Activity.create(subject="A", status="pending", workspace_id="ws_1")
        Activity.create(subject="B", status="completed", workspace_id="ws_1")
        result = Activity.find(workspace_id="ws_1", status="pending")
        assert result["total"] == 1

    def test_contact_linked(self):
        Activity.create(subject="A", contact_id="c1", workspace_id="ws_1")
        result = Activity.find(workspace_id="ws_1", contact_id="c1")
        assert result["total"] == 1

    def test_deal_linked(self):
        Activity.create(subject="A", deal_id="d1", workspace_id="ws_1")
        result = Activity.find(workspace_id="ws_1", deal_id="d1")
        assert result["total"] == 1


# ── Pipeline ─────────────────────────────────────────────

class TestPipeline:
    def test_create_default(self):
        p = Pipeline.create(name="Sales Pipeline", is_default=True, workspace_id="ws_1")
        assert p.name == "Sales Pipeline"
        assert p.is_default
        assert len(p.stages) == 5

    def test_custom_stages(self):
        p = Pipeline.create(
            name="Custom Pipeline",
            stages=[
                {"key": "lead_in", "label": "Lead In", "probability": 5, "order": 1},
                {"key": "demo", "label": "Demo", "probability": 25, "order": 2},
                {"key": "closed_won", "label": "Won", "probability": 100, "order": 3, "is_terminal": True},
            ],
            workspace_id="ws_1",
        )
        assert len(p.stages) == 3
        assert p.stages[1]["label"] == "Demo"

    def test_workspace_isolation(self):
        Pipeline.create(name="P1", workspace_id="ws_1")
        Pipeline.create(name="P2", workspace_id="ws_2")
        assert Pipeline.find(workspace_id="ws_1")["total"] == 1
