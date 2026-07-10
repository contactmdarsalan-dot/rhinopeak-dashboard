"""Fix addParty, deleteParty, updateParty to sync with suppliers"""
with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'r', encoding='utf-8') as f:
    ds = f.read()

changes = []

# ── addParty: when type is "Supplier" or "Both", also create a Supplier record ──
old_add_party = '''  addParty: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to add parties.' });
      return false;
    }
    const party: Party = {
      id: makeId('PTY'),
      name: input.name.trim() || 'Party',
      type: input.type,
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      openingBalance: Math.max(0, input.openingBalance),
      creditLimit: Math.max(0, input.creditLimit),
      dueDays: Math.max(0, input.dueDays),
      notes: input.notes.trim(),
      balance: Math.max(0, input.openingBalance),
      createdAt: nowStamp(),
    };
    set((current) => ({
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      auditLogs: addAudit(current, 'Created party', 'Parties', `${party.name} added as ${party.type}.`, { amount: party.openingBalance, entityType: 'Party', entityId: party.id }),
      lastNotice: `${party.name} added.`,
    }));
    void createPartyInBackend(party)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    return true;
  },'''

new_add_party = '''  addParty: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to add parties.' });
      return false;
    }
    const party: Party = {
      id: makeId('PTY'),
      name: input.name.trim() || 'Party',
      type: input.type,
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      openingBalance: Math.max(0, input.openingBalance),
      creditLimit: Math.max(0, input.creditLimit),
      dueDays: Math.max(0, input.dueDays),
      notes: input.notes.trim(),
      balance: Math.max(0, input.openingBalance),
      createdAt: nowStamp(),
    };
    // When party type is Supplier or Both, also create a Supplier record for inventory
    const isSupplier = input.type === 'Supplier' || input.type === 'Both';
    const supplier = isSupplier ? {
      id: makeId('SUP'),
      name: input.name.trim() || 'Party',
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      contactPerson: '',
      payableBalance: Math.max(0, input.openingBalance),
      notes: input.notes.trim(),
      createdAt: nowStamp(),
    } satisfies Supplier : null;
    set((current) => ({
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      suppliers: supplier ? [supplier, ...current.suppliers] : current.suppliers,
      auditLogs: addAudit(current, 'Created party', 'Parties', `${party.name} added as ${party.type}.`, { amount: party.openingBalance, entityType: 'Party', entityId: party.id }),
      lastNotice: `${party.name} added.`,
    }));
    void createPartyInBackend(party)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    if (supplier) void createSupplierInBackend(supplier).catch(() => undefined);
    return true;
  },'''

if old_add_party in ds:
    ds = ds.replace(old_add_party, new_add_party, 1)
    changes.append('addParty now also creates Supplier record (for type Supplier/Both)')
else:
    changes.append('FAILED: addParty pattern not found')

# ── deleteParty: also remove matching supplier ──
old_delete_party = '''  deleteParty: (partyId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to delete parties.' });
      return false;
    }
    set((current) => ({
      parties: current.parties.filter((party) => party.id !== partyId),
      partyLedger: current.partyLedger.filter((entry) => entry.partyId !== partyId),
      auditLogs: addAudit(current, 'Deleted party', 'Parties', partyId, { entityType: 'Party', entityId: partyId }),
      lastNotice: 'Party deleted.',
    }));
    void deletePartyInBackend(partyId)
      .then((response) => set({
        parties: response.bootstrap.parties ?? get().parties,
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    return true;
  },'''

new_delete_party = '''  deleteParty: (partyId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to delete parties.' });
      return false;
    }
    const party = state.parties.find((p) => p.id === partyId);
    const matchingSupplier = party ? state.suppliers.find((s) => s.name.toLowerCase() === party.name.toLowerCase()) : undefined;
    set((current) => ({
      parties: current.parties.filter((p) => p.id !== partyId),
      partyLedger: current.partyLedger.filter((entry) => entry.partyId !== partyId),
      suppliers: matchingSupplier ? current.suppliers.filter((s) => s.id !== matchingSupplier.id) : current.suppliers,
      auditLogs: addAudit(current, 'Deleted party', 'Parties', partyId, { entityType: 'Party', entityId: partyId }),
      lastNotice: 'Party deleted.',
    }));
    void deletePartyInBackend(partyId)
      .then((response) => set({
        parties: response.bootstrap.parties ?? get().parties,
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    if (matchingSupplier) void deleteSupplierInBackend(matchingSupplier.id).catch(() => undefined);
    return true;
  },'''

if old_delete_party in ds:
    ds = ds.replace(old_delete_party, new_delete_party, 1)
    changes.append('deleteParty now also removes matching Supplier')
else:
    changes.append('FAILED: deleteParty pattern not found')

# ── updateParty: also sync name changes to matching supplier ──
old_update_party = '''  updateParty: (partyId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to edit parties.' });
      return;
    }
    set((current) => ({
      parties: applyPartyBalances(
        current.parties.map((party) => party.id === partyId ? { ...party, ...patch, updatedAt: nowStamp() } : party),
        current.partyLedger
      ),
      auditLogs: addAudit(current, 'Updated party', 'Parties', `${partyId} changed.`, { entityType: 'Party', entityId: partyId }),
      lastNotice: 'Party updated.',
    }));
    void patchPartyInBackend(partyId, patch)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
  },'''

new_update_party = '''  updateParty: (partyId, patch) => {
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

if old_update_party in ds:
    ds = ds.replace(old_update_party, new_update_party, 1)
    changes.append('updateParty now syncs name changes to matching Supplier')
else:
    changes.append('FAILED: updateParty pattern not found')

with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'w', encoding='utf-8') as f:
    f.write(ds)

for c in changes:
    print(c)
