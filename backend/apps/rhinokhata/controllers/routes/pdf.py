"""
PDF generation endpoint — renders HTML to A4 PDF using Playwright.
==============================================================================

Route:  POST /api/pdf/generate

Request body (JSON):
    { "html": "<!doctype html>...", "filename": "invoice-001.pdf" }

Response:
    200  application/pdf  (binary — file download)
    400  { "error": "html is required" }
    500  { "error": "PDF generation failed: ..." }
"""
from __future__ import annotations

from typing import Any

from django.http import HttpRequest, HttpResponse

from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.services.pdf_generation_service import generate_pdf

from . import post


@post(["pdf", "generate"])
def pdf_generate(
    request: HttpRequest,
    body: dict[str, Any],
    user: dict[str, Any],
    **kw: Any,
) -> HttpResponse:
    html_content = body.get("html", "")
    if not html_content or not isinstance(html_content, str):
        raise AppError(400, "html (string) is required")

    filename = body.get("filename", "document.pdf")

    try:
        pdf_bytes = generate_pdf(html_content)
    except RuntimeError as exc:
        raise AppError(500, str(exc))

    response = HttpResponse(pdf_bytes, content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    response["Content-Length"] = str(len(pdf_bytes))
    return response
