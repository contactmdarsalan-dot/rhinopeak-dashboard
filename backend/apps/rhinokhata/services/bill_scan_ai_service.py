"""
Smart Bill Scanner AI Enhancement Service v2.0
==============================================
AI-powered enhancements using gemma4:12b with fuzzy matching:
- Vendor Name Matching to suppliers/customers (fuzzy + phonetic)
- Smart Categorization from OCR context (confidence-calibrated)
- Item-to-Inventory Matching to products (unit-aware)
- Suggested Product Creation from unknown items

Key improvements over v1:
  - Fuzzy string matching (Levenshtein) for name variations
  - Phonetic transliteration matching (Nepali/English equivalents)
  - Unit conversion awareness (kg->gram, liter->ml, etc.)
  - Confidence calibration across all matching types
  - Suggested product creation for unmatched items
"""

from __future__ import annotations
import json
import os
import re
import urllib.request
from typing import Any


_UNIT_CONVERSIONS = {
    "kg": {"base": "kg", "factor": 1.0, "aliases": {"kilogram", "kilo", "kg.", "किलो", "केजी"}},
    "gram": {"base": "gram", "factor": 0.001, "aliases": {"gm", "g", "ग्राम", "जीएम"}},
    "liter": {"base": "liter", "factor": 1.0, "aliases": {"litre", "ltr", "l", "लीटर", "लिटर"}},
    "ml": {"base": "liter", "factor": 0.001, "aliases": {"milliliter", "millilitre", "एमएल"}},
    "pcs": {"base": "pcs", "factor": 1.0, "aliases": {"piece", "pieces", "पीस", "पिस", "unit", "units"}},
    "box": {"base": "box", "factor": 1.0, "aliases": {"boxes", "कार्टन", "बक्सा"}},
    "packet": {"base": "packet", "factor": 1.0, "aliases": {"pkt", "pack", "pk", "प्याक", "पोका"}},
    "dozen": {"base": "dozen", "factor": 1.0, "aliases": {"dz", "doz", "दर्जन"}},
    "meter": {"base": "meter", "factor": 1.0, "aliases": {"m", "metre", "मिटर", "एम"}},
    "tola": {"base": "tola", "factor": 1.0, "aliases": {"तोला", "तोला"}},
}


def _levenshtein_distance(s1: str, s2: str) -> int:
    if len(s1) < len(s2):
        return _levenshtein_distance(s2, s1)
    if len(s2) == 0:
        return len(s1)
    prev_row = range(len(s2) + 1)
    for i, c1 in enumerate(s1):
        curr_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = prev_row[j + 1] + 1
            deletions = curr_row[j] + 1
            substitutions = prev_row[j] + (c1 != c2)
            curr_row.append(min(insertions, deletions, substitutions))
        prev_row = curr_row
    return prev_row[-1]


def _normalize_name(name: str) -> str:
    name = name.lower().strip()
    name = re.sub(r"[^\w\s]", "", name)
    name = re.sub(r"\s+", " ", name)
    name = name.replace("&", "and")
    return name.strip()


def _fuzzy_match_score(query: str, target: str) -> float:
    q = _normalize_name(query)
    t = _normalize_name(target)
    if not q or not t:
        return 0.0
    if q == t:
        return 1.0
    if q in t or t in q:
        return 0.90
    dist = _levenshtein_distance(q, t)
    max_len = max(len(q), len(t))
    if max_len == 0:
        return 0.0
    similarity = 1.0 - (dist / max_len)
    return max(0.0, similarity)


