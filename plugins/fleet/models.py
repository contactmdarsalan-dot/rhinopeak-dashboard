"""
Fleet Management — Data Models
=================================
Vehicle:           Fleet vehicle registration and details
Driver:            Driver/operator profile
Trip:              Trip/journey record with start/end tracking
FuelLog:           Fuel filling record
Maintenance:       Maintenance/service record
DriverAssignment:  Driver-vehicle assignment history
VehicleDocument:   Vehicle document tracking (insurance, RC, etc.)
AccidentLog:       Accident/incident record
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Vehicle ──────────────────────────────────────────────

class Vehicle(Model):
    """Fleet vehicle registration and details."""

    __collection__ = "fleet_vehicles"
    __search_fields__ = ["registration_number", "make", "model", "chassis_number", "tags"]

    registration_number: str = Field(str, default="")
    make: str = Field(str, default="")
    model: str = Field(str, default="")
    year: int = Field(int, default=0)
    vehicle_type: str = Field(str, default="")  # truck, van, car, bus, motorcycle, trailer
    fuel_type: str = Field(str, default="diesel")  # diesel, petrol, cng, electric, hybrid
    engine_number: str = Field(str, default="")
    chassis_number: str = Field(str, default="")
    color: str = Field(str, default="")
    seating_capacity: int = Field(int, default=0)
    load_capacity_kg: float = Field(float, default=0.0)
    mileage_kmpl: float = Field(float, default=0.0)
    fuel_tank_capacity_l: float = Field(float, default=0.0)
    current_odometer: float = Field(float, default=0.0)
    last_service_odometer: float = Field(float, default=0.0)
    last_service_date: str = Field(str, default="")
    next_service_due_odometer: float = Field(float, default=0.0)
    next_service_due_date: str = Field(str, default="")
    insurance_policy_number: str = Field(str, default="")
    insurance_expiry_date: str = Field(str, default="")
    registration_expiry_date: str = Field(str, default="")
    pollution_expiry_date: str = Field(str, default="")
    status: str = Field(str, default="active")  # active, in_maintenance, retired, sold
    is_active: bool = Field(bool, default=True)
    image_url: str = Field(str, default="")
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Driver ───────────────────────────────────────────────

class Driver(Model):
    """Driver/operator profile."""

    __collection__ = "fleet_drivers"
    __search_fields__ = ["name", "license_number", "phone", "email"]

    name: str = Field(str, required=True)
    license_number: str = Field(str, default="")
    license_expiry_date: str = Field(str, default="")
    license_type: str = Field(str, default="")  # light, heavy, hgv, mcwg, etc.
    phone: str = Field(str, default="")
    email: str = Field(str, default="")
    address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    date_of_birth: str = Field(str, default="")
    date_of_joining: str = Field(str, default="")
    employee_id: str = Field(str, default="")
    blood_group: str = Field(str, default="")
    emergency_contact: str = Field(str, default="")
    emergency_phone: str = Field(str, default="")
    status: str = Field(str, default="active")  # active, suspended, inactive
    is_active: bool = Field(bool, default=True)
    total_trips: int = Field(int, default=0)
    total_distance_km: float = Field(float, default=0.0)
    rating: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Trip ─────────────────────────────────────────────────

class Trip(Model):
    """Trip/journey record.

    Status workflow: scheduled → in_progress → completed → cancelled
    """

    __collection__ = "fleet_trips"
    __search_fields__ = ["trip_number", "start_location", "end_location", "customer_name"]

    trip_number: str = Field(str, default="")
    vehicle_id: str = Field(str, default="")
    vehicle_registration: str = Field(str, default="")
    driver_id: str = Field(str, default="")
    driver_name: str = Field(str, default="")
    start_location: str = Field(str, default="")
    end_location: str = Field(str, default="")
    start_time: str = Field(str, default="")
    end_time: str = Field(str, default="")
    start_odometer: float = Field(float, default=0.0)
    end_odometer: float = Field(float, default=0.0)
    distance_km: float = Field(float, default=0.0)
    estimated_distance_km: float = Field(float, default=0.0)
    status: str = Field(str, default="scheduled")  # scheduled, in_progress, completed, cancelled
    trip_type: str = Field(str, default="")  # delivery, pickup, shuttle, rental, personal
    customer_name: str = Field(str, default="")
    customer_contact: str = Field(str, default="")
    load_description: str = Field(str, default="")
    load_weight_kg: float = Field(float, default=0.0)
    revenue: float = Field(float, default=0.0)
    expenses: float = Field(float, default=0.0)
    fuel_cost: float = Field(float, default=0.0)
    toll_cost: float = Field(float, default=0.0)
    other_cost: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    tags: list = Field(list, default=[])
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Fuel Log ─────────────────────────────────────────────

class FuelLog(Model):
    """Fuel filling record."""

    __collection__ = "fleet_fuel_logs"
    __search_fields__ = ["station_name", "invoice_number"]

    vehicle_id: str = Field(str, required=True)
    vehicle_registration: str = Field(str, default="")
    driver_id: str = Field(str, default="")
    driver_name: str = Field(str, default="")
    trip_id: str = Field(str, default="")
    date: str = Field(str, default="")
    odometer_reading: float = Field(float, default=0.0)
    liters: float = Field(float, default=0.0)
    cost_per_liter: float = Field(float, default=0.0)
    total_cost: float = Field(float, default=0.0)
    fuel_type: str = Field(str, default="diesel")
    station_name: str = Field(str, default="")
    station_location: str = Field(str, default="")
    invoice_number: str = Field(str, default="")
    is_full_tank: bool = Field(bool, default=False)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Maintenance ──────────────────────────────────────────

class Maintenance(Model):
    """Maintenance/service record.

    Status: scheduled → in_progress → completed → cancelled
    """

    __collection__ = "fleet_maintenance"
    __search_fields__ = ["description", "service_center", "invoice_number"]

    vehicle_id: str = Field(str, required=True)
    vehicle_registration: str = Field(str, default="")
    maintenance_type: str = Field(str, default="")  # routine, repair, inspection, oil_change, tire, brake, engine, body, electrical, ac, other
    description: str = Field(str, default="")
    service_center: str = Field(str, default="")
    service_center_contact: str = Field(str, default="")
    date: str = Field(str, default="")
    completed_date: str = Field(str, default="")
    odometer_at_service: float = Field(float, default=0.0)
    cost: float = Field(float, default=0.0)
    parts_cost: float = Field(float, default=0.0)
    labor_cost: float = Field(float, default=0.0)
    invoice_number: str = Field(str, default="")
    next_due_odometer: float = Field(float, default=0.0)
    next_due_date: str = Field(str, default="")
    status: str = Field(str, default="scheduled")  # scheduled, in_progress, completed, cancelled
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Driver Assignment ────────────────────────────────────

class DriverAssignment(Model):
    """Driver-vehicle assignment history."""

    __collection__ = "fleet_driver_assignments"

    driver_id: str = Field(str, default="")
    driver_name: str = Field(str, default="")
    vehicle_id: str = Field(str, default="")
    vehicle_registration: str = Field(str, default="")
    start_date: str = Field(str, default="")
    end_date: str = Field(str, default="")
    is_primary: bool = Field(bool, default=True)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Vehicle Document ─────────────────────────────────────

class VehicleDocument(Model):
    """Vehicle document record."""

    __collection__ = "fleet_vehicle_documents"
    __search_fields__ = ["document_number", "document_type"]

    vehicle_id: str = Field(str, required=True)
    vehicle_registration: str = Field(str, default="")
    document_type: str = Field(str, default="")  # insurance, registration, pollution, fitness, permit, tax, other
    document_number: str = Field(str, default="")
    issued_date: str = Field(str, default="")
    expiry_date: str = Field(str, default="")
    issuing_authority: str = Field(str, default="")
    file_url: str = Field(str, default="")
    status: str = Field(str, default="active")  # active, expired, pending_renewal
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Accident Log ─────────────────────────────────────────

class AccidentLog(Model):
    """Accident/incident record."""

    __collection__ = "fleet_accident_logs"

    vehicle_id: str = Field(str, required=True)
    vehicle_registration: str = Field(str, default="")
    driver_id: str = Field(str, default="")
    driver_name: str = Field(str, default="")
    trip_id: str = Field(str, default="")
    date: str = Field(str, default="")
    time: str = Field(str, default="")
    location: str = Field(str, default="")
    description: str = Field(str, default="")
    severity: str = Field(str, default="minor")  # minor, major, critical, total_loss
    injuries: int = Field(int, default=0)
    fatalities: int = Field(int, default=0)
    vehicle_damage_cost: float = Field(float, default=0.0)
    third_party_damage_cost: float = Field(float, default=0.0)
    total_cost: float = Field(float, default=0.0)
    police_report_filed: bool = Field(bool, default=False)
    police_station: str = Field(str, default="")
    fir_number: str = Field(str, default="")
    insurance_claim_filed: bool = Field(bool, default=False)
    insurance_claim_number: str = Field(str, default="")
    insurance_settlement: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)
