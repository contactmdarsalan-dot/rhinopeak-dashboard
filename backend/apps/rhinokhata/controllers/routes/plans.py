from __future__ import annotations

from typing import Any

from django.http import HttpRequest

from apps.rhinokhata.services.plan_service import (
    create_plan,
    create_plan_feature,
    delete_plan,
    delete_plan_feature,
    list_plan_features,
    list_plans,
    patch_plan,
    patch_plan_feature,
    seed_default_plans,
)
from . import delete, get, patch, post


# ── Public endpoints (no auth required) ────────────────────────────────────────


@get(["plans"])
def public_plans_list(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return {"plans": list_plans()}


@get(["plan-features"])
def public_plan_features_list(request: HttpRequest, **kw: Any) -> dict[str, Any]:
    return {"features": list_plan_features()}


# ── Platform admin: Plan CRUD ──────────────────────────────────────────────────


@get(["platform", "plans"])
def platform_plans_list(request: HttpRequest, platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import collection
    plans = list(collection("plans").find().sort("sortOrder", 1))
    for p in plans:
        p.pop("_id", None)
    return {"plans": plans}


@post(["platform", "plans"])
def platform_plans_create(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_plan(body)


@patch(["platform", "plans", ":plan_id"])
def platform_plans_patch(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], plan_id: str, **kw: Any) -> dict[str, Any]:
    return patch_plan(plan_id, body)


@delete(["platform", "plans", ":plan_id"])
def platform_plans_delete(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], plan_id: str, **kw: Any) -> dict[str, Any]:
    return delete_plan(plan_id)


# ── Platform admin: Plan Feature CRUD ─────────────────────────────────────────


@get(["platform", "plan-features"])
def platform_plan_features_list(request: HttpRequest, platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import collection
    features = list(collection("plan_features").find().sort("createdAt", 1))
    for f in features:
        f.pop("_id", None)
    return {"features": features}


@post(["platform", "plan-features"])
def platform_plan_features_create(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_plan_feature(body)


@patch(["platform", "plan-features", ":feature_id"])
def platform_plan_features_patch(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], feature_id: str, **kw: Any) -> dict[str, Any]:
    return patch_plan_feature(feature_id, body)


@delete(["platform", "plan-features", ":feature_id"])
def platform_plan_features_delete(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], feature_id: str, **kw: Any) -> dict[str, Any]:
    return delete_plan_feature(feature_id)


# ── Seed endpoint (platform admin only) ────────────────────────────────────────


@post(["platform", "plans", "seed"])
def platform_plans_seed(request: HttpRequest, body: dict[str, Any], platform_admin: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return seed_default_plans()