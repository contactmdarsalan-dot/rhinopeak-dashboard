"""Integration tests for Fleet Management plugin."""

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


_models = _load_plugin_module("plugins/fleet/models.py")
Vehicle = _models.Vehicle
Driver = _models.Driver
Trip = _models.Trip
FuelLog = _models.FuelLog
Maintenance = _models.Maintenance
DriverAssignment = _models.DriverAssignment
VehicleDocument = _models.VehicleDocument
AccidentLog = _models.AccidentLog


@pytest.fixture(autouse=True)
def _reset():
    reset_storage_backend()
    reset_event_bus()
    reset_scheduler()
    registry._event_subscribers.clear()
    registry._plugins.clear()
    set_storage_backend(InMemoryStorageBackend())
    yield


# ── Vehicle ──────────────────────────────────────────────

class TestVehicle:
    def test_create(self):
        v = Vehicle.create(
            registration_number="MH-01-AB-1234",
            make="Tata", model="ACE", year=2023,
            vehicle_type="truck", fuel_type="diesel",
            load_capacity_kg=750, current_odometer=15000,
            workspace_id="ws_1",
        )
        assert v.registration_number == "MH-01-AB-1234"
        assert v.make == "Tata"
        assert v.status == "active"
        assert v.is_active

    def test_find_by_status(self):
        Vehicle.create(registration_number="V1", status="active", workspace_id="ws_1")
        Vehicle.create(registration_number="V2", status="in_maintenance", workspace_id="ws_1")
        result = Vehicle.find(workspace_id="ws_1", status="active")
        assert result["total"] == 1

    def test_find_by_type(self):
        Vehicle.create(registration_number="V1", vehicle_type="truck", workspace_id="ws_1")
        Vehicle.create(registration_number="V2", vehicle_type="van", workspace_id="ws_1")
        result = Vehicle.find(workspace_id="ws_1", vehicle_type="truck")
        assert result["total"] == 1

    def test_search(self):
        Vehicle.create(registration_number="MH-01-AB-1234", workspace_id="ws_1")
        result = Vehicle.find(workspace_id="ws_1", search="MH-01")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Vehicle.create(registration_number="V1", workspace_id="ws_1")
        Vehicle.create(registration_number="V2", workspace_id="ws_2")
        assert Vehicle.find(workspace_id="ws_1")["total"] == 1

    def test_update_odometer(self):
        v = Vehicle.create(registration_number="V1", current_odometer=10000, workspace_id="ws_1")
        v.current_odometer = 15000
        v.save()
        found = Vehicle.find_by_id(v._id)
        assert found.current_odometer == 15000

    def test_status_transition(self):
        v = Vehicle.create(registration_number="V1", workspace_id="ws_1")
        v.status = "retired"
        v.is_active = False
        v.save()
        found = Vehicle.find_by_id(v._id)
        assert found.status == "retired"
        assert not found.is_active


# ── Driver ───────────────────────────────────────────────

class TestDriver:
    def test_create(self):
        d = Driver.create(
            name="Rajesh Sharma", license_number="MH02-2023-12345",
            phone="+919876543210", city="Mumbai",
            status="active", workspace_id="ws_1",
        )
        assert d.name == "Rajesh Sharma"
        assert d.license_number == "MH02-2023-12345"
        assert d.status == "active"

    def test_search(self):
        Driver.create(name="Rajesh Sharma", workspace_id="ws_1")
        result = Driver.find(workspace_id="ws_1", search="Rajesh")
        assert result["total"] == 1

    def test_find_by_status(self):
        Driver.create(name="A", status="active", workspace_id="ws_1")
        Driver.create(name="B", status="suspended", workspace_id="ws_1")
        result = Driver.find(workspace_id="ws_1", status="active")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Driver.create(name="A", workspace_id="ws_1")
        Driver.create(name="B", workspace_id="ws_2")
        assert Driver.find(workspace_id="ws_1")["total"] == 1

    def test_deactivate(self):
        d = Driver.create(name="A", workspace_id="ws_1")
        d.status = "inactive"
        d.is_active = False
        d.save()
        found = Driver.find_by_id(d._id)
        assert found.status == "inactive"
        assert not found.is_active


# ── Trip ─────────────────────────────────────────────────

