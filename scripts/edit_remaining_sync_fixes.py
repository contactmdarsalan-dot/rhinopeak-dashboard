"""Fix remaining sync issues"""
with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'r', encoding='utf-8') as f:
    ds = f.read()

changes = []

# 1. updateSupplier: sync name changes to matching Party
old_update_supplier = '''  updateSupplier: (supplierId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit suppliers.' });
      return;
    }
    set((current) => ({
      suppliers: current.suppliers.map((supplier) => (
        supplier.id === supplierId
          ? { ...supplier, ...patch, payableBalance: Math.max(0, patch.payableBalance ?? supplier.payableBalance), updatedAt: nowStamp() }
          : supplier
      )),
      auditLogs: addAudit(current, 'Updated supplier', 'Inventory', `${supplierId} supplier edited.`, { entityType: 'Supplier', entityId: supplierId }),
      lastNotice: 'Supplier updated.',
    }));
    void patchSupplierInBackend(supplierId, patch).catch(() => undefined);
  },'''

new_update_supplier = '''  updateSupplier: (supplierId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit suppliers.' });
      return;
    }
    const supplier = state.suppliers.find((s) => s.id === supplierId);
    const matchingParty = supplier ? state.parties.find((p) => p.name.toLowerCase() === supplier.name.toLowerCase() && (p.type === 'Supplier' || p.type === 'Both')) : undefined;
    set((current) => ({
      suppliers: current.suppliers.map((s) => (
        s.id === supplierId
          ? { ...s, ...patch, payableBalance: Math.max(0, patch.payableBalance ?? s.payableBalance), updatedAt: nowStamp() }
          : s
      )),
      parties: matchingParty && patch.name
        ? current.parties.map((p) => p.id === matchingParty.id ? { ...p, name: patch.name!.trim(), updatedAt: nowStamp() } : p)
        : current.parties,
      auditLogs: addAudit(current, 'Updated supplier', 'Inventory', `${supplierId} supplier edited.`, { entityType: 'Supplier', entityId: supplierId }),
      lastNotice: 'Supplier updated.',
    }));
    void patchSupplierInBackend(supplierId, patch).catch(() => undefined);
    if (matchingParty && patch.name) void patchPartyInBackend(matchingParty.id, { name: patch.name.trim() }).catch(() => undefined);
  },'''

if old_update_supplier in ds:
    ds = ds.replace(old_update_supplier, new_update_supplier, 1)
    changes.append('updateSupplier now syncs name changes to matching Party')
else:
    changes.append('FAILED: updateSupplier pattern not found')

# 2. updateParty: handle type changes — create/delete Supplier when type changes
old_update_party = '''  updateParty: (partyId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to edit parties.' });
      return;
    }
    const party = state.parties.find((p) => p.id === partyId);
    const matchingSupplier = party ? state.suppliers.find((s) => s.name.toLowerCase() === party.name.toLowerCase()) : undefined;
    set((current) => ({
      parties: applyPartyBalances(
        current.parties.map((p) => p.id === partyId ? { ...p, ...patch, updatedAt: nowStamp() } : p),
        current.partyLedger
      ),
      suppliers: matchingSupplier && patch.name
        ? current.suppliers.map((s) => s.id === matchingSupplier.id ? { ...s, name: patch.name!.trim(), updatedAt: nowStamp() } : s)
        : current.suppliers,
      auditLogs: addAudit(current, 'Updated party', 'Parties', `${partyId} changed.`, { entityType: 'Party', entityId: partyId }),
      lastNotice: 'Party updated.',
    }));
    void patchPartyInBackend(partyId, patch)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    if (matchingSupplier && patch.name) void patchSupplierInBackend(matchingSupplier.id, { name: patch.name.trim() }).catch(() => undefined);
  },'''

