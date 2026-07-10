"""
core.users — Data Models
=========================
UserProfile:  Extended user profile data (wraps monolith user documents)
Role:         Named role with permission set (wraps monolith mongo_service.role_*)
Team:         Named group of users within a workspace
"""

from typing import Optional

from apps.rhinokhata.plugin_manager.sdk import Field, Model
from apps.rhinokhata.services.mongo_service import (
    create_role as _create_role,
    delete_role as _delete_role,
    permissions_for_user as _permissions_for_user,
    role_by_name as _role_by_name,
    update_role as _update_role,
)


# ── UserProfile ──────────────────────────────────────────

class UserProfile(Model):
    """Extended user profile synced from the monolith user document."""

    __collection__ = "users_profiles"
    __search_fields__ = ["display_name", "email"]

    user_id: str = Field(str, required=True)
    email: str = Field(str, required=True)
    display_name: str = Field(str, default="")
    role_name: str = Field(str, default="viewer")
    team_ids: list = Field(list, default=[])
    is_active: bool = Field(bool, default=True)
    is_owner: bool = Field(bool, default=False)
    phone: str = Field(str, default="")
    avatar_url: str = Field(str, default="")
    preferences: dict = Field(dict, default={})
    workspace_id: str = Field(str, required=True)
    last_login_at: Optional[str] = Field(default=None)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

    def get_permissions(self) -> list[str]:
        """Get permission list from the monolith service."""
        return _permissions_for_user({"workspaceId": self.workspace_id,
                                       "role": self.role_name})


# ── Role ─────────────────────────────────────────────────

class Role(Model):
    """Named role with a set of permissions."""

    __collection__ = "users_roles"
    __search_fields__ = ["name", "label"]

    name: str = Field(str, required=True)
    label: str = Field(str, default="")
    description: str = Field(str, default="")
    permissions: list = Field(list, default=[])
    is_system_role: bool = Field(bool, default=False)
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

    def save_to_monolith(self) -> dict:
        """Sync this role to the monolith role service."""
        existing = _role_by_name(self.workspace_id, self.name)
        if existing:
            return _update_role(
                {"workspaceId": self.workspace_id},
                existing["id"],
                {"permissions": self.permissions, "label": self.label},
            )
        return _create_role(
            {"workspaceId": self.workspace_id},
            {"name": self.name, "permissions": self.permissions,
             "label": self.label or self.name},
        )

    def delete_from_monolith(self) -> dict:
        """Remove this role from the monolith."""
        existing = _role_by_name(self.workspace_id, self.name)
        if existing:
            return _delete_role({"workspaceId": self.workspace_id}, existing["id"])
        return {"ok": True}

    @classmethod
    def get_defaults(cls) -> list[dict]:
        """Return default role definitions."""
        return [
            {"name": "owner", "label": "Owner",
             "permissions": ["*"], "is_system_role": True},
            {"name": "admin", "label": "Administrator",
             "permissions": ["*"], "is_system_role": True},
            {"name": "manager", "label": "Manager",
             "permissions": [
                 "inventory.*", "sales.*", "purchases.*",
                 "parties.*", "reports.*",
             ], "is_system_role": True},
            {"name": "accountant", "label": "Accountant",
             "permissions": [
                 "accounting.*", "reports.*", "tax.*",
             ], "is_system_role": True},
            {"name": "viewer", "label": "Viewer",
             "permissions": [
                 "inventory.view", "sales.view", "purchases.view",
                 "parties.view", "reports.view",
             ], "is_system_role": True},
        ]


# ── Team ─────────────────────────────────────────────────

class Team(Model):
    """Named team / department within a workspace."""

    __collection__ = "users_teams"
    __search_fields__ = ["name", "description"]

    name: str = Field(str, required=True)
    description: str = Field(str, default="")
    member_ids: list = Field(list, default=[])
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

    def add_member(self, user_id: str) -> bool:
        """Add a user to this team."""
        if user_id not in self.member_ids:
            self.member_ids.append(user_id)
            self.save()
            return True
        return False

    def remove_member(self, user_id: str) -> bool:
        """Remove a user from this team."""
        if user_id in self.member_ids:
            self.member_ids.remove(user_id)
            self.save()
            return True
        return False
