from __future__ import annotations

import logging
from typing import Any

from django.conf import settings
from django.http import HttpRequest, JsonResponse

logger = logging.getLogger("apps.rhinopeak.csrf")

SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})
ACCESS_TOKEN_COOKIE = getattr(settings, "ACCESS_TOKEN_COOKIE_NAME", "rp_access_token")


class CSRFMiddleware:
    def __init__(self, get_response: Any) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> Any:
        if request.method.upper() not in SAFE_METHODS:
            if not self._is_valid(request):
                ip = request.META.get("REMOTE_ADDR", "")
                path = request.get_full_path()
                logger.warning(f"CSRF validation failed: {request.method} {path} from {ip}")
                return JsonResponse(
                    {"error": "CSRF validation failed. Provide X-CSRF-Token, Authorization header, or X-Requested-With header."},
                    status=403,
                )
        return self.get_response(request)

    def _is_valid(self, request: HttpRequest) -> bool:
        csrf_token = request.headers.get("X-CSRF-Token", "")
        cookie_token = request.COOKIES.get(ACCESS_TOKEN_COOKIE, "")
        if csrf_token and cookie_token and csrf_token == cookie_token:
            return True

        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer ") and len(auth) > len("Bearer "):
            return True

        requested_with = request.headers.get("X-Requested-With", "")
        if requested_with == "XMLHttpRequest":
            return True

        return False
