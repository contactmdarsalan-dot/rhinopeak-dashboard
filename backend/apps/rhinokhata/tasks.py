from __future__ import absolute_import, unicode_literals
from celery import shared_task
import logging

logger = logging.getLogger(__name__)

from apps.rhinokhata.data.mongo import collection

@shared_task
def debug_task():
    logger.info("Celery debug task executed successfully.")
    return "OK"

@shared_task
def send_password_reset_task(email: str, reset_token: str, user_name: str = '') -> bool:
    logger.info("Sending password reset email via Celery.", extra={"email": email})
    from apps.rhinokhata.services.email_service import send_password_reset
    return send_password_reset(email, reset_token, user_name)

@shared_task
def send_team_invite_task(email: str, workspace_name: str, inviter_name: str, role: str, invite_token: str) -> bool:
    logger.info("Sending team invitation email via Celery.", extra={"email": email})
    from apps.rhinokhata.services.email_service import send_team_invite
    return send_team_invite(email, workspace_name, inviter_name, role, invite_token)

@shared_task
def send_billing_notice_task(email: str, workspace_name: str, plan: str, expiry_date: str) -> bool:
    logger.info("Sending billing notice email via Celery.", extra={"email": email})
    from apps.rhinokhata.services.email_service import send_billing_notice
    return send_billing_notice(email, workspace_name, plan, expiry_date)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def ai_reorder_analysis_task(self, workspace_id: str) -> dict:
    """Run AI-powered reorder analysis for a workspace in the background."""
    logger.info(f"Running AI reorder analysis for workspace: {workspace_id}", extra={"workspace_id": workspace_id})
    try:
        from apps.rhinokhata.services.inventory_management_service import ai_reorder_analysis
        result = ai_reorder_analysis(workspace_id, use_ai=True)
        low_stock_count = result.get("highPriorityCount", 0)
        total_items = result.get("totalItems", 0)
        ai_enhanced = result.get("aiEnhanced", False)
        logger.info(
            f"AI reorder analysis complete: {total_items} items, {low_stock_count} high priority (AI: {ai_enhanced})",
            extra={"workspace_id": workspace_id, "total_items": total_items, "high_priority": low_stock_count, "ai_enhanced": ai_enhanced},
        )
        return {"workspace_id": workspace_id, "total_items": total_items, "high_priority": low_stock_count, "ai_enhanced": ai_enhanced}
    except Exception as exc:
        logger.error(f"AI reorder analysis failed: {exc}", extra={"workspace_id": workspace_id})
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=3, default_retry_delay=120)
def anomaly_detection_task(self, workspace_id: str) -> dict:
    """Run AI-powered anomaly detection for a workspace in the background."""
    logger.info(f"Running anomaly detection for workspace: {workspace_id}", extra={"workspace_id": workspace_id})
    try:
        from apps.rhinokhata.services.anomaly_detection_service import run_anomaly_detection
        result = run_anomaly_detection(workspace_id, use_ai=True)
        anomaly_count = result.get("anomalyCount", 0)
        high_count = result.get("highCount", 0)
        total_analyzed = result.get("totalAnalyzed", 0)
        ai_enhanced = result.get("aiEnhanced", False)
        logger.info(
            f"Anomaly detection complete: {total_analyzed} transactions, {anomaly_count} anomalies ({high_count} high) (AI: {ai_enhanced})",
            extra={"workspace_id": workspace_id, "total": total_analyzed, "anomalies": anomaly_count, "high": high_count, "ai_enhanced": ai_enhanced},
        )
        return {
            "workspace_id": workspace_id,
            "total_analyzed": total_analyzed,
            "anomaly_count": anomaly_count,
            "high_count": high_count,
            "ai_enhanced": ai_enhanced,
        }
    except Exception as exc:
        logger.error(f"Anomaly detection failed: {exc}", extra={"workspace_id": workspace_id})
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def predictive_procurement_task(self, workspace_id: str) -> dict:
    """Run predictive procurement analysis for all products in a workspace."""
    logger.info(f"Running predictive procurement for workspace: {workspace_id}")
    try:
        from apps.rhinokhata.services.procurement_engine_service import calculate_reorder
        proposals_generated = 0
        items = collection("records").find(
            {"workspaceId": workspace_id, "kind": "inventory", "payload.deletedAt": {"$exists": False}},
            {"payload.productId": 1, "payload.productName": 1},
        )
        for item in items:
            try:
                result = calculate_reorder(workspace_id, item["payload"].get("productId"))
                if result and result.get("suggestedQty", 0) > 0:
                    proposals_generated += 1
            except Exception:
                continue
        logger.info(f"Predictive procurement complete: {proposals_generated} proposals generated",
                     extra={"workspace_id": workspace_id, "proposals": proposals_generated})
        return {"workspace_id": workspace_id, "proposals_generated": proposals_generated}
    except Exception as exc:
        logger.error(f"Predictive procurement failed: {exc}", extra={"workspace_id": workspace_id})
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=3, default_retry_delay=120)
def sync_bank_feeds_task(self, workspace_id: str) -> dict:
    """Sync all active bank feed connections for a workspace."""
    logger.info(f"Syncing bank feeds for workspace: {workspace_id}")
    try:
        from apps.rhinokhata.services.bank_feed_service import auto_reconcile_with_fuzzy
        synced = 0
        connections = collection("records").find(
            {"workspaceId": workspace_id, "kind": "bank_feed_connections", "payload.deletedAt": {"$exists": False}},
        )
        for conn in connections:
            try:
                auto_reconcile_with_fuzzy(workspace_id, conn["id"])
                synced += 1
            except Exception:
                continue
        logger.info(f"Bank feed sync complete: {synced} connections synced",
                     extra={"workspace_id": workspace_id, "synced": synced})
        return {"workspace_id": workspace_id, "synced": synced}
    except Exception as exc:
        logger.error(f"Bank feed sync failed: {exc}", extra={"workspace_id": workspace_id})
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=2, default_retry_delay=300)
def check_batch_expiry_task(self, workspace_id: str) -> dict:
    """Check all inventory batches for imminent expiry (FEFO enforcement)."""
    logger.info(f"Checking batch expiry for workspace: {workspace_id}")
    try:
        from datetime import datetime, timedelta
        now = datetime.utcnow()
        warning_days = 30
        warning_date = now + timedelta(days=warning_days)
        expiring = 0
        items = collection("records").find(
            {"workspaceId": workspace_id, "kind": "inventory", "payload.deletedAt": {"$exists": False}},
            {"payload.productId": 1, "payload.productName": 1, "payload.batches": 1},
        )
        for item in items:
            batches = item.get("payload", {}).get("batches") or []
            for batch in batches:
                expiry = batch.get("expiryDate")
                if expiry and expiry <= warning_date.strftime("%Y-%m-%d"):
                    expiring += 1
        logger.info(f"Batch expiry check complete: {expiring} batches expiring within {warning_days} days",
                     extra={"workspace_id": workspace_id, "expiring": expiring})
        return {"workspace_id": workspace_id, "expiring_batches": expiring}
    except Exception as exc:
        logger.error(f"Batch expiry check failed: {exc}", extra={"workspace_id": workspace_id})
        raise self.retry(exc=exc)
