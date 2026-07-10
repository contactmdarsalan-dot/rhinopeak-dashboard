"""Integration tests for Asset Management plugin."""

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


_models = _load_plugin_module("plugins/assets/models.py")
AssetCategory = _models.AssetCategory
Asset = _models.Asset
AssetDepreciation = _models.AssetDepreciation
AssetTransfer = _models.AssetTransfer
AssetAudit = _models.AssetAudit
AssetMaintenance = _models.AssetMaintenance
AssetDocument = _models.AssetDocument


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Asset Category ───────────────────────────────────────

class TestAssetCategory:
    def test_create(self):
        c = AssetCategory.create(
            name="IT Equipment",
            description="Computers, laptops, printers, servers",
            depreciation_method="straight_line",
            default_useful_life_years=5,
            default_depreciation_rate=20.0,
            workspace_id="ws_1",
        )
        assert c.name == "IT Equipment"
        assert c.depreciation_method == "straight_line"
        assert c.default_useful_life_years == 5

    def test_search(self):
        AssetCategory.create(name="IT Equipment", workspace_id="ws_1")
        result = AssetCategory.find(workspace_id="ws_1", search="IT")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        AssetCategory.create(name="A", workspace_id="ws_1")
        AssetCategory.create(name="B", workspace_id="ws_2")
        assert AssetCategory.find(workspace_id="ws_1")["total"] == 1


# ── Asset ────────────────────────────────────────────────

class TestAsset:
    def test_create(self):
        a = Asset.create(
            asset_code="IT-001",
            name="Dell Latitude Laptop",
            category_id="c1", category_name="IT Equipment",
            serial_number="SN123456789",
            purchase_cost=85000, current_value=85000,
            location="Head Office - Floor 3",
            department="Engineering",
            custodian_name="Ravi Kumar",
            status="active", condition="new",
            workspace_id="ws_1",
        )
        assert a.asset_code == "IT-001"
        assert a.name == "Dell Latitude Laptop"
        assert a.purchase_cost == 85000
        assert a.current_value == 85000
        assert a.status == "active"
        assert a.condition == "new"

    def test_find_by_status(self):
        Asset.create(asset_code="A1", status="active", workspace_id="ws_1")
        Asset.create(asset_code="A2", status="in_maintenance", workspace_id="ws_1")
        result = Asset.find(workspace_id="ws_1", status="active")
        assert result["total"] == 1

    def test_find_by_category(self):
        Asset.create(asset_code="A1", category_id="c1", workspace_id="ws_1")
        Asset.create(asset_code="A2", category_id="c2", workspace_id="ws_1")
        result = Asset.find(workspace_id="ws_1", category_id="c1")
        assert result["total"] == 1

    def test_find_by_condition(self):
        Asset.create(asset_code="A1", condition="new", workspace_id="ws_1")
        Asset.create(asset_code="A2", condition="fair", workspace_id="ws_1")
        result = Asset.find(workspace_id="ws_1", condition="new")
        assert result["total"] == 1

    def test_search(self):
        Asset.create(asset_code="IT-001", name="Dell Laptop", workspace_id="ws_1")
        result = Asset.find(workspace_id="ws_1", search="Dell")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Asset.create(asset_code="A1", workspace_id="ws_1")
        Asset.create(asset_code="A2", workspace_id="ws_2")
        assert Asset.find(workspace_id="ws_1")["total"] == 1

    def test_update_values(self):
        a = Asset.create(asset_code="A1", purchase_cost=100000, current_value=100000,
                          workspace_id="ws_1")
        a.current_value = 80000
        a.accumulated_depreciation = 20000
        a.save()
        found = Asset.find_by_id(a._id)
        assert found.current_value == 80000
        assert found.accumulated_depreciation == 20000

    def test_retire(self):
        a = Asset.create(asset_code="A1", status="active", workspace_id="ws_1")
        a.status = "retired"
        a.is_active = False
        a.save()
        found = Asset.find_by_id(a._id)
        assert found.status == "retired"
        assert not found.is_active

    def test_tags(self):
        a = Asset.create(asset_code="A1", tags=["laptop", "dell"], workspace_id="ws_1")
        assert "laptop" in a.tags
        assert len(a.tags) == 2


# ── Asset Depreciation ───────────────────────────────────

class TestAssetDepreciation:
    def test_create_entry(self):
        e = AssetDepreciation.create(
            asset_id="a1", asset_code="IT-001", asset_name="Dell Laptop",
            period_name="2025-06",
            opening_value=85000, depreciation_amount=1417,
            closing_value=83583, accumulated_depreciation=1417,
            method="straight_line",
            workspace_id="ws_1",
        )
        assert e.depreciation_amount == 1417
        assert e.closing_value == 83583
        assert e.method == "straight_line"

    def test_find_by_asset(self):
        AssetDepreciation.create(asset_id="a1", depreciation_amount=1000, workspace_id="ws_1")
        AssetDepreciation.create(asset_id="a1", depreciation_amount=1000, workspace_id="ws_1")
        result = AssetDepreciation.find(asset_id="a1")
        assert result["total"] == 2


# ── Asset Transfer ───────────────────────────────────────

