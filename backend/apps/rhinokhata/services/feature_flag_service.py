from __future__ import annotations

import hashlib
from datetime import datetime
from typing import Any

from apps.rhinokhata.data.mongo import collection, strip_mongo_id

PLATFORM_FEATURE_FLAG_DEFAULTS = [
    {
        "id": "pf-tenant-invites",
        "name": "Tenant self-service invites",
        "area": "Platform",
        "description": "Allow tenant owners to invite teammates without platform support.",
        "enabled": True,
        "rollout": 100,
        "risk": "Low",
    },
    {
        "id": "pf-nepali-localization",
        "name": "Nepali localization",
        "area": "Platform",
        "description": "Expose Nepali website, auth, dashboard labels, and local formats.",
        "enabled": True,
        "rollout": 100,
        "risk": "Low",
    },
    {
        "id": "pf-mobile-api",
        "name": "Mobile API access",
        "area": "Security",
        "description": "Enable mobile bootstrap and token-based API access for workspace apps.",
        "enabled": True,
        "rollout": 75,
        "risk": "Medium",
    },
    {
        "id": "pf-advanced-reports",
        "name": "Advanced reports",
        "area": "Reports",
        "description": "Roll out scheduled reports, exports, and executive report templates.",
        "enabled": False,
        "rollout": 35,
        "risk": "Medium",
    },
    {
        "id": "pf-billing-automation",
        "name": "Billing automation",
        "area": "Billing",
        "description": "Automate subscription state, payment reminders, and plan enforcement.",
        "enabled": False,
        "rollout": 20,
        "risk": "High",
    },
]

FEATURE_AREAS = {"Billing", "Reports", "Analytics", "Security", "Platform"}
FEATURE_RISKS = {"Low", "Medium", "High"}
DEFAULT_PLATFORM_FLAG_IDS = {item["id"] for item in PLATFORM_FEATURE_FLAG_DEFAULTS}


def ensure_platform_feature_flags() -> None:
    from apps.rhinokhata.services.mongo_service import iso_now

    now = iso_now()
    for item in PLATFORM_FEATURE_FLAG_DEFAULTS:
        collection("platform_feature_flags").update_one(
            {"id": item["id"]},
            {
                "$setOnInsert": {
                    **item,
                    "createdAt": now,
                    "updatedAt": now,
                }
            },
            upsert=True,
        )


def _calculate_flag_rollout(
    flag: dict[str, Any],
    organizations: list[dict[str, Any]],
    total_open_tickets: int,
) -> tuple[int, dict[str, float]]:
    if not flag.get("enabled", False):
        return 0, {"adoption": 0, "avgHealth": 0, "ticketImpact": 0, "timeRamp": 0, "riskCap": 100}

    total_orgs = len(organizations)
    if total_orgs == 0:
        return 0, {"adoption": 0, "avgHealth": 0, "ticketImpact": 0, "timeRamp": 0, "riskCap": 100}

    flag_id = flag.get("id", "")

    enabled_count = 0
    health_scores = []
    for org in organizations:
        org_id = org.get("id", "")
        input_str = f"{org_id}{flag_id}"
        h = hashlib.sha256(input_str.encode("utf-8")).hexdigest()
        val = int(h[:8], 16) % 100
        current_rollout = int(flag.get("rollout", 0))
        if val < current_rollout:
            enabled_count += 1
            health_scores.append(org.get("healthScore", 50))
    adoption_rate = enabled_count / max(1, total_orgs)

    avg_health = sum(health_scores) / max(1, len(health_scores)) if health_scores else 50
    health_factor = avg_health / 100

    ticket_impact = min(1, total_open_tickets / max(1, total_orgs * 0.5))
    ticket_factor = max(0, 1 - ticket_impact)

    created_raw = flag.get("createdAt", "")
    days_since = 0
    if created_raw:
        try:
            created_dt = datetime.fromisoformat(created_raw)
            from apps.rhinokhata.services.mongo_service import iso_now
            now_dt = datetime.fromisoformat(iso_now())
            days_since = max(0, (now_dt - created_dt).days)
        except (ValueError, TypeError):
            days_since = 45
    time_factor = min(1, days_since / 45)

    risk_levels = {"Low": 0, "Medium": 0.5, "High": 1.0}
    risk_normalized = risk_levels.get(flag.get("risk", "Low"), 0)
    risk_factor = 1 - risk_normalized
    risk_cap = {"Low": 100, "Medium": 80, "High": 60}.get(flag.get("risk", "Low"), 100)

    raw_score = (
        adoption_rate * 30 +
        health_factor * 25 +
        ticket_factor * 20 +
        time_factor * 15 +
        risk_factor * 10
    )
    capped_score = int(min(raw_score, risk_cap))

    factors = {
        "adoption": round(adoption_rate * 100, 1),
        "avgHealth": round(avg_health, 1),
        "ticketImpact": round(ticket_impact * 100, 1),
        "timeRamp": round(time_factor * 100, 1),
        "riskCap": risk_cap,
    }
    return capped_score, factors


