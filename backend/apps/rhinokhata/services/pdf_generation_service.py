"""
Server-side PDF generation using Playwright headless Chromium.
==============================================================================
Replaces client-side html2pdf.js which cannot reliably render full A4 PDFs
inside a browser tab (CORS, font loading, element sizing issues).

Usage:
    from apps.rhinokhata.services.pdf_generation_service import generate_pdf
    pdf_bytes = generate_pdf("<html>...</html>")
"""
from __future__ import annotations

import logging
import os

logger = logging.getLogger(__name__)

_CHROMIUM_PATH = os.environ.get("PLAYWRIGHT_CHROMIUM_PATH")  # Optional override


def generate_pdf(html_content: str, *, timeout_ms: int = 30000) -> bytes:
    """Render a full HTML document to A4 PDF bytes via Playwright.

    Args:
        html_content: Complete HTML document as a string.
        timeout_ms: Maximum milliseconds to wait for page load.

    Returns:
        Raw PDF file bytes.

    Raises:
        RuntimeError: If the Playwright package is missing, Chromium cannot
            be launched, or rendering fails.
    """
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        raise RuntimeError(
            "playwright package is not installed. "
            "Run: pip install playwright && playwright install chromium"
        )

    try:
        with sync_playwright() as playwright:
            launch_opts: dict = {"headless": True}
            if _CHROMIUM_PATH:
                launch_opts["executable_path"] = _CHROMIUM_PATH

            browser = playwright.chromium.launch(**launch_opts)
            try:
                context = browser.new_context(
                    viewport={"width": 794, "height": 1123},  # A4 at 96 DPI
                    device_scale_factor=2,
                )
                page = context.new_page()
                page.set_content(html_content, wait_until="networkidle", timeout=timeout_ms)

                pdf_bytes = page.pdf(
                    format="A4",
                    margin={"top": "10mm", "bottom": "10mm", "left": "10mm", "right": "10mm"},
                    print_background=True,
                    prefer_css_page_size=True,
                )
                return pdf_bytes
            finally:
                browser.close()
    except Exception as exc:
        logger.exception("Playwright PDF generation failed")
        raise RuntimeError(f"PDF generation failed: {exc}") from exc
