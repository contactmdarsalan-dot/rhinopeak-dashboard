from __future__ import annotations

from typing import Any

from django.conf import settings
from django.http import HttpRequest

from apps.rhinopeak.controllers.shared import validated_payload as _validated_payload, check_rate_limit as _check_rate_limit
from apps.rhinopeak.domain.validation import (
    GoogleLoginRequest,
    LoginRequest,
    LogoutRequest,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    RefreshRequest,
    RegisterRequest,
    SetupProfileRequest,
)
from apps.rhinopeak.services.mongo_service import (
    accept_invite,
    get_invite,
    login_user,
    login_or_register_with_google,
    logout,
    refresh_session,
    register_user,
    request_password_reset,
    reset_password,
    setup_business_profile,
)
from urllib.parse import unquote
from . import get, post


@post(["auth", "register"])
def auth_register(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return register_user(_validated_payload(RegisterRequest, body))


@post(["auth", "login"])
def auth_login(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    client_ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "unknown"))
    _check_rate_limit(
        f"login:{client_ip}",
        max_attempts=settings.RATE_LIMIT_AUTH_MAX_ATTEMPTS,
        window_seconds=settings.RATE_LIMIT_AUTH_WINDOW_SECONDS,
    )
    return login_user(_validated_payload(LoginRequest, body))


@post(["auth", "google"])
def auth_google(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return login_or_register_with_google(_validated_payload(GoogleLoginRequest, body))


@post(["auth", "setup-profile"])
def auth_setup_profile(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.controllers.shared import bearer_token
    from apps.rhinopeak.services.mongo_service import authenticate_access_token
    token = bearer_token(request, required=True)
    user = authenticate_access_token(token)
    return setup_business_profile(user, _validated_payload(SetupProfileRequest, body).model_dump())


@post(["auth", "refresh"])
def auth_refresh(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return refresh_session(_validated_payload(RefreshRequest, body))


@post(["auth", "logout"])
def auth_logout(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.controllers.shared import bearer_or_cookie_token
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
