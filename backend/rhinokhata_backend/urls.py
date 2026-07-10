from __future__ import annotations

from django.http import HttpRequest, HttpResponse
from django.urls import path, re_path

from apps.rhinokhata.controllers.api import api_entry


def api_gateway(request: HttpRequest, route: str = "") -> HttpResponse:
    """Route all API requests through the dispatch table."""
    return api_entry(request, route)


urlpatterns = [
    path("api", api_gateway),
    path("api/", api_gateway),
    re_path(r"^api/(?P<route>.*)$", api_gateway),
]
