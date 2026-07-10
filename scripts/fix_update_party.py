"""Fix update_party in mongo_service.py to sync Supplier on type changes."""

import re

path = "rhinopeak-dashboard/backend/apps/rhinopeak/services/mongo_service.py"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

old = """def update_party(user: dict[str, Any], party_id: str, patch: dict[str, Any]) -> dict[str, Any]:
    require_permission(user, "parties.manage")
    for key in ["openingBalance", "creditLimit", "balance"]:
        if key in patch:
            patch[key] = float(patch.get(key, 0))
    if "dueDays" in patch:
        patch["dueDays"] = int(float(patch.get("dueDays", 0)))
    party = patch_record(user["workspaceId"], "parties", party_id, patch)
    if party is None:
        raise AppError(404, "Party not found.")
    sync_party_balances(user)
    create_audit(user["workspaceId"], user["name"], "Updated party", "Parties", party.get("name", party_id))
    return {"party": party, "bootstrap": bootstrap_payload(user)}"""

new = """def update_party(user: dict[str, Any], party_id: str, patch: dict[str, Any]) -> dict[str, Any]:
    require_permission(user, "parties.manage")
    for key in ["openingBalance", "creditLimit", "balance"]:
        if key in patch:
            patch[key] = float(patch.get(key, 0))
    if "dueDays" in patch:
        patch["dueDays"] = int(float(patch.get("dueDays", 0)))
    old_party = get_record(user["workspaceId"], "parties", party_id)
    old_type = str(old_party.get("type", "Customer")) if old_party else "Customer"
    new_type = str(patch.get("type", old_type))
    party = patch_record(user["workspaceId"], "parties", party_id, patch)
    if party is None:
        raise AppError(404, "Party not found.")
    party_name = party["name"]
    # Sync: handle type changes
    was_supplier = old_type in ("Supplier", "Both")
    now_supplier = new_type in ("Supplier", "Both")
    if not was_supplier and now_supplier:
        # Type changed TO supplier
        existing = get_record(user["workspaceId"], "suppliers", party["id"])
        if not existing:
            suppliers = list_records(user["workspaceId"], "suppliers")
            has_supplier = any(str(s.get("name", "")).strip().lower() == party_name.lower() for s in suppliers)
            if not has_supplier:
                put_record(
                    user["workspaceId"],
                    "suppliers",
                    {
                        "id": make_id("SUP"),
                        "name": party_name,
                        "phone": party.get("phone", ""),
                        "email": party.get("email", ""),
                        "address": party.get("address", ""),
                        "pan": party.get("pan", ""),
                        "contactPerson": "",
                        "payableBalance": max(0.0, party.get("openingBalance", 0)),
                        "notes": party.get("notes", ""),
                        "createdAt": party.get("createdAt", iso_now()),
                    },
                )
    elif was_supplier and not now_supplier:
        # Type changed FROM supplier -- remove by OLD name
        old_name = str(old_party.get("name", "")).strip().lower() if old_party else ""
        suppliers = list_records(user["workspaceId"], "suppliers")
        for sup in suppliers:
            if str(sup.get("name", "")).strip().lower() == old_name:
                collection("records").delete_one(
                    {"workspaceId": user["workspaceId"], "kind": "suppliers", "id": sup["id"]},
                )
                break
    elif was_supplier and now_supplier and patch.get("name"):
        # Still a supplier but name changed -- sync to Supplier record
        old_name = str(old_party.get("name", "")).strip().lower() if old_party else ""
        suppliers = list_records(user["workspaceId"], "suppliers")
        for sup in suppliers:
            if str(sup.get("name", "")).strip().lower() == old_name:
                sup["name"] = party_name
                for field in ("phone", "email", "address", "pan", "notes"):
                    if field in patch:
                        sup[field] = str(patch[field]).strip()
                put_record(user["workspaceId"], "suppliers", sup)
                break
    sync_party_balances(user)
    create_audit(user["workspaceId"], user["name"], "Updated party", "Parties", party_name)
    return {"party": party, "bootstrap": bootstrap_payload(user)}"""

if old not in content:
    print("ERROR: Could not find update_party function to replace")
    # Try to find the closest match
    idx = content.find("def update_party")
    if idx >= 0:
        print(f"Found at position {idx}")
        print("Context:", content[idx:idx+120])
    exit(1)

content = content.replace(old, new, 1)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("SUCCESS: update_party function replaced")
