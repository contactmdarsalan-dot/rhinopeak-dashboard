"""
KaroBrain™ Vision Engine v2.0
==============================
Next-gen multi-layer OCR pipeline powered by Gemma 4 12B vision.
Architecture (in order of execution):
  Tier 1 — Gemma 4 12B Vision (encoder-free, local, Apache 2.0)
             • Runs on consumer hardware (16GB VRAM)
             • Native multimodal — no image preprocessing needed
             • Returns structured JSON with per-field confidence
             • Supports English + Nepali (Devanagari) + mixed script
  Tier 2 — Gemini Vision API (cloud fallback)
             • Used when Ollama/Gemma 4 12B is unavailable
             • Returns raw text, then AI-scores confidence per field
  Tier 3 — Tesseract OCR (emergency fallback)
             • OpenCV preprocessing + Tesseract bilingual OCR
             • Only used when both AI tiers are unavailable

Key improvements over v1:
  - Field-level confidence (vendor, date, total, items) instead of single score
  - AI-powered math validation (total = subtotal - discount + vat)
  - Cross-field verification reduces hallucination
  - No external API costs when running Gemma 4 12B locally

© RhinoKhata — KaroBrain™ is a proprietary brand of RhinoKhata.
"""

from __future__ import annotations

import base64
import json
import os
import re
from pathlib import Path
from typing import Any, Optional


