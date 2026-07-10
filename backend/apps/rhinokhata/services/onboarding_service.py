"""
Onboarding Service — handles AI-guided business setup:
- Auto-detection (timezone, currency, locale from request)
- Blueprint preview
- Async workspace creation with SSE progress
"""
from __future__ import annotations

import json
import logging
import threading
import time
from typing import Any
from uuid import uuid4

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.security import make_id
from apps.rhinokhata.services.blueprint_service import (
    get_blueprint,
    get_blueprint_summary,
    install_blueprint,
    load_all_blueprints,
)
from apps.rhinokhata.services.normalization_service import iso_now

logger = logging.getLogger(__name__)

# ── In-memory progress store (replace with Redis/Celery in production) ───────

_progress_store: dict[str, dict[str, Any]] = {}


# ── AI Auto-Detection ───────────────────────────────────────────────────────

def detect_business_context(request) -> dict[str, Any]:
    """Auto-detect timezone, currency, country, language from request context."""
    result: dict[str, Any] = {
        "timezone": "Asia/Kathmandu",
        "currency": "NPR",
        "country": "NP",
        "language": "en",
        "dateFormat": "YYYY-MM-DD",
        "vatRate": 13,
    }

    # Try to detect from IP using Accept-Language / headers
    accept_language = request.META.get("HTTP_ACCEPT_LANGUAGE", "")
    if accept_language:
        if "ne" in accept_language or "np" in accept_language:
            result["language"] = "ne"

    # Check for explicit timezone/currency hints from client
    body = getattr(request, "parsed_body", {}) or {}
    if isinstance(body, dict):
        for key in ("timezone", "currency", "country", "language"):
            if body.get(key):
                result[key] = body[key]

    return result


# ── Blueprint Preview ───────────────────────────────────────────────────────

def preview_blueprint_install(blueprint_slug: str, business_size: str | None = None) -> dict[str, Any]:
    """Return a preview of what will be installed for this blueprint."""
    summary = get_blueprint_summary(blueprint_slug)
    if not summary:
        raise AppError(404, f"Blueprint '{blueprint_slug}' not found")

    # Adjust based on business size
    size_adjustments: dict[str, dict[str, Any]] = {
        "solo": {"maxUsers": 1, "plan": "free"},
        "small": {"maxUsers": 10, "plan": "free"},
        "medium": {"maxUsers": 50, "plan": "professional"},
        "large": {"maxUsers": 200, "plan": "enterprise"},
    }

    return {
        **summary,
        "sizeAdjustments": size_adjustments.get(business_size or "small", {}),
        "installable": True,
    }


# ── Async Workspace Creation ────────────────────────────────────────────────

def create_task_id() -> str:
    return f"onboard-{uuid4().hex[:12]}"


def get_progress(task_id: str) -> dict[str, Any] | None:
    """Get current progress for an onboarding task."""
    return _progress_store.get(task_id)


def _update_progress(task_id: str, step: str, status: str, detail: str = "", progress_pct: int = 0) -> None:
    """Update progress for an onboarding task."""
    if task_id not in _progress_store:
        _progress_store[task_id] = {
            "steps": [],
            "currentStep": "",
            "progress": 0,
            "status": "running",
            "createdAt": iso_now(),
        }
    store = _progress_store[task_id]
    store["currentStep"] = step
    store["progress"] = progress_pct
    store["steps"].append({
        "step": step,
        "status": status,
        "detail": detail,
        "timestamp": iso_now(),
    })
    if status == "error":
        store["status"] = "error"
    elif progress_pct >= 100:
        store["status"] = "completed"


def start_workspace_creation(
    workspace_id: str,
    blueprint_slug: str,
    org_data: dict[str, Any],
    business_size: str | None = None,
    goals: list[str] | None = None,
    user_name: str = "system",
) -> str:
    """
    Start async workspace creation with blueprint installation.
    Returns a task_id that can be polled for SSE progress.
    """
    task_id = create_task_id()
    _progress_store[task_id] = {
        "steps": [],
        "currentStep": "starting",
        "progress": 0,
        "status": "running",
        "workspaceId": workspace_id,
        "blueprintSlug": blueprint_slug,
        "createdAt": iso_now(),
    }

    # Run installation in a background thread
    thread = threading.Thread(
        target=_install_blueprint_async,
        args=(task_id, workspace_id, blueprint_slug, org_data, business_size, goals, user_name),
        daemon=True,
    )
    thread.start()

    return task_id


