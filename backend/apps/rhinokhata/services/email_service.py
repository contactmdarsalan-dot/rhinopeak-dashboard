import smtplib
import time
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from html import escape
import logging
import os
import re

# ── Generic SMTP Configuration ─────────────────────────────────────────
# Supports both SSL (port 465) and STARTTLS (port 587) connections.
# Set these environment variables in docker-compose or Coolify:
#
#   RHINOKHATA_EMAIL_HOST=smtp.hostinger.com
#   RHINOKHATA_EMAIL_PORT=465
#   RHINOKHATA_EMAIL_USE_SSL=true
#   RHINOKHATA_EMAIL_USE_TLS=false
#   RHINOKHATA_EMAIL_HOST_USER=info@rhinokhata.academy
#   RHINOKHATA_EMAIL_HOST_PASSWORD=your-password
#
#   RHINOKHATA_FROM_EMAIL=info@rhinokhata.academy
#   RHINOKHATA_FROM_NAME=RhinoKhata

EMAIL_HOST = os.environ.get('EMAIL_HOST', os.environ.get('RHINOKHATA_EMAIL_HOST', ''))
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', os.environ.get('RHINOKHATA_EMAIL_PORT', '587')))
EMAIL_USE_SSL = os.environ.get('EMAIL_USE_SSL', os.environ.get('RHINOKHATA_EMAIL_USE_SSL', '')).lower() == 'true'
EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', os.environ.get('RHINOKHATA_EMAIL_USE_TLS', '')).lower() == 'true'
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', os.environ.get('RHINOKHATA_EMAIL_HOST_USER', ''))
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', os.environ.get('RHINOKHATA_EMAIL_HOST_PASSWORD', ''))
# Resolve FROM_EMAIL: try DEFAULT_FROM_EMAIL first, extract email from "Name <email>" format
_raw_from = os.environ.get('DEFAULT_FROM_EMAIL', '') or os.environ.get('RHINOKHATA_FROM_EMAIL', 'noreply@rhinokhata.com')
_email_match = re.search(r'<([^>]+)>', _raw_from)
FROM_EMAIL = _email_match.group(1) if _email_match else _raw_from
FROM_NAME = os.environ.get('RHINOKHATA_FROM_NAME', 'RhinoKhata Business')
FRONTEND_URL = os.environ.get('RHINOKHATA_FRONTEND_URL', 'http://localhost:3000')

logger = logging.getLogger(__name__)


def _send_email(to_email: str, subject: str, html_body: str) -> bool:
    """Send email via configured SMTP with 3 retries (exponential backoff: 1s, 3s, 9s). Returns True on success, False on failure."""
    if not EMAIL_HOST or not EMAIL_HOST_USER or not EMAIL_HOST_PASSWORD:
        logger.warning("SMTP not configured; skipped email.", extra={"to_email": to_email, "subject": subject})
        return False
    last_error: Exception | None = None
    for attempt in range(3):
        try:
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = f'{FROM_NAME} <{FROM_EMAIL}>'
            msg['To'] = to_email
            msg.attach(MIMEText(html_body, 'html'))

            if EMAIL_USE_SSL:
                with smtplib.SMTP_SSL(EMAIL_HOST, EMAIL_PORT) as server:
                    server.login(EMAIL_HOST_USER, EMAIL_HOST_PASSWORD)
                    server.sendmail(FROM_EMAIL, to_email, msg.as_string())
            else:
                with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT) as server:
                    server.ehlo()
                    if EMAIL_USE_TLS or EMAIL_PORT == 587:
                        server.starttls()
                        server.ehlo()
                    server.login(EMAIL_HOST_USER, EMAIL_HOST_PASSWORD)
                    server.sendmail(FROM_EMAIL, to_email, msg.as_string())

            logger.info("Email sent.", extra={"to_email": to_email, "subject": subject})
            return True
        except Exception as e:
            last_error = e
            if attempt < 2:
                delay = [1, 3, 9][attempt]
                logger.warning(
                    "Email send attempt %d failed; retrying in %ds.",
                    attempt + 1, delay,
                    extra={"to_email": to_email, "subject": subject, "error": str(e)},
                )
                time.sleep(delay)
    logger.warning("Email send failed after 3 retries.", extra={"to_email": to_email, "subject": subject, "error": str(last_error)})
    return False


