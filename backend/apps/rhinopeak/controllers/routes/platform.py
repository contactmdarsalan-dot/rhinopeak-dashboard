from __future__ import annotations

from typing import Any

from django.http import HttpRequest

from apps.rhinopeak.controllers.shared import bearer_token
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.services.mongo_service import (
    authenticate_platform_token,
    create_platform_admin,
    create_platform_feature_flag,
    create_platform_organization,
    create_platform_support_ticket,
    delete_platform_admin,
    delete_platform_feature_flag,
    delete_platform_organization,
    delete_platform_support_ticket,
    login_platform_admin,
    logout_platform_admin,
    patch_platform_admin,
    patch_platform_feature_flag,
    patch_platform_organization,
    patch_platform_support_ticket,
    platform_bootstrap,
    platform_state,
    revoke_platform_session,
    setup_platform_owner,
)
from . import delete, get, patch, post


@get(["platform", "auth", "state"])
def platform_auth_state(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return platform_state()


@post(["platform", "auth", "setup-owner"])
def platform_auth_setup_owner(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return setup_platform_owner(body)


@post(["platform", "auth", "login"])
def platform_auth_login(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return login_platform_admin(body)


@post(["platform", "auth", "logout"])
def platform_auth_logout(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return logout_platform_admin(bearer_token(request, required=False))


@get(["platform", "bootstrap"])
def platform_bootstrap_get(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"bootstrap": platform_bootstrap(platform_admin)}


@post(["platform", "admins"])
def platform_admins_create(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_platform_admin(platform_admin, body)


@patch(["platform", "admins", ":admin_id"])
def platform_admins_patch(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], admin_id: str, **kw: Any) -> dict[str, Any]:
    return patch_platform_admin(platform_admin, admin_id, body)


@delete(["platform", "admins", ":admin_id"])
def platform_admins_delete(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], admin_id: str, **kw: Any) -> dict[str, Any]:
    return delete_platform_admin(platform_admin, admin_id)


@post(["platform", "organizations"])
def platform_orgs_create(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_platform_organization(platform_admin, body)


@patch(["platform", "organizations", ":org_id"])
def platform_orgs_patch(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], org_id: str, **kw: Any) -> dict[str, Any]:
    return patch_platform_organization(platform_admin, org_id, body)


@delete(["platform", "organizations", ":org_id"])
def platform_orgs_delete(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], org_id: str, **kw: Any) -> dict[str, Any]:
    return delete_platform_organization(platform_admin, org_id)


@post(["platform", "feature-flags"])
def platform_flags_create(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_platform_feature_flag(platform_admin, body)


@patch(["platform", "feature-flags", ":flag_id"])
def platform_flags_patch(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], flag_id: str, **kw: Any) -> dict[str, Any]:
    return patch_platform_feature_flag(platform_admin, flag_id, body)


@delete(["platform", "feature-flags", ":flag_id"])
def platform_flags_delete(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], flag_id: str, **kw: Any) -> dict[str, Any]:
    return delete_platform_feature_flag(platform_admin, flag_id)


@post(["platform", "support-tickets"])
def platform_tickets_create(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_platform_support_ticket(platform_admin, body)


@patch(["platform", "support-tickets", ":ticket_id"])
def platform_tickets_patch(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], ticket_id: str, **kw: Any) -> dict[str, Any]:
    return patch_platform_support_ticket(platform_admin, ticket_id, body)


@delete(["platform", "support-tickets", ":ticket_id"])
def platform_tickets_delete(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], ticket_id: str, **kw: Any) -> dict[str, Any]:
    return delete_platform_support_ticket(platform_admin, ticket_id)


@patch(["platform", "sessions", ":session_id"])
def platform_sessions_revoke(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], session_id: str, **kw: Any) -> dict[str, Any]:
    return revoke_platform_session(platform_admin, session_id)
