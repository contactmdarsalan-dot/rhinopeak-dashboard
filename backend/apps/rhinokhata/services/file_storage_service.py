from __future__ import annotations

import hashlib
import logging
import mimetypes
import os
import shutil
from pathlib import Path
from typing import Any
from urllib.parse import quote

from django.conf import settings

logger = logging.getLogger(__name__)

MEDIA_ROOT = getattr(settings, "MEDIA_ROOT", os.path.join(settings.BASE_DIR, "media"))
ALLOWED_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg",
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv",
    ".txt", ".json", ".xml",
}
MAX_FILE_SIZE = 50 * 1024 * 1024


def _workspace_dir(workspace_id: str) -> Path:
    return Path(MEDIA_ROOT) / workspace_id


def _entity_dir(workspace_id: str, entity: str) -> Path:
    return _workspace_dir(workspace_id) / entity


def _safe_filename(filename: str) -> str:
    name, ext = os.path.splitext(filename)
    safe_name = hashlib.sha256(name.encode("utf-8")).hexdigest()[:16]
    return f"{safe_name}{ext.lower()}"


def save_file(
    workspace_id: str,
    entity: str,
    entity_id: str,
    file_bytes: bytes,
    original_filename: str,
) -> dict[str, Any]:
    name_part, ext = os.path.splitext(original_filename)
    ext = ext.lower()
    if not ext:
        raise ValueError("File must have an extension.")
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"File type {ext} is not allowed.")
    if "." in name_part:
        raise ValueError(f"File type {ext} is not allowed.")
    guessed_mime, _ = mimetypes.guess_type(original_filename)
    if guessed_mime and not guessed_mime.startswith(("image/", "application/", "text/", "font/")):
        raise ValueError(f"Content type {guessed_mime} is not allowed.")
    if len(file_bytes) > MAX_FILE_SIZE:
        raise ValueError(f"File exceeds maximum size of {MAX_FILE_SIZE // (1024 * 1024)}MB.")

    safe_name = _safe_filename(original_filename)
    dest_dir = _entity_dir(workspace_id, entity)
    dest_dir.mkdir(parents=True, exist_ok=True)

    dest_path = dest_dir / f"{entity_id}_{safe_name}"
    dest_path.write_bytes(file_bytes)

    mime_type, _ = mimetypes.guess_type(original_filename)
    url_path = f"/media/{workspace_id}/{entity}/{entity_id}_{safe_name}"

    return {
        "urlPath": url_path,
        "filePath": str(dest_path),
        "mimeType": mime_type or "application/octet-stream",
        "size": len(file_bytes),
        "originalName": original_filename,
    }


def _safe_path(url_path: str) -> Path:
    relative = url_path.replace("/media/", "", 1) if url_path.startswith("/media/") else url_path
    joined = Path(MEDIA_ROOT) / relative
    resolved = joined.resolve()
    media_root_resolved = Path(MEDIA_ROOT).resolve()
    if media_root_resolved not in resolved.parents and resolved != media_root_resolved:
        raise PermissionError("Path traversal detected")
    return resolved


def get_file(url_path: str) -> bytes | None:
    try:
        file_path = _safe_path(url_path)
    except PermissionError:
        return None
    if not file_path.exists() or not file_path.is_file():
        return None
    return file_path.read_bytes()


def delete_file(url_path: str) -> bool:
    try:
        file_path = _safe_path(url_path)
    except PermissionError:
        return False
    if file_path.exists() and file_path.is_file():
        file_path.unlink()
        return True
    return False


def delete_workspace_files(workspace_id: str) -> bool:
    dir_path = _workspace_dir(workspace_id)
    if dir_path.exists() and dir_path.is_dir():
        shutil.rmtree(dir_path)
        return True
    return False
