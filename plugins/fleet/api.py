"""
Fleet Management — REST API
=============================
Vehicles, drivers, trips, fuel logs, maintenance,
assignments, documents, and accident tracking.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response

from .models import (
    AccidentLog,
    Driver,
    DriverAssignment,
    FuelLog,
    Maintenance,
    Trip,
    Vehicle,
    VehicleDocument,
)


# ═══════════════════════════════════════════════════════════
# Vehicles
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/vehicles", permission="fleet.vehicle.view")
def list_vehicles(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    vehicle_type = request.GET.get("vehicle_type")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if vehicle_type:
        kwargs["vehicle_type"] = vehicle_type
    if search:
        kwargs["search"] = search
    result = Vehicle.find(**kwargs)
    return response.ok(
        [v.to_dict() for v in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/fleet/vehicles/{vehicle_id}", permission="fleet.vehicle.view")
def get_vehicle(request, vehicle_id):
    vehicle = Vehicle.find_by_id(vehicle_id)
    if not vehicle:
        return response.not_found("Vehicle not found")
    return response.ok(vehicle.to_dict())


@api.post("/fleet/vehicles", permission="fleet.vehicle.create")
def create_vehicle(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    vehicle = Vehicle.create(
        registration_number=data.get("registration_number", ""),
        make=data.get("make", ""),
        model=data.get("model", ""),
        year=data.get("year", 0),
        vehicle_type=data.get("vehicle_type", ""),
        fuel_type=data.get("fuel_type", "diesel"),
        engine_number=data.get("engine_number", ""),
        chassis_number=data.get("chassis_number", ""),
        color=data.get("color", ""),
        seating_capacity=data.get("seating_capacity", 0),
        load_capacity_kg=data.get("load_capacity_kg", 0),
        mileage_kmpl=data.get("mileage_kmpl", 0),
        fuel_tank_capacity_l=data.get("fuel_tank_capacity_l", 0),
        current_odometer=data.get("current_odometer", 0),
        insurance_policy_number=data.get("insurance_policy_number", ""),
        insurance_expiry_date=data.get("insurance_expiry_date", ""),
        registration_expiry_date=data.get("registration_expiry_date", ""),
        pollution_expiry_date=data.get("pollution_expiry_date", ""),
        status=data.get("status", "active"),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("fleet.vehicle.created", {
        "vehicle_id": vehicle._id,
        "registration_number": vehicle.registration_number,
        "workspace_id": ws,
    })
    return response.created(vehicle.to_dict())


@api.put("/fleet/vehicles/{vehicle_id}", permission="fleet.vehicle.edit")
def update_vehicle(request, vehicle_id):
    data = json.loads(request.body)
    vehicle = Vehicle.find_by_id(vehicle_id)
    if not vehicle:
        return response.not_found("Vehicle not found")

    for key in ("registration_number", "make", "model", "year", "vehicle_type",
                 "fuel_type", "engine_number", "chassis_number", "color",
                 "seating_capacity", "load_capacity_kg", "mileage_kmpl",
                 "fuel_tank_capacity_l", "current_odometer",
                 "last_service_odometer", "last_service_date",
                 "next_service_due_odometer", "next_service_due_date",
                 "insurance_policy_number", "insurance_expiry_date",
                 "registration_expiry_date", "pollution_expiry_date",
                 "status", "is_active", "image_url", "notes", "tags"):
        if key in data:
            setattr(vehicle, key, data[key])
    vehicle.save()
    return response.ok(vehicle.to_dict())


@api.delete("/fleet/vehicles/{vehicle_id}", permission="fleet.vehicle.delete")
def delete_vehicle(request, vehicle_id):
    vehicle = Vehicle.find_by_id(vehicle_id)
    if not vehicle:
        return response.not_found("Vehicle not found")
    vehicle.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Drivers
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/drivers", permission="fleet.driver.view")
def list_drivers(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if search:
        kwargs["search"] = search
    result = Driver.find(**kwargs)
    return response.ok(
        [d.to_dict() for d in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/fleet/drivers/{driver_id}", permission="fleet.driver.view")
def get_driver(request, driver_id):
    driver = Driver.find_by_id(driver_id)
    if not driver:
        return response.not_found("Driver not found")
    return response.ok(driver.to_dict())


@api.post("/fleet/drivers", permission="fleet.driver.create")
def create_driver(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    driver = Driver.create(
        name=data.get("name", ""),
        license_number=data.get("license_number", ""),
        license_expiry_date=data.get("license_expiry_date", ""),
        license_type=data.get("license_type", ""),
        phone=data.get("phone", ""),
        email=data.get("email", ""),
        address=data.get("address", ""),
        city=data.get("city", ""),
        state=data.get("state", ""),
        date_of_birth=data.get("date_of_birth", ""),
        date_of_joining=data.get("date_of_joining", ""),
        employee_id=data.get("employee_id", ""),
        blood_group=data.get("blood_group", ""),
        emergency_contact=data.get("emergency_contact", ""),
        emergency_phone=data.get("emergency_phone", ""),
        status=data.get("status", "active"),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(driver.to_dict())


@api.put("/fleet/drivers/{driver_id}", permission="fleet.driver.edit")
def update_driver(request, driver_id):
    data = json.loads(request.body)
    driver = Driver.find_by_id(driver_id)
    if not driver:
        return response.not_found("Driver not found")

    for key in ("name", "license_number", "license_expiry_date", "license_type",
                 "phone", "email", "address", "city", "state",
                 "date_of_birth", "date_of_joining", "employee_id",
                 "blood_group", "emergency_contact", "emergency_phone",
                 "status", "is_active", "notes", "tags"):
        if key in data:
            setattr(driver, key, data[key])
    driver.save()
    return response.ok(driver.to_dict())


@api.delete("/fleet/drivers/{driver_id}", permission="fleet.driver.delete")
def delete_driver(request, driver_id):
    driver = Driver.find_by_id(driver_id)
    if not driver:
        return response.not_found("Driver not found")
    driver.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Trips
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/trips", permission="fleet.trip.view")
def list_trips(request):
    workspace_id = request.GET.get("workspace_id", "")
    status = request.GET.get("status")
    vehicle_id = request.GET.get("vehicle_id")
    driver_id = request.GET.get("driver_id")
    search = request.GET.get("search", "")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if status:
        kwargs["status"] = status
    if vehicle_id:
        kwargs["vehicle_id"] = vehicle_id
    if driver_id:
        kwargs["driver_id"] = driver_id
    if search:
        kwargs["search"] = search
    result = Trip.find(**kwargs)
    return response.ok(
        [t.to_dict() for t in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.get("/fleet/trips/{trip_id}", permission="fleet.trip.view")
def get_trip(request, trip_id):
    trip = Trip.find_by_id(trip_id)
    if not trip:
        return response.not_found("Trip not found")
    return response.ok(trip.to_dict())


@api.post("/fleet/trips", permission="fleet.trip.create")
def create_trip(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    trip = Trip.create(
        trip_number=data.get("trip_number", ""),
        vehicle_id=data.get("vehicle_id", ""),
        vehicle_registration=data.get("vehicle_registration", ""),
        driver_id=data.get("driver_id", ""),
        driver_name=data.get("driver_name", ""),
        start_location=data.get("start_location", ""),
        end_location=data.get("end_location", ""),
        start_time=data.get("start_time", ""),
        start_odometer=data.get("start_odometer", 0),
        estimated_distance_km=data.get("estimated_distance_km", 0),
        trip_type=data.get("trip_type", ""),
        customer_name=data.get("customer_name", ""),
        customer_contact=data.get("customer_contact", ""),
        load_description=data.get("load_description", ""),
        load_weight_kg=data.get("load_weight_kg", 0),
        revenue=data.get("revenue", 0),
        notes=data.get("notes", ""),
        tags=data.get("tags", []),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    event.publish("fleet.trip.created", {
        "trip_id": trip._id, "trip_number": trip.trip_number,
        "workspace_id": ws,
    })
    return response.created(trip.to_dict())


@api.put("/fleet/trips/{trip_id}", permission="fleet.trip.edit")
def update_trip(request, trip_id):
    data = json.loads(request.body)
    trip = Trip.find_by_id(trip_id)
    if not trip:
        return response.not_found("Trip not found")

    for key in ("status", "driver_id", "driver_name", "start_location",
                 "end_location", "start_time", "end_time", "start_odometer",
                 "end_odometer", "distance_km", "estimated_distance_km",
                 "customer_name", "customer_contact", "load_description",
                 "load_weight_kg", "revenue", "expenses", "fuel_cost",
                 "toll_cost", "other_cost", "notes", "tags"):
        if key in data:
            setattr(trip, key, data[key])

    # Auto-calculate distance if end_odometer >= start_odometer
    if trip.end_odometer and trip.start_odometer and trip.end_odometer >= trip.start_odometer:
        trip.distance_km = trip.end_odometer - trip.start_odometer

    trip.save()

    # Publish status transition events
    if trip.status == "completed":
        # Update vehicle odometer
        if trip.vehicle_id:
            vehicle = Vehicle.find_by_id(trip.vehicle_id)
            if vehicle and trip.end_odometer and trip.end_odometer > vehicle.current_odometer:
                vehicle.current_odometer = trip.end_odometer
                vehicle.save()

        # Update driver stats
        if trip.driver_id:
            driver = Driver.find_by_id(trip.driver_id)
            if driver:
                driver.total_trips = (driver.total_trips or 0) + 1
                driver.total_distance_km = (driver.total_distance_km or 0) + (trip.distance_km or 0)
                driver.save()

        event.publish("fleet.trip.completed", {
            "trip_id": trip_id, "trip_number": trip.trip_number,
            "distance_km": trip.distance_km, "workspace_id": trip.workspace_id,
        })
    elif trip.status == "cancelled":
        event.publish("fleet.trip.cancelled", {
            "trip_id": trip_id, "trip_number": trip.trip_number,
            "workspace_id": trip.workspace_id,
        })

    return response.ok(trip.to_dict())


# ═══════════════════════════════════════════════════════════
# Fuel Logs
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/fuel", permission="fleet.fuel.view")
def list_fuel_logs(request):
    workspace_id = request.GET.get("workspace_id", "")
    vehicle_id = request.GET.get("vehicle_id")
    driver_id = request.GET.get("driver_id")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if vehicle_id:
        kwargs["vehicle_id"] = vehicle_id
    if driver_id:
        kwargs["driver_id"] = driver_id
    result = FuelLog.find(**kwargs)
    return response.ok(
        [f.to_dict() for f in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/fleet/fuel", permission="fleet.fuel.create")
def create_fuel_log(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    liters = float(data.get("liters", 0))
    cost_per_liter = float(data.get("cost_per_liter", 0))
    total_cost = liters * cost_per_liter if cost_per_liter > 0 else float(data.get("total_cost", 0))

    fuel = FuelLog.create(
        vehicle_id=data.get("vehicle_id", ""),
        vehicle_registration=data.get("vehicle_registration", ""),
        driver_id=data.get("driver_id", ""),
        driver_name=data.get("driver_name", ""),
        trip_id=data.get("trip_id", ""),
        date=data.get("date", ""),
        odometer_reading=data.get("odometer_reading", 0),
        liters=liters,
        cost_per_liter=cost_per_liter,
        total_cost=total_cost,
        fuel_type=data.get("fuel_type", "diesel"),
        station_name=data.get("station_name", ""),
        station_location=data.get("station_location", ""),
        invoice_number=data.get("invoice_number", ""),
        is_full_tank=data.get("is_full_tank", False),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Update trip fuel cost if linked
    trip_id = data.get("trip_id", "")
    if trip_id:
        trip = Trip.find_by_id(trip_id)
        if trip:
            trip.fuel_cost = (trip.fuel_cost or 0) + total_cost
            trip.save()

    event.publish("fleet.fuel.logged", {
        "fuel_id": fuel._id, "vehicle_id": data.get("vehicle_id"),
        "liters": liters, "total_cost": total_cost, "workspace_id": ws,
    })
    return response.created(fuel.to_dict())


# ═══════════════════════════════════════════════════════════
# Maintenance
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/maintenance", permission="fleet.maintenance.view")
def list_maintenance(request):
    workspace_id = request.GET.get("workspace_id", "")
    vehicle_id = request.GET.get("vehicle_id")
    status = request.GET.get("status")
    maintenance_type = request.GET.get("maintenance_type")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if vehicle_id:
        kwargs["vehicle_id"] = vehicle_id
    if status:
        kwargs["status"] = status
    if maintenance_type:
        kwargs["maintenance_type"] = maintenance_type
    result = Maintenance.find(**kwargs)
    return response.ok(
        [m.to_dict() for m in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/fleet/maintenance", permission="fleet.maintenance.create")
def create_maintenance(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    maint = Maintenance.create(
        vehicle_id=data.get("vehicle_id", ""),
        vehicle_registration=data.get("vehicle_registration", ""),
        maintenance_type=data.get("maintenance_type", ""),
        description=data.get("description", ""),
        service_center=data.get("service_center", ""),
        service_center_contact=data.get("service_center_contact", ""),
        date=data.get("date", ""),
        odometer_at_service=data.get("odometer_at_service", 0),
        cost=data.get("cost", 0),
        parts_cost=data.get("parts_cost", 0),
        labor_cost=data.get("labor_cost", 0),
        invoice_number=data.get("invoice_number", ""),
        next_due_odometer=data.get("next_due_odometer", 0),
        next_due_date=data.get("next_due_date", ""),
        status=data.get("status", "scheduled"),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    if maint.status == "scheduled":
        event.publish("fleet.maintenance.due", {
            "maintenance_id": maint._id, "vehicle_id": data.get("vehicle_id"),
            "workspace_id": ws,
        })
    return response.created(maint.to_dict())


@api.put("/fleet/maintenance/{maint_id}", permission="fleet.maintenance.edit")
def update_maintenance(request, maint_id):
    data = json.loads(request.body)
    maint = Maintenance.find_by_id(maint_id)
    if not maint:
        return response.not_found("Maintenance record not found")

    for key in ("maintenance_type", "description", "service_center",
                 "service_center_contact", "date", "completed_date",
                 "odometer_at_service", "cost", "parts_cost", "labor_cost",
                 "invoice_number", "next_due_odometer", "next_due_date",
                 "status", "notes"):
        if key in data:
            setattr(maint, key, data[key])
    maint.save()

    # Update vehicle service info when maintenance is completed
    if maint.status == "completed" and maint.vehicle_id:
        vehicle = Vehicle.find_by_id(maint.vehicle_id)
        if vehicle:
            vehicle.last_service_date = maint.completed_date or maint.date
            vehicle.last_service_odometer = maint.odometer_at_service
            if maint.next_due_odometer:
                vehicle.next_service_due_odometer = maint.next_due_odometer
            if maint.next_due_date:
                vehicle.next_service_due_date = maint.next_due_date
            vehicle.save()

        event.publish("fleet.maintenance.completed", {
            "maintenance_id": maint_id, "vehicle_id": maint.vehicle_id,
            "workspace_id": maint.workspace_id,
        })

    return response.ok(maint.to_dict())


# ═══════════════════════════════════════════════════════════
# Driver Assignments
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/assignments", permission="fleet.driver.view")
def list_assignments(request):
    workspace_id = request.GET.get("workspace_id", "")
    driver_id = request.GET.get("driver_id")
    vehicle_id = request.GET.get("vehicle_id")
    kwargs = {"workspace_id": workspace_id, "limit": 9999}
    if driver_id:
        kwargs["driver_id"] = driver_id
    if vehicle_id:
        kwargs["vehicle_id"] = vehicle_id
    result = DriverAssignment.find(**kwargs)
    return response.ok([a.to_dict() for a in result.get("items", [])])


@api.post("/fleet/assignments", permission="fleet.driver.edit")
def create_assignment(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    assignment = DriverAssignment.create(
        driver_id=data.get("driver_id", ""),
        driver_name=data.get("driver_name", ""),
        vehicle_id=data.get("vehicle_id", ""),
        vehicle_registration=data.get("vehicle_registration", ""),
        start_date=data.get("start_date", ""),
        end_date=data.get("end_date", ""),
        is_primary=data.get("is_primary", True),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(assignment.to_dict())


# ═══════════════════════════════════════════════════════════
# Vehicle Documents
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/vehicles/{vehicle_id}/documents", permission="fleet.document.view")
def list_documents(request, vehicle_id):
    result = VehicleDocument.find(vehicle_id=vehicle_id, limit=9999)
    return response.ok([d.to_dict() for d in result.get("items", [])])


@api.post("/fleet/vehicles/{vehicle_id}/documents", permission="fleet.document.edit")
def create_document(request, vehicle_id):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    doc = VehicleDocument.create(
        vehicle_id=vehicle_id,
        vehicle_registration=data.get("vehicle_registration", ""),
        document_type=data.get("document_type", ""),
        document_number=data.get("document_number", ""),
        issued_date=data.get("issued_date", ""),
        expiry_date=data.get("expiry_date", ""),
        issuing_authority=data.get("issuing_authority", ""),
        file_url=data.get("file_url", ""),
        status=data.get("status", "active"),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(doc.to_dict())


@api.put("/fleet/vehicles/{vehicle_id}/documents/{doc_id}", permission="fleet.document.edit")
def update_document(request, vehicle_id, doc_id):
    data = json.loads(request.body)
    doc = VehicleDocument.find_by_id(doc_id)
    if not doc:
        return response.not_found("Document not found")

    for key in ("document_type", "document_number", "issued_date",
                 "expiry_date", "issuing_authority", "file_url",
                 "status", "notes"):
        if key in data:
            setattr(doc, key, data[key])
    doc.save()
    return response.ok(doc.to_dict())


# ═══════════════════════════════════════════════════════════
# Accident Logs
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/accidents", permission="fleet.vehicle.view")
def list_accidents(request):
    workspace_id = request.GET.get("workspace_id", "")
    vehicle_id = request.GET.get("vehicle_id")
    severity = request.GET.get("severity")
    kwargs = {"workspace_id": workspace_id, "page": int(request.GET.get("page", 1)),
              "limit": int(request.GET.get("limit", 50))}
    if vehicle_id:
        kwargs["vehicle_id"] = vehicle_id
    if severity:
        kwargs["severity"] = severity
    result = AccidentLog.find(**kwargs)
    return response.ok(
        [a.to_dict() for a in result.get("items", [])],
        meta={"page": result.get("page"), "limit": int(request.GET.get("limit", 50)),
              "total": result.get("total")},
    )


@api.post("/fleet/accidents", permission="fleet.vehicle.edit")
def create_accident_log(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    total_cost = (data.get("vehicle_damage_cost", 0) or 0) + (data.get("third_party_damage_cost", 0) or 0)

    accident = AccidentLog.create(
        vehicle_id=data.get("vehicle_id", ""),
        vehicle_registration=data.get("vehicle_registration", ""),
        driver_id=data.get("driver_id", ""),
        driver_name=data.get("driver_name", ""),
        trip_id=data.get("trip_id", ""),
        date=data.get("date", ""),
        time=data.get("time", ""),
        location=data.get("location", ""),
        description=data.get("description", ""),
        severity=data.get("severity", "minor"),
        injuries=data.get("injuries", 0),
        fatalities=data.get("fatalities", 0),
        vehicle_damage_cost=data.get("vehicle_damage_cost", 0),
        third_party_damage_cost=data.get("third_party_damage_cost", 0),
        total_cost=total_cost,
        police_report_filed=data.get("police_report_filed", False),
        police_station=data.get("police_station", ""),
        fir_number=data.get("fir_number", ""),
        insurance_claim_filed=data.get("insurance_claim_filed", False),
        insurance_claim_number=data.get("insurance_claim_number", ""),
        insurance_settlement=data.get("insurance_settlement", 0),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )
    return response.created(accident.to_dict())


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/fleet/summary", permission="fleet.vehicle.view")
def fleet_summary(request):
    workspace_id = request.GET.get("workspace_id", "")

    total_vehicles = Vehicle.find(workspace_id=workspace_id, limit=1).get("total", 0)
    active_vehicles = Vehicle.find(workspace_id=workspace_id, status="active", limit=1).get("total", 0)
    in_maintenance = Vehicle.find(workspace_id=workspace_id, status="in_maintenance", limit=1).get("total", 0)

    total_drivers = Driver.find(workspace_id=workspace_id, limit=1).get("total", 0)
    active_drivers = Driver.find(workspace_id=workspace_id, status="active", limit=1).get("total", 0)

    active_trips = Trip.find(workspace_id=workspace_id, status="in_progress", limit=1).get("total", 0)
    scheduled_trips = Trip.find(workspace_id=workspace_id, status="scheduled", limit=1).get("total", 0)

    upcoming_maintenance = Maintenance.find(
        workspace_id=workspace_id, status="scheduled", limit=1
    ).get("total", 0)

    trips = Trip.find(workspace_id=workspace_id, limit=9999).get("items", [])
    total_distance = sum(t.distance_km or 0 for t in trips)
    total_revenue = sum(t.revenue or 0 for t in trips)
    total_expenses = sum(t.expenses or 0 for t in trips)

    fuel_logs = FuelLog.find(workspace_id=workspace_id, limit=9999).get("items", [])
    total_fuel_cost = sum(f.total_cost or 0 for f in fuel_logs)
    total_liters = sum(f.liters or 0 for f in fuel_logs)

    return response.ok({
        "total_vehicles": total_vehicles,
        "active_vehicles": active_vehicles,
        "vehicles_in_maintenance": in_maintenance,
        "total_drivers": total_drivers,
        "active_drivers": active_drivers,
        "active_trips": active_trips,
        "scheduled_trips": scheduled_trips,
        "upcoming_maintenance": upcoming_maintenance,
        "total_distance_km": total_distance,
        "total_revenue": total_revenue,
        "total_expenses": total_expenses,
        "total_fuel_cost": total_fuel_cost,
        "total_fuel_liters": total_liters,
    })
