"""
core.settings — AI Skills
===========================
"""


def get_workspace_settings(params: dict, user_context: dict) -> dict:
    """AI skill: Get current workspace settings."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available."}
    try:
        from ..models import WorkspaceSetting
        result = WorkspaceSetting.find(workspace_id=workspace_id, limit=100)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No custom settings configured.", "data": {}}
        settings_dict = {s.key: s.value for s in items}
        return {"success": True, "message": f"Found {len(items)} setting(s).", "data": settings_dict}
    except Exception as e:
        return {"success": False, "message": f"Failed to get settings: {e}"}


def get_feature_flags(params: dict, user_context: dict) -> dict:
    """AI skill: List all feature flags and their status."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available.", "data": []}
    try:
        from ..models import FeatureFlag
        result = FeatureFlag.find(workspace_id=workspace_id, limit=100)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No feature flags defined.", "data": []}
        lines = [f"Feature flags ({len(items)}):"]
        for f in items:
            status = "ON" if f.enabled else "OFF"
            lines.append(f"  \u2022 {f.name or f.key} [{status}]")
        return {"success": True, "message": "\n".join(lines), "data": [f.to_dict() for f in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}", "data": []}


skills = {
    "get_workspace_settings": {
        "handler": get_workspace_settings,
        "description": "Returns all workspace settings as key-value pairs",
    },
    "get_feature_flags": {
        "handler": get_feature_flags,
        "description": "Lists all feature flags and their enabled/disabled status",
    },
}