def send_password_reset(email: str, reset_token: str, user_name: str = '') -> bool:
    subject = 'Reset your RhinoKhata password'
    reset_url = f'{FRONTEND_URL}/login'
    safe_user = escape(user_name or email)
    safe_token = escape(reset_token)
    safe_url = escape(reset_url, quote=True)
    html = f'''
    <div style="font-family:Inter,sans-serif;max-width:520px;margin:40px auto;padding:32px;background:#f9fafb;border-radius:16px;border:1px solid #e5e7eb">
      <h1 style="font-size:24px;font-weight:700;color:#111827;margin-bottom:8px">Password Reset</h1>
      <p style="color:#6b7280;font-size:14px;margin-bottom:24px">Hi {safe_user}, use the code below to reset your password. It expires in 15 minutes.</p>
      <p style="color:#6b7280;font-size:14px;margin-bottom:8px">Go to <strong>{safe_url}</strong> and enter this code:</p>
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px">
        <p style="font-size:13px;color:#6b7280;margin-bottom:8px">Your reset code</p>
        <p style="font-size:32px;font-weight:800;color:#1B4FD8;letter-spacing:4px">{safe_token}</p>
      </div>
      <p style="color:#9ca3af;font-size:12px;margin-top:24px">If you did not request this, ignore this email.</p>
    </div>
    '''
    return _send_email(email, subject, html)


def send_team_invite(email: str, workspace_name: str, inviter_name: str, role: str, invite_token: str) -> bool:
    subject = f'You are invited to join {workspace_name} on RhinoKhata'
    accept_url = f'{FRONTEND_URL}/invite/{invite_token}'
    safe_workspace = escape(workspace_name)
    safe_inviter = escape(inviter_name)
    safe_role = escape(role)
    safe_url = escape(accept_url, quote=True)
    html = f'''
    <div style="font-family:Inter,sans-serif;max-width:520px;margin:40px auto;padding:32px;background:#f9fafb;border-radius:16px;border:1px solid #e5e7eb">
      <h1 style="font-size:24px;font-weight:700;color:#111827;margin-bottom:8px">Team Invitation</h1>
      <p style="color:#6b7280;font-size:14px;margin-bottom:24px">{safe_inviter} has invited you to join <strong>{safe_workspace}</strong> as <strong>{safe_role}</strong>.</p>
      <a href="{safe_url}" style="display:inline-block;background:#1B4FD8;color:#fff;font-weight:700;font-size:14px;padding:14px 28px;border-radius:10px;text-decoration:none">Accept Invitation</a>
      <p style="color:#9ca3af;font-size:12px;margin-top:24px">This invitation expires in 48 hours.</p>
    </div>
    '''
    return _send_email(email, subject, html)


def send_email_verification(email: str, verify_token: str, user_name: str = '') -> bool:
    subject = 'Verify your email address for RhinoKhata'
    verify_url = f'{FRONTEND_URL}/verify-email?token={verify_token}'
    safe_user = escape(user_name or email)
    safe_url = escape(verify_url, quote=True)
    html = f'''
    <div style="font-family:Inter,sans-serif;max-width:520px;margin:40px auto;padding:32px;background:#f9fafb;border-radius:16px;border:1px solid #e5e7eb">
      <h1 style="font-size:24px;font-weight:700;color:#111827;margin-bottom:8px">Verify Your Email</h1>
      <p style="color:#6b7280;font-size:14px;margin-bottom:24px">Hi {safe_user}, please verify your email address to access all RhinoKhata features.</p>
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px">
        <p style="font-size:13px;color:#6b7280;margin-bottom:8px">Click the button below to verify</p>
        <a href="{safe_url}" style="display:inline-block;background:#1B4FD8;color:#fff;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;text-decoration:none">Verify Email</a>
      </div>
      <p style="color:#9ca3af;font-size:12px;margin-top:24px">This link expires in 24 hours. If you did not create an account, ignore this email.</p>
    </div>
    '''
    return _send_email(email, subject, html)


def send_billing_notice(email: str, workspace_name: str, plan: str, expiry_date: str) -> bool:
    subject = f'Your RhinoKhata {plan} plan expires soon'
    safe_workspace = escape(workspace_name)
    safe_plan = escape(plan)
    safe_expiry = escape(expiry_date)
    safe_billing_url = escape(f'{FRONTEND_URL}/billing', quote=True)
    html = f'''
    <div style="font-family:Inter,sans-serif;max-width:520px;margin:40px auto;padding:32px;background:#f9fafb;border-radius:16px;border:1px solid #e5e7eb">
      <h1 style="font-size:24px;font-weight:700;color:#111827;margin-bottom:8px">Billing Notice</h1>
      <p style="color:#6b7280;font-size:14px;margin-bottom:24px">Your <strong>{safe_plan}</strong> plan for <strong>{safe_workspace}</strong> expires on <strong>{safe_expiry}</strong>.</p>
      <a href="{safe_billing_url}" style="display:inline-block;background:#1B4FD8;color:#fff;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;text-decoration:none">Manage Billing</a>
    </div>
    '''
    return _send_email(email, subject, html)