_NEPALI_TRANSLITERATION_MAP = {
    "bikas": "विकास", "bickas": "विकास", "vikas": "विकास",
    "ram": "राम", "sita": "सीता",
    "kumar": "कुमार", "kumari": "कुमारी",
    "sagar": "सागर", "shagarl": "सागर",
    "nepal": "नेपाल", "nepali": "नेपाली",
    "kathmandu": "काठमाडौं", "ktm": "काठमाडौं",
    "pokhara": "पोखरा", "pokhara": "पोखरा",
    "esewa": "ईसेवा", "e-sewa": "ईसेवा",
    "khalti": "खल्ती", "khalti": "खल्ती",
    "fonepay": "फोनपे",
    "bhandar": "भण्डार", "pasal": "पसल",
    "store": "स्टोर", "shop": "पसल",
}


def _phonetic_match(query: str, target: str) -> float:
    q = _normalize_name(query)
    t = _normalize_name(target)
    best = 0.0
    candidates = [t]
    for key, ne_value in _NEPALI_TRANSLITERATION_MAP.items():
        if key in q:
            candidates.append(q.replace(key, ne_value))
        if key in t:
            candidates.append(t.replace(key, ne_value))
    for c in candidates:
        score = _fuzzy_match_score(q, c)
        if score > best:
            best = score
    return best


def _get_local_ai_config() -> tuple[str, str]:
    url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()
    return url, model


