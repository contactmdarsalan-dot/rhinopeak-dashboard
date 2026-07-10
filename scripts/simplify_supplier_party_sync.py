"""Simplify supplier/party frontend sync to use single backend endpoint calls."""

import re
import sys

path = "rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

changes = 0

# === 1. addSupplier: remove createPartyInBackend call, use bootstrap from createSupplierInBackend ===
old = """    void createSupplierInBackend(supplier).catch(() => undefined);
    void createPartyInBackend(party)
      .then((response) => set((current) => ({
        parties: applyPartyBalances(response.bootstrap.parties ?? current.parties, response.bootstrap.partyLedger ?? current.partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;"""

new = """    void createSupplierInBackend(supplier)
      .then((response) => set((current) => ({
        suppliers: response.bootstrap.suppliers ?? current.suppliers,
        parties: applyPartyBalances(response.bootstrap.parties ?? current.parties, response.bootstrap.partyLedger ?? current.partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;"""

if old in content:
    content = content.replace(old, new, 1)
    print("[OK] addSupplier simplified")
    changes += 1
else:
    print("[FAIL] addSupplier: Could not find old text")
    idx = content.find("void createSupplierInBackend")
    if idx >= 0:
        print(f"  Found at {idx}: ...{content[idx:idx+80]}...")

# === 2. deleteSupplier: remove deletePartyInBackend call ===
old = """    void deleteSupplierInBackend(supplierId).catch(() => undefined);
    if (matchingParty) void deletePartyInBackend(matchingParty.id).catch(() => undefined);
    return true;"""

new = """    void deleteSupplierInBackend(supplierId)
      .then((response) => set((current) => ({
        parties: response.bootstrap.parties ?? current.parties,
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;"""

if old in content:
    content = content.replace(old, new, 1)
    print("[OK] deleteSupplier simplified")
    changes += 1
else:
    print("[FAIL] deleteSupplier: Could not find old text")
    idx = content.find("void deleteSupplierInBackend")
    if idx >= 0:
        print(f"  Found at {idx}: ...{content[idx:idx+80]}...")

# === 3. addParty: remove createSupplierInBackend call ===
old = """    void createPartyInBackend(party)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    if (supplier) void createSupplierInBackend(supplier).catch(() => undefined);
    return true;"""

new = """    void createPartyInBackend(party)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
    return true;"""

if old in content:
    content = content.replace(old, new, 1)
    print("[OK] addParty simplified")
    changes += 1
else:
    print("[FAIL] addParty: Could not find old text")
    idx = content.find("addParty:")
    if idx >= 0:
        end = content.find("return true;", idx)
        print(f"  Context after addParty: ...{content[end-60:end+30]}...")

# === 4. deleteParty: remove deleteSupplierInBackend call ===
old = """    void deletePartyInBackend(partyId)
      .then((response) => set({
        parties: response.bootstrap.parties ?? get().parties,
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    if (matchingSupplier) void deleteSupplierInBackend(matchingSupplier.id).catch(() => undefined);
    return true;"""

new = """    void deletePartyInBackend(partyId)
      .then((response) => set({
        parties: response.bootstrap.parties ?? get().parties,
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
    return true;"""

if old in content:
    content = content.replace(old, new, 1)
    print("[OK] deleteParty simplified")
    changes += 1
else:
    print("[FAIL] deleteParty: Could not find old text")
    idx = content.find("deleteParty:")
    if idx >= 0:
        end = content.find("return true;", idx)
        print(f"  Context after deleteParty: ...{content[end-80:end+30]}...")

# === 5. updateParty: remove conditional supplier API calls ===
old = """    void patchPartyInBackend(partyId, patch)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    if (shouldRemoveSupplier && matchingSupplier) void deleteSupplierInBackend(matchingSupplier.id).catch(() => undefined);
    if (newSupplier) void createSupplierInBackend(newSupplier).catch(() => undefined);
    if (matchingSupplier && patch.name && !shouldRemoveSupplier) void patchSupplierInBackend(matchingSupplier.id, { name: patch.name.trim() }).catch(() => undefined);"""

new = """    void patchPartyInBackend(partyId, patch)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);"""

if old in content:
    content = content.replace(old, new, 1)
    print("[OK] updateParty simplified")
    changes += 1
else:
    print("[FAIL] updateParty: Could not find old text")
    idx = content.find("updateParty:")
    if idx >= 0:
        patch_idx = content.find("patchPartyInBackend", idx)
        if patch_idx >= 0:
            catch_idx = content.find("catch(() => undefined);", patch_idx)
            if catch_idx >= 0:
                end_idx = content.find("}", catch_idx)
                print(f"  Context after catch: ...{content[catch_idx:end_idx+1]}...")
        print(f"  Found at position {idx}")

if changes == 5:
    print(f"\nAll {changes} changes applied successfully!")
elif changes > 0:
    print(f"\nApplied {changes}/5 changes")
else:
    print("\nNo changes applied!")
    sys.exit(1)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print(f"File saved.")
