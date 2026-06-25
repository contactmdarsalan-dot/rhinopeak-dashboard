"""
Quick SMTP test — verifies the Hostinger email configuration works.
Run with:  python test_smtp.py
"""
import os
import re
import sys
import smtplib
from email.mime.text import MIMEText

# Support both naming conventions: EMAIL_HOST (standard) and RHINOPEAK_EMAIL_HOST (legacy)
EMAIL_HOST = os.environ.get('EMAIL_HOST', os.environ.get('RHINOPEAK_EMAIL_HOST', 'smtp.hostinger.com'))
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', os.environ.get('RHINOPEAK_EMAIL_PORT', '465')))
EMAIL_USE_SSL = os.environ.get('EMAIL_USE_SSL', os.environ.get('RHINOPEAK_EMAIL_USE_SSL', 'true')).lower() == 'true'
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', os.environ.get('RHINOPEAK_EMAIL_HOST_USER', 'info@rhinopeak.academy'))
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', os.environ.get('RHINOPEAK_EMAIL_HOST_PASSWORD', 'Rhino9862@MDop#!Academy'))
FROM_NAME = os.environ.get('RHINOPEAK_FROM_NAME', 'RhinoPeak Academy')

# Resolve FROM_EMAIL: try DEFAULT_FROM_EMAIL first, extract email from "Name <email>" format
_raw_from = os.environ.get('DEFAULT_FROM_EMAIL', '') or os.environ.get('RHINOPEAK_FROM_EMAIL', 'info@rhinopeak.academy')
_email_match = re.search(r'<([^>]+)>', _raw_from)
FROM_EMAIL = _email_match.group(1) if _email_match else _raw_from

TO_EMAIL = os.environ.get('TEST_TO_EMAIL', FROM_EMAIL)

def send_test_email() -> bool:
    subject = 'RhinoPeak SMTP Test — Your email config works!'
    html = f'''
    <div style="font-family:Inter,sans-serif;max-width:520px;margin:40px auto;padding:32px;background:#f9fafb;border-radius:16px">
      <h1 style="font-size:24px;font-weight:700;color:#111827;">✅ SMTP Test Passed</h1>
      <p style="color:#6b7280;font-size:14px;">The Hostinger SMTP configuration for RhinoPeak is working correctly.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;">
      <p style="color:#9ca3af;font-size:12px;">Sent from: {FROM_NAME} &lt;{FROM_EMAIL}&gt;<br>Host: {EMAIL_HOST}:{EMAIL_PORT} {"(SSL)" if EMAIL_USE_SSL else "(STARTTLS)"}</p>
    </div>
    '''
    msg = MIMEText(html, 'html')
    msg['Subject'] = subject
    msg['From'] = f'{FROM_NAME} <{FROM_EMAIL}>'
    msg['To'] = TO_EMAIL
    try:
        if EMAIL_USE_SSL:
            print(f"Connecting via SSL to {EMAIL_HOST}:{EMAIL_PORT}...")
            with smtplib.SMTP_SSL(EMAIL_HOST, EMAIL_PORT, timeout=15) as server:
                server.login(EMAIL_HOST_USER, EMAIL_HOST_PASSWORD)
                server.sendmail(FROM_EMAIL, [TO_EMAIL], msg.as_string())
        else:
            print(f"Connecting via STARTTLS to {EMAIL_HOST}:{EMAIL_PORT}...")
            with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT, timeout=15) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(EMAIL_HOST_USER, EMAIL_HOST_PASSWORD)
                server.sendmail(FROM_EMAIL, [TO_EMAIL], msg.as_string())
        print(f"Email sent successfully to {TO_EMAIL}!")
        return True
    except smtplib.SMTPAuthenticationError:
        print("Authentication failed - check EMAIL_HOST_USER / EMAIL_HOST_PASSWORD")
        return False
    except smtplib.SMTPConnectError:
        print(f"Could not connect to {EMAIL_HOST}:{EMAIL_PORT} - check host/port or firewall")
        return False
    except Exception as e:
        print(f"Failed: {e}")
        return False

if __name__ == '__main__':
    print("RhinoPeak SMTP Configuration Test")
    print(f"  Host: {EMAIL_HOST}:{EMAIL_PORT}")
    print(f"  SSL:  {EMAIL_USE_SSL}")
    print(f"  User: {EMAIL_HOST_USER}")
    print(f"  From: {FROM_NAME} <{FROM_EMAIL}>")
    print(f"  To:   {TO_EMAIL}")
    print()
    ok = send_test_email()
    sys.exit(0 if ok else 1)