new_update_party = '''  updateParty: (partyId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to edit parties.' });
      return;
    }
    const party = state.parties.find((p) => p.id === partyId);
    const matchingSupplier = party ? state.suppliers.find((s) => s.name.toLowerCase() === party.name.toLowerCase()) : undefined;
    const oldType = party?.type;
    const newType = patch.type ?? oldType;
    // When type changes to non-supplier, remove the matching supplier
    const shouldRemoveSupplier = matchingSupplier && oldType !== newType && newType !== 'Supplier' && newType !== 'Both';
    // When type changes to supplier, create a supplier record if none exists
    const shouldAddSupplier = !matchingSupplier && (newType === 'Supplier' || newType === 'Both');
    const newSupplier = shouldAddSupplier ? {
      id: makeId('SUP'),
      name: (patch.name ?? party?.name ?? '').trim(),
      phone: (patch.phone ?? party?.phone ?? '').trim(),
      email: (patch.email ?? party?.email ?? '').trim(),
      address: (patch.address ?? party?.address ?? '').trim(),
      pan: (patch.pan ?? party?.pan ?? '').trim(),
      contactPerson: '',
      payableBalance: 0,
      notes: (patch.notes ?? party?.notes ?? '').trim(),
      createdAt: nowStamp(),
    } satisfies Supplier : null;
    set((current) => ({
      parties: applyPartyBalances(
        current.parties.map((p) => p.id === partyId ? { ...p, ...patch, updatedAt: nowStamp() } : p),
        current.partyLedger
      ),
      suppliers: shouldRemoveSupplier
        ? current.suppliers.filter((s) => s.id !== matchingSupplier!.id)
        : newSupplier
          ? [newSupplier, ...current.suppliers]
          : (matchingSupplier && patch.name
            ? current.suppliers.map((s) => s.id === matchingSupplier.id ? { ...s, name: patch.name!.trim(), updatedAt: nowStamp() } : s)
            : current.suppliers),
      auditLogs: addAudit(current, 'Updated party', 'Parties', `${partyId} changed.`, { entityType: 'Party', entityId: partyId }),
      lastNotice: 'Party updated.',
    }));
    void patchPartyInBackend(partyId, patch)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    if (shouldRemoveSupplier && matchingSupplier) void deleteSupplierInBackend(matchingSupplier.id).catch(() => undefined);
    if (newSupplier) void createSupplierInBackend(newSupplier).catch(() => undefined);
    if (matchingSupplier && patch.name && !shouldRemoveSupplier) void patchSupplierInBackend(matchingSupplier.id, { name: patch.name.trim() }).catch(() => undefined);
  },'''

if old_update_party in ds:
    ds = ds.replace(old_update_party, new_update_party, 1)
    changes.append('updateParty now handles type changes (create/delete Supplier)')
else:
    changes.append('FAILED: updateParty pattern not found')

# 3. Add reconciliation in hydrateFromBackend
old_hydrate = '''      suppliers: payload.suppliers ?? state.suppliers,'''

new_hydrate = '''      suppliers: payload.suppliers
        ? (() => {
            const existingNames = new Set((payload.suppliers ?? state.suppliers).map((s) => s.name.toLowerCase()));
            const partySuppliers = (payload.parties ?? state.parties).filter(
              (p) => (p.type === 'Supplier' || p.type === 'Both') && !existingNames.has(p.name.toLowerCase())
            );
            return [
              ...(payload.suppliers ?? state.suppliers),
              ...partySuppliers.map((p) => ({
                id: makeId('SUP'),
                name: p.name,
                phone: p.phone,
                email: p.email,
                address: p.address,
                pan: p.pan,
                contactPerson: '',
                payableBalance: Math.max(0, p.openingBalance),
                notes: p.notes,
                createdAt: p.createdAt || nowStamp(),
              } satisfies Supplier)),
            ];
          })()
        : state.suppliers,'''

if old_hydrate in ds:
    ds = ds.replace(old_hydrate, new_hydrate, 1)
    changes.append('hydrateFromBackend now reconciles parties as suppliers')
else:
    changes.append('FAILED: hydrateFromBackend suppliers pattern not found')

# 4. Fix addSupplier to sync openingBalance properly
old_add_supplier_party = '''    const party: Party = {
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
    };'''

new_add_supplier_party = '''    const party: Party = {
      id: makeId('PTY'),
      name,
      type: 'Supplier',
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      openingBalance: Math.max(0, input.payableBalance),
      creditLimit: 0,
      dueDays: 0,
      notes: input.notes.trim(),
      balance: Math.max(0, input.payableBalance),
      createdAt: nowStamp(),
    };'''

if old_add_supplier_party in ds:
    ds = ds.replace(old_add_supplier_party, new_add_supplier_party, 1)
    changes.append('addSupplier now syncs payableBalance to Party openingBalance')
else:
    changes.append('FAILED: addSupplier party openingBalance pattern not found')

with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'w', encoding='utf-8') as f:
    f.write(ds)

for c in changes:
    print(c)
