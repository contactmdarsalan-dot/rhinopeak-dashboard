"""
Fleet Management — Report Generators
======================================
"""


def fleet_utilization_report(workspace_id: str, **params) -> dict:
    """Generate fleet utilization report."""
    from .models import Trip, Vehicle

    vehicles = Vehicle.find(workspace_id=workspace_id, limit=9999).get("items", [])
    trips = Trip.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_vehicle = {}
    for t in trips:
        vid = t.vehicle_id or "unknown"
        by_vehicle.setdefault(vid, {
            "vehicle_registration": t.vehicle_registration or "Unknown",
            "total_trips": 0,
            "total_distance_km": 0,
            "total_revenue": 0,
            "total_expenses": 0,
        })
        by_vehicle[vid]["total_trips"] += 1
        by_vehicle[vid]["total_distance_km"] += t.distance_km or 0
        by_vehicle[vid]["total_revenue"] += t.revenue or 0
        by_vehicle[vid]["total_expenses"] += t.expenses or 0

    for v in vehicles:
        if v._id not in by_vehicle:
            by_vehicle[v._id] = {
                "vehicle_registration": v.registration_number or v._id,
                "total_trips": 0,
                "total_distance_km": 0,
                "total_revenue": 0,
                "total_expenses": 0,
            }

    total_trips = len(trips)
    total_distance = sum(t.distance_km or 0 for t in trips)
    total_revenue = sum(t.revenue or 0 for t in trips)
    total_expenses = sum(t.expenses or 0 for t in trips)

    return {
        "title": "Fleet Utilization Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_vehicles": len(vehicles),
            "total_trips": total_trips,
            "total_distance_km": total_distance,
            "total_revenue": total_revenue,
            "total_expenses": total_expenses,
            "net_profit": total_revenue - total_expenses,
            "distance_per_vehicle": round(total_distance / len(vehicles), 2) if vehicles else 0,
        },
        "by_vehicle": sorted(by_vehicle.values(), key=lambda x: -x["total_trips"]),
    }


def fuel_efficiency_report(workspace_id: str, **params) -> dict:
    """Generate fuel efficiency report."""
    from .models import FuelLog, Trip, Vehicle

    vehicles = Vehicle.find(workspace_id=workspace_id, limit=9999).get("items", [])
    fuel_logs = FuelLog.find(workspace_id=workspace_id, limit=9999).get("items", [])
    trips = Trip.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_vehicle = {}
    for f in fuel_logs:
        vid = f.vehicle_id or "unknown"
        by_vehicle.setdefault(vid, {
            "vehicle_registration": f.vehicle_registration or "Unknown",
            "total_liters": 0,
            "total_cost": 0,
            "fill_count": 0,
        })
        by_vehicle[vid]["total_liters"] += f.liters or 0
        by_vehicle[vid]["total_cost"] += f.total_cost or 0
        by_vehicle[vid]["fill_count"] += 1

    # Calculate distance per vehicle from trips
    for vid in by_vehicle:
        v_trips = [t for t in trips if t.vehicle_id == vid]
        distance = sum(t.distance_km or 0 for t in v_trips)
        liters = by_vehicle[vid]["total_liters"]
        by_vehicle[vid]["total_distance_km"] = distance
        by_vehicle[vid]["kmpl"] = round(distance / liters, 2) if liters > 0 else 0
        by_vehicle[vid]["cost_per_km"] = round(by_vehicle[vid]["total_cost"] / distance, 2) if distance > 0 else 0

    total_liters = sum(f.liters or 0 for f in fuel_logs)
    total_cost = sum(f.total_cost or 0 for f in fuel_logs)
    total_distance = sum(t.distance_km or 0 for t in trips)
    overall_kmpl = round(total_distance / total_liters, 2) if total_liters > 0 else 0

    return {
        "title": "Fuel Efficiency Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_fuel_liters": total_liters,
            "total_fuel_cost": total_cost,
            "total_distance_km": total_distance,
            "overall_kmpl": overall_kmpl,
            "average_cost_per_liter": round(total_cost / total_liters, 2) if total_liters > 0 else 0,
        },
        "by_vehicle": sorted(by_vehicle.values(), key=lambda x: -x["total_liters"]),
    }


def maintenance_report(workspace_id: str, **params) -> dict:
    """Generate maintenance report."""
    from .models import Maintenance, Vehicle

    vehicles = Vehicle.find(workspace_id=workspace_id, limit=9999).get("items", [])
    records = Maintenance.find(workspace_id=workspace_id, limit=9999).get("items", [])

    by_type = {}
    for r in records:
        mtype = r.maintenance_type or "other"
        by_type.setdefault(mtype, {"count": 0, "total_cost": 0})
        by_type[mtype]["count"] += 1
        by_type[mtype]["total_cost"] += r.cost or 0

    by_vehicle = {}
    for r in records:
        vid = r.vehicle_id or "unknown"
        by_vehicle.setdefault(vid, {
            "vehicle_registration": r.vehicle_registration or "Unknown",
            "count": 0,
            "total_cost": 0,
            "last_service_date": "",
        })
        by_vehicle[vid]["count"] += 1
        by_vehicle[vid]["total_cost"] += r.cost or 0
        if r.date and r.date > by_vehicle[vid]["last_service_date"]:
            by_vehicle[vid]["last_service_date"] = r.date

    upcoming = [v for v in vehicles if v.next_service_due_date and v.status == "active"]

    total_cost = sum(r.cost or 0 for r in records)

    return {
        "title": "Maintenance Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_records": len(records),
            "total_cost": total_cost,
            "total_vehicles": len(vehicles),
            "vehicles_with_upcoming_maintenance": len(upcoming),
        },
        "upcoming_maintenance": [
            {
                "vehicle_id": v._id, "registration": v.registration_number,
                "next_service_due_date": v.next_service_due_date,
                "next_service_due_odometer": v.next_service_due_odometer,
                "current_odometer": v.current_odometer,
            }
            for v in upcoming
        ],
        "by_type": [
            {"type": mtype, **stats} for mtype, stats in
            sorted(by_type.items(), key=lambda x: -x[1]["total_cost"])
        ],
        "by_vehicle": sorted(by_vehicle.values(), key=lambda x: -x["total_cost"]),
    }