class TestAssetTransfer:
    def test_create(self):
        t = AssetTransfer.create(
            asset_id="a1", asset_code="IT-001", asset_name="Dell Laptop",
            transfer_date="2025-06-15",
            transfer_type="location",
            from_location="Head Office", to_location="Branch Office - Pune",
            from_custodian="Ravi", to_custodian="Amit",
            reason="Employee relocation",
            authorized_by="Manager",
            workspace_id="ws_1",
        )
        assert t.transfer_type == "location"
        assert t.to_location == "Branch Office - Pune"
        assert t.reason == "Employee relocation"

    def test_find_by_asset(self):
        AssetTransfer.create(asset_id="a1", reason="Transfer 1", workspace_id="ws_1")
        AssetTransfer.create(asset_id="a1", reason="Transfer 2", workspace_id="ws_1")
        result = AssetTransfer.find(asset_id="a1")
        assert result["total"] == 2

    def test_location_transfer(self):
        t = AssetTransfer.create(
            asset_id="a1", transfer_type="location",
            from_location="A", to_location="B",
            workspace_id="ws_1",
        )
        assert t.to_location == "B"

    def test_custodian_transfer(self):
        t = AssetTransfer.create(
            asset_id="a1", transfer_type="custodian",
            from_custodian="Ravi", to_custodian="Amit",
            workspace_id="ws_1",
        )
        assert t.to_custodian == "Amit"


# ── Asset Audit ──────────────────────────────────────────

class TestAssetAudit:
    def test_create(self):
        a = AssetAudit.create(
            asset_id="a1", asset_code="IT-001", asset_name="Dell Laptop",
            audit_date="2025-06-20", scheduled_date="2025-06-20",
            audit_type="annual", status="scheduled",
            audited_by_name="Auditor 1",
            workspace_id="ws_1",
        )
        assert a.audit_type == "annual"
        assert a.status == "scheduled"

    def test_complete(self):
        a = AssetAudit.create(asset_id="a1", status="in_progress", workspace_id="ws_1")
        a.status = "completed"
        a.verified_condition = "good"
        a.is_physically_verified = True
        a.save()
        found = AssetAudit.find_by_id(a._id)
        assert found.status == "completed"
        assert found.verified_condition == "good"
        assert found.is_physically_verified

    def test_discrepancy(self):
        a = AssetAudit.create(asset_id="a1", status="in_progress", workspace_id="ws_1")
        a.discrepancy_notes = "Asset not found at given location"
        a.action_taken = "Investigation initiated"
        a.status = "completed"
        a.save()
        found = AssetAudit.find_by_id(a._id)
        assert found.discrepancy_notes == "Asset not found at given location"

    def test_find_by_status(self):
        AssetAudit.create(asset_id="a1", status="scheduled", workspace_id="ws_1")
        AssetAudit.create(asset_id="a2", status="completed", workspace_id="ws_1")
        result = AssetAudit.find(workspace_id="ws_1", status="scheduled")
        assert result["total"] == 1

    def test_find_by_asset(self):
        AssetAudit.create(asset_id="a1", workspace_id="ws_1")
        AssetAudit.create(asset_id="a1", workspace_id="ws_1")
        result = AssetAudit.find(asset_id="a1")
        assert result["total"] == 2

    def test_workspace_isolation(self):
        AssetAudit.create(asset_id="a1", workspace_id="ws_1")
        AssetAudit.create(asset_id="a2", workspace_id="ws_2")
        assert AssetAudit.find(workspace_id="ws_1")["total"] == 1


# ── Asset Maintenance ────────────────────────────────────

class TestAssetMaintenance:
    def test_create(self):
        m = AssetMaintenance.create(
            asset_id="a1", asset_code="IT-001", asset_name="Dell Laptop",
            maintenance_type="repair",
            description="Keyboard replacement",
            service_provider="Dell Service Center",
            date="2025-06-10", cost=3500,
            status="scheduled",
            workspace_id="ws_1",
        )
        assert m.maintenance_type == "repair"
        assert m.cost == 3500
        assert m.status == "scheduled"

    def test_complete(self):
        m = AssetMaintenance.create(asset_id="a1", cost=5000, workspace_id="ws_1")
        m.status = "completed"
        m.completed_date = "2025-06-11"
        m.save()
        found = AssetMaintenance.find_by_id(m._id)
        assert found.status == "completed"
        assert found.completed_date == "2025-06-11"

    def test_find_by_status(self):
        AssetMaintenance.create(asset_id="a1", status="scheduled", workspace_id="ws_1")
        AssetMaintenance.create(asset_id="a1", status="completed", workspace_id="ws_1")
        result = AssetMaintenance.find(workspace_id="ws_1", status="scheduled")
        assert result["total"] == 1

    def test_find_by_asset(self):
        AssetMaintenance.create(asset_id="a1", workspace_id="ws_1")
        AssetMaintenance.create(asset_id="a1", workspace_id="ws_1")
        result = AssetMaintenance.find(asset_id="a1")
        assert result["total"] == 2


# ── Asset Document ───────────────────────────────────────

class TestAssetDocument:
    def test_create(self):
        d = AssetDocument.create(
            asset_id="a1", asset_code="IT-001", asset_name="Dell Laptop",
            document_type="invoice",
            document_number="INV-2025-001",
            title="Purchase Invoice",
            file_url="/uploads/invoices/inv-2025-001.pdf",
            workspace_id="ws_1",
        )
        assert d.document_type == "invoice"
        assert d.document_number == "INV-2025-001"
        assert d.title == "Purchase Invoice"

    def test_find_by_asset(self):
        AssetDocument.create(asset_id="a1", document_type="invoice", workspace_id="ws_1")
        AssetDocument.create(asset_id="a1", document_type="warranty", workspace_id="ws_1")
        result = AssetDocument.find(asset_id="a1")
        assert result["total"] == 2

    def test_expiry(self):
        d = AssetDocument.create(asset_id="a1", workspace_id="ws_1")
        d.expiry_date = "2026-01-01"
        d.save()
        found = AssetDocument.find_by_id(d._id)
        assert found.expiry_date == "2026-01-01"
