"""
Smart Bill Scanner AI Enhancement Service
=========================================
AI-powered enhancements using gemma4:12b:
- Vendor Name Matching to suppliers/customers
- Smart Categorization from OCR context
- Item-to-Inventory Matching to products
"""

from __future__ import annotations
import json
import os
import urllib.request
from typing import Any
from apps.rhinopeak.data.mongo import collection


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
        print(f"[BillScan AI] Local AI call failed: {e}")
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


def ai_vendor_match(vendor_name: str, workspace_id: str) -> dict[str, Any]:
    """Match scanned vendor name to existing suppliers/customers using AI."""
    if not vendor_name or vendor_name in ("Unknown vendor", ""):
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": 0.0,
                "reasoning": "No vendor name to match."}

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
    for ref in ref_list:
        ref_name = ref.get("name", "").strip().lower()
        if ref_name == vendor_lower:
            return {"matched": True, "matchedType": ref["type"], "matchedId": ref["id"],
                    "matchedName": ref["name"], "confidence": 1.0,
                    "reasoning": f"Exact match with {ref['type']}: {ref['name']}."}
        if ref_name and (vendor_lower in ref_name or ref_name in vendor_lower):
            return {"matched": True, "matchedType": ref["type"], "matchedId": ref["id"],
                    "matchedName": ref["name"], "confidence": 0.9,
                    "reasoning": f"Partial name match with {ref['type']}: {ref['name']}."}

    refs_json = json.dumps([{"type": r["type"], "name": r["name"]} for r in ref_list], indent=2)
    prompt = (
        f"You are a vendor matching AI for a business in Nepal.\n"
        f"Given a scanned vendor name from a bill, find the best matching supplier or customer.\n\n"
        f"Scanned vendor name: \"{vendor_name}\"\n\n"
        f"Existing parties:\n{refs_json}\n\n"
        "Consider name variations, short forms, minor OCR typos, and Nepali/English equivalents.\n\n"
        'Return ONLY JSON: {"matchIndex": int (-1 if no match), "confidence": 0.0-1.0, "reasoning": "..."}'
    )

    ai_response = _call_local_ai(prompt)
    if not ai_response:
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": 0.0, "reasoning": "AI unavailable."}

    parsed = _parse_json_response(ai_response)
    if not isinstance(parsed, dict):
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": 0.0, "reasoning": "AI parse failed."}

    match_index = parsed.get("matchIndex", -1)
    confidence = float(parsed.get("confidence", 0))

    if not isinstance(match_index, int) or match_index < 0 or match_index >= len(ref_list):
        return {"matched": False, "matchedType": None, "matchedId": None,
                "matchedName": None, "confidence": max(0.0, confidence),
                "reasoning": parsed.get("reasoning", "No good match.")}

    matched_ref = ref_list[match_index]
    return {
        "matched": True,
        "matchedType": matched_ref["type"],
        "matchedId": matched_ref["id"],
        "matchedName": matched_ref["name"],
        "confidence": min(1.0, confidence),
        "reasoning": parsed.get("reasoning", f"AI match with {matched_ref['type']}: {matched_ref['name']}."),
    }