class TestTrip:
    def test_create(self):
        t = Trip.create(
            trip_number="TRIP-001",
            vehicle_id="v1", vehicle_registration="MH-01-AB-1234",
            driver_id="d1", driver_name="Rajesh Sharma",
            start_location="Mumbai", end_location="Pune",
            start_odometer=15000, estimated_distance_km=150,
            workspace_id="ws_1",
        )
        assert t.trip_number == "TRIP-001"
        assert t.status == "scheduled"
        assert t.start_location == "Mumbai"

    def test_find_by_status(self):
        Trip.create(trip_number="T1", status="scheduled", workspace_id="ws_1")
        Trip.create(trip_number="T2", status="in_progress", workspace_id="ws_1")
        result = Trip.find(workspace_id="ws_1", status="scheduled")
        assert result["total"] == 1

    def test_find_by_vehicle(self):
        Trip.create(trip_number="T1", vehicle_id="v1", workspace_id="ws_1")
        Trip.create(trip_number="T2", vehicle_id="v2", workspace_id="ws_1")
        result = Trip.find(workspace_id="ws_1", vehicle_id="v1")
        assert result["total"] == 1

    def test_find_by_driver(self):
        Trip.create(trip_number="T1", driver_id="d1", workspace_id="ws_1")
        Trip.create(trip_number="T2", driver_id="d2", workspace_id="ws_1")
        result = Trip.find(workspace_id="ws_1", driver_id="d1")
        assert result["total"] == 1

    def test_complete(self):
        t = Trip.create(
            trip_number="T1", vehicle_id="v1", driver_id="d1",
            start_odometer=1000, workspace_id="ws_1",
        )
        t.status = "completed"
        t.end_odometer = 1150
        t.distance_km = 150
        t.save()
        found = Trip.find_by_id(t._id)
        assert found.status == "completed"
        assert found.distance_km == 150

    def test_cancel(self):
        t = Trip.create(trip_number="T1", workspace_id="ws_1")
        t.status = "cancelled"
        t.save()
        found = Trip.find_by_id(t._id)
        assert found.status == "cancelled"

    def test_search(self):
        Trip.create(trip_number="TRIP-001", workspace_id="ws_1")
        result = Trip.find(workspace_id="ws_1", search="TRIP-001")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Trip.create(trip_number="T1", workspace_id="ws_1")
        Trip.create(trip_number="T2", workspace_id="ws_2")
        assert Trip.find(workspace_id="ws_1")["total"] == 1


# ── Fuel Log ─────────────────────────────────────────────

class TestFuelLog:
    def test_create(self):
        f = FuelLog.create(
            vehicle_id="v1", vehicle_registration="MH-01-AB-1234",
            driver_id="d1", date="2025-06-15",
            liters=50, cost_per_liter=105, total_cost=5250,
            station_name="IndianOil Pump",
            is_full_tank=True, fuel_type="diesel",
            workspace_id="ws_1",
        )
        assert f.liters == 50
        assert f.total_cost == 5250
        assert f.is_full_tank
        assert f.fuel_type == "diesel"

    def test_find_by_vehicle(self):
        FuelLog.create(vehicle_id="v1", liters=50, workspace_id="ws_1")
        FuelLog.create(vehicle_id="v2", liters=30, workspace_id="ws_1")
        result = FuelLog.find(workspace_id="ws_1", vehicle_id="v1")
        assert result["total"] == 1

    def test_find_by_driver(self):
        FuelLog.create(vehicle_id="v1", driver_id="d1", liters=50, workspace_id="ws_1")
        FuelLog.create(vehicle_id="v2", driver_id="d2", liters=30, workspace_id="ws_1")
        result = FuelLog.find(workspace_id="ws_1", driver_id="d1")
        assert result["total"] == 1


# ── Maintenance ──────────────────────────────────────────

class TestMaintenance:
    def test_create(self):
        m = Maintenance.create(
            vehicle_id="v1", vehicle_registration="MH-01-AB-1234",
            maintenance_type="oil_change",
            description="Engine oil change",
            service_center="Tata Service",
            date="2025-06-10", odometer_at_service=15000,
            cost=4500, status="scheduled",
            workspace_id="ws_1",
        )
        assert m.maintenance_type == "oil_change"
        assert m.cost == 4500
        assert m.status == "scheduled"

    def test_find_by_status(self):
        Maintenance.create(vehicle_id="v1", status="scheduled", workspace_id="ws_1")
        Maintenance.create(vehicle_id="v1", status="completed", workspace_id="ws_1")
        result = Maintenance.find(workspace_id="ws_1", status="scheduled")
        assert result["total"] == 1

    def test_find_by_type(self):
        Maintenance.create(vehicle_id="v1", maintenance_type="oil_change", workspace_id="ws_1")
        Maintenance.create(vehicle_id="v1", maintenance_type="repair", workspace_id="ws_1")
        result = Maintenance.find(workspace_id="ws_1", maintenance_type="oil_change")
        assert result["total"] == 1

    def test_find_by_vehicle(self):
        Maintenance.create(vehicle_id="v1", workspace_id="ws_1")
        Maintenance.create(vehicle_id="v2", workspace_id="ws_1")
        result = Maintenance.find(workspace_id="ws_1", vehicle_id="v1")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        Maintenance.create(vehicle_id="v1", workspace_id="ws_1")
        Maintenance.create(vehicle_id="v2", workspace_id="ws_2")
        assert Maintenance.find(workspace_id="ws_1")["total"] == 1

    def test_complete(self):
        m = Maintenance.create(vehicle_id="v1", cost=5000, workspace_id="ws_1")
        m.status = "completed"
        m.completed_date = "2025-06-11"
        m.save()
        found = Maintenance.find_by_id(m._id)
        assert found.status == "completed"
        assert found.completed_date == "2025-06-11"


