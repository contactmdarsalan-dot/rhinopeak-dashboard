from __future__ import annotations

from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.security import make_id


def _plans_collection():
    from apps.rhinokhata.data.mongo import collection
    return collection("plans")


def _features_collection():
    from apps.rhinokhata.data.mongo import collection
    return collection("plan_features")


# ── Public queries ────────────────────────────────────────────────────────────


def list_plans() -> list[dict[str, Any]]:
    plans = list(_plans_collection().find({"isActive": True}).sort("sortOrder", 1))
    for p in plans:
        p.pop("_id", None)
    return plans


def list_plan_features() -> list[dict[str, Any]]:
    features = list(_features_collection().find().sort("createdAt", 1))
    for f in features:
        f.pop("_id", None)
    return features


# ── Platform admin: Plan CRUD ─────────────────────────────────────────────────


def create_plan(body: dict[str, Any]) -> dict[str, Any]:
    name = body.get("name", "").strip()
    slug = body.get("slug", "").strip()
    if not name or not slug:
        raise AppError(400, "Plan name and slug are required.")

    now = iso_now()
    plan_doc = {
        "id": body.get("id") or make_id("PLAN"),
        "name": name,
        "slug": slug,
        "description": body.get("description", ""),
        "monthlyPrice": body.get("monthlyPrice", 0),
        "annualPrice": body.get("annualPrice", 0),
        "currency": body.get("currency", "NPR"),
        "featureIds": body.get("featureIds", []),
        "highlighted": body.get("highlighted", False),
        "isActive": body.get("isActive", True),
        "sortOrder": body.get("sortOrder", 0),
        "badgeText": body.get("badgeText", ""),
        "ctaText": body.get("ctaText", "Get started"),
        "ctaHref": body.get("ctaHref", "/signup"),
        "createdAt": now,
        "updatedAt": now,
    }
    _plans_collection().insert_one(plan_doc)
    plan_doc.pop("_id", None)
    return {"plan": plan_doc}


def patch_plan(plan_id: str, body: dict[str, Any]) -> dict[str, Any]:
    plan = _plans_collection().find_one({"id": plan_id})
    if not plan:
        raise AppError(404, "Plan not found.")
    allowed_fields = {
        "name", "slug", "description", "monthlyPrice", "annualPrice",
        "currency", "featureIds", "highlighted", "isActive", "sortOrder",
        "badgeText", "ctaText", "ctaHref",
    }
    updates = {k: body[k] for k in body if k in allowed_fields}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    from apps.rhinokhata.services.normalization_service import iso_now
    updates["updatedAt"] = iso_now()
    _plans_collection().update_one({"id": plan_id}, {"$set": updates})
    updated = _plans_collection().find_one({"id": plan_id})
    if updated:
        updated.pop("_id", None)
    return {"plan": updated or plan}


def delete_plan(plan_id: str) -> dict[str, Any]:
    result = _plans_collection().delete_one({"id": plan_id})
    if result.deleted_count == 0:
        raise AppError(404, "Plan not found.")
    return {"ok": True}


def create_plan_feature(body: dict[str, Any]) -> dict[str, Any]:
    name = body.get("name", "").strip()
    if not name:
        raise AppError(400, "Feature name is required.")
    now = iso_now()
    feature_doc = {
        "id": body.get("id") or make_id("PF"),
        "name": name,
        "description": body.get("description", ""),
        "category": body.get("category", "sales"),
        "createdAt": now,
    }
    _features_collection().insert_one(feature_doc)
    feature_doc.pop("_id", None)
    return {"feature": feature_doc}


def patch_plan_feature(feature_id: str, body: dict[str, Any]) -> dict[str, Any]:
    feature = _features_collection().find_one({"id": feature_id})
    if not feature:
        raise AppError(404, "Plan feature not found.")
    allowed_fields = {"name", "description", "category"}
    updates = {k: body[k] for k in body if k in allowed_fields}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    _features_collection().update_one({"id": feature_id}, {"$set": updates})
    updated = _features_collection().find_one({"id": feature_id})
    if updated:
        updated.pop("_id", None)
    return {"feature": updated or feature}


