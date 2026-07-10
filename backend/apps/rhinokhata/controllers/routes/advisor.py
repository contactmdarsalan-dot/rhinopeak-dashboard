"""
AI Advisor API routes — proactive business insights, recommendations, and summaries.
"""

from __future__ import annotations

import json
from typing import Any

from . import get, post
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.services.advisor_service import (
    _call_ai,
    _collect_industry_metrics,
    _collect_workspace_data,
    check_ai_health,
    generate_health_score,
    generate_insights,
    generate_plugin_recommendations,
    generate_recommendations,
    generate_summary,
    get_business_snapshot,
)
from apps.rhinokhata.services.normalization_service import iso_now
from apps.rhinokhata.services.fraud_detection_service import run_fraud_detection
from apps.rhinokhata.services.tax_suggestion_service import generate_tax_suggestions
from apps.rhinokhata.services.churn_prediction_service import run_churn_prediction
from apps.rhinokhata.services.forecast_service import generate_forecast
from apps.rhinokhata.plugin_manager.manager import manager as plugin_manager


@get(["advisor", "insights"])
def advisor_insights(request, body, user, **params):
    """Get AI-generated business insights."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    insights = generate_insights(workspace_id)
    return {"insights": insights, "total": len(insights)}


@get(["advisor", "recommendations"])
def advisor_recommendations(request, body, user, **params):
    """Get actionable business recommendations."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    recommendations = generate_recommendations(workspace_id)
    return {"recommendations": recommendations, "total": len(recommendations)}


@get(["advisor", "summary"])
def advisor_summary(request, body, user, **params):
    """Get a brief executive summary of business health."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    summary = generate_summary(workspace_id)
    return {"summary": summary}


@get(["advisor", "snapshot"])
def advisor_snapshot(request, body, user, **params):
    """Get raw business data snapshot (no AI, always available)."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    data = get_business_snapshot(workspace_id)
    return {"snapshot": data}


@get(["advisor", "all"])
def advisor_all(request, body, user, **params):
    """Get everything (insights, recommendations, summary, snapshot) in one call."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    insights = generate_insights(workspace_id)
    recommendations = generate_recommendations(workspace_id)
    summary = generate_summary(workspace_id)
    snapshot = get_business_snapshot(workspace_id)
    health_score = generate_health_score(workspace_id)

    return {
        "insights": insights,
        "recommendations": recommendations,
        "summary": summary,
        "snapshot": snapshot,
        "health_score": health_score,
    }


@get(["advisor", "plugin-recommendations"])
def advisor_plugin_recommendations(request, body, user, **params):
    """Get plugin recommendations based on industry blueprint and business data."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    recommendations = generate_plugin_recommendations(workspace_id)
    return {"recommendations": recommendations, "total": len(recommendations)}


@get(["advisor", "health-score"])
def advisor_health_score(request, body, user, **params):
    """Get the Business Health Score (0-100) with component breakdown."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    score = generate_health_score(workspace_id)
    return {"health_score": score}


@get(["advisor", "fraud-alerts"])
def advisor_fraud_alerts(request, body, user, **params):
    """Get fraud detection alerts for the workspace."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    result = run_fraud_detection(workspace_id)
    return result


@get(["advisor", "tax-suggestions"])
def advisor_tax_suggestions(request, body, user, **params):
    """Get tax optimization suggestions for the workspace."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    result = generate_tax_suggestions(workspace_id)
    return result


@get(["advisor", "churn-prediction"])
def advisor_churn_prediction(request, body, user, **params):
    """Get customer churn risk predictions."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    result = run_churn_prediction(workspace_id)
    return result


@get(["advisor", "forecast"])
def advisor_forecast(request, body, user, **params):
    """Get demand and revenue forecasts."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    result = generate_forecast(workspace_id)
    return result


@get(["advisor", "health"])
def advisor_health(request, body, user, **params):
    """Check if AI provider is available."""
    return check_ai_health()


@post(["advisor", "refresh"])
def advisor_refresh(request, body, user, **params):
    """Force refresh all advisor data (regenerates insights/recommendations)."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    insights = generate_insights(workspace_id)
    recommendations = generate_recommendations(workspace_id)
    summary = generate_summary(workspace_id)

    return {
        "insights": insights,
        "recommendations": recommendations,
        "summary": summary,
        "refreshed_at": __import__("datetime").datetime.now(
            __import__("datetime").timezone.utc
        ).isoformat(),
    }


