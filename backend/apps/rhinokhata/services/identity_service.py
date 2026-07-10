from __future__ import annotations

import hashlib
import hmac
import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from django.conf import settings

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.security import (
    generate_jwt_access_token,
    decode_jwt_access_token,
    hash_token,
    make_id,
    new_token,
)
from apps.rhinokhata.services.normalization_service import iso_now

logger = logging.getLogger(__name__)

PREAUTH_TOKEN_TTL_SECONDS = 120
VERIFY_TOKEN_TTL_SECONDS = 86400

# ── Email Verification ──────────────────────────────────────────────────────


def _generate_verify_token() -> str:
    return new_token("verify")


def send_verification_email(user: dict[str, Any]) -> dict[str, bool]:
    email = user.get("email", "")
    token = _generate_verify_token()
    token_hash = hash_token(token)
    now = iso_now()
    expires_at = (datetime.now(timezone.utc) + timedelta(seconds=VERIFY_TOKEN_TTL_SECONDS)).isoformat()
    collection("password_reset_tokens").insert_one({
        "id": make_id("vrf"),
        "userId": user["id"],
        "tokenHash": token_hash,
        "purpose": "email_verify",
        "requestedIp": "",
        "expiresAt": expires_at,
        "createdAt": now,
    })
    from apps.rhinokhata.services.email_service import send_email_verification
    send_email_verification(email, token, user.get("name", ""))
    return {"ok": True, "message": "Verification email sent."}


def confirm_verification(token: str) -> dict[str, Any]:
    token_hash = hash_token(token)
    doc = collection("password_reset_tokens").find_one({
        "tokenHash": token_hash,
        "purpose": "email_verify",
        "usedAt": None,
    })
    if doc is None:
        raise AppError(400, "Invalid or expired verification token.")
    if str(doc.get("expiresAt", "")) <= iso_now():
        raise AppError(400, "Verification token has expired.")
    now = iso_now()
    collection("password_reset_tokens").update_one(
        {"id": doc["id"]},
        {"$set": {"usedAt": now}},
    )
    collection("users").update_one(
        {"id": doc["userId"]},
        {"$set": {"isEmailVerified": True, "updatedAt": now}},
    )
    return {"ok": True, "message": "Email verified successfully."}


# ── MFA / TOTP ──────────────────────────────────────────────────────────────


def _generate_totp_secret() -> str:
    return secrets.token_hex(20)


def _generate_backup_codes(count: int = 10) -> list[str]:
    return [secrets.token_hex(4) for _ in range(count)]


def setup_mfa(user: dict[str, Any], password: str) -> dict[str, Any]:
    from apps.rhinokhata.domain.security import verify_password
    if not verify_password(password, user.get("passwordSalt", ""), user.get("passwordHash", "")):
        raise AppError(403, "Current password is incorrect.")
    secret = _generate_totp_secret()
    backup_codes = _generate_backup_codes()
    now = iso_now()
    collection("users").update_one(
        {"id": user["id"]},
        {
            "$set": {
                "totpSecret": secret,
                "totpBackupCodes": backup_codes,
                "totpEnabled": False,
                "updatedAt": now,
            }
        },
    )
    otpauth_url = f"otpauth://totp/RhinoKhata:{user['email']}?secret={secret}&issuer=RhinoKhata&algorithm=SHA1&digits=6&period=30"
    return {
        "secret": secret,
        "otpauth_url": otpauth_url,
        "backup_codes": backup_codes,
    }


def verify_totp_and_enable(user: dict[str, Any], code: str) -> dict[str, Any]:
    secret = user.get("totpSecret")
    if not secret:
        raise AppError(400, "MFA not initialized. Call setup first.")
    if user.get("totpEnabled"):
        raise AppError(400, "MFA is already enabled.")
    if not _verify_totp_code(secret, code):
        raise AppError(400, "Invalid verification code.")
    now = iso_now()
    collection("users").update_one(
        {"id": user["id"]},
        {"$set": {"totpEnabled": True, "updatedAt": now}},
    )
    return {"ok": True, "message": "MFA enabled successfully."}


def verify_mfa_and_issue_tokens(user: dict[str, Any], code: str) -> dict[str, Any]:
    if not user.get("totpEnabled"):
        raise AppError(400, "MFA is not enabled for this account.")
    secret = user.get("totpSecret", "")
    backup_codes = user.get("totpBackupCodes", [])
    if _verify_totp_code(secret, code):
        pass
    elif code in backup_codes:
        codes = [c for c in backup_codes if c != code]
        collection("users").update_one(
            {"id": user["id"]},
            {"$set": {"totpBackupCodes": codes, "updatedAt": iso_now()}},
        )
    else:
        raise AppError(400, "Invalid MFA code.")
    from apps.rhinokhata.services.mongo_service import create_session
    session = create_session(user)
    from apps.rhinokhata.services.mongo_service import current_user_payload, bootstrap_payload
    return {
        "user": current_user_payload(user),
        "session": session,
        "bootstrap": bootstrap_payload(user),
    }


def disable_mfa(user: dict[str, Any], password: str) -> dict[str, Any]:
    from apps.rhinokhata.domain.security import verify_password
    if not verify_password(password, user.get("passwordSalt", ""), user.get("passwordHash", "")):
        raise AppError(403, "Current password is incorrect.")
    now = iso_now()
    collection("users").update_one(
        {"id": user["id"]},
        {
            "$set": {"updatedAt": now},
            "$unset": {"totpSecret": "", "totpBackupCodes": "", "totpEnabled": ""},
        },
    )
    return {"ok": True, "message": "MFA disabled."}