def delete_plan_feature(feature_id: str) -> dict[str, Any]:
    result = _features_collection().delete_one({"id": feature_id})
    if result.deleted_count == 0:
        raise AppError(404, "Plan feature not found.")
    return {"ok": True}


def seed_default_plans() -> dict[str, Any]:
    if _plans_collection().count_documents({}) > 0 or _features_collection().count_documents({}) > 0:
        return {"seeded": False, "reason": "Collections already have data."}

    features = [
        {"id": "pf-1", "name": "Single user", "description": "1 user seat", "category": "team"},
        {"id": "pf-2", "name": "Up to 3 users", "description": "Team of up to 3 members", "category": "team"},
        {"id": "pf-3", "name": "Up to 10 users", "description": "Team of up to 10 members", "category": "team"},
        {"id": "pf-4", "name": "Unlimited users", "description": "No user limit", "category": "team"},
        {"id": "pf-5", "name": "100 sales/month", "description": "Monthly transaction limit", "category": "sales"},
        {"id": "pf-6", "name": "500 sales/month", "description": "Monthly transaction limit", "category": "sales"},
        {"id": "pf-7", "name": "Unlimited sales", "description": "No transaction limits", "category": "sales"},
        {"id": "pf-8", "name": "Up to 20 products", "description": "Product catalog limit", "category": "inventory"},
        {"id": "pf-9", "name": "Up to 100 products", "description": "Product catalog limit", "category": "inventory"},
        {"id": "pf-10", "name": "Unlimited products", "description": "No product catalog limit", "category": "inventory"},
        {"id": "pf-11", "name": "Up to 50 customers", "description": "Customer profile limit", "category": "sales"},
        {"id": "pf-12", "name": "Up to 200 customers", "description": "Customer profile limit", "category": "sales"},
        {"id": "pf-13", "name": "Unlimited customers", "description": "No customer limit", "category": "sales"},
        {"id": "pf-14", "name": "Sales & inventory tracking", "description": "Track sales and stock levels", "category": "sales"},
        {"id": "pf-15", "name": "Customer & party mgmt", "description": "Manage profiles and sales history", "category": "sales"},
        {"id": "pf-16", "name": "Basic reports", "description": "Standard reporting features", "category": "reports"},
        {"id": "pf-17", "name": "Advanced analytics & reports", "description": "In-depth analytics and custom reports", "category": "analytics"},
        {"id": "pf-18", "name": "IRD-compliant invoices", "description": "VAT 13%, TDS, PAN-ready invoices", "category": "compliance"},
        {"id": "pf-19", "name": "Real-time dashboard", "description": "Live business KPIs", "category": "analytics"},
        {"id": "pf-20", "name": "Alerts & notifications", "description": "Low stock, overdue payment alerts", "category": "compliance"},
        {"id": "pf-21", "name": "Multi-currency", "description": "NPR, USD, INR and more", "category": "integration"},
        {"id": "pf-22", "name": "Full inventory & billing", "description": "Complete inventory and invoice management", "category": "inventory"},
        {"id": "pf-23", "name": "Team permissions", "description": "RBAC with granular access control", "category": "team"},
        {"id": "pf-24", "name": "API access", "description": "Programmatic data access", "category": "integration"},
        {"id": "pf-25", "name": "eSewa & Khalti payments", "description": "Share payment links on invoices", "category": "integration"},
        {"id": "pf-26", "name": "WhatsApp sharing", "description": "Share invoices via WhatsApp", "category": "integration"},
        {"id": "pf-27", "name": "Multi-branch (3)", "description": "Manage up to 3 branches", "category": "integration"},
        {"id": "pf-28", "name": "Unlimited branches", "description": "No branch/location limit", "category": "integration"},
        {"id": "pf-29", "name": "Tally Prime sync", "description": "Sync data with Tally Prime", "category": "integration"},
        {"id": "pf-30", "name": "Priority support", "description": "Dedicated support channel", "category": "support"},
        {"id": "pf-31", "name": "Account manager", "description": "Personal onboarding and support", "category": "support"},
        {"id": "pf-32", "name": "Manufacturing module", "description": "BOM, work orders, MRP, OEE", "category": "integration"},
        {"id": "pf-33", "name": "Bikram Sambat calendar", "description": "Nepali date support for fiscal year", "category": "compliance"},
        {"id": "pf-34", "name": "Annex 5/6 reports", "description": "IRD-compliant annexure reports", "category": "compliance"},
        {"id": "pf-35", "name": "Custom branding", "description": "Custom brand on invoices and portal", "category": "compliance"},
        {"id": "pf-36", "name": "Auto VAT 13%", "description": "Automatic VAT on invoices and reports", "category": "compliance"},
    ]
    now = iso_now()
    for f in features:
        f["createdAt"] = now
        _features_collection().update_one({"id": f["id"]}, {"$set": f}, upsert=True)

    plans = [
        {
            "id": "plan-free", "name": "Free", "slug": "free",
            "description": "For small shops starting out",
            "monthlyPrice": 0, "annualPrice": 0, "currency": "NPR",
            "featureIds": ["pf-1", "pf-5", "pf-8", "pf-11", "pf-14", "pf-16", "pf-18"],
            "highlighted": False, "isActive": True, "sortOrder": 1,
            "badgeText": "", "ctaText": "Get started free", "ctaHref": "/signup",
        },
        {
            "id": "plan-starter", "name": "Starter", "slug": "starter",
            "description": "Perfect for small shops and new businesses",
            "monthlyPrice": 2499, "annualPrice": 1999, "currency": "NPR",
            "featureIds": ["pf-2", "pf-6", "pf-9", "pf-12", "pf-15", "pf-16", "pf-18", "pf-19", "pf-20", "pf-21", "pf-33", "pf-36"],
            "highlighted": False, "isActive": True, "sortOrder": 2,
            "badgeText": "", "ctaText": "Start 14-day free trial", "ctaHref": "/signup",
        },
        {
            "id": "plan-professional", "name": "Professional", "slug": "professional",
            "description": "Ideal for growing businesses with teams",
            "monthlyPrice": 5999, "annualPrice": 4999, "currency": "NPR",
            "featureIds": ["pf-3", "pf-7", "pf-10", "pf-13", "pf-17", "pf-19", "pf-20", "pf-21", "pf-22", "pf-23", "pf-24", "pf-25", "pf-26", "pf-27", "pf-29", "pf-30", "pf-33", "pf-34", "pf-36"],
            "highlighted": True, "isActive": True, "sortOrder": 3,
            "badgeText": "Save 17% yearly", "ctaText": "Start 14-day free trial", "ctaHref": "/signup",
        },
        {
            "id": "plan-enterprise", "name": "Enterprise", "slug": "enterprise",
            "description": "Built for large businesses",
            "monthlyPrice": 0, "annualPrice": 0, "currency": "NPR",
            "featureIds": ["pf-4", "pf-7", "pf-10", "pf-13", "pf-17", "pf-22", "pf-23", "pf-24", "pf-25", "pf-26", "pf-28", "pf-30", "pf-31", "pf-32", "pf-33", "pf-34", "pf-35", "pf-36"],
            "highlighted": False, "isActive": True, "sortOrder": 4,
            "badgeText": "", "ctaText": "Contact us", "ctaHref": "/contact",
        },
    ]
    for p in plans:
        p["createdAt"] = now
        p["updatedAt"] = now
        _plans_collection().update_one({"id": p["id"]}, {"$set": p}, upsert=True)
    return {"seeded": True, "plans": len(plans), "features": len(features)}


def iso_now() -> str:
    from apps.rhinokhata.services.normalization_service import iso_now as _iso_now
    return _iso_now()
