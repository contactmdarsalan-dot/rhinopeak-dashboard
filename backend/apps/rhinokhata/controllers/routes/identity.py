from __future__ import annotations

import logging
from typing import Any

from django.http import HttpRequest

from apps.rhinokhata.controllers.shared import (
    bearer_or_cookie_token,
    validated_payload as _validated_payload,
)
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.validation import (
    MfaSetupRequest,
    MfaVerifyRequest,
    MfaDisableRequest,
    ApiKeyCreateRequest,
    EmailVerifySendRequest,
    EmailVerifyConfirmRequest,
    ChangePasswordRequest,
    SessionRevokeRequest,
    CaptchaVerifyRequest,
)
from apps.rhinokhata.services.identity_service import (
    send_verification_email,
    confirm_verification,
    setup_mfa,
    verify_totp_and_enable,
    verify_mfa_and_issue_tokens,
    disable_mfa,
    generate_preauth_token,
    decode_preauth_token,
    list_active_sessions,
    revoke_session,
    generate_api_key,
    list_api_keys,
    revoke_api_key,
    verify_captcha,
)
from apps.rhinokhata.services.mongo_service import (
    authenticate_access_token,
    change_password,
    current_user_payload,
)
from . import get, post, delete

logger = logging.getLogger(__name__)


# ── Email Verification ─────────────────────────────────────────────────────


@post(["auth", "verify-email", "send"])
def auth_verify_email_send(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(EmailVerifySendRequest, body)
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return send_verification_email(user)


@post(["auth", "verify-email", "confirm"])
def auth_verify_email_confirm(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(EmailVerifyConfirmRequest, body)
    return confirm_verification(payload["token"])


# ── MFA / TOTP ────────────────────────────────────────────────────────────


@post(["auth", "mfa", "setup"])
def auth_mfa_setup(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(MfaSetupRequest, body)
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return setup_mfa(user, payload["password"])


@post(["auth", "mfa", "verify"])
def auth_mfa_verify(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(MfaVerifyRequest, body)
    preauth_token = payload.get("preAuthToken")
    code = payload["code"]
    if preauth_token:
        preauth = decode_preauth_token(preauth_token)
        if preauth is None:
            raise AppError(401, "Pre-auth token expired or invalid. Please log in again.")
        from apps.rhinokhata.services.mongo_service import hydrate_user
        from apps.rhinokhata.data.mongo import collection as _collection
        user_doc = _collection("users").find_one({"id": preauth["sub"]})
        if user_doc is None:
            raise AppError(401, "User not found.")
        user = hydrate_user(user_doc) or user_doc
        return verify_mfa_and_issue_tokens(user, code)
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return verify_totp_and_enable(user, code)


@post(["auth", "mfa", "disable"])
def auth_mfa_disable(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(MfaDisableRequest, body)
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return disable_mfa(user, payload["password"])


# ── Password Change ───────────────────────────────────────────────────────


@post(["auth", "change-password"])
def auth_change_password(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(ChangePasswordRequest, body)
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return change_password(user, payload)


# ── Session Management ────────────────────────────────────────────────────


@get(["auth", "sessions"])
def auth_sessions_list(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    sessions = list_active_sessions(user["id"])
    return {"sessions": sessions}


@delete(["auth", "sessions", ":id"])
def auth_sessions_revoke(request: HttpRequest, body: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return revoke_session(user["id"], id)


# ── API Key Management ────────────────────────────────────────────────────


@get(["auth", "api-keys"])
def auth_api_keys_list(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    keys = list_api_keys(user["workspaceId"])
    return {"apiKeys": keys}


@post(["auth", "api-keys"])
def auth_api_keys_create(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(ApiKeyCreateRequest, body)
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return generate_api_key(user, payload["name"], payload.get("permissions"))


@delete(["auth", "api-keys", ":id"])
def auth_api_keys_revoke(request: HttpRequest, body: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return revoke_api_key(user["workspaceId"], id)