def _verify_totp_code(secret: str, code: str) -> bool:
    try:
        import pyotp
        totp = pyotp.TOTP(secret)
        return totp.verify(code, valid_window=1)
    except ImportError:
        logger.warning("pyotp not installed; using fallback TOTP verification")
        if not code or len(code) != 6:
            return False
        expected = _simple_totp(secret)
        return hmac.compare_digest(code, expected)


def _simple_totp(secret: str) -> str:
    interval = int(datetime.now(timezone.utc).timestamp()) // 30
    msg = interval.to_bytes(8, "big")
    key = bytes.fromhex(secret)
    h = hmac.new(key, msg, "sha1").digest()
    offset = h[-1] & 0x0F
    code = ((h[offset] & 0x7F) << 24 |
            (h[offset + 1] & 0xFF) << 16 |
            (h[offset + 2] & 0xFF) << 8 |
            (h[offset + 3] & 0xFF))
    return f"{code % 1000000:06d}"


# ── Pre-auth Token (MFA Challenge) ──────────────────────────────────────────


def generate_preauth_token(user_id: str) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=PREAUTH_TOKEN_TTL_SECONDS)
    return generate_jwt_access_token({
        "sub": user_id,
        "purpose": "mfa_challenge",
    }, expires_at)


def decode_preauth_token(token: str) -> dict[str, Any] | None:
    payload = decode_jwt_access_token(token)
    if payload is None:
        return None
    if payload.get("purpose") != "mfa_challenge":
        return None
    return payload


# ── Session Management ──────────────────────────────────────────────────────


def list_active_sessions(user_id: str) -> list[dict[str, Any]]:
    now = iso_now()
    docs = list(collection("sessions").find(
        {"userId": user_id, "revokedAt": None},
        sort=[("createdAt", -1)],
    ))
    result = []
    for doc in docs:
        if str(doc.get("expiresAt", "")) <= now:
            continue
        result.append({
            "id": doc.get("_id", str(doc.get("accessTokenHash", ""))),
            "userAgent": doc.get("userAgent", "Unknown"),
            "ipAddress": doc.get("ipAddress", ""),
            "createdAt": doc.get("createdAt", ""),
            "lastActive": doc.get("lastActive", doc.get("createdAt", "")),
            "isCurrent": False,
        })
    return result


def revoke_session(user_id: str, session_id: str) -> dict[str, bool]:
    from bson.objectid import ObjectId
    try:
        oid = ObjectId(session_id)
    except Exception:
        raise AppError(400, "Invalid session ID.")
    result = collection("sessions").update_one(
        {"_id": oid, "userId": user_id, "revokedAt": None},
        {"$set": {"revokedAt": iso_now()}},
    )
    if result.matched_count == 0:
        raise AppError(404, "Session not found.")
    return {"ok": True}


def revoke_all_sessions(user_id: str) -> dict[str, bool]:
    now = iso_now()
    collection("sessions").update_many(
        {"userId": user_id, "revokedAt": None},
        {"$set": {"revokedAt": now}},
    )
    return {"ok": True}


# ── API Key Management ──────────────────────────────────────────────────────


def generate_api_key(user: dict[str, Any], name: str, permissions: list[str] | None = None) -> dict[str, Any]:
    workspace_id = user["workspaceId"]
    key = new_token("rp_key")
    key_hash = hash_token(key)
    prefix = key[:20]
    now = iso_now()
    doc = {
        "id": make_id("apik"),
        "workspaceId": workspace_id,
        "name": name,
        "keyHash": key_hash,
        "prefix": prefix,
        "permissions": permissions or [],
        "createdBy": user["id"],
        "createdAt": now,
        "updatedAt": now,
    }
    try:
        collection("api_keys").insert_one(doc)
    except Exception:
        raise AppError(500, "Failed to create API key.")
    return {"id": doc["id"], "name": name, "prefix": prefix, "key": key, "createdAt": now}


def list_api_keys(workspace_id: str) -> list[dict[str, Any]]:
    docs = list(collection("api_keys").find(
        {"workspaceId": workspace_id, "revokedAt": None},
        sort=[("createdAt", -1)],
    ))
    return [
        {
            "id": doc["id"],
            "name": doc.get("name", ""),
            "prefix": doc.get("prefix", ""),
            "permissions": doc.get("permissions", []),
            "lastUsedAt": doc.get("lastUsedAt", ""),
            "createdAt": doc.get("createdAt", ""),
        }
        for doc in docs
    ]


def revoke_api_key(workspace_id: str, key_id: str) -> dict[str, bool]:
    result = collection("api_keys").update_one(
        {"id": key_id, "workspaceId": workspace_id, "revokedAt": None},
        {"$set": {"revokedAt": iso_now()}},
    )
    if result.matched_count == 0:
        raise AppError(404, "API key not found.")
    return {"ok": True}


# ── CAPTCHA Verification ──────────────────────────────────────────────────


def verify_captcha(captcha_token: str | None) -> bool:
    if not getattr(settings, "CAPTCHA_ENABLED", False):
        return True
    if not captcha_token:
        return False
    secret = getattr(settings, "CAPTCHA_SECRET_KEY", "")
    if not secret:
        return True
    import urllib.request
    import json as _json
    data = urllib.parse.urlencode({"secret": secret, "response": captcha_token}).encode()
    try:
        req = urllib.request.Request("https://www.google.com/recaptcha/api/siteverify", data=data)
        with urllib.request.urlopen(req, timeout=5) as resp:
            result = _json.loads(resp.read().decode())
        return bool(result.get("success", False))
    except Exception:
        return False
