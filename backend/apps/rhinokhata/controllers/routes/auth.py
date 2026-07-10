from __future__ import annotations

import secrets
import logging
from typing import Any

from django.conf import settings
from django.http import HttpRequest, HttpResponse, HttpResponseRedirect
from django.utils.http import urlencode

from apps.rhinokhata.controllers.shared import validated_payload as _validated_payload, check_rate_limit as _check_rate_limit
from apps.rhinokhata.domain.validation import (
    GoogleLoginRequest,
    LoginRequest,
    LoginWithCaptchaRequest,
    LogoutRequest,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    RefreshRequest,
    RegisterRequest,
    RegisterWithCaptchaRequest,
    SetupProfileRequest,
)
from apps.rhinokhata.services.mongo_service import (
    accept_invite,
    build_google_oauth_redirect_url,
    exchange_google_auth_code,
    get_invite,
    login_or_register_with_google,
    login_user,
    logout,
    refresh_session,
    register_user,
    request_password_reset,
    reset_password,
    setup_business_profile,
)
from apps.rhinokhata.services.identity_service import verify_captcha
from urllib.parse import unquote
from . import get, post

logger = logging.getLogger(__name__)


@post(["auth", "register"])
def auth_register(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    payload = _validated_payload(RegisterWithCaptchaRequest, body)
    if not verify_captcha(payload.get("captchaToken")):
        raise AppError(400, "CAPTCHA verification failed. Please try again.")
    return register_user(payload)


@post(["auth", "login"])
def auth_login(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    client_ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "unknown"))
    _check_rate_limit(
        f"login:{client_ip}",
        max_attempts=settings.RATE_LIMIT_AUTH_MAX_ATTEMPTS,
        window_seconds=settings.RATE_LIMIT_AUTH_WINDOW_SECONDS,
    )
    payload = _validated_payload(LoginWithCaptchaRequest, body)
    if not verify_captcha(payload.get("captchaToken")):
        raise AppError(400, "CAPTCHA verification failed. Please try again.")
    from apps.rhinokhata.services.identity_service import generate_preauth_token
    from apps.rhinokhata.domain.validation import LoginRequest as _LoginRequest
    result = login_user({k: v for k, v in payload.items() if k in ("email", "password")})
    user = result.get("_user")
    if user and user.get("totpEnabled"):
        preauth_token = generate_preauth_token(user["id"])
        return {"mfaRequired": True, "preAuthToken": preauth_token}
    return result


