import sys

# ──────────────────────────────────────────────────────────────────────────
# Edit 1: dataSlice.ts — addSupplier now also creates a Party record
# ──────────────────────────────────────────────────────────────────────────
with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'r', encoding='utf-8') as f:
    ds = f.read()

changes = []

# Modify addSupplier to also create a Party
old_add_supplier = '''  addSupplier: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to add suppliers.' });
      return false;
    }
    const name = input.name.trim();
    if (!name) {
      set({ lastNotice: 'Supplier name is required.' });
      return false;
    }
    const supplier: Supplier = {
      id: makeId('SUP'),
      name,
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      contactPerson: input.contactPerson.trim(),
      payableBalance: Math.max(0, input.payableBalance),
      notes: input.notes.trim(),
      createdAt: nowStamp(),
    };
    set((current) => ({
      suppliers: [supplier, ...current.suppliers],
      auditLogs: addAudit(current, 'Created supplier', 'Inventory', `${supplier.name} supplier added.`, { amount: supplier.payableBalance, entityType: 'Supplier', entityId: supplier.id }),
      lastNotice: `${supplier.name} supplier added.`,
    }));
    void createSupplierInBackend(supplier).catch(() => undefined);
    return true;
  },'''

new_add_supplier = '''  addSupplier: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to add suppliers.' });
      return false;
    }
    const name = input.name.trim();
    if (!name) {
      set({ lastNotice: 'Supplier name is required.' });
      return false;
    }
    const supplier: Supplier = {
      id: makeId('SUP'),
      name,
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      contactPerson: input.contactPerson.trim(),
      payableBalance: Math.max(0, input.payableBalance),
      notes: input.notes.trim(),
      createdAt: nowStamp(),
    };
    const party: Party = {
      id: makeId('PTY'),
      name,
      type: 'Supplier',
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      openingBalance: 0,
      creditLimit: 0,
      dueDays: 0,
      notes: input.notes.trim(),
      balance: 0,
      createdAt: nowStamp(),
    };
    set((current) => ({
      suppliers: [supplier, ...current.suppliers],
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      auditLogs: addAudit(current, 'Created supplier', 'Inventory', `${supplier.name} supplier added.`, { amount: supplier.payableBalance, entityType: 'Supplier', entityId: supplier.id }),
      lastNotice: `${supplier.name} supplier added.`,
    }));
    void createSupplierInBackend(supplier).catch(() => undefined);
    void createPartyInBackend(party)
      .then((response) => set((current) => ({
        parties: applyPartyBalances(response.bootstrap.parties ?? current.parties, response.bootstrap.partyLedger ?? current.partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;
  },'''

if old_add_supplier in ds:
    ds = ds.replace(old_add_supplier, new_add_supplier, 1)
    changes.append('addSupplier now also creates a Party record')
else:
    changes.append('FAILED: addSupplier pattern not found')

# Modify deleteSupplier to also delete the matching Party
old_delete_supplier = '''  deleteSupplier: (supplierId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to delete suppliers.' });
      return false;
    }
    const supplier = state.suppliers.find((item) => item.id === supplierId);
    if (!supplier) return false;
    set((current) => ({
      suppliers: current.suppliers.filter((item) => item.id !== supplierId),
      auditLogs: addAudit(current, 'Deleted supplier', 'Inventory', `${supplier.name} supplier deleted.`, { entityType: 'Supplier', entityId: supplierId }),
      lastNotice: `${supplier.name} supplier deleted.`,
    }));
    void deleteSupplierInBackend(supplierId).catch(() => undefined);
    return true;
  },'''

new_delete_supplier = '''  deleteSupplier: (supplierId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to delete suppliers.' });
      return false;
    }
    const supplier = state.suppliers.find((item) => item.id === supplierId);
    if (!supplier) return false;
    // Also remove matching Party record
    const matchingParty = state.parties.find((p) => p.name.toLowerCase() === supplier.name.toLowerCase() && (p.type === 'Supplier' || p.type === 'Both'));
    set((current) => ({
      suppliers: current.suppliers.filter((item) => item.id !== supplierId),
      parties: matchingParty ? current.parties.filter((p) => p.id !== matchingParty.id) : current.parties,
      partyLedger: matchingParty ? current.partyLedger.filter((entry) => entry.partyId !== matchingParty.id) : current.partyLedger,
      auditLogs: addAudit(current, 'Deleted supplier', 'Inventory', `${supplier.name} supplier deleted.`, { entityType: 'Supplier', entityId: supplierId }),
      lastNotice: `${supplier.name} supplier deleted.`,
    }));
    void deleteSupplierInBackend(supplierId).catch(() => undefined);
    if (matchingParty) void deletePartyInBackend(matchingParty.id).catch(() => undefined);
    return true;
  },'''

if old_delete_supplier in ds:
    ds = ds.replace(old_delete_supplier, new_delete_supplier, 1)
    changes.append('deleteSupplier now also removes matching Party')
else:
    changes.append('FAILED: deleteSupplier pattern not found')

# Write dataSlice.ts changes
with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'w', encoding='utf-8') as f:
    f.write(ds)

for c in changes:
    print(c)

# ──────────────────────────────────────────────────────────────────────────
# Edit 2: InventoryPage.tsx — Show parties as suppliers in the modal
# ──────────────────────────────────────────────────────────────────────────
with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    ip = f.read()

# Find the supplier management section — it uses `suppliers` from store
# We need to find where it maps over suppliers and add party-suppliers too
# Look for patterns like "suppliers.map" or "suppliers.filter" in the supplier modal

# The supplier modal uses suppliers from the store
# We'll add a derived list that merges suppliers + party-suppliers

# Strategy: After the supplierModal state and supplier form state declarations,
# add a useMemo that creates the combined list

print("\n--- InventoryPage.tsx changes ---")

# Check if parties are already used in the component
if 'parties' in ip:
    print('parties already destructured in InventoryPage - good')
else:
    print('Need to check destructuring...')

# Let me check how the supplier list is rendered
idx_supplier_modal = ip.find('{showSupplierModal &&')
if idx_supplier_modal >= 0:
    print(f'Found showSupplierModal at index {idx_supplier_modal}')
    # Read the supplier modal section
    modal_section = ip[idx_supplier_modal:idx_supplier_modal + 2000]
    print(f'Supplier modal section (first 500 chars):')
    print(modal_section[:500])
else:
    print('FAILED: Could not find showSupplierModal')