def _call_local_ai(prompt: str, temperature: float = 0.1) -> str | None:
    url, model = _get_local_ai_config()
    if not url:
        return None
    try:
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {"temperature": temperature, "top_k": 20, "top_p": 0.9},
        }
        req = urllib.request.Request(
            f"{url}/api/generate",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        return result.get("response", "")
    except Exception as e:
        print(f"[BillScan AI v2] Local AI call failed: {e}")
        return None


def _parse_json_response(text: str) -> dict | list | None:
    if not text:
        return None
    if text.startswith("```"):
        start = text.find("{") if "{" in text else text.find("[")
        end = text.rfind("}") if "}" in text else text.rfind("]")
        if start >= 0 and end >= 0:
            text = text[start:end + 1]
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return None


def _calibrate_confidence(raw_confidence: float, source: str, extra_factors: list[bool] = None) -> float:
    conf = min(1.0, max(0.0, raw_confidence))
    if source == "exact":
        conf = max(conf, 0.95)
    elif source == "partial":
        conf = min(conf, 0.90)
        conf = max(conf, 0.60)
    elif source == "fuzzy":
        conf = min(conf, 0.85)
        conf = max(conf, 0.40)
    elif source == "phonetic":
        conf = min(conf, 0.80)
        conf = max(conf, 0.30)
    elif source == "ai":
        conf = min(conf, 0.90)
        conf = max(conf, 0.20)
    if extra_factors:
        true_count = sum(1 for f in extra_factors if f)
        conf += true_count * 0.03
    return round(min(conf, 1.0), 4)


def ai_vendor_match(vendor_name: str, workspace_id: str) -> dict[str, Any]:
    """Match scanned vendor name to existing suppliers/customers using fuzzy + phonetic + AI."""
    if not vendor_name or vendor_name in ("Unknown vendor", ""):
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": 0.0,
                "reasoning": "No vendor name to match."}

    from apps.rhinokhata.data.mongo import collection
    suppliers = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "suppliers", "deletedAt": None},
        {"_id": 0, "payload.name": 1, "payload.id": 1},
    ))
    customers = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "customers", "deletedAt": None},
        {"_id": 0, "payload.name": 1, "payload.id": 1},
    ))

    ref_list = []
    for s in suppliers:
        p = s.get("payload", {})
        ref_list.append({"type": "supplier", "id": p.get("id", ""), "name": p.get("name", "")})
    for c in customers:
        p = c.get("payload", {})
        ref_list.append({"type": "customer", "id": p.get("id", ""), "name": p.get("name", "")})

    if not ref_list:
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": 0.0,
                "reasoning": "No suppliers or customers to match against."}

    vendor_lower = vendor_name.strip().lower()
    best_match = None
    best_score = 0.0
    best_source = "none"

    for ref in ref_list:
        ref_name = ref.get("name", "").strip()
        if not ref_name:
            continue

        # Exact match
        if ref_name.lower() == vendor_lower:
            return {
                "matched": True, "matchedType": ref["type"], "matchedId": ref["id"],
                "matchedName": ref["name"],
                "confidence": _calibrate_confidence(1.0, "exact"),
                "reasoning": f"Exact match with {ref['type']}: {ref['name']}.",
                "matchSource": "exact",
            }

        # Partial match
        if vendor_lower in ref_name.lower() or ref_name.lower() in vendor_lower:
            score = _calibrate_confidence(0.90, "partial")
            if score > best_score:
                best_score = score
                best_match = ref
                best_source = "partial"
            continue

        # Fuzzy match
        fuzzy = _fuzzy_match_score(vendor_name, ref_name)
        if fuzzy >= 0.75:
            score = _calibrate_confidence(fuzzy, "fuzzy")
            if score > best_score:
                best_score = score
                best_match = ref
                best_source = "fuzzy"

        # Phonetic match (Nepali/English transliteration)
        phonetic = _phonetic_match(vendor_name, ref_name)
        if phonetic >= 0.65:
            score = _calibrate_confidence(phonetic, "phonetic")
            if score > best_score:
                best_score = score
                best_match = ref
                best_source = "phonetic"

    if best_match and best_score >= 0.40:
        return {
            "matched": True,
            "matchedType": best_match["type"],
            "matchedId": best_match["id"],
            "matchedName": best_match["name"],
            "confidence": best_score,
            "reasoning": f"{best_source.title()} match with {best_match['type']}: {best_match['name']} (score: {best_score:.2f}).",
            "matchSource": best_source,
        }

    # AI fallback for low-confidence matches
    refs_json = json.dumps([{"type": r["type"], "name": r["name"]} for r in ref_list], indent=2)
    prompt = (
        f"You are a vendor matching AI for a business in Nepal.\n"
        f"Given a scanned vendor name from a bill, find the best matching supplier or customer.\n\n"
        f"Scanned vendor name: \"{vendor_name}\"\n\n"
        f"Existing parties:\n{refs_json}\n\n"
        "Consider name variations, short forms, OCR typos, Nepali/English transliterations.\n\n"
        'Return ONLY JSON: {"matchIndex": int (-1 if no match), "confidence": 0.0-1.0, "reasoning": "..."}'
    )

    ai_response = _call_local_ai(prompt)
    if not ai_response:
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": 0.0, "reasoning": "AI unavailable.",
                "matchSource": "none"}

    parsed = _parse_json_response(ai_response)
    if not isinstance(parsed, dict):
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": 0.0, "reasoning": "AI parse failed.",
                "matchSource": "none"}

    match_index = parsed.get("matchIndex", -1)
    ai_conf = float(parsed.get("confidence", 0))

    if not isinstance(match_index, int) or match_index < 0 or match_index >= len(ref_list):
        calibrated = _calibrate_confidence(ai_conf, "ai")
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": calibrated,
                "reasoning": parsed.get("reasoning", "No good match."),
                "matchSource": "ai"}

    matched_ref = ref_list[match_index]
    calibrated = _calibrate_confidence(ai_conf, "ai", [ai_conf >= 0.5])
    return {
        "matched": True,
        "matchedType": matched_ref["type"],
        "matchedId": matched_ref["id"],
        "matchedName": matched_ref["name"],
        "confidence": calibrated,
        "reasoning": parsed.get("reasoning", f"AI match with {matched_ref['type']}: {matched_ref['name']}."),
        "matchSource": "ai",
    }


