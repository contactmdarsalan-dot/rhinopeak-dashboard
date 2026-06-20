from __future__ import absolute_import, unicode_literals
from celery import shared_task
import logging

logger = logging.getLogger(__name__)

@shared_task
def debug_task():
    logger.info("Celery debug task executed successfully.")
    return "OK"

@shared_task
def send_password_reset_task(email: str, reset_token: str, user_name: str = '') -> bool:
    logger.info("Sending password reset email via Celery.", extra={"email": email})
    from apps.rhinopeak.services.email_service import send_password_reset
    return send_password_reset(email, reset_token, user_name)

@shared_task
def send_team_invite_task(email: str, workspace_name: str, inviter_name: str, role: str, invite_token: str) -> bool:
    logger.info("Sending team invitation email via Celery.", extra={"email": email})
    from apps.rhinopeak.services.email_service import send_team_invite
    return send_team_invite(email, workspace_name, inviter_name, role, invite_token)

@shared_task
def send_billing_notice_task(email: str, workspace_name: str, plan: str, expiry_date: str) -> bool:
    logger.info("Sending billing notice email via Celery.", extra={"email": email})
    from apps.rhinopeak.services.email_service import send_billing_notice
    return send_billing_notice(email, workspace_name, plan, expiry_date)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def ai_reorder_analysis_task(self, workspace_id: str) -> dict:
    """Run AI-powered reorder analysis for a workspace in the background."""
    logger.info(f"Running AI reorder analysis for workspace: {workspace_id}", extra={"workspace_id": workspace_id})
    try:
        from apps.rhinopeak.services.inventory_management_service import ai_reorder_analysis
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
        from apps.rhinopeak.services.anomaly_detection_service import run_anomaly_detection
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
