"""
Fleet Management — AI Skills
=============================
"""


def show_active_vehicles(params: dict, user_context: dict) -> dict:
    """AI skill: Show count and list of active vehicles."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Vehicle
        result = Vehicle.find(workspace_id=workspace_id, status="active", limit=500)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No active vehicles.", "data": []}
        lines = [f"Found {len(items)} active vehicle(s):"]
        for v in items:
            lines.append(
                f"  \u2022 {v.registration_number or 'N/A'} — {v.make} {v.model} "
                f"({v.year}) | Odometer: {v.current_odometer} km | {v.vehicle_type or 'N/A'}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [v.to_dict() for v in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def show_active_trips(params: dict, user_context: dict) -> dict:
    """AI skill: Show currently active trips."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import Trip
        result = Trip.find(workspace_id=workspace_id, status="in_progress", limit=500)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No active trips.", "data": []}
        lines = [f"Found {len(items)} active trip(s):"]
        for t in items:
            lines.append(
                f"  \u2022 #{t.trip_number or 'N/A'} — {t.start_location} \u2192 {t.end_location} "
                f"| Driver: {t.driver_name or 'N/A'} | {t.vehicle_registration or 'N/A'}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [t.to_dict() for t in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


def find_driver(params: dict, user_context: dict) -> dict:
    """AI skill: Find a driver by name or license number."""
    workspace_id = user_context.get("workspace_id")
    name = params.get("name", "")
    if not workspace_id or not name:
        return {"success": False, "message": "Driver name and Workspace ID are required."}
    try:
        from ..models import Driver
        result = Driver.find(workspace_id=workspace_id, search=name, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No drivers found matching '{name}'.", "data": []}
        lines = [f"Found {len(items)} driver(s):"]
        for d in items:
            lines.append(
                f"  \u2022 {d.name} — License: {d.license_number or 'N/A'} "
                f"[{d.status}] | Trips: {d.total_trips or 0} | {d.city or ''}"
            )
        return {"success": True, "message": "\n".join(lines), "data": [d.to_dict() for d in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}"}


skills = {
    "show_active_vehicles": {
        "handler": show_active_vehicles,
        "description": "Returns count and list of active vehicles",
    },
    "show_active_trips": {
        "handler": show_active_trips,
        "description": "Returns currently active trips",
    },
    "find_driver": {
        "handler": find_driver,
        "description": "Find a driver by name or license number",
    },
}
