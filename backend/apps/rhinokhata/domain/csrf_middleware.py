from __future__ import annotations

import logging
import secrets
from typing import Any

from django.conf import settings
from django.http import HttpRequest, JsonResponse

logger = logging.getLogger("apps.rhinokhata.csrf")

SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})
CSRF_COOKIE_NAME = "rp_csrf_token"


class CSRFMiddleware:
    def __init__(self, get_response: Any) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> Any:
        if request.method.upper() in SAFE_METHODS:
            response = self.get_response(request)
            if not request.COOKIES.get(CSRF_COOKIE_NAME):
                token = secrets.token_hex(32)
                response.set_cookie(
                    key=CSRF_COOKIE_NAME,
                    value=token,
                    max_age=86400,
                    httponly=False,
                    secure=not settings.DEBUG,
                    samesite="Lax",
                    path="/",
                )
            return response

        if not self._is_valid(request):
            ip = request.META.get("REMOTE_ADDR", "")
            path = request.get_full_path()
            logger.warning(f"CSRF validation failed: {request.method} {path} from {ip}")
            response = JsonResponse(
                {"error": "CSRF validation failed. Provide X-CSRF-Token header matching the CSRF cookie."},
                status=403,
            )
            self._add_cors_headers(response, request)
            return response
        return self.get_response(request)

    def _add_cors_headers(self, response: JsonResponse, request: HttpRequest) -> None:
        origin = request.headers.get("Origin")
        cors_origins: set[str] = getattr(settings, "CORS_ORIGINS", set())
        if origin in cors_origins:
            response["Access-Control-Allow-Origin"] = origin
            response["Vary"] = "Origin"
            response["Access-Control-Allow-Credentials"] = "true"
        elif getattr(settings, "DEBUG", False) and not getattr(settings, "PRODUCTION", True):
            if origin and ("localhost" in origin or "127.0.0.1" in origin):
                response["Access-Control-Allow-Origin"] = origin
                response["Vary"] = "Origin"

    def _is_valid(self, request: HttpRequest) -> bool:
        csrf_token = request.headers.get("X-CSRF-Token", "")
        cookie_token = request.COOKIES.get(CSRF_COOKIE_NAME, "")
        if csrf_token and cookie_token and csrf_token == cookie_token:
            return True

        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer ") and len(auth) > len("Bearer "):
            return True

        return False
