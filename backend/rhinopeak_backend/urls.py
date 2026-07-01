from __future__ import annotations

from django.http import HttpRequest, HttpResponse
from django.urls import include, path, re_path

from apps.rhinopeak.controllers.api import api_entry
from apps.rhinopeak.routers import router

SINGLE_SEGMENT = [
    "parties", "sales", "customers", "purchases",
    "expenses", "inventory", "users", "journal-entries",
]

def api_gateway(request: HttpRequest, route: str = "") -> HttpResponse:
    """Route all requests through api_entry. GET for ViewSet resources is handled
    by the dispatch table via @get([...]) handlers when needed."""
    return api_entry(request, route)


urlpatterns = [
    # Single-segment resource routes — intercept before DRF router so
    # POST/PATCH/DELETE get proper permission + billing checks
    *[
        re_path(
            rf"^api/(?P<route>{resource})$",
            api_gateway,
            name=f"api-{resource}",
        )
        for resource in SINGLE_SEGMENT
    ],
    # Detail routes  e.g. PATCH /api/sales/{id}, DELETE /api/inventory/{id}
    # Two-segment: resource/id  (intercepted before DRF router catches them)
    *[
        re_path(
            rf"^api/(?P<route>{resource}/[^/]+)$",
            api_gateway,
            name=f"api-{resource}-detail",
        )
        for resource in SINGLE_SEGMENT
    ],
    # Catch sub-routes BEFORE the DRF router (which would interpret them as detail pk)
    re_path(
        r"^api/(?P<route>inventory/(?:categories|godowns|batches|stock-groups|valuation|purchase-orders|sales-orders|stock-transfers|reorder|movements)(?:/.*)?|expenses/categories(?:/.*)?|users/invite)$",
        api_gateway,
    ),
    path("api/", include(router.urls)),
    path("api", api_gateway),
    path("api/", api_gateway),
    re_path(r"^api/(?P<route>.*)$", api_gateway),
]