@post(["advisor", "install-recommended"])
def advisor_install_recommended(request, body, user, **params):
    """One-click install all high-impact recommended plugins for the workspace."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    recommendations = generate_plugin_recommendations(workspace_id)
    high_impact = [r for r in recommendations if r.get("impact") == "high"][:5]

    installed: list[dict[str, Any]] = []
    failed: list[dict[str, Any]] = []
    skipped: list[dict[str, Any]] = []

    for rec in high_impact:
        slug = rec["slug"]
        try:
            existing = collection("workspace_plugins").find_one(
                {"workspaceId": workspace_id, "pluginSlug": slug}
            )
            if existing and existing.get("status") in ("installed", "enabled"):
                skipped.append({"slug": slug, "status": "already_installed"})
                continue

            plugin_manager.discover()

            # Step 1: Install through plugin manager lifecycle
            plugin_manager.install(slug)

            # Step 2: Enable through plugin manager lifecycle (best-effort)
            try:
                plugin_manager.enable(slug)
            except Exception:
                pass

            # Step 3: Set workspace-level status as secondary step
            collection("workspace_plugins").update_one(
                {"workspaceId": workspace_id, "pluginSlug": slug},
                {"$set": {
                    "workspaceId": workspace_id,
                    "pluginSlug": slug,
                    "status": "enabled",
                    "installedAt": iso_now(),
                }},
                upsert=True,
            )
            installed.append({"slug": slug, "status": "installed"})
        except Exception as exc:
            failed.append({"slug": slug, "error": str(exc)})

    return {
        "installed": installed,
        "failed": failed,
        "skipped": skipped,
        "totalRequested": len(high_impact),
        "totalInstalled": len(installed),
    }


@post(["advisor", "chat"])
def advisor_chat(request, body, user, **params):
    """Natural language chat with the AI Business Advisor."""
    if not user:
        raise AppError(401, "Authentication required.")
    workspace_id = user.get("workspaceId")
    if not workspace_id:
        raise AppError(400, "No workspace found for user.")

    query = (body or {}).get("query", "").strip()
    if not query:
        raise AppError(400, "Query is required.")

    data = _collect_workspace_data(workspace_id)
    industry_metrics = _collect_industry_metrics(workspace_id)
    ws = collection("workspaces").find_one({"id": workspace_id}, {"_id": 0, "industrySlug": 1, "name": 1})

    prompt = f"""You are an AI Business Advisor for RhinoKhata ERP. Answer the business owner's question based on their data.

Business: {ws.get('name', 'Unknown') if ws else 'Unknown'}
Industry: {ws.get('industrySlug', 'unknown') if ws else 'unknown'}

Business Data Snapshot:
- This month revenue: NPR {data['revenue']['this_month']}
- Last month revenue: NPR {data['revenue']['last_month']}
- Revenue growth: {data['revenue']['growth_pct']}%
- This month expenses: NPR {data['expenses']['this_month']}
- Sales this month: {data['sales_count']['this_month']}
- Active customers: {data['customers']['active_this_month']} of {data['customers']['total']} total
- Low stock items: {data['inventory']['low_stock_count']}
- Unpaid invoices: {data['unpaid_invoices_count']}

Industry Metrics: {json.dumps(industry_metrics)}

User Question: {query}

Answer concisely in 1-3 sentences. Be specific using actual numbers from the data.
If the question asks about profit, compute it as revenue minus expenses.
If the question mentions a plugin, explain why it would help using their data.
If data is insufficient, say so honestly.
Return ONLY a JSON object: {{"answer": "your answer here", "dataPoints": [{{"label": "...", "value": "..."}}]}}
"""

    fallback = {
        "answer": "I need more data to answer that question accurately. Try asking about your revenue, customers, or inventory.",
        "dataPoints": [],
    }
    result = _call_ai(prompt, fallback)

    return {
        "query": query,
        "answer": result.get("answer", fallback["answer"]),
        "dataPoints": result.get("dataPoints", []),
    }
