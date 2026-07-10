"""
Asset Management — Data Models
================================
AssetCategory:     Asset category/classification
Asset:             Asset register entry
AssetDepreciation: Depreciation entries/transactions
AssetTransfer:     Asset transfer between locations/departments
AssetAudit:        Physical verification/audit record
AssetMaintenance:  Asset maintenance/service record
AssetDocument:     Document attached to an asset
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Asset Category ───────────────────────────────────────

class AssetCategory(Model):
    """Asset category / classification."""

    __collection__ = "asset_categories"
    __search_fields__ = ["name", "description"]

    name: str = Field(str, required=True)
    description: str = Field(str, default="")
    parent_category_id: str = Field(str, default="")
    depreciation_method: str = Field(str, default="straight_line")  # straight_line, declining_balance, sum_of_years, none
    default_useful_life_years: int = Field(int, default=5)
    default_depreciation_rate: float = Field(float, default=10.0)
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Asset ────────────────────────────────────────────────

class Asset(Model):
    """Asset register entry.

    Status workflow: active → in_maintenance → disposed → retired → sold
    Depreciation methods: straight_line, declining_balance, sum_of_years, none
    """

    __collection__ = "asset_register"
    __search_fields__ = ["asset_code", "name", "serial_number", "model", "tags"]

    asset_code: str = Field(str, default="")
    name: str = Field(str, default="")
    description: str = Field(str, default="")
    category_id: str = Field(str, default="")
    category_name: str = Field(str, default="")
    serial_number: str = Field(str, default="")
    model: str = Field(str, default="")
    brand: str = Field(str, default="")
    manufacturer: str = Field(str, default="")
    year_of_purchase: int = Field(int, default=0)
    purchase_date: str = Field(str, default="")
    purchase_cost: float = Field(float, default=0.0)
    purchase_from: str = Field(str, default="")
    invoice_number: str = Field(str, default="")
    warranty_expiry_date: str = Field(str, default="")
    current_value: float = Field(float, default=0.0)
    salvage_value: float = Field(float, default=0.0)
    accumulated_depreciation: float = Field(float, default=0.0)
    last_depreciation_date: str = Field(str, default="")
    depreciation_method: str = Field(str, default="straight_line")
    useful_life_years: int = Field(int, default=5)
    depreciation_rate: float = Field(float, default=10.0)
    location: str = Field(str, default="")
    department: str = Field(str, default="")
    custodian_id: str = Field(str, default="")
    custodian_name: str = Field(str, default="")
    status: str = Field(str, default="active")  # active, in_maintenance, disposed, retired, sold
    condition: str = Field(str, default="good")  # new, good, fair, poor, damaged
    is_active: bool = Field(bool, default=True)
    is_depreciable: bool = Field(bool, default=True)
    image_url: str = Field(str, default="")
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Asset Depreciation ───────────────────────────────────

class AssetDepreciation(Model):
    """Depreciation entry / transaction for an asset."""

    __collection__ = "asset_depreciation"
    __search_fields__ = ["period_name"]

    asset_id: str = Field(str, required=True)
    asset_code: str = Field(str, default="")
    asset_name: str = Field(str, default="")
    period_name: str = Field(str, default="")  # e.g. "2025-06", "FY2024-25"
    period_start: str = Field(str, default="")
    period_end: str = Field(str, default="")
    depreciation_date: str = Field(str, default="")
    opening_value: float = Field(float, default=0.0)
    depreciation_amount: float = Field(float, default=0.0)
    closing_value: float = Field(float, default=0.0)
    accumulated_depreciation: float = Field(float, default=0.0)
    method: str = Field(str, default="straight_line")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Asset Transfer ───────────────────────────────────────

class AssetTransfer(Model):
    """Asset transfer between locations, departments, or custodians."""

    __collection__ = "asset_transfers"
    __search_fields__ = ["from_location", "to_location", "from_custodian", "to_custodian"]

    asset_id: str = Field(str, required=True)
    asset_code: str = Field(str, default="")
    asset_name: str = Field(str, default="")
    transfer_date: str = Field(str, default="")
    transfer_type: str = Field(str, default="location")  # location, department, custodian, disposal
    from_location: str = Field(str, default="")
    to_location: str = Field(str, default="")
    from_department: str = Field(str, default="")
    to_department: str = Field(str, default="")
    from_custodian: str = Field(str, default="")
    to_custodian: str = Field(str, default="")
    reason: str = Field(str, default="")
    authorized_by: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Asset Audit ──────────────────────────────────────────

class AssetAudit(Model):
    """Physical verification / audit record for an asset.

    Status: scheduled → in_progress → completed → discrepancy_resolved
    """

    __collection__ = "asset_audits"

    asset_id: str = Field(str, required=True)
    asset_code: str = Field(str, default="")
    asset_name: str = Field(str, default="")
    audit_date: str = Field(str, default="")
    scheduled_date: str = Field(str, default="")
    audit_type: str = Field(str, default="physical")  # physical, verification, random, annual
    status: str = Field(str, default="scheduled")  # scheduled, in_progress, completed, discrepancy_resolved
    verified_location: str = Field(str, default="")
    verified_condition: str = Field(str, default="")  # new, good, fair, poor, damaged, missing
    is_physically_verified: bool = Field(bool, default=False)
    discrepancy_notes: str = Field(str, default="")
    action_taken: str = Field(str, default="")
    audited_by: str = Field(str, default="")
    audited_by_name: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Asset Maintenance ────────────────────────────────────

class AssetMaintenance(Model):
    """Asset maintenance/service record."""

    __collection__ = "asset_maintenance"
    __search_fields__ = ["description", "service_provider", "invoice_number"]

    asset_id: str = Field(str, required=True)
    asset_code: str = Field(str, default="")
    asset_name: str = Field(str, default="")
    maintenance_type: str = Field(str, default="")  # routine, repair, inspection, calibration, upgrade, other
    description: str = Field(str, default="")
    service_provider: str = Field(str, default="")
    service_provider_contact: str = Field(str, default="")
    date: str = Field(str, default="")
    completed_date: str = Field(str, default="")
    cost: float = Field(float, default=0.0)
    invoice_number: str = Field(str, default="")
    next_due_date: str = Field(str, default="")
    status: str = Field(str, default="scheduled")  # scheduled, in_progress, completed, cancelled
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Asset Document ───────────────────────────────────────

class AssetDocument(Model):
    """Document attached to an asset (invoice, warranty, certificate, etc.)."""

    __collection__ = "asset_documents"

    asset_id: str = Field(str, required=True)
    asset_code: str = Field(str, default="")
    asset_name: str = Field(str, default="")
    document_type: str = Field(str, default="")  # invoice, warranty, certificate, insurance, manual, photo, other
    document_number: str = Field(str, default="")
    title: str = Field(str, default="")
    description: str = Field(str, default="")
    file_url: str = Field(str, default="")
    issue_date: str = Field(str, default="")
    expiry_date: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
