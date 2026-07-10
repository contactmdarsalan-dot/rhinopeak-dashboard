from __future__ import annotations

from typing import Any

from django.conf import settings
from django.http import HttpRequest


class SecurityHeadersMiddleware:
    def __init__(self, get_response: Any) -> None:
        self.get_response = get_response
        self.csp = getattr(settings, "CSP_DEFAULT_SRC", "default-src 'self'")

    def __call__(self, request: HttpRequest) -> Any:
        response = self.get_response(request)

        response["X-Content-Type-Options"] = "nosniff"
        response["X-Frame-Options"] = "DENY"
        response["X-XSS-Protection"] = "1; mode=block"
        response["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"

        if not settings.DEBUG:
            response["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        response["Content-Security-Policy"] = self.csp

        return response