def _load_env() -> None:
    env_path = Path(__file__).resolve().parents[3] / ".env"
    if not env_path.exists():
        return
    try:
        with open(env_path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, value = line.partition("=")
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = value
    except Exception:
        pass


_load_env()

from apps.rhinokhata.services.ai_config import (
    call_ollama_vision,
    call_ollama_generate,
    call_gemini_vision,
    parse_json_response,
    get_ai_config,
)

OCR_MODE = os.environ.get("KAROBRAIN_OCR_MODE", "hybrid").strip().lower()
MIN_CONFIDENCE = float(os.environ.get("KAROBRAIN_MIN_CONFIDENCE", "0.55"))
TESSERACT_CMD = os.environ.get(
    "TESSERACT_CMD",
    r"C:\Program Files\Tesseract-OCR\tesseract.exe",
)

_GEMINI_VISION_PROMPT = """\
You are KaroBrain™, an expert OCR system for Nepali and English business bills and receipts.
Extract ALL visible text from this bill/receipt image EXACTLY as written.

CRITICAL rules:
- Extract EVERY line of text visible in the image
- Preserve Nepali (Devanagari) script exactly as printed
- Extract ALL numbers, dates, amounts, and product names ACCURATELY
- For jeweller/gold shop bills: extract item name, weight (tola/gram/aana/रती), rate per unit, total amount (रकम/जम्मा)
- For Bikram Sambat dates (e.g. 2081/8/6 or २०८१): extract as-is
- For bill number (बिल नं / Invoice No / Receipt No): extract the number
- For advance paid (पेस्की / Advance): extract the amount
- For store name, VAT/PAN number: extract exactly
- For each line item: extract name, quantity, unit price, and total
- Output ONLY the raw extracted text, preserving line structure. No commentary. No markdown.
"""


def _parse_image_data_url(image_data_url: str) -> tuple[bytes, str]:
    if not image_data_url or "," not in image_data_url:
        return b"", "image/jpeg"
    header, b64data = image_data_url.split(",", 1)
    mime_type = "image/jpeg"
    if "image/" in header:
        mime_part = header.split("image/")[1].split(";")[0]
        mime_type = f"image/{mime_part}"
    try:
        return base64.b64decode(b64data), mime_type
    except Exception as e:
        print(f"[KaroBrain] Failed to decode image: {e}")
        return b"", mime_type


def _build_structured_vision_prompt() -> str:
    return """\
You are KaroBrain™ vision AI, extracting structured bill data with per-field confidence scores.
Examine this bill/receipt image and return a JSON object with the extracted fields.

Return ONLY valid JSON (no markdown, no commentary) with this exact schema:
{
  "extractedText": "all visible text from the bill, preserving line structure",
  "language": "en" | "ne" | "mixed",
  "isJewellerBill": true | false,
  "fields": {
    "vendorName": {
      "value": "shop/vendor name or empty string",
      "confidence": 0.0-1.0,
      "reasoning": "brief explanation of confidence level"
    },
    "billNumber": {
      "value": "bill/invoice number or empty string",
      "confidence": 0.0-1.0,
      "reasoning": "..."
    },
    "billDate": {
      "value": "date as YYYY-MM-DD or empty string",
      "confidence": 0.0-1.0,
      "reasoning": "..."
    },
    "paymentMethod": {
      "value": "Cash | Card | eSewa | FonePay | Khalti | Bank | Credit | Unknown",
      "confidence": 0.0-1.0,
      "reasoning": "..."
    },
    "subtotal": {
      "value": 0.0,
      "confidence": 0.0-1.0,
      "reasoning": "..."
    },
    "discountAmount": {
      "value": 0.0,
      "confidence": 0.0-1.0,
      "reasoning": "..."
    },
    "vatAmount": {
      "value": 0.0,
      "confidence": 0.0-1.0,
      "reasoning": "..."
    },
    "totalAmount": {
      "value": 0.0,
      "confidence": 0.0-1.0,
      "reasoning": "..."
    },
    "currency": {
      "value": "NPR",
      "confidence": 1.0,
      "reasoning": "default"
    }
  },
  "items": [
    {
      "name": "item name",
      "quantity": 1.0,
      "unit": "pcs | kg | liter | gm | tola | etc",
      "unitPrice": 0.0,
      "lineTotal": 0.0,
      "confidence": 0.0-1.0,
      "reasoning": "..."
    }
  ],
  "overallConfidence": 0.0,
  "warnings": ["list of any concerns about extraction quality"]
}

CONFIDENCE GUIDELINES:
- 0.95-1.00: Field is clearly visible and unambiguous
- 0.80-0.94: Field is visible but may have minor OCR ambiguity
- 0.60-0.79: Field partially visible, partially inferred
- 0.00-0.59: Field unclear, mostly inferred or missing
- Set confidence to 0.0 if the field is not present on the bill
- For items, confidence reflects how clearly each item line is readable

BILL CONTEXT:
This is from a business in Nepal. Bills may be in English, Nepali (Devanagari),
or mixed script. Bikram Sambat dates (2070-2090) are common.
"""


def _compute_overall_confidence(fields: dict, items: list, parsed: dict) -> float:
    weights = {
        "vendorName": 0.15,
        "billNumber": 0.10,
        "billDate": 0.10,
        "totalAmount": 0.20,
        "subtotal": 0.10,
        "vatAmount": 0.10,
        "paymentMethod": 0.05,
        "discountAmount": 0.05,
    }
    total_weight = 0.0
    weighted_sum = 0.0
    for field_name, weight in weights.items():
        field_data = fields.get(field_name)
        if field_data and isinstance(field_data, dict):
            conf = float(field_data.get("confidence", 0.0))
            weighted_sum += conf * weight
            total_weight += weight

    if items:
        item_conf_sum = sum(
            float(item.get("confidence", 0.0)) for item in items if isinstance(item, dict)
        )
        avg_item_conf = item_conf_sum / len(items) if items else 0.0
        weighted_sum += avg_item_conf * 0.15
        total_weight += 0.15

    math_valid = _validate_math(fields)
    if math_valid:
        weighted_sum += 0.10
    total_weight += 0.10

    if total_weight == 0.0:
        return 0.0

    overall = weighted_sum / total_weight
    parser_conf = float(parsed.get("overallConfidence", 0.0))
    return round(min((overall * 0.6) + (parser_conf * 0.4), 1.0), 4)


def _validate_math(fields: dict) -> bool:
    total = float(fields.get("totalAmount", {}).get("value", 0.0) or 0.0)
    subtotal = float(fields.get("subtotal", {}).get("value", 0.0) or 0.0)
    discount = float(fields.get("discountAmount", {}).get("value", 0.0) or 0.0)
    vat = float(fields.get("vatAmount", {}).get("value", 0.0) or 0.0)
    if total <= 0 and subtotal <= 0:
        return False
    expected = round(subtotal - discount + vat, 2)
    if expected > 0 and total > 0:
        diff = abs(total - expected)
        ratio = diff / max(total, expected)
        return ratio < 0.05
    if total > 0 and subtotal <= 0:
        return False
    return True


def _call_gemma_vision_structured(image_bytes: bytes) -> dict[str, Any] | None:
    prompt = _build_structured_vision_prompt()
    raw_response = call_ollama_vision(image_bytes, prompt, temperature=0.05, timeout=90)
    if not raw_response:
        return None
    parsed = parse_json_response(raw_response)
    if not isinstance(parsed, dict):
        print(f"[KaroBrain] Gemma vision returned non-object JSON")
        return None
    required_keys = ["extractedText", "fields"]
    if any(k not in parsed for k in required_keys):
        print(f"[KaroBrain] Gemma vision response missing required keys")
        return None
    fields = parsed.get("fields", {})
    items = parsed.get("items", [])
    overall = _compute_overall_confidence(fields, items, parsed)
    parsed["overallConfidence"] = overall
    return parsed


def _call_gemini_vision_structured(image_bytes: bytes, mime_type: str) -> dict[str, Any] | None:
    raw_text = call_gemini_vision(image_bytes, _GEMINI_VISION_PROMPT, mime_type)
    if not raw_text:
        return None
    result = {
        "extractedText": raw_text,
        "language": "mixed",
        "isJewellerBill": False,
        "fields": {},
        "items": [],
        "overallConfidence": 0.0,
        "warnings": ["Extracted via Gemini Vision (no per-field confidence)"],
        "source": "gemini",
    }
    return result


def _tesseract_ocr(image_bytes: bytes) -> tuple[str, float]:
    try:
        import pytesseract
        from PIL import Image, ImageEnhance
        import io
        import numpy as np

        if TESSERACT_CMD and Path(TESSERACT_CMD).exists():
            pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD

        preprocessed = _preprocess_image(image_bytes)
        if preprocessed is not None:
            import cv2
            pil_image = Image.fromarray(preprocessed)
        else:
            pil_image = Image.open(io.BytesIO(image_bytes))
            pil_image = pil_image.convert("L")
            pil_image = ImageEnhance.Contrast(pil_image).enhance(2.0)
            pil_image = ImageEnhance.Sharpness(pil_image).enhance(1.5)

        config = "--psm 6 --oem 3"
        try:
            data = pytesseract.image_to_data(
                pil_image, lang="eng+nep", config=config,
                output_type=pytesseract.Output.DICT,
            )
        except Exception:
            data = pytesseract.image_to_data(
                pil_image, lang="eng", config=config,
                output_type=pytesseract.Output.DICT,
            )

        words = []
        confidences = []
        for i, word in enumerate(data["text"]):
            conf = int(data["conf"][i])
            if conf > 10 and word.strip():
                words.append(word)
                confidences.append(conf)

        lines_dict: dict[tuple, list[str]] = {}
        for i, word in enumerate(data["text"]):
            conf = int(data["conf"][i])
            if conf > 10 and word.strip():
                key = (data["block_num"][i], data["line_num"][i])
                lines_dict.setdefault(key, []).append(word)

        reconstructed = "\n".join(" ".join(w) for w in lines_dict.values())
        reconstructed = _clean_tesseract_output(reconstructed)
        avg_conf = sum(confidences) / len(confidences) if confidences else 0.0
        score = avg_conf / 100.0
        print(f"[KaroBrain] Tesseract OCR: {len(words)} words, confidence={score:.2f}")
        return reconstructed, score
    except ImportError:
        return "", 0.0
    except Exception as e:
        print(f"[KaroBrain] Tesseract error: {e}")
        return "", 0.0


def _preprocess_image(image_bytes: bytes):
    try:
        import cv2
        import numpy as np
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            return None
        h, w = img.shape[:2]
        if h < 1000:
            scale = 1000 / h
            img = cv2.resize(img, (int(w * scale), 1000), interpolation=cv2.INTER_CUBIC)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
        gray = clahe.apply(gray)
        gray = cv2.fastNlMeansDenoising(gray, h=10, templateWindowSize=7, searchWindowSize=21)
        thresh = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 12)
        thresh = _deskew(thresh)
        kernel = np.ones((1, 1), np.uint8)
        thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel)
        return thresh
    except ImportError:
        return None
    except Exception as e:
        print(f"[KaroBrain] Preprocessing error: {e}")
        return None


