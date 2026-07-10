from __future__ import annotations

import re
from typing import Any, Callable, NamedTuple

from django.http import HttpRequest, HttpResponse

from apps.rhinokhata.domain.errors import AppError

# Pattern: literal segments are strings, captured segments use ":name"
SEG_PATTERN = re.compile(r"^:(\w+)$")


class Route(NamedTuple):
    methods: frozenset[str]
    segments: tuple[str | None, ...]
    capture_names: tuple[str, ...]
    handler: Callable[..., dict[str, Any] | list[Any] | HttpResponse]


def route(methods: str | list[str], segments: list[str]) -> Callable:
    if isinstance(methods, str):
        methods = [methods]
    methods_set = frozenset(m.upper() for m in methods)

    segs: list[str | None] = []
    captures: list[str] = []
    for s in segments:
        m = SEG_PATTERN.match(s)
        if m:
            segs.append(None)
            captures.append(m.group(1))
        else:
            segs.append(s)

    segs_tuple = tuple(segs)
    captures_tuple = tuple(captures)

    def decorator(fn: Callable) -> Callable:
        fn._route = Route(methods_set, segs_tuple, captures_tuple, fn)
        return fn

    return decorator


def get(segments: list[str]) -> Callable:
    return route("GET", segments)


def post(segments: list[str]) -> Callable:
    return route("POST", segments)


def patch(segments: list[str]) -> Callable:
    return route("PATCH", segments)


def delete(segments: list[str]) -> Callable:
    return route("DELETE", segments)


def _match_segments(
    pattern: tuple[str | None, ...],
    capture_names: tuple[str, ...],
    segments: list[str],
) -> dict[str, str] | None:
    if len(pattern) != len(segments):
        return None
    params: dict[str, str] = {}
    ci = 0
    for p, s in zip(pattern, segments):
        if p is None:
            if ci < len(capture_names):
                params[capture_names[ci]] = s
                ci += 1
            else:
                params["id"] = s
        elif p != s:
            return None
    return params


def collect_routes(*modules: object) -> list[Route]:
    found: list[Route] = []
    for mod in modules:
        for name in dir(mod):
            obj = getattr(mod, name)
            if hasattr(obj, "_route"):
                found.append(obj._route)
    return found


DISPATCH_TABLE: dict[tuple[str, int, tuple[str | None, ...]], Route] = {}
_POPULATED = False


def populate_table(routes: list[Route]) -> None:
    global DISPATCH_TABLE, _POPULATED
    DISPATCH_TABLE = {}
    for r in routes:
        for method in r.methods:
            key = (method, len(r.segments), r.segments)
            if key in DISPATCH_TABLE:
                raise ValueError(
                    f"Duplicate route: {method} "
                    f"/{'/'.join(str(s) if s else '*' for s in r.segments)}"
                )
            DISPATCH_TABLE[key] = r
    _POPULATED = True


def dispatch_segments(
    request: HttpRequest,
    body: dict[str, Any],
    user: dict[str, Any] | None,
    platform_admin: dict[str, Any] | None,
    segments: list[str],
) -> dict[str, Any] | HttpResponse:
    if not _POPULATED:
        raise RuntimeError("Route table not populated. Call populate_table() first.")

    method = request.method.upper()
    seg_len = len(segments)

    # Check static routes first
    for (rt_method, rt_len, rt_seg), rt in DISPATCH_TABLE.items():
        if rt_method != method or rt_len != seg_len:
            continue
        params = _match_segments(rt_seg, rt.capture_names, segments)
        if params is not None:
            extra: dict[str, Any] = {}
            if user is not None:
                extra["user"] = user
            if platform_admin is not None:
                extra["platform_admin"] = platform_admin
            return rt.handler(request=request, body=body, **params, **extra)

    # Check plugin routes from the plugin registry
    try:
        from apps.rhinokhata.plugin_manager.registry import registry
        plugin_routes = registry.find_routes(method, "/" + "/".join(segments))
        if plugin_routes:
            route = plugin_routes[0]
            handler = route.get("handler")
            permission = route.get("permission")
            if handler:
                if permission and user:
                    if permission not in user.get("permissions", []):
                        raise AppError(403, "Permission denied")
                return handler(request=request, body=body, **{"user": user} if user else {})
    except ImportError:
        pass
    except AppError:
        raise

    if len(segments) > 1 and segments[0] == "mobile":
        return dispatch_segments(request, body, user, platform_admin, segments[1:])

    raise AppError(404, "Route not found.")
