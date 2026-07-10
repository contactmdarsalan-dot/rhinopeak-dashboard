"""
core.users — AI Skills
=======================
"""

from ..models import Role, Team, UserProfile


def list_my_team(params: dict, user_context: dict) -> dict:
    """AI skill: List all users in the current workspace."""
    workspace_id = user_context.get("workspace_id")
    result = UserProfile.find(workspace_id=workspace_id, page=1, limit=100)
    users = result["items"]
    if not users:
        return {"success": True, "message": "No users found.", "data": []}
    lines = [f"There are {len(users)} user(s):"]
    for u in users[:20]:
        status = "active" if u.is_active else "inactive"
        lines.append(f"  \u2022 {u.display_name} ({u.email}) \u2014 {u.role_name} [{status}]")
    if len(users) > 20:
        lines.append(f"  ... and {len(users) - 20} more")
    return {"success": True, "message": "\n".join(lines),
            "data": [u.to_dict() for u in users]}


def list_roles(params: dict, user_context: dict) -> dict:
    """AI skill: List all roles in the current workspace."""
    workspace_id = user_context.get("workspace_id")
    result = Role.find(workspace_id=workspace_id, limit=100)
    roles = result["items"]
    if not roles:
        return {"success": True, "message": "No roles defined.", "data": []}
    lines = [f"There are {len(roles)} role(s):"]
    for r in roles[:20]:
        perm_count = len(r.permissions)
        lines.append(f"  \u2022 {r.label} ({r.name}) \u2014 {perm_count} permission(s)")
    return {"success": True, "message": "\n".join(lines),
            "data": [r.to_dict() for r in roles]}


def list_teams(params: dict, user_context: dict) -> dict:
    """AI skill: List all teams in the current workspace."""
    workspace_id = user_context.get("workspace_id")
    result = Team.find(workspace_id=workspace_id, limit=100)
    teams = result["items"]
    if not teams:
        return {"success": True, "message": "No teams found.", "data": []}
    lines = [f"There are {len(teams)} team(s):"]
    for t in teams[:20]:
        lines.append(f"  \u2022 {t.name} \u2014 {len(t.member_ids)} member(s)")
    return {"success": True, "message": "\n".join(lines),
            "data": [t.to_dict() for t in teams]}


skills = {
    "list_my_team": {
        "handler": list_my_team,
        "description": "Lists all users in the current workspace",
    },
    "list_roles": {
        "handler": list_roles,
        "description": "Lists all roles and their permissions",
    },
    "list_teams": {
        "handler": list_teams,
        "description": "Lists all teams in the current workspace",
    },
}