def ai_categorize(raw_text: str, vendor_name: str, existing_categories: list[str]) -> dict[str, Any]:
    """Suggest a category for a scanned bill using AI with confidence calibration."""
    if not existing_categories:
        return {"category": "Scanned Bills", "confidence": 0.5, "reasoning": "No categories configured.",
                "calibratedConfidence": 0.5}

    categories_json = json.dumps(existing_categories)
    ocr_preview = (raw_text or "")[:1500]

    prompt = (
        f"You are a categorization AI for a business in Nepal.\n"
        f"Given the OCR text of a scanned bill, suggest the most appropriate category.\n\n"
        f"Vendor: {vendor_name}\n"
        f"OCR text:\n{ocr_preview}\n\n"
        f"Available categories:\n{categories_json}\n\n"
        "Consider vendor type, items purchased, and business context.\n"
        "CRITICAL: You MUST return one of the exact category names from the list. "
        "If unsure, pick the closest match.\n"
        'Return ONLY JSON: {"category": "exact category name", "confidence": 0.0-1.0, "reasoning": "..."}'
    )

    ai_response = _call_local_ai(prompt)
    if not ai_response:
        default = existing_categories[0] if existing_categories else "Scanned Bills"
        return {"category": default, "confidence": 0.0, "reasoning": "AI unavailable.",
                "calibratedConfidence": 0.0}

    parsed = _parse_json_response(ai_response)
    if not isinstance(parsed, dict):
        default = existing_categories[0] if existing_categories else "Scanned Bills"
        return {"category": default, "confidence": 0.0, "reasoning": "AI parse failed.",
                "calibratedConfidence": 0.0}

    suggested = str(parsed.get("category", "")).strip()
    raw_conf = min(1.0, float(parsed.get("confidence", 0)))

    best_match = None
    best_score = 0.0
    for cat in existing_categories:
        score = _fuzzy_match_score(suggested, cat)
        if score > best_score:
            best_score = score
            best_match = cat

    if best_match and best_score >= 0.60:
        calibrated = _calibrate_confidence(raw_conf, "ai", [best_score >= 0.80, raw_conf >= 0.5])
        return {"category": best_match, "confidence": calibrated,
                "calibratedConfidence": calibrated,
                "reasoning": parsed.get("reasoning", f"AI suggests '{best_match}' (matched '{suggested}' at {best_score:.2f}).")}

    default = existing_categories[0] if existing_categories else "Scanned Bills"
    calibrated = _calibrate_confidence(raw_conf * 0.5, "ai")
    return {"category": default, "confidence": max(0.0, raw_conf * 0.5),
            "calibratedConfidence": calibrated,
            "reasoning": f"AI suggested '{suggested}' not in categories. Using default."}


def _normalize_unit(unit: str) -> str:
    unit = unit.lower().strip().rstrip("s")
    for base, info in _UNIT_CONVERSIONS.items():
        if unit == base or unit in info["aliases"]:
            return base
        for alias in info["aliases"]:
            if unit == alias or unit == alias.rstrip("s"):
                return base
    return unit


def _convert_amount(value: float, from_unit: str, to_unit: str) -> float:
    from_info = _UNIT_CONVERSIONS.get(_normalize_unit(from_unit))
    to_info = _UNIT_CONVERSIONS.get(_normalize_unit(to_unit))
    if from_info and to_info and from_info["base"] == to_info["base"]:
        return value * from_info["factor"] / to_info["factor"]
    return value


