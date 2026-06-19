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