def platform_feature_flags() -> list[dict[str, Any]]:
    from apps.rhinokhata.services.mongo_service import (
        iso_now,
        platform_organizations,
    )

    ensure_platform_feature_flags()
    organizations = platform_organizations()
    all_tickets = list(collection("records").find({"kind": "support_tickets"}))
    total_open = len([t for t in all_tickets if t.get("status") != "Resolved"])

    flags: list[dict[str, Any]] = []
    for row in collection("platform_feature_flags").find({}).sort([("area", 1), ("name", 1)]):
        item = strip_mongo_id(row) or {}
        current_rollout = int(item.get("rollout", 0))
        recommended, factors = _calculate_flag_rollout(item, organizations, total_open)

        new_rollout = max(current_rollout, recommended)
        if new_rollout != current_rollout:
            now = iso_now()
            collection("platform_feature_flags").update_one(
                {"id": item["id"]},
                {"$set": {"rollout": new_rollout, "updatedAt": now}},
            )

        flags.append(
            {
                "id": item.get("id", ""),
                "name": item.get("name", ""),
                "description": item.get("description", ""),
                "area": item.get("area", "Platform"),
                "enabled": bool(item.get("enabled", False)),
                "rollout": new_rollout,
                "recommendedRollout": recommended,
                "rolloutFactors": factors,
                "risk": item.get("risk", "Low"),
                "createdAt": item.get("createdAt", ""),
                "updatedAt": item.get("updatedAt", ""),
            }
        )
    return flags


def is_platform_feature_enabled_for_workspace(flag_id: str, workspace_id: str) -> bool:
    ensure_platform_feature_flags()
    flag = collection("platform_feature_flags").find_one({"id": flag_id})
    if not flag:
        flag = next((f for f in PLATFORM_FEATURE_FLAG_DEFAULTS if f["id"] == flag_id), None)
    if not flag:
        return False
    if not flag.get("enabled", False):
        return False
    rollout = flag.get("rollout", 100)
    if rollout >= 100:
        return True
    if rollout <= 0:
        return False
    input_str = f"{workspace_id}{flag_id}"
    h = hashlib.sha256(input_str.encode("utf-8")).hexdigest()
    val = int(h[:8], 16) % 100
    return val < rollout


def check_workspace_billing_automation(workspace_id: str) -> None:
    from apps.rhinokhata.services.mongo_service import iso_now, put_record

    if not is_platform_feature_enabled_for_workspace("pf-billing-automation", workspace_id):
        return

    workspace = collection("workspaces").find_one({"id": workspace_id})
    if not workspace:
        return

    trial_ends_at = workspace.get("trialEndsAt", "")
    if not trial_ends_at:
        return

    from django.utils import timezone
    from datetime import datetime

    try:
        trial_date = datetime.strptime(trial_ends_at, "%Y-%m-%d").date()
    except ValueError:
        return

    today = timezone.localdate()
    status = workspace.get("status", "Trial")

    if status == "Trial" and today > trial_date:
        collection("workspaces").update_one(
            {"id": workspace_id},
            {"$set": {"status": "Expired", "subscriptionStatus": "expired", "updatedAt": iso_now()}}
        )
        billing_record = {
            "description": "Subscription trial expired",
            "gateway": "eSewa",
            "amount": 0.0,
            "currency": "NPR",
            "status": "Trial",
            "plan": workspace.get("plan", "free"),
            "billingCycle": workspace.get("billingCycle", "monthly"),
            "date": today.isoformat()
        }
        put_record(workspace_id, "billing_history", billing_record)
        status = "Expired"

    days_left = (trial_date - today).days
    if status == "Trial" and 0 <= days_left <= 3:
        sent_notice = collection("records").find_one({
            "workspaceId": workspace_id,
            "kind": "billing_history",
            "payload.description": "Trial expiration warning email sent"
        })
        if not sent_notice:
            owner = collection("users").find_one({"workspaceId": workspace_id, "role": "Owner"})
            if owner and owner.get("email"):
                from apps.rhinokhata.tasks import send_billing_notice_task
                send_billing_notice_task.delay(
                    email=owner["email"],
                    workspace_name=workspace.get("name", "RhinoKhata Workspace"),
                    plan=workspace.get("plan", "free"),
                    expiry_date=trial_ends_at,
                )
                warning_record = {
                    "description": "Trial expiration warning email sent",
                    "gateway": "eSewa",
                    "amount": 0.0,
                    "currency": "NPR",
                    "status": "Trial",
                    "plan": workspace.get("plan", "free"),
                    "billingCycle": workspace.get("billingCycle", "monthly"),
                    "date": today.isoformat()
                }
                put_record(workspace_id, "billing_history", warning_record)