# ── Driver Assignment ────────────────────────────────────

class TestDriverAssignment:
    def test_create(self):
        a = DriverAssignment.create(
            driver_id="d1", driver_name="Rajesh Sharma",
            vehicle_id="v1", vehicle_registration="MH-01-AB-1234",
            start_date="2025-01-01", is_primary=True,
            workspace_id="ws_1",
        )
        assert a.driver_name == "Rajesh Sharma"
        assert a.is_primary

    def test_find_by_driver(self):
        DriverAssignment.create(driver_id="d1", vehicle_id="v1", workspace_id="ws_1")
        DriverAssignment.create(driver_id="d1", vehicle_id="v2", workspace_id="ws_1")
        result = DriverAssignment.find(driver_id="d1")
        assert result["total"] == 2

    def test_find_by_vehicle(self):
        DriverAssignment.create(driver_id="d1", vehicle_id="v1", workspace_id="ws_1")
        DriverAssignment.create(driver_id="d2", vehicle_id="v1", workspace_id="ws_1")
        result = DriverAssignment.find(vehicle_id="v1")
        assert result["total"] == 2


# ── Vehicle Document ─────────────────────────────────────

class TestVehicleDocument:
    def test_create(self):
        d = VehicleDocument.create(
            vehicle_id="v1", vehicle_registration="MH-01-AB-1234",
            document_type="insurance",
            document_number="POL-123456",
            issued_date="2025-01-01", expiry_date="2026-01-01",
            issuing_authority="ICICI Lombard",
            status="active", workspace_id="ws_1",
        )
        assert d.document_type == "insurance"
        assert d.document_number == "POL-123456"
        assert d.status == "active"

    def test_find_by_vehicle(self):
        VehicleDocument.create(vehicle_id="v1", document_type="insurance", workspace_id="ws_1")
        VehicleDocument.create(vehicle_id="v1", document_type="registration", workspace_id="ws_1")
        result = VehicleDocument.find(vehicle_id="v1")
        assert result["total"] == 2

    def test_expiry(self):
        d = VehicleDocument.create(vehicle_id="v1", status="active", workspace_id="ws_1")
        d.status = "expired"
        d.save()
        found = VehicleDocument.find_by_id(d._id)
        assert found.status == "expired"


# ── Accident Log ─────────────────────────────────────────

class TestAccidentLog:
    def test_create(self):
        a = AccidentLog.create(
            vehicle_id="v1", vehicle_registration="MH-01-AB-1234",
            driver_id="d1", driver_name="Rajesh Sharma",
            date="2025-06-01", location="Mumbai-Pune Highway",
            description="Minor collision with divider",
            severity="minor", injuries=0,
            vehicle_damage_cost=15000,
            third_party_damage_cost=0,
            total_cost=15000,
            police_report_filed=True,
            workspace_id="ws_1",
        )
        assert a.severity == "minor"
        assert a.vehicle_damage_cost == 15000
        assert a.total_cost == 15000
        assert a.police_report_filed

    def test_find_by_vehicle(self):
        AccidentLog.create(vehicle_id="v1", workspace_id="ws_1")
        AccidentLog.create(vehicle_id="v2", workspace_id="ws_1")
        result = AccidentLog.find(workspace_id="ws_1", vehicle_id="v1")
        assert result["total"] == 1

    def test_find_by_severity(self):
        AccidentLog.create(vehicle_id="v1", severity="minor", workspace_id="ws_1")
        AccidentLog.create(vehicle_id="v2", severity="major", workspace_id="ws_1")
        result = AccidentLog.find(workspace_id="ws_1", severity="minor")
        assert result["total"] == 1

    def test_workspace_isolation(self):
        AccidentLog.create(vehicle_id="v1", workspace_id="ws_1")
        AccidentLog.create(vehicle_id="v2", workspace_id="ws_2")
        assert AccidentLog.find(workspace_id="ws_1")["total"] == 1

    def test_insurance_claim(self):
        a = AccidentLog.create(vehicle_id="v1", total_cost=50000, workspace_id="ws_1")
        a.insurance_claim_filed = True
        a.insurance_claim_number = "CLM-001"
        a.save()
        found = AccidentLog.find_by_id(a._id)
        assert found.insurance_claim_filed
        assert found.insurance_claim_number == "CLM-001"
