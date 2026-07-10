"""
core.users — REST API
======================
CRUD for users, roles, teams.
Wraps existing monolith services (mongo_service, identity_service).
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response
from apps.rhinokhata.services.mongo_service import (
    invite_user as _invite_user,
    update_user_role as _update_user_role,
)

from .models import Role, Team, UserProfile


# ── Users ────────────────────────────────────────────────

@api.get("/users", permission="core.users.user.view")
def list_users(request):
    workspace_id = request.GET.get("workspace_id")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    role = request.GET.get("role")
    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if role:
        kwargs["role_name"] = role
    result = UserProfile.find(**kwargs)
    return response.ok(
        [u.to_dict() for u in result["items"]],
        meta={"page": result["page"], "limit": result["limit"],
              "total": result["total"], "pages": result["pages"]},
    )


@api.get("/users/{user_id}", permission="core.users.user.view")
def get_user(request, user_id):
    user = UserProfile.find_by_id(user_id)
    if not user:
        return response.not_found("User not found")
    return response.ok(user.to_dict())


@api.post("/users/invite", permission="core.users.user.create")
def invite_user_endpoint(request):
    data = json.loads(request.body)
    email = data.get("email", "")
    role_name = data.get("role", "viewer")
    workspace_id = data.get("workspace_id", "")
    invited_by = data.get("invited_by", "")

    monolith_user = {"workspaceId": workspace_id, "_id": invited_by}
    result = _invite_user(monolith_user, {
        "email": email, "role": role_name,
    })

    UserProfile.create(
        user_id=result.get("userId", email),
        email=email,
        display_name=data.get("name", email.split("@")[0]),
        role_name=role_name,
        workspace_id=workspace_id,
        is_active=False,
    )

    event.publish("core.users.user.created", {
        "workspace_id": workspace_id,
        "email": email,
        "role": role_name,
    })
    return response.created(result)


@api.put("/users/{user_id}/role", permission="core.users.role.edit")
def update_user_role_endpoint(request, user_id):
    data = json.loads(request.body)
    new_role = data.get("role", "")
    updated_by = data.get("updated_by", "")

    monolith_user = {
        "workspaceId": data.get("workspace_id", ""),
        "_id": updated_by,
    }
    _update_user_role(monolith_user, user_id, new_role)

    profile = UserProfile.find_by_id(user_id)
    if profile:
        profile.role_name = new_role
        profile.save()

    event.publish("core.users.role.assigned", {
        "user_id": user_id,
        "role": new_role,
        "workspace_id": data.get("workspace_id"),
    })
    return response.ok({"user_id": user_id, "role": new_role})


@api.put("/users/{user_id}", permission="core.users.user.edit")
def update_user(request, user_id):
    data = json.loads(request.body)
    user = UserProfile.find_by_id(user_id)
    if not user:
        return response.not_found("User not found")
    for key in ("display_name", "phone", "avatar_url", "preferences", "is_active"):
        if key in data:
            setattr(user, key, data[key])
    user.save()

    event.publish("core.users.user.updated", {
        "user_id": user_id,
        "workspace_id": user.workspace_id,
    })
    return response.ok(user.to_dict())


@api.delete("/users/{user_id}", permission="core.users.user.deactivate")
def deactivate_user(request, user_id):
    user = UserProfile.find_by_id(user_id)
    if not user:
        return response.not_found("User not found")
    user.is_active = False
    user.save()

    event.publish("core.users.user.deactivated", {
        "user_id": user_id,
        "workspace_id": user.workspace_id,
    })
    return response.ok({"deactivated": user_id})


# ── Roles ────────────────────────────────────────────────

@api.get("/users/roles", permission="core.users.role.view")
def list_roles(request):
    workspace_id = request.GET.get("workspace_id")
    result = Role.find(workspace_id=workspace_id, limit=100)
    return response.ok([r.to_dict() for r in result["items"]])


@api.post("/users/roles", permission="core.users.role.create")
def create_role_endpoint(request):
    data = json.loads(request.body)
    role = Role.create(**data)
    role.save_to_monolith()

    event.publish("core.users.role.assigned", {
        "workspace_id": data.get("workspace_id"),
        "role_name": role.name,
    })
    return response.created(role.to_dict())


@api.put("/users/roles/{role_id}", permission="core.users.role.edit")
def update_role_endpoint(request, role_id):
    data = json.loads(request.body)
    role = Role.find_by_id(role_id)
    if not role:
        return response.not_found("Role not found")
    if role.is_system_role:
        return response.error("Cannot modify system roles", code="SYSTEM_ROLE")
    for key in ("label", "description", "permissions", "is_active"):
        if key in data:
            setattr(role, key, data[key])
    role.save()
    role.save_to_monolith()
    return response.ok(role.to_dict())


@api.delete("/users/roles/{role_id}", permission="core.users.role.delete")
def delete_role_endpoint(request, role_id):
    role = Role.find_by_id(role_id)
    if not role:
        return response.not_found("Role not found")
    if role.is_system_role:
        return response.error("Cannot delete system roles", code="SYSTEM_ROLE")
    role.delete_from_monolith()
    role.delete()

    event.publish("core.users.role.revoked", {
        "workspace_id": role.workspace_id,
        "role_name": role.name,
    })
    return response.ok({"deleted": role_id})


# ── Teams ────────────────────────────────────────────────

@api.get("/users/teams", permission="core.users.team.view")
def list_teams(request):
    workspace_id = request.GET.get("workspace_id")
    result = Team.find(workspace_id=workspace_id, limit=100)
    return response.ok([t.to_dict() for t in result["items"]])


@api.post("/users/teams", permission="core.users.team.create")
def create_team_endpoint(request):
    data = json.loads(request.body)
    team = Team.create(**data)
    return response.created(team.to_dict())


@api.put("/users/teams/{team_id}", permission="core.users.team.edit")
def update_team_endpoint(request, team_id):
    data = json.loads(request.body)
    team = Team.find_by_id(team_id)
    if not team:
        return response.not_found("Team not found")
    for key in ("name", "description", "member_ids", "is_active"):
        if key in data:
            setattr(team, key, data[key])
    team.save()
    return response.ok(team.to_dict())


@api.delete("/users/teams/{team_id}", permission="core.users.team.delete")
def delete_team_endpoint(request, team_id):
    team = Team.find_by_id(team_id)
    if not team:
        return response.not_found("Team not found")
    team.delete()
    return response.ok({"deleted": team_id})


@api.post("/users/teams/{team_id}/members",
          permission="core.users.team.edit")
def add_team_member(request, team_id):
    data = json.loads(request.body)
    team = Team.find_by_id(team_id)
    if not team:
        return response.not_found("Team not found")
    user_id = data.get("user_id", "")
    if team.add_member(user_id):
        return response.ok(team.to_dict())
    return response.error("User is already a member", code="ALREADY_MEMBER")


@api.delete("/users/teams/{team_id}/members/{user_id}",
            permission="core.users.team.edit")
def remove_team_member(request, team_id, user_id):
    team = Team.find_by_id(team_id)
    if not team:
        return response.not_found("Team not found")
    if team.remove_member(user_id):
        return response.ok(team.to_dict())
    return response.error("User is not a member", code="NOT_MEMBER")