@post(["auth", "google"])
def auth_google(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return login_or_register_with_google(_validated_payload(GoogleLoginRequest, body))


@post(["auth", "setup-profile"])
def auth_setup_profile(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.controllers.shared import bearer_or_cookie_token
    from apps.rhinokhata.services.mongo_service import authenticate_access_token
    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    return setup_business_profile(user, _validated_payload(SetupProfileRequest, body))


@post(["auth", "refresh"])
def auth_refresh(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return refresh_session(_validated_payload(RefreshRequest, body))


@post(["auth", "logout"])
def auth_logout(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.controllers.shared import bearer_or_cookie_token
    return logout(bearer_or_cookie_token(request, required=False), _validated_payload(LogoutRequest, body))


@post(["auth", "password", "request"])
def auth_password_request(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    client_ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "unknown"))
    _check_rate_limit(
        f"pwreset:{client_ip}",
        max_attempts=settings.RATE_LIMIT_PASSWORD_RESET_MAX,
        window_seconds=settings.RATE_LIMIT_PASSWORD_RESET_WINDOW,
    )
    return request_password_reset(_validated_payload(PasswordResetRequest, body))


@post(["auth", "password", "reset"])
def auth_password_reset(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return reset_password(_validated_payload(PasswordResetConfirmRequest, body))


@get(["invites", ":token"])
def invites_get(request: HttpRequest, body: dict[str, Any], token: str, **kw: Any) -> dict[str, Any]:
    return get_invite(unquote(token))


@post(["invites", "accept"])
def invites_accept(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return accept_invite(body)


# ---------------------------------------------------------------------------
# Google OAuth redirect-based fallback (works without GSI script)
# ---------------------------------------------------------------------------
# IMPORTANT: The redirect_uri used here must EXACTLY match one of the Authorized
# Redirect URIs in your Google Cloud Console > APIs & Services > Credentials
# > OAuth 2.0 Client IDs. The default is computed from FRONTEND_URL.
# To override, set the GOOGLE_OAUTH_REDIRECT_URI env var.


def _get_google_redirect_uri() -> str:
    """
    Return the configured OAuth redirect URI.
    Falls back to FRONTEND_URL + /api/auth/google/callback.
    In production, set GOOGLE_OAUTH_REDIRECT_URI for an explicit value.
    """
    explicit = getattr(settings, "GOOGLE_OAUTH_REDIRECT_URI", "")
    if explicit:
        return explicit
    frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")
    # Strip trailing slash if present
    frontend_url = frontend_url.rstrip("/")
    computed = f"{frontend_url}/api/auth/google/callback"
    logger.warning(
        "GOOGLE_OAUTH_REDIRECT_URI env var not set. Using fallback computed from FRONTEND_URL: %s. "
        "This computed URL MUST match an Authorized Redirect URI in Google Cloud Console, "
        "otherwise Google will return Error 400: redirect_uri_mismatch",
        computed,
    )
    return computed


def _get_frontend_url() -> str:
    return getattr(settings, "FRONTEND_URL", "http://localhost:3000").rstrip("/")


@get(["auth", "google", "redirect"])
def auth_google_redirect(request: HttpRequest, body: dict[str, Any], **kw: Any) -> HttpResponse:
    """Redirect to Google's OAuth consent screen. Used as fallback when GSI popup is blocked."""
    state = secrets.token_urlsafe(32)
    redirect_uri = _get_google_redirect_uri()

    logger.info("Initiating Google OAuth redirect. redirect_uri=%s", redirect_uri)
    google_url = build_google_oauth_redirect_url(state, redirect_uri)

    response = HttpResponseRedirect(google_url)
    response.set_cookie(
        "google_oauth_state",
        state,
        max_age=300,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        path="/",
    )
    return response


@get(["auth", "google", "callback"])
def auth_google_callback(request: HttpRequest, body: dict[str, Any], **kw: Any) -> HttpResponse:
    """Handle Google OAuth callback, exchange code for tokens, and redirect to frontend."""
    code = request.GET.get("code", "")
    state = request.GET.get("state", "")
    error = request.GET.get("error", "")
    frontend_url = _get_frontend_url()

    if error:
        logger.warning("Google OAuth returned error: %s", error)
        return HttpResponseRedirect(f"{frontend_url}/login?google_error={error}")

    if not code:
        return HttpResponseRedirect(f"{frontend_url}/login?google_error=missing_code")

    stored_state = request.COOKIES.get("google_oauth_state", "")
    if not state or state != stored_state:
        return HttpResponseRedirect(f"{frontend_url}/login?google_error=invalid_state")

    redirect_uri = _get_google_redirect_uri()
    logger.info("Google OAuth callback: exchanging code. redirect_uri=%s", redirect_uri)

    try:
        token_info = exchange_google_auth_code(code, redirect_uri)

        from apps.rhinokhata.controllers.cookie_auth import set_auth_cookies
        from apps.rhinokhata.services.mongo_service import (
            create_session,
            create_workspace_with_owner,
            hydrate_user,
            create_audit,
        )
        from apps.rhinokhata.data.mongo import collection
        from apps.rhinokhata.services.common import normalize_email
        from apps.rhinokhata.domain.security import hash_password

        import secrets as _secrets

        email = token_info.get("email")
        name = token_info.get("name", "Google User")
        email_verified = token_info.get("email_verified")

        if email_verified not in (True, "true") or not email:
            return HttpResponseRedirect(f"{frontend_url}/login?google_error=unverified_email")

        email_normalized = normalize_email(email)
        user_doc = collection("users").find_one({"emailNormalized": email_normalized})

        if user_doc is not None:
            user = hydrate_user(user_doc) or user_doc
            if user.get("status") != "Active":
                return HttpResponseRedirect(f"{frontend_url}/login?google_error=inactive_account")
            from apps.rhinokhata.services.normalization_service import iso_now as _iso_now
            login_at = _iso_now()
            collection("users").update_one({"id": user["id"]}, {"$set": {"lastActive": login_at, "lastLoginAt": login_at, "updatedAt": login_at}})
            create_audit(user["workspaceId"], user["name"], "Logged in", "Auth", f"{user['email']} signed in via Google.")
            user = hydrate_user(collection("users").find_one({"id": user["id"]})) or user
        else:
            business_name = f"{name}'s Workspace"
            salt = _secrets.token_hex(16)
            digest = hash_password(_secrets.token_urlsafe(32))[1]
            from pymongo.errors import DuplicateKeyError
            try:
                user = create_workspace_with_owner(name, email, salt, digest, business_name)
            except DuplicateKeyError:
                return HttpResponseRedirect(f"{frontend_url}/login?google_error=account_exists_conflict")
            create_audit(user["workspaceId"], user["name"], "Registered", "Auth", f"{user['email']} registered via Google.")

        session = create_session(user)
        response = HttpResponseRedirect(f"{frontend_url}/auth/complete")
        set_auth_cookies(response, session)

        response.delete_cookie("google_oauth_state", path="/")
        return response

    except Exception as exc:
        logger.exception("Google OAuth callback failed")
        return HttpResponseRedirect(f"{frontend_url}/login?google_error=auth_failed")


@get(["auth", "session"])
def auth_session(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    """Return current user + bootstrap data based on HttpOnly cookie. Used after redirect-based OAuth."""
    from apps.rhinokhata.controllers.shared import bearer_or_cookie_token
    from apps.rhinokhata.services.mongo_service import authenticate_access_token, bootstrap_payload, create_session

    token = bearer_or_cookie_token(request, required=True)
    user = authenticate_access_token(token)
    session = create_session(user)
    return {
        "user": {
            "id": user["id"],
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "role": user.get("role", "Owner"),
        },
        "session": session,
        "bootstrap": bootstrap_payload(user),
    }
