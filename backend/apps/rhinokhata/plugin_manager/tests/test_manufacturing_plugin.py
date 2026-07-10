"""Integration tests for Manufacturing plugin."""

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


_models = _load_plugin_module("plugins/manufacturing/models.py")
BillOfMaterial = _models.BillOfMaterial
BOMItem = _models.BOMItem
WorkCenter = _models.WorkCenter
WorkOrder = _models.WorkOrder
WorkOrderItem = _models.WorkOrderItem
ProductionBatch = _models.ProductionBatch
Routing = _models.Routing
RoutingStep = _models.RoutingStep
QualityCheck = _models.QualityCheck
StandardCostCard = _models.StandardCostCard


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Work Center ──────────────────────────────────────────

class TestWorkCenter:
    def test_create(self):
        wc = WorkCenter.create(
            name="CNC Machine 1", code="CNC-01",
            type="machine", department="Production",
            hourly_labor_rate=500, hourly_machine_rate=1500,
            workspace_id="ws_1",
        )
        assert wc.name == "CNC Machine 1"
        assert wc.hourly_machine_rate == 1500
        assert wc.is_active

    def test_find_by_name(self):
        WorkCenter.create(name="CNC-1", workspace_id="ws_1")
        WorkCenter.create(name="CNC-2", workspace_id="ws_1")
        result = WorkCenter.find(workspace_id="ws_1", search="CNC-1")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        WorkCenter.create(name="A", workspace_id="ws_1")
        WorkCenter.create(name="B", workspace_id="ws_2")
        assert WorkCenter.find(workspace_id="ws_1")["total"] == 1


# ── BOM ──────────────────────────────────────────────────

class TestBillOfMaterial:
    def test_create(self):
        bom = BillOfMaterial.create(
            name="Widget BOM v1",
            product_name="Widget", product_sku="WDG-001",
            total_material_cost=5000, total_cost=5000,
            workspace_id="ws_1",
        )
        assert bom.name == "Widget BOM v1"
        assert bom.total_cost == 5000
        assert bom.status == "draft"

    def test_search(self):
        BillOfMaterial.create(name="BOM A", product_name="Widget", workspace_id="ws_1")
        result = BillOfMaterial.find(workspace_id="ws_1", search="Widget")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        BillOfMaterial.create(name="A", workspace_id="ws_1")
        BillOfMaterial.create(name="B", workspace_id="ws_2")
        assert BillOfMaterial.find(workspace_id="ws_1")["total"] == 1


class TestBOMItem:
    def test_create(self):
        item = BOMItem.create(
            bom_id="bom1", product_name="Steel Sheet",
            quantity=10, unit_cost=500, total_cost=5000,
            workspace_id="ws_1",
        )
        assert item.product_name == "Steel Sheet"
        assert item.total_cost == 5000
        assert not item.is_scrap


# ── Work Order ───────────────────────────────────────────

class TestWorkOrder:
    def test_create(self):
        wo = WorkOrder.create(
            wo_number="WO-001",
            product_name="Widget",
            quantity_ordered=100,
            scheduled_start_date="2025-05-01",
            scheduled_end_date="2025-05-07",
            workspace_id="ws_1",
        )
        assert wo.wo_number == "WO-001"
        assert wo.quantity_ordered == 100
        assert wo.status == "draft"

    def test_start_and_complete(self):
        wo = WorkOrder.create(wo_number="WO-001", quantity_ordered=50,
                               workspace_id="ws_1")
        wo.status = "in_progress"
        wo.actual_start_date = "2025-05-01"
        wo.save()
        assert WorkOrder.find_by_id(wo._id).status == "in_progress"

        wo.status = "completed"
        wo.actual_end_date = "2025-05-05"
        wo.quantity_produced = 45
        wo.quantity_rejected = 5
        wo.total_actual_cost = 25000
        wo.save()
        found = WorkOrder.find_by_id(wo._id)
        assert found.status == "completed"
        assert found.quantity_produced == 45

    def test_find_by_status(self):
        WorkOrder.create(wo_number="A", quantity_ordered=10,
                          status="draft", workspace_id="ws_1")
        WorkOrder.create(wo_number="B", quantity_ordered=10,
                          status="in_progress", workspace_id="ws_1")
        result = WorkOrder.find(workspace_id="ws_1", status="draft")
        assert result["total"] == 1

    def test_search(self):
        WorkOrder.create(wo_number="WO-001", product_name="Widget",
                          quantity_ordered=10, workspace_id="ws_1")
        result = WorkOrder.find(workspace_id="ws_1", search="WO-001")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        WorkOrder.create(wo_number="A", quantity_ordered=10, workspace_id="ws_1")
        WorkOrder.create(wo_number="B", quantity_ordered=10, workspace_id="ws_2")
        assert WorkOrder.find(workspace_id="ws_1")["total"] == 1

    def test_cancel(self):
        wo = WorkOrder.create(wo_number="A", quantity_ordered=10, workspace_id="ws_1")
        wo.status = "cancelled"
        wo.save()
        found = WorkOrder.find_by_id(wo._id)
        assert found.status == "cancelled"