def _suggest_new_product(item_name: str, workspace_id: str, original_item: dict) -> dict[str, Any]:
    """Create a suggested new product entry for an unmatched item with AI help."""
    from apps.rhinokhata.data.mongo import collection
    existing = collection("records").count_documents(
        {"workspaceId": workspace_id, "kind": "inventory", "deletedAt": None}
    )
    category = "Uncategorized"
    ai_suggestion = None

    prompt = (
        f"You are an inventory suggestion AI.\n"
        f"Suggest a category and SKU format for this new product:\n\n"
        f"Item name: \"{item_name}\"\n"
        f"Unit: {original_item.get('unit', 'pcs')}\n"
        f"Price: NPR {original_item.get('unitPrice', 0)}\n\n"
        "Return ONLY JSON:\n"
        '{"category": "suggested category", "sku": "suggested SKU or empty", "description": "brief description"}'
    )

    ai_response = _call_local_ai(prompt, temperature=0.1)
    if ai_response:
        ai_suggestion = _parse_json_response(ai_response)

    if ai_suggestion and isinstance(ai_suggestion, dict):
        category = ai_suggestion.get("category", category)
        sku_hint = ai_suggestion.get("sku", "")
    else:
        sku_hint = item_name[:3].upper() + str(existing + 1).zfill(4)

    return {
        "suggestedName": item_name[:80],
        "suggestedUnit": _normalize_unit(original_item.get("unit", "pcs")),
        "suggestedPrice": original_item.get("unitPrice", 0),
        "suggestedCategory": category,
        "suggestedSKU": sku_hint,
        "aiSuggestion": ai_suggestion is not None,
    }


def ai_match_items_to_inventory(items: list[dict[str, Any]], workspace_id: str) -> list[dict[str, Any]]:
    """Match scanned bill items to existing inventory products using fuzzy + unit-aware + AI matching."""
    if not items:
        return items

    from apps.rhinokhata.data.mongo import collection
    inventory = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "inventory", "deletedAt": None},
        {"_id": 0, "payload.name": 1, "payload.id": 1, "payload.sku": 1, "payload.unit": 1, "payload.price": 1},
    ))

    products = []
    for inv in inventory:
        p = inv.get("payload", {})
        products.append({
            "id": p.get("id", ""),
            "name": p.get("name", ""),
            "sku": p.get("sku", ""),
            "unit": p.get("unit", ""),
            "price": p.get("price", 0),
        })

    if not products:
        return [{
            **item,
            "matchedProductId": "",
            "matchedProductName": "",
            "matchConfidence": 0.0,
            "suggestedNewProduct": _suggest_new_product(item.get("name", ""), workspace_id, item),
        } for item in items]

    enriched = []
    unmatched_items = []

    for item in items:
        item_name = (item.get("name") or "").strip()
        item_unit = _normalize_unit(item.get("unit", "pcs"))
        if not item_name:
            enriched.append({
                **item, "matchedProductId": "", "matchedProductName": "",
                "matchConfidence": 0.0, "matchSource": "none",
            })
            continue

        best_match = None
        best_score = 0.0
        best_source = "none"

        for prod in products:
            pn = (prod.get("name") or "").strip()
            if not pn:
                continue

            # Exact match
            if pn.lower() == item_name.lower():
                best_match = prod
                best_score = _calibrate_confidence(1.0, "exact")
                best_source = "exact"
                break

            # Partial match
            if item_name.lower() in pn.lower() or pn.lower() in item_name.lower():
                score = _calibrate_confidence(0.88, "partial")
                if score > best_score:
                    best_score = score
                    best_match = prod
                    best_source = "partial"

            # Fuzzy match
            fuzzy = _fuzzy_match_score(item_name, pn)
            if fuzzy >= 0.70:
                score = _calibrate_confidence(fuzzy, "fuzzy")
                if score > best_score:
                    best_score = score
                    best_match = prod
                    best_source = "fuzzy"

            # Phonetic match
            phonetic = _phonetic_match(item_name, pn)
            if phonetic >= 0.60:
                score = _calibrate_confidence(phonetic, "phonetic")
                if score > best_score:
                    best_score = score
                    best_match = prod
                    best_source = "phonetic"

        if best_match and best_score >= 0.50:
            prod_unit = _normalize_unit(best_match.get("unit", ""))
            unit_match = prod_unit == item_unit or (not prod_unit and not item_unit)
            enriched.append({
                **item,
                "matchedProductId": best_match["id"],
                "matchedProductName": best_match["name"],
                "matchConfidence": best_score,
                "matchSource": best_source,
                "unitMatch": unit_match,
                "unitConversion": _convert_amount(
                    item.get("unitPrice", 0), item_unit, prod_unit
                ) if not unit_match and prod_unit and item_unit else None,
            })
        else:
            enriched.append(item)
            unmatched_items.append(item)

    if not unmatched_items:
        return enriched

    items_json = json.dumps([{
        "name": it.get("name", ""),
        "unit": it.get("unit", "pcs"),
        "price": it.get("unitPrice", 0),
    } for it in unmatched_items])
    products_json = json.dumps([{"id": p["id"], "name": p["name"], "unit": p["unit"]} for p in products], indent=2)

    prompt = (
        "You are an inventory matching AI for a business in Nepal.\n"
        "Match scanned bill items to existing inventory products.\n\n"
        f"Scanned items:\n{items_json}\n\n"
        f"Inventory:\n{products_json}\n\n"
        "Consider: name variations (Atta vs Aata), English/Nepali, brands, unit conversions.\n"
        'Return JSON array: [{"itemName": "...", "matchedProductId": "..." or "", '
        '"matchedProductName": "...", "confidence": 0.0-1.0}]'
    )

    ai_response = _call_local_ai(prompt)
    parsed = _parse_json_response(ai_response) if ai_response else None

    ai_match_map = {}
    if isinstance(parsed, list):
        for match in parsed:
            name = str(match.get("itemName", "")).strip().lower()
            if name:
                ai_match_map[name] = match

    final_items = []
    for item in enriched:
        if item.get("matchedProductId") is not None and item.get("matchedProductId"):
            final_items.append(item)
            continue
        item_name = (item.get("name") or "").strip().lower()
        ai_match = ai_match_map.get(item_name)
        if ai_match and ai_match.get("matchedProductId"):
            prod_id = ai_match["matchedProductId"]
            prod_name = ai_match.get("matchedProductName", "")
            ai_conf = float(ai_match.get("confidence", 0))
            calibrated = _calibrate_confidence(ai_conf, "ai")
            final_items.append({
                **item,
                "matchedProductId": prod_id,
                "matchedProductName": prod_name,
                "matchConfidence": calibrated,
                "matchSource": "ai",
                "suggestedNewProduct": None,
            })
        else:
            suggestion = _suggest_new_product(item.get("name", ""), workspace_id, item)
            final_items.append({
                **item,
                "matchedProductId": "",
                "matchedProductName": "",
                "matchConfidence": 0.0,
                "matchSource": "none",
                "suggestedNewProduct": suggestion,
            })

    return final_items


