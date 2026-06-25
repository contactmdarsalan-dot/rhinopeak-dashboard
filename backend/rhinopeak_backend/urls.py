from __future__ import annotations

from django.urls import include, path, re_path

from apps.rhinopeak.controllers.api import api_entry
from apps.rhinopeak.routers import router

urlpatterns = [
    path("api/", include(router.urls)),
    path("api", api_entry),
    path("api/", api_entry),
    re_path(r"^api/(?P<route>.*)$", api_entry),
]

