from __future__ import annotations

import logging
from typing import Any

from django.conf import settings
from django.http import HttpRequest, HttpResponse

logger = logging.getLogger(__name__)

ACCESS_TOKEN_COOKIE = getattr(settings, "ACCESS_TOKEN_COOKIE_NAME", "rp_access_token")
REFRESH_TOKEN_COOKIE = getattr(settings, "REFRESH_TOKEN_COOKIE_NAME", "rp_refresh_token")
COOKIE_MAX_AGE_ACCESS = getattr(settings, "SESSION_TTL_MINUTES", 60) * 60
COOKIE_MAX_AGE_REFRESH = getattr(settings, "REFRESH_TTL_DAYS", 30) * 86400
COOKIE_SECURE = getattr(settings, "COOKIE_SECURE", not settings.DEBUG)
COOKIE_SAMESITE = getattr(settings, "COOKIE_SAMESITE", "Strict")


def _cookie_params(max_age: int) -> dict[str, Any]:
    return {
        "max_age": max_age,
        "secure": COOKIE_SECURE,
        "httponly": True,
        "samesite": COOKIE_SAMESITE,
        "path": "/",
    }


def set_auth_cookies(response: HttpResponse, session: dict[str, str] | None) -> None:
    if session is None:
        return
    access_token = session.get("accessToken")
    refresh_token = session.get("refreshToken")
    if access_token:
        response.set_cookie(ACCESS_TOKEN_COOKIE, access_token, **_cookie_params(COOKIE_MAX_AGE_ACCESS))
    if refresh_token:
        response.set_cookie(REFRESH_TOKEN_COOKIE, refresh_token, **_cookie_params(COOKIE_MAX_AGE_REFRESH))


def clear_auth_cookies(response: HttpResponse) -> None:
    for name in (ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE):
        response.delete_cookie(name, path="/", secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE)


def bearer_or_cookie_token(request: HttpRequest, required: bool = True) -> str | None:
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[len("Bearer "):]
    token = request.COOKIES.get(ACCESS_TOKEN_COOKIE)
    if token:
        return token
    if required:
        from apps.rhinokhata.domain.errors import AppError
        raise AppError(401, "Authorization header or login cookie is required.")
    return None
