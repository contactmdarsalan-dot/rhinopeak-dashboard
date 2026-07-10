from __future__ import annotations

import logging
import time
from collections import defaultdict
from typing import Any

from django.conf import settings
from django.http import HttpRequest, JsonResponse

logger = logging.getLogger("apps.rhinokhata.ratelimit")


class RateLimitMiddleware:
    def __init__(self, get_response: Any) -> None:
        self.get_response = get_response
        self._store: dict[str, list[float]] = defaultdict(list)
        self._max_attempts = getattr(settings, "RATE_LIMIT_GENERAL_MAX", 120)
        self._window_seconds = getattr(settings, "RATE_LIMIT_GENERAL_WINDOW", 60)
        self._cleanup_interval = 300.0
        self._last_cleanup = time.monotonic()
        self._redis = None

    def _get_redis(self):
        if self._redis is not None:
            return self._redis
        if not getattr(settings, "REDIS_ENABLED", False):
            self._redis = False
            return None
        try:
            import redis
            self._redis = redis.from_url(settings.REDIS_URL)
            return self._redis
        except Exception:
            logger.warning("Redis unavailable for rate limiting, falling back to in-memory")
            self._redis = False
            return None

    def __call__(self, request: HttpRequest) -> Any:
        ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "unknown"))
        path = request.get_full_path()
        key = f"{ip}:{request.method}:{path}"
        now = time.time()

        redis_client = self._get_redis()
        if redis_client:
            try:
                pipeline = redis_client.pipeline()
                pipeline.zremrangebyscore(key, 0, now - self._window_seconds)
                pipeline.zcard(key)
                pipeline.zadd(key, {str(now): now})
                pipeline.expire(key, self._window_seconds + 60)
                _, count, _, _ = pipeline.execute()
                if count and int(count) >= self._max_attempts:
                    logger.warning(f"Rate limit exceeded: {key}")
                    return JsonResponse(
                        {"error": "Too many requests. Please try again later."},
                        status=429,
                    )
                return self.get_response(request)
            except Exception:
                logger.exception("Redis rate limit check failed, falling back to in-memory")

        self._periodic_cleanup(now)
        window_start = now - self._window_seconds
        timestamps = self._store.get(key, [])
        timestamps = [t for t in timestamps if t > window_start]
        self._store[key] = timestamps
        if len(timestamps) >= self._max_attempts:
            logger.warning(f"Rate limit exceeded: {key}")
            return JsonResponse(
                {"error": "Too many requests. Please try again later."},
                status=429,
            )
        self._store[key].append(now)
        return self.get_response(request)

    def _periodic_cleanup(self, now: float) -> None:
        if now - self._last_cleanup < self._cleanup_interval:
            return
        self._last_cleanup = now
        cutoff = now - self._window_seconds
        stale_keys = [
            k for k, v in self._store.items()
            if all(t < cutoff for t in v)
        ]
        for k in stale_keys:
            del self._store[k]