class TestWorkOrderItem:
    def test_create(self):
        op = WorkOrderItem.create(
            work_order_id="wo1", operation_name="Cutting",
            operation_order=1, estimated_hours=2.5,
            workspace_id="ws_1",
        )
        assert op.operation_name == "Cutting"
        assert op.estimated_hours == 2.5
        assert op.status == "pending"


# ── Production Batch ─────────────────────────────────────

class TestProductionBatch:
    def test_create(self):
        b = ProductionBatch.create(
            batch_number="BATCH-001",
            product_name="Widget",
            quantity_produced=50,
            manufacture_date="2025-05-05",
            workspace_id="ws_1",
        )
        assert b.batch_number == "BATCH-001"
        assert b.quantity_produced == 50
        assert b.status == "in_progress"

    def test_complete(self):
        b = ProductionBatch.create(batch_number="B-001", quantity_produced=100,
                                    workspace_id="ws_1")
        b.status = "completed"
        b.quantity_passed = 95
        b.quantity_rejected = 5
        b.unit_cost = 500
        b.save()
        found = ProductionBatch.find_by_id(b._id)
        assert found.status == "completed"
        assert found.quantity_passed == 95

    def test_release_after_qc(self):
        b = ProductionBatch.create(batch_number="B-001", quantity_produced=100,
                                    workspace_id="ws_1")
        b.qc_status = "passed"
        b.status = "released"
        b.save()
        found = ProductionBatch.find_by_id(b._id)
        assert found.qc_status == "passed"
        assert found.status == "released"

    def test_find_by_wo(self):
        ProductionBatch.create(batch_number="A", work_order_id="wo1",
                                quantity_produced=10, workspace_id="ws_1")
        ProductionBatch.create(batch_number="B", work_order_id="wo2",
                                quantity_produced=10, workspace_id="ws_1")
        result = ProductionBatch.find(workspace_id="ws_1", work_order_id="wo1")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        ProductionBatch.create(batch_number="A", quantity_produced=10, workspace_id="ws_1")
        ProductionBatch.create(batch_number="B", quantity_produced=10, workspace_id="ws_2")
        assert ProductionBatch.find(workspace_id="ws_1")["total"] == 1


# ── Routing ──────────────────────────────────────────────

class TestRouting:
    def test_create(self):
        r = Routing.create(
            name="Widget Routing",
            product_name="Widget", product_sku="WDG-001",
            workspace_id="ws_1",
        )
        assert r.name == "Widget Routing"
        assert r.status == "draft"


class TestRoutingStep:
    def test_create(self):
        step = RoutingStep.create(
            routing_id="r1", operation_name="Cutting",
            step_order=1, setup_time_minutes=30,
            run_time_per_unit=5, estimated_hours=10,
            workspace_id="ws_1",
        )
        assert step.operation_name == "Cutting"
        assert step.setup_time_minutes == 30
        assert step.step_order == 1


# ── Quality Check ────────────────────────────────────────

class TestQualityCheck:
    def test_create(self):
        qc = QualityCheck.create(
            ticket_number="QC-001",
            batch_id="b1", product_name="Widget",
            inspector_name="Inspector A",
            inspection_date="2025-05-06",
            sample_size=10, defects_found=1, defect_rate=10.0,
            workspace_id="ws_1",
        )
        assert qc.ticket_number == "QC-001"
        assert qc.defect_rate == 10.0
        assert qc.status == "pending"

    def test_pass(self):
        qc = QualityCheck.create(ticket_number="QC-001", workspace_id="ws_1")
        qc.status = "passed"
        qc.result = "All parameters within spec"
        qc.action_taken = "release"
        qc.save()
        found = QualityCheck.find_by_id(qc._id)
        assert found.status == "passed"

    def test_fail(self):
        qc = QualityCheck.create(ticket_number="QC-001", workspace_id="ws_1")
        qc.status = "failed"
        qc.result = "Dimensional tolerance exceeded"
        qc.action_taken = "quarantine"
        qc.save()
        found = QualityCheck.find_by_id(qc._id)
        assert found.status == "failed"
        assert found.action_taken == "quarantine"


# ── Standard Cost Card ───────────────────────────────────

class TestStandardCostCard:
    def test_create(self):
        card = StandardCostCard.create(
            product_name="Widget", product_sku="WDG-001",
            material_cost=5000, labor_cost=2000, overhead_cost=1000,
            total_standard_cost=8000, standard_price=12000,
            margin_percent=33.33,
            workspace_id="ws_1",
        )
        assert card.product_name == "Widget"
        assert card.total_standard_cost == 8000
        assert card.standard_price == 12000

    def test_workspace_isolation(self):
        StandardCostCard.create(product_name="A", workspace_id="ws_1")
        StandardCostCard.create(product_name="B", workspace_id="ws_2")
        assert StandardCostCard.find(workspace_id="ws_1")["total"] == 1