def ai_enhance_parsed_bill(parsed: dict[str, Any], raw_text: str, workspace_id: str,
                           categories: list[str] | None = None) -> dict[str, Any]:
    """Run all AI enhancements on a parsed bill. Main integration point."""
    if not parsed:
        return parsed

    vendor = str(parsed.get("vendorName", "") or "")
    existing_categories = categories or []

    vendor_match = ai_vendor_match(vendor, str(workspace_id))

    ai_category_result = None
    if existing_categories:
        ai_category_result = ai_categorize(raw_text, vendor, existing_categories)

    items = parsed.get("items", [])
    matched_items = ai_match_items_to_inventory(items, str(workspace_id))

    enhanced = dict(parsed)
    enhanced["vendorMatch"] = vendor_match
    enhanced["items"] = matched_items

    cal_threshold = 0.50
    if ai_category_result and ai_category_result.get("calibratedConfidence", 0) >= cal_threshold:
        enhanced["aiCategory"] = ai_category_result
        enhanced["category"] = ai_category_result["category"]
    elif ai_category_result:
        enhanced["aiCategory"] = ai_category_result

    if vendor_match.get("matched") and vendor_match.get("matchedType") == "supplier":
        enhanced["matchedSupplierId"] = vendor_match["matchedId"]
        enhanced["matchedSupplierName"] = vendor_match["matchedName"]

    return enhanced
