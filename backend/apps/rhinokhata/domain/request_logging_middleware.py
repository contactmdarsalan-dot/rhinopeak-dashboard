from __future__ import annotations

import logging
import time
from typing import Any

from django.http import HttpRequest

logger = logging.getLogger("apps.rhinokhata.request")


class RequestLoggingMiddleware:
    def __init__(self, get_response: Any) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> Any:
        start = time.perf_counter()
        method = request.method
        path = request.get_full_path()
        ip = request.META.get("REMOTE_ADDR", "")
        ua = request.META.get("HTTP_USER_AGENT", "")[:120]

        response = self.get_response(request)

        duration = time.perf_counter() - start
        status = response.status_code if hasattr(response, "status_code") else 0
        size = len(response.content) if hasattr(response, "content") else 0

        if status >= 500:
            logger.error(f"{method} {path} -> {status} ({duration*1000:.0f}ms) {size}b | {ip}")
        elif status >= 400:
            logger.warning(f"{method} {path} -> {status} ({duration*1000:.0f}ms) {size}b | {ip}")
        else:
            logger.info(f"{method} {path} -> {status} ({duration*1000:.0f}ms) {size}b | {ip}")

        return response
