"""
Manufacturing — Data Models
=============================
BillOfMaterial:     BOM master for a finished product with its components
BOMItem:            Individual component/raw material within a BOM
WorkCenter:         Production work center / machine / cell
WorkOrder:          Manufacturing work order
WorkOrderItem:      Individual operation/step within a work order
ProductionBatch:    Batch/lot produced from a work order
Routing:            Manufacturing routing / operation sequence
RoutingStep:        Individual step within a routing
QualityCheck:       Quality inspection / QC ticket for a batch
StandardCostCard:   Standard cost card for a finished product
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Bill of Materials ────────────────────────────────────

class BillOfMaterial(Model):
    """Bill of Materials — defines the components and quantities
    needed to manufacture a finished product."""

    __collection__ = "manufacturing_boms"
    __search_fields__ = ["name", "product_name", "product_sku", "version"]

    name: str = Field(str, default="")
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    product_uom: str = Field(str, default="pcs")
    version: str = Field(str, default="1.0")
    quantity: float = Field(float, default=1.0)  # qty of finished product this BOM produces
    status: str = Field(str, default="draft")  # draft, active, archived
    is_default: bool = Field(bool, default=True)
    total_material_cost: float = Field(float, default=0.0)
    total_labor_cost: float = Field(float, default=0.0)
    total_overhead_cost: float = Field(float, default=0.0)
    total_cost: float = Field(float, default=0.0)
    wastage_percent: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class BOMItem(Model):
    """Individual component / raw material in a BOM."""

    __collection__ = "manufacturing_bom_items"

    bom_id: str = Field(str, required=True)
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    quantity: float = Field(float, required=True)
    uom: str = Field(str, default="pcs")
    unit_cost: float = Field(float, default=0.0)
    total_cost: float = Field(float, default=0.0)
    is_scrap: bool = Field(bool, default=False)
    scrap_percent: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)


# ── Work Center ──────────────────────────────────────────

class WorkCenter(Model):
    """Production work center — machine, cell, or production line."""

    __collection__ = "manufacturing_work_centers"
    __search_fields__ = ["name", "code"]

    name: str = Field(str, required=True)
    code: str = Field(str, default="")
    type: str = Field(str, default="machine")  # machine, assembly_line, cell, manual
    department: str = Field(str, default="")
    description: str = Field(str, default="")
    location: str = Field(str, default="")
    is_active: bool = Field(bool, default=True)
    hourly_labor_rate: float = Field(float, default=0.0)
    hourly_overhead_rate: float = Field(float, default=0.0)
    hourly_machine_rate: float = Field(float, default=0.0)
    capacity_per_shift: float = Field(float, default=0.0)
    uom: str = Field(str, default="hours")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Work Order ───────────────────────────────────────────

class WorkOrder(Model):
    """Manufacturing work order — authorizes production of a product.

    Status workflow: draft → scheduled → in_progress → completed → cancelled
    """

    __collection__ = "manufacturing_work_orders"
    __search_fields__ = ["wo_number", "product_name", "product_sku"]

    wo_number: str = Field(str, default="")
    status: str = Field(str, default="draft")
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    bom_id: str = Field(str, default="")
    bom_name: str = Field(str, default="")
    work_center_id: str = Field(str, default="")
    work_center_name: str = Field(str, default="")
    routing_id: str = Field(str, default="")
    quantity_ordered: float = Field(float, required=True)
    quantity_produced: float = Field(float, default=0.0)
    quantity_rejected: float = Field(float, default=0.0)
    uom: str = Field(str, default="pcs")
    scheduled_start_date: str = Field(str, default="")
    scheduled_end_date: str = Field(str, default="")
    actual_start_date: str = Field(str, default="")
    actual_end_date: str = Field(str, default="")
    priority: str = Field(str, default="medium")  # low, medium, high, urgent
    assigned_to: str = Field(str, default="")
    assigned_name: str = Field(str, default="")
    estimated_hours: float = Field(float, default=0.0)
    actual_hours: float = Field(float, default=0.0)
    estimated_material_cost: float = Field(float, default=0.0)
    actual_material_cost: float = Field(float, default=0.0)
    estimated_labor_cost: float = Field(float, default=0.0)
    actual_labor_cost: float = Field(float, default=0.0)
    estimated_overhead_cost: float = Field(float, default=0.0)
    actual_overhead_cost: float = Field(float, default=0.0)
    total_estimated_cost: float = Field(float, default=0.0)
    total_actual_cost: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class WorkOrderItem(Model):
    """Individual operation / step within a work order.

    Tracks the progress of each manufacturing step.
    """

    __collection__ = "manufacturing_work_order_items"

    work_order_id: str = Field(str, required=True)
    operation_name: str = Field(str, default="")
    operation_order: int = Field(int, default=0)
    work_center_id: str = Field(str, default="")
    work_center_name: str = Field(str, default="")
    status: str = Field(str, default="pending")  # pending, in_progress, completed, skipped
    scheduled_start_date: str = Field(str, default="")
    scheduled_end_date: str = Field(str, default="")
    actual_start_date: str = Field(str, default="")
    actual_end_date: str = Field(str, default="")
    estimated_hours: float = Field(float, default=0.0)
    actual_hours: float = Field(float, default=0.0)
    quantity_processed: float = Field(float, default=0.0)
    quantity_passed: float = Field(float, default=0.0)
    quantity_rejected: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Production Batch ─────────────────────────────────────

class ProductionBatch(Model):
    """Production batch / lot — output from a work order run."""

    __collection__ = "manufacturing_batches"
    __search_fields__ = ["batch_number", "product_name", "product_sku"]

    batch_number: str = Field(str, default="")
    work_order_id: str = Field(str, default="")
    wo_number: str = Field(str, default="")
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    quantity_produced: float = Field(float, default=0.0)
    quantity_passed: float = Field(float, default=0.0)
    quantity_rejected: float = Field(float, default=0.0)
    uom: str = Field(str, default="pcs")
    status: str = Field(str, default="in_progress")  # in_progress, completed, quarantined, released
    manufacture_date: str = Field(str, default="")
    expiry_date: str = Field(str, default="")
    qc_status: str = Field(str, default="pending")  # pending, passed, failed, quarantined
    batch_cost: float = Field(float, default=0.0)
    unit_cost: float = Field(float, default=0.0)
    warehouse_id: str = Field(str, default="")
    warehouse_name: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Routing ──────────────────────────────────────────────

class Routing(Model):
    """Manufacturing routing — defines the sequence of operations."""

    __collection__ = "manufacturing_routings"
    __search_fields__ = ["name", "product_name"]

    name: str = Field(str, default="")
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    version: str = Field(str, default="1.0")
    status: str = Field(str, default="draft")  # draft, active, archived
    total_estimated_hours: float = Field(float, default=0.0)
    total_estimated_cost: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class RoutingStep(Model):
    """Individual operation within a routing."""

    __collection__ = "manufacturing_routing_steps"

    routing_id: str = Field(str, required=True)
    operation_name: str = Field(str, default="")
    step_order: int = Field(int, default=0)
    work_center_id: str = Field(str, default="")
    work_center_name: str = Field(str, default="")
    description: str = Field(str, default="")
    setup_time_minutes: float = Field(float, default=0.0)
    run_time_per_unit: float = Field(float, default=0.0)
    estimated_hours: float = Field(float, default=0.0)
    estimated_cost: float = Field(float, default=0.0)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)


# ── Quality Check ────────────────────────────────────────

class QualityCheck(Model):
    """Quality inspection / QC ticket for a production batch."""

    __collection__ = "manufacturing_quality"
    __search_fields__ = ["ticket_number", "product_name", "inspector_name"]

    ticket_number: str = Field(str, default="")
    batch_id: str = Field(str, default="")
    batch_number: str = Field(str, default="")
    work_order_id: str = Field(str, default="")
    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    inspector_name: str = Field(str, default="")
    inspection_date: str = Field(str, default="")
    status: str = Field(str, default="pending")  # pending, in_progress, passed, failed
    sample_size: int = Field(int, default=0)
    defects_found: int = Field(int, default=0)
    defect_rate: float = Field(float, default=0.0)
    parameters: list = Field(list, default=[])  # list of inspection parameter dicts
    result: str = Field(str, default="")
    action_taken: str = Field(str, default="")  # release, rework, scrap, quarantine
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Standard Cost Card ───────────────────────────────────

class StandardCostCard(Model):
    """Standard cost card for a finished product.

    Provides the expected/standard cost for cost variance analysis.
    """

    __collection__ = "manufacturing_cost_cards"
    __search_fields__ = ["product_name", "product_sku", "version"]

    product_id: str = Field(str, default="")
    product_name: str = Field(str, default="")
    product_sku: str = Field(str, default="")
    version: str = Field(str, default="1.0")
    effective_from: str = Field(str, default="")
    effective_to: str = Field(str, default="")
    is_active: bool = Field(bool, default=True)
    material_cost: float = Field(float, default=0.0)
    labor_cost: float = Field(float, default=0.0)
    overhead_cost: float = Field(float, default=0.0)
    packaging_cost: float = Field(float, default=0.0)
    transport_cost: float = Field(float, default=0.0)
    total_standard_cost: float = Field(float, default=0.0)
    standard_price: float = Field(float, default=0.0)
    margin_percent: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