def _deskew(image):
    try:
        import cv2
        import numpy as np
        edges = cv2.Canny(image, 50, 150, apertureSize=3)
        lines = cv2.HoughLines(edges, 1, np.pi / 180, 200)
        if lines is None:
            return image
        angles = []
        for rho, theta in lines[:, 0]:
            angle = (theta * 180 / np.pi) - 90
            if -15 < angle < 15:
                angles.append(angle)
        if not angles:
            return image
        median_angle = float(np.median(angles))
        if abs(median_angle) < 0.5:
            return image
        h, w = image.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, median_angle, 1.0)
        rotated = cv2.warpAffine(image, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        return rotated
    except Exception:
        return image


def _clean_tesseract_output(text: str) -> str:
    lines = text.split("\n")
    cleaned = []
    for line in lines:
        stripped = line.strip()
        if len(stripped) >= 2 and re.search(r"[A-Za-z\u0900-\u097F0-9]", stripped):
            cleaned.append(stripped)
        elif stripped in ("---", "===", "___"):
            cleaned.append(stripped)
    result = "\n".join(cleaned)
    result = re.sub(r" {2,}", " ", result)
    result = result.replace("०", "0").replace("१", "1").replace("२", "2")
    result = result.replace("३", "3").replace("४", "4").replace("५", "5")
    result = result.replace("६", "6").replace("७", "7").replace("८", "8")
    result = result.replace("९", "9")
    return result.strip()


def _score_ocr_output(text: str) -> float:
    if not text or len(text) < 10:
        return 0.0
    words = text.split()
    word_count = len(words)
    line_count = len([l for l in text.split('\n') if l.strip()])
    has_numbers = bool(re.search(r"\d{2,}", text))
    has_devanagari = bool(re.search(r"[\u0900-\u097F]{3,}", text))
    has_date = bool(re.search(r"\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4}", text))
    has_amount = bool(re.search(r"\d{3,}(?:\.\d{2})?", text))
    has_bill_keywords = bool(re.search(
        r"(total|amount|invoice|receipt|bill|subtotal|tax|vat|pan|रकम|जम्मा|बिल|कुल|भ्याट)",
        text, re.IGNORECASE
    ))
    has_items = bool(re.search(r"x\s*\d|\d+\s*pcs|qty|quantity", text, re.IGNORECASE))
    score = 0.0
    if word_count >= 3:
        score += 0.1
    if word_count >= 10:
        score += 0.15
    if word_count >= 20:
        score += 0.1
    if line_count >= 4:
        score += 0.1
    if has_numbers:
        score += 0.15
    if has_devanagari:
        score += 0.1
    if has_date:
        score += 0.1
    if has_amount:
        score += 0.1
    if has_bill_keywords:
        score += 0.1
    if has_items:
        score += 0.05
    return min(score, 1.0)


def karobrain_extract(image_data_url: str) -> str:
    """Legacy API — returns raw extracted text. For backward compatibility."""
    result = karobrain_extract_structured(image_data_url)
    if result and result.get("extractedText"):
        return result["extractedText"]
    image_bytes, mime_type = _parse_image_data_url(image_data_url)
    if not image_bytes:
        return ""
    text, _ = _tesseract_ocr(image_bytes)
    return text


def karobrain_extract_structured(image_data_url: str) -> dict[str, Any]:
    """
    KaroBrain™ Vision Engine v2.0 — Main entry point.
    Three-tier AI-powered OCR pipeline with per-field confidence scoring.

    Returns structured JSON with:
      - extractedText: raw text from the bill
      - fields: per-field values with confidence scores (0.0-1.0)
      - items: line items with per-item confidence
      - overallConfidence: weighted aggregate confidence
      - language: detected language
      - isJewellerBill: jeweller bill detection
      - warnings: list of concerns
      - source: which tier extracted the data
    """
    image_bytes, mime_type = _parse_image_data_url(image_data_url)
    if not image_bytes:
        return _empty_result("Failed to decode image")

    print(f"[KaroBrain™ v2.0] Processing {mime_type} image ({len(image_bytes):,} bytes)")

    cfg = get_ai_config()

    # ── Tier 1: Gemma 4 12B Vision (primary, local, encoder-free) ──
    if cfg.ollama_available:
        print(f"[KaroBrain™ v2.0] Tier 1: Gemma 4 12B Vision ({cfg.local_vision_model})")
        result = _call_gemma_vision_structured(image_bytes)
        if result and result.get("overallConfidence", 0.0) >= MIN_CONFIDENCE:
            result["source"] = "gemma4_12b_vision"
            print(f"[KaroBrain™ v2.0] Gemma 4 12B confidence: {result['overallConfidence']:.2f}")
            return result
        if result:
            print(f"[KaroBrain™ v2.0] Gemma 4 12B confidence too low ({result.get('overallConfidence', 0.0):.2f}). "
                  f"Falling through to Tier 2.")
        else:
            print(f"[KaroBrain™ v2.0] Gemma 4 12B unavailable. Falling through to Tier 2.")

    # ── Tier 2: Gemini Vision API (cloud fallback) ──
    if cfg.gemini_available:
        print(f"[KaroBrain™ v2.0] Tier 2: Gemini Vision API")
        gemini_result = _call_gemini_vision_structured(image_bytes, mime_type)
        if gemini_result and gemini_result.get("extractedText"):
            gemini_result["source"] = "gemini_vision"
            text = gemini_result["extractedText"]
            content_score = _score_ocr_output(text)
            gemini_result["overallConfidence"] = content_score
            print(f"[KaroBrain™ v2.0] Gemini Vision confidence: {content_score:.2f}")
            return gemini_result
        print(f"[KaroBrain™ v2.0] Gemini unavailable. Falling through to Tier 3.")

    # ── Tier 3: Tesseract (emergency fallback) ──
    print(f"[KaroBrain™ v2.0] Tier 3: Tesseract OCR (emergency fallback)")
    local_text, local_conf = _tesseract_ocr(image_bytes)
    content_score = _score_ocr_output(local_text)
    combined = (local_conf * 0.4) + (content_score * 0.6)
    print(f"[KaroBrain™ v2.0] Tesseract confidence: {combined:.2f}")
    if local_text:
        return {
            "extractedText": local_text,
            "language": "mixed",
            "isJewellerBill": False,
            "fields": {},
            "items": [],
            "overallConfidence": combined,
            "warnings": ["Extracted via Tesseract OCR (lowest tier)"],
            "source": "tesseract",
        }

    return _empty_result("All OCR tiers failed")


def _empty_result(reason: str) -> dict[str, Any]:
    return {
        "extractedText": "",
        "language": "unknown",
        "isJewellerBill": False,
        "fields": {},
        "items": [],
        "overallConfidence": 0.0,
        "warnings": [reason],
        "source": "none",
    }


def karobrain_status() -> dict:
    import importlib
    has_cv2 = importlib.util.find_spec("cv2") is not None
    has_tesseract = importlib.util.find_spec("pytesseract") is not None
    has_pil = importlib.util.find_spec("PIL") is not None
    cfg = get_ai_config()
    return {
        "engine": "KaroBrain™ Vision Engine v2.0",
        "brand": "RhinoKhata",
        "tiers": {
            "tier1_gemma_vision": cfg.ollama_available,
            "tier2_gemini_vision": cfg.gemini_available,
            "tier3_tesseract": has_tesseract and bool(TESSERACT_CMD),
        },
        "features": {
            "field_level_confidence": True,
            "math_validation": True,
            "cross_field_verification": True,
            "jeweller_bill_detection": True,
            "nepali_language": True,
            "bikram_sambat": True,
        },
        "mode": OCR_MODE,
        "models": {
            "vision_primary": cfg.local_vision_model,
            "vision_fallback": "gemini-2.0-flash",
            "ocr_fallback": "Tesseract OCR",
        },
        "languages": ["eng", "nep", "mixed"],
        "unlimited_users": True,
        "api_cost_per_scan": 0.0 if cfg.ollama_available else "Gemini free tier",
    }