def _install_blueprint_async(
    task_id: str,
    workspace_id: str,
    blueprint_slug: str,
    org_data: dict[str, Any],
    business_size: str | None = None,
    goals: list[str] | None = None,
    user_name: str = "system",
) -> None:
    """Run blueprint installation and update progress."""
    try:
        # Step 1: Update workspace info
        _update_progress(task_id, "Creating Company", "running", org_data.get("businessName", "Business"), 5)
        time.sleep(0.5)
        bp = get_blueprint(blueprint_slug)
        industry_name = bp["industry"] if bp else blueprint_slug
        collection("workspaces").update_one(
            {"id": workspace_id},
            {"$set": {
                "name": org_data.get("businessName", "My Business"),
                "category": industry_name,
                "industrySlug": blueprint_slug,
                "country": org_data.get("country", "NP"),
                "timezone": org_data.get("timezone", "Asia/Kathmandu"),
                "updatedAt": iso_now(),
            }},
        )

        # Step 2: Update business record
        _update_progress(task_id, "Creating Employees", "running", "", 10)
        time.sleep(0.3)
        collection("businesses").update_one(
            {"workspaceId": workspace_id},
            {"$set": {
                "name": org_data.get("businessName", "My Business"),
                "category": industry_name,
                "phone": org_data.get("phone", ""),
                "email": org_data.get("email", ""),
                "currency": org_data.get("currency", "NPR"),
                "updatedAt": iso_now(),
            }},
        )

        # Step 3: Apply settings
        _update_progress(task_id, "Configuring Settings", "running", "", 20)
        time.sleep(0.3)
        settings_update: dict[str, Any] = {
            "businessName": org_data.get("businessName", ""),
            "currency": org_data.get("currency", "NPR"),
            "timezone": org_data.get("timezone", "Asia/Kathmandu"),
            "updatedAt": iso_now(),
        }
        if org_data.get("language"):
            settings_update["language"] = org_data["language"]
        collection("settings").update_one(
            {"workspaceId": workspace_id},
            {"$set": settings_update},
        )

        # Step 4: Install core modules
        _update_progress(task_id, "Installing Modules", "running", "", 30)
        time.sleep(0.5)
        if bp:
            core_mods = bp.get("core_modules", [])
            collection("workspaces").update_one(
                {"id": workspace_id},
                {"$set": {"activeModules": core_mods}},
            )

        # Step 5: Install blueprint (roles, COA, categories, dashboard, etc.)
        _update_progress(task_id, "Creating Dashboard", "running", "", 45)
        time.sleep(0.4)
        _update_progress(task_id, "Configuring Taxes", "running", "", 55)
        time.sleep(0.3)
        _update_progress(task_id, "Creating Roles & Permissions", "running", "", 65)

        install_result = install_blueprint(workspace_id, blueprint_slug, created_by=user_name)

        # Step 6: Store goals if provided
        _update_progress(task_id, "Configuring Reports", "running", "", 75)
        time.sleep(0.3)
        if goals:
            collection("settings").update_one(
                {"workspaceId": workspace_id},
                {"$set": {"businessGoals": goals}},
            )

        # Step 7: AI Training placeholder
        _update_progress(task_id, "AI Training", "running", "", 85)
        time.sleep(0.5)

        # Step 8: Finalize
        _update_progress(task_id, "Finalizing Setup", "running", "", 95)
        time.sleep(0.3)

        _update_progress(task_id, "Complete", "completed", "Workspace ready", 100)
        logger.info(f"[ONBOARDING] Workspace {workspace_id} setup complete with blueprint '{blueprint_slug}'")

    except Exception as exc:
        logger.error(f"[ONBOARDING] Failed to install blueprint: {exc}")
        _update_progress(task_id, "Error", "error", str(exc), 0)
