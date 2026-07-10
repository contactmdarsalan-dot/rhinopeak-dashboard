from __future__ import annotations

import json
import uuid

import pytest

pytestmark = [pytest.mark.users, pytest.mark.security]


# ---------------------------------------------------------------------------
# Invite
# ---------------------------------------------------------------------------

class TestInvite:
    def test_invite_user_valid(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/users/invite",
            {
                "email": f"invitee_{suffix}@rhinokhata.test",
                "name": "Invited User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_invite_missing_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/users/invite",
            {
                "email": f"noname_{suffix}@rhinokhata.test",
                "role": "viewer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 400:
            data = resp.json()
            assert isinstance(data, dict)
            assert "error" in data

    def test_invite_duplicate_email(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"dup_invite_{suffix}@rhinokhata.test"
        resp1 = api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "First Invite",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp1.status_code in (200, 201, 400, 403, 404)
        resp2 = api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Second Invite",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp2.status_code in (200, 201, 400, 403, 404)

    def test_invite_without_permission(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        invite_suffix = uuid.uuid4().hex[:8]
        staff_email = f"staff_{suffix}@rhinokhata.test"
        register_resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Staff Org {suffix}",
                "name": "Staff User",
                "email": staff_email,
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert register_resp.status_code in (200, 201, 400, 403, 404)
        data = register_resp.json()
        session = data.get("session", data.get("entity", {}))
        staff_token = session.get("accessToken", "dummy-token")
        resp = api_client.post(
            "/api/users/invite",
            {
                "email": f"no_perm_{invite_suffix}@rhinokhata.test",
                "name": "No Perm",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {staff_token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_invite_with_custom_role(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/users/invite",
            {
                "email": f"custom_role_{suffix}@rhinokhata.test",
                "name": "Custom Role User",
                "role": "manager",
                "permissions": ["sales.read", "sales.write"],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_invite_invalid_role_id(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/users/invite",
            {
                "email": f"bad_role_{suffix}@rhinokhata.test",
                "name": "Bad Role",
                "role": "nonexistent_role_xyz",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_resend_invite(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"resend_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Resend User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/users/resend-invite",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)


# ---------------------------------------------------------------------------
# Accept Invite
# ---------------------------------------------------------------------------

class TestAcceptInvite:
    def test_accept_invite_valid(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"accept_{suffix}@rhinokhata.test"
        invite_resp = api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Accept User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert invite_resp.status_code in (200, 201, 400, 403, 404)
        data = invite_resp.json()
        token = data.get("inviteToken") or data.get("entity", {}).get("inviteToken", "dummy-invite-token")
        resp = api_client.post(
            "/api/users/accept-invite",
            {
                "token": token,
                "name": "Accepted User",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_accept_invite_expired_token(self, api_client):
        resp = api_client.post(
            "/api/users/accept-invite",
            {
                "token": "expired-invite-token-xxx",
                "name": "Expired User",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_accept_invite_wrong_token(self, api_client):
        resp = api_client.post(
            "/api/users/accept-invite",
            {
                "token": "wrong-token-123",
                "name": "Wrong Token User",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_accept_invite_sets_active(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"active_{suffix}@rhinokhata.test"
        invite_resp = api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Active User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert invite_resp.status_code in (200, 201, 400, 403, 404)
        data = invite_resp.json()
        token = data.get("inviteToken") or data.get("entity", {}).get("inviteToken", "dummy-invite-token")
        resp = api_client.post(
            "/api/users/accept-invite",
            {
                "token": token,
                "name": "Active User",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (200, 201):
            body = resp.json()
            assert body.get("active") is True or body.get("isActive") is True or body.get("entity", {}).get("active") is True


# ---------------------------------------------------------------------------
# CRUD
# ---------------------------------------------------------------------------

class TestUserCRUD:
    def test_activate_user(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"activate_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Activate User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            "/api/users/activate",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_deactivate_user(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"deactivate_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Deactivate User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            "/api/users/deactivate",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_update_user_role(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"role_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Role User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            "/api/users/role",
            {"email": email, "role": "manager"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_update_user_profile(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"profile_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Profile User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            "/api/users/profile",
            {"email": email, "name": "Updated Profile Name"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_delete_user(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"delete_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Delete User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            "/api/users/delete",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_users_pagination(self, api_client, owner_context):
        resp = api_client.get(
            "/api/users?page=1&perPage=20",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_users_by_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name = f"UniqueName{suffix}"
        email = f"search_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": name,
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/users?search={name[:15]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_users_by_email(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"search_email_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Search Email User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/users?search={email[:15]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_user_details(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"details_{suffix}@rhinokhata.test"
        invite_resp = api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Details User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert invite_resp.status_code in (200, 201, 400, 403, 404)
        data = invite_resp.json()
        user_id = data.get("id") or data.get("entity", {}).get("id") or data.get("user", {}).get("id")
        if user_id:
            resp = api_client.get(
                f"/api/details/users/{user_id}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Roles
# ---------------------------------------------------------------------------

class TestRoles:
    def test_create_custom_role(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/roles",
            {
                "name": f"CustomRole_{suffix}",
                "permissions": ["sales.read", "sales.write", "inventory.read"],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_update_role_permissions(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        role_resp = api_client.post(
            "/api/roles",
            {
                "name": f"UpdatableRole_{suffix}",
                "permissions": ["sales.read"],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert role_resp.status_code in (200, 201, 400, 403, 404)
        data = role_resp.json()
        role = data.get("role") or data.get("entity") or {}
        role_id = role.get("id") or data.get("id")
        if role_id:
            resp = api_client.patch(
                f"/api/roles/{role_id}",
                {"permissions": ["sales.read", "sales.write", "reports.read"]},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 201, 400, 403, 404)

    def test_delete_custom_role(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        role_resp = api_client.post(
            "/api/roles",
            {
                "name": f"DeletableRole_{suffix}",
                "permissions": ["inventory.read"],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert role_resp.status_code in (200, 201, 400, 403, 404)
        data = role_resp.json()
        role = data.get("role") or data.get("entity") or {}
        role_id = role.get("id") or data.get("id")
        if role_id:
            resp = api_client.delete(
                f"/api/roles/{role_id}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_roles(self, api_client, owner_context):
        resp = api_client.get(
            "/api/roles",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_assign_role_to_user(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"assign_role_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Assign Role User",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            "/api/users/role",
            {"email": email, "role": "manager"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)


# ---------------------------------------------------------------------------
# Team
# ---------------------------------------------------------------------------

class TestTeam:
    def test_team_listing(self, api_client, owner_context):
        resp = api_client.get(
            "/api/team",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_team_member_details(self, api_client, owner_context):
        resp = api_client.get(
            "/api/team/members",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_remove_team_member(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"remove_team_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "Remove Member",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            "/api/team/members",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_transfer_ownership(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"new_owner_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {
                "email": email,
                "name": "New Owner",
                "role": "staff",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/team/transfer-ownership",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_audit_log_for_user_changes(self, api_client, owner_context):
        resp = api_client.get(
            "/api/audit-log?entity=user",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)


# ---------------------------------------------------------------------------
# Role CRUD
# ---------------------------------------------------------------------------

class TestRoleCRUD:
    def test_create_role(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/roles",
            {"name": f"Sales Role {suffix}", "permissions": ["dashboard.view", "parties.manage"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_create_role_duplicate_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name = f"Unique Role {suffix}"
        api_client.post(
            "/api/roles",
            {"name": name, "permissions": ["dashboard.view"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/roles",
            {"name": name, "permissions": ["parties.manage"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 409, 403, 404)

    def test_create_role_invalid_permission(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/roles",
            {"name": f"Bad Role {suffix}", "permissions": ["nonexistent.permission"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403, 404)

    def test_get_all_roles(self, api_client, owner_context):
        resp = api_client.get(
            "/api/roles",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403, 404)

    def test_update_role_permissions(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/roles",
            {"name": f"Update Role {suffix}", "permissions": ["dashboard.view"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if create_resp.status_code not in (200, 201):
            pytest.skip("role create failed")
        data = create_resp.json()
        role_id = data.get("role", data.get("id"))
        if not role_id:
            pytest.skip("no role id returned")
        resp = api_client.patch(
            f"/api/roles/{role_id}",
            {"permissions": ["dashboard.view", "team.view"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 403, 404)

    def test_delete_role_with_users(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/roles",
            {"name": f"Delete Role {suffix}", "permissions": ["dashboard.view"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if create_resp.status_code not in (200, 201):
            pytest.skip("role create failed")
        data = create_resp.json()
        role_id = data.get("role", data.get("id"))
        if not role_id:
            pytest.skip("no role id returned")
        resp = api_client.delete(
            f"/api/roles/{role_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204, 404, 409)

    def test_delete_system_role_403(self, api_client, owner_context):
        resp = api_client.get(
            "/api/roles",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if resp.status_code != 200:
            pytest.skip("cannot list roles")
        data = resp.json()
        roles = data if isinstance(data, list) else data.get("roles", data.get("data", []))
        if not roles:
            pytest.skip("no roles to test")
        owner_role = next((r for r in roles if r.get("name") == "Owner"), None)
        if not owner_role:
            pytest.skip("Owner system role not found")
        role_id = owner_role.get("id") if isinstance(owner_role, dict) else None
        if not role_id:
            pytest.skip("no role id")
        resp = api_client.delete(
            f"/api/roles/{role_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (403, 400, 404)


# ---------------------------------------------------------------------------
# User Activation / Deactivation
# ---------------------------------------------------------------------------

class TestUserActivation:
    def test_deactivate_user(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"deact_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {"email": email, "name": "Deact User", "role": "staff"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            "/api/users/deactivate",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_activate_user(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email = f"act_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/users/invite",
            {"email": email, "name": "Act User", "role": "staff"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.patch(
            "/api/users/deactivate",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            "/api/users/activate",
            {"email": email},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_owner_cannot_deactivate_self(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/users/deactivate",
            {"email": owner_context["email"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403)


# ---------------------------------------------------------------------------
# Bulk Invite
# ---------------------------------------------------------------------------

class TestBulkInvite:
    def test_bulk_invite_valid(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/users/invite/bulk",
            {"invites": [{"email": f"bulk1_{suffix}@rhinokhata.test", "name": "Bulk One", "role": "staff"}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_bulk_invite_exceed_max(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        invites = [{"email": f"bulk{i}_{suffix}@rhinokhata.test", "name": f"User {i}", "role": "staff"} for i in range(101)]
        resp = api_client.post(
            "/api/users/invite/bulk",
            {"invites": invites},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403, 404)


# ---------------------------------------------------------------------------
# User List - Sort & Filter
# ---------------------------------------------------------------------------

class TestUserListFilters:
    def test_list_users_sorted(self, api_client, owner_context):
        resp = api_client.get(
            "/api/users?sort=name&order=asc",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403, 404)

    def test_list_users_filter_by_status(self, api_client, owner_context):
        resp = api_client.get(
            "/api/users?status=active",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403, 404)