def ai_categorize(raw_text: str, vendor_name: str, existing_categories: list[str]) -> dict[str, Any]:
    """Suggest a category for a scanned bill using AI."""
    if not existing_categories:
        return {"category": "Scanned Bills", "confidence": 0.5, "reasoning": "No categories configured."}

    categories_json = json.dumps(existing_categories)
    ocr_preview = (raw_text or "")[:1500]

    prompt = (
        f"You are a categorization AI for a business in Nepal.\n"
        f"Given the OCR text of a scanned bill, suggest the most appropriate category.\n\n"
        f"Vendor: {vendor_name}\n"
        f"OCR text:\n{ocr_preview}\n\n"
        f"Available categories:\n{categories_json}\n\n"
        "Consider vendor type, items purchased, and business context.\n"
        'Return ONLY JSON: {"category": "exact category name", "confidence": 0.0-1.0, "reasoning": "..."}'
    )

    ai_response = _call_local_ai(prompt)
    if not ai_response:
        return {"category": existing_categories[0] if existing_categories else "Scanned Bills",
                "confidence": 0.0, "reasoning": "AI unavailable."}

    parsed = _parse_json_response(ai_response)
    if not isinstance(parsed, dict):
        return {"category": existing_categories[0] if existing_categories else "Scanned Bills",
                "confidence": 0.0, "reasoning": "AI parse failed."}

    suggested = str(parsed.get("category", "")).strip()
    confidence = min(1.0, float(parsed.get("confidence", 0)))

    for cat in existing_categories:
        if cat.lower() == suggested.lower():
            return {"category": cat, "confidence": confidence,
                    "reasoning": parsed.get("reasoning", f"AI suggests '{cat}'.")}

    return {"category": existing_categories[0] if existing_categories else "Scanned Bills",
            "confidence": max(0.0, confidence * 0.5),
            "reasoning": f"AI suggested '{suggested}' not in your categories. Using default."}


def ai_match_items_to_inventory(items: list[dict[str, Any]], workspace_id: str) -> list[dict[str, Any]]:
    """Match scanned bill items to existing inventory products using AI."""
    if not items:
        return items

    inventory = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "inventory", "deletedAt": None},
        {"_id": 0, "payload.name": 1, "payload.id": 1, "payload.sku": 1},
    ))

    if not inventory:
        return items

    products = []
    for inv in inventory:
        p = inv.get("payload", {})
        products.append({"id": p.get("id", ""), "name": p.get("name", ""), "sku": p.get("sku", "")})

    enriched = []
    unmatched_items = []

    for item in items:
        item_name = (item.get("name") or "").strip().lower()
        if not item_name:
            enriched.append({**item, "matchedProductId": "", "matchedProductName": "", "matchConfidence": 0.0})
            continue
        found = False
        for prod in products:
            pn = (prod.get("name") or "").strip().lower()
            if pn == item_name:
                enriched.append({**item, "matchedProductId": prod["id"],
                                 "matchedProductName": prod["name"], "matchConfidence": 1.0})
                found = True
                break
            if pn and (item_name in pn or pn in item_name):
                enriched.append({**item, "matchedProductId": prod["id"],
                                 "matchedProductName": prod["name"], "matchConfidence": 0.85})
                found = True
                break
        if not found:
            enriched.append(item)
            unmatched_items.append(item)

    if not unmatched_items:
        return enriched

    items_json = json.dumps([{"name": it.get("name", "")} for it in unmatched_items])
    products_json = json.dumps([{"id": p["id"], "name": p["name"]} for p in products], indent=2)

    prompt = (
        "You are an inventory matching AI for a business in Nepal.\n"
        "Match scanned bill items to existing inventory products.\n\n"
        f"Scanned items:\n{items_json}\n\n"
        f"Inventory:\n{products_json}\n\n"
        "Consider: name variations (Atta vs Aata), English/Nepali, brands.\n"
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
            final_items.append({
                **item,
                "matchedProductId": ai_match["matchedProductId"],
                "matchedProductName": ai_match.get("matchedProductName", ""),
                "matchConfidence": min(1.0, float(ai_match.get("confidence", 0))),
            })
        else:
            final_items.append({**item, "matchedProductId": "", "matchedProductName": "", "matchConfidence": 0.0})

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

    if ai_category_result and ai_category_result.get("confidence", 0) >= 0.5:
        enhanced["aiCategory"] = ai_category_result

    if vendor_match.get("matched") and vendor_match.get("matchedType") == "supplier":
        enhanced["matchedSupplierId"] = vendor_match["matchedId"]
        enhanced["matchedSupplierName"] = vendor_match["matchedName"]

    return enhanced
