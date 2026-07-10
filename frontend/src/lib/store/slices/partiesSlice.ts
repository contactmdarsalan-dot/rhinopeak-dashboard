// @ts-nocheck
import { addAudit, nowStamp, makeId, roleCan, today, applyCreditBalances, applyPartyBalances, creditBalanceFor } from './dataHelpers';
import { createCustomerInBackend, patchCustomerInBackend, deleteCustomerInBackend, createPartyInBackend, patchPartyInBackend, deletePartyInBackend, createSupplierInBackend, patchSupplierInBackend, deleteSupplierInBackend, patchCreditEntryInBackend, deleteCreditEntryInBackend, createCreditEntryInBackend, createPartyLedgerEntryInBackend } from '@/lib/api';
import { isPaidPlan, planLimits } from '@/lib/domain';
import type { Party, PartyLedgerEntry, Customer, Supplier, CreditLedgerEntry, JournalEntry } from '@/lib/domain';

export const createPartiesSlice = (set: SetFn, get: GetFn) => ({
  parties: [],
  partyLedger: [],
  customers: [],
  suppliers: [],
  creditLedger: [],
  addParty: (input) => {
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
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
    return true;
  },
  updateParty: (partyId, patch) => {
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
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
  },
  deleteParty: (partyId) => {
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
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
    return true;
  },
  recordPartyLedgerEntry: (partyId, type, direction, amount, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to record ledger entries.' });
      return false;
    }
    const party = state.parties.find((item) => item.id === partyId);
    if (!party || amount <= 0) return false;
    const entry: PartyLedgerEntry = {
      id: makeId('PLG'),
      partyId,
      partyName: party.name,
      direction,
      type,
      amount,
      date: today(),
      note,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    set((current) => {
      const ledger = [entry, ...current.partyLedger];
      return {
        partyLedger: ledger,
        parties: applyPartyBalances(current.parties, ledger),
        auditLogs: addAudit(current, 'Recorded party ledger', 'Parties', `${party.name}: ${type} ${amount}.`, { amount, entityType: 'Party', entityId: partyId }),
        lastNotice: 'Party ledger updated.',
      };
    });
    void createPartyLedgerEntryInBackend(entry)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    return true;
  },
  addCustomer: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to add customers.' });
      return false;
    }
    if (!isPaidPlan(state.plan) && state.customers.length >= planLimits[state.plan].customerProfiles) {
      set({ lastNotice: 'Free plan limit reached: 50 customer profiles. Upgrade to Pro for unlimited CRM.' });
      return false;
    }

    const customer: Customer = {
      id: makeId('CUST'),
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      notes: input.notes.trim(),
      tags: input.tags,
      totalSpent: 0,
      orders: 0,
      lastOrder: today(),
      segment: 'Occasional',
      birthday: '',
    };
    const party: Party = {
      id: makeId('PTY'),
      name: customer.name,
      type: 'Customer',
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      pan: '',
      openingBalance: 0,
      creditLimit: 0,
      dueDays: 0,
      notes: customer.notes,
      balance: 0,
      createdAt: nowStamp(),
    };

    set((current) => ({
      customers: [customer, ...current.customers],
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      auditLogs: addAudit(current, 'Created customer', 'Customers', `${customer.name} profile added.`, { entityType: 'Customer', entityId: customer.id }),
      lastNotice: `${customer.name} added to CRM.`,
    }));
    void createCustomerInBackend(customer).catch(() => undefined);
    return true;
  },
  updateCustomer: (customerId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to edit customers.' });
      return;
    }
    const customer = state.customers.find((c) => c.id === customerId);
    const matchingParty = customer ? state.parties.find((p) => p.name.toLowerCase() === customer.name.toLowerCase() && p.type === 'Customer') : undefined;
    set((state) => ({
      customers: state.customers.map((customer) => (
        customer.id === customerId ? { ...customer, ...patch } : customer
      )),
      parties: matchingParty && patch.name
        ? state.parties.map((p) => p.id === matchingParty.id ? { ...p, name: patch.name!.trim(), updatedAt: nowStamp() } : p)
        : state.parties,
      auditLogs: addAudit(state, 'Updated customer', 'Customers', `${customerId} profile edited.`, { entityType: 'Customer', entityId: customerId }),
      lastNotice: 'Customer updated.',
    }));
    void patchCustomerInBackend(customerId, patch).catch(() => undefined);
    if (matchingParty && patch.name) void patchPartyInBackend(matchingParty.id, { name: patch.name.trim() }).catch(() => undefined);
  },
  deleteCustomer: (customerId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to delete customers.' });
      return false;
    }
    const customer = state.customers.find((item) => item.id === customerId);
    if (!customer) return false;
    const matchingParty = state.parties.find((p) => p.name.toLowerCase() === customer.name.toLowerCase() && p.type === 'Customer');
    set((current) => ({
      customers: current.customers.filter((item) => item.id !== customerId),
      creditLedger: current.creditLedger.filter((entry) => entry.customerId !== customerId),
      parties: matchingParty ? current.parties.filter((p) => p.id !== matchingParty.id) : current.parties,
      partyLedger: matchingParty ? current.partyLedger.filter((entry) => entry.partyId !== matchingParty.id) : current.partyLedger,
      auditLogs: addAudit(current, 'Deleted customer', 'Customers', `${customer.name} profile deleted.`, { entityType: 'Customer', entityId: customerId }),
      lastNotice: `${customer.name} deleted from CRM.`,
    }));
    void deleteCustomerInBackend(customerId)
      .then((response) => set({
        customers: response.bootstrap.customers,
      }))
      .catch(() => undefined);
    return true;
  },
  addSupplier: (input) => {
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
      openingBalance: Math.max(0, input.payableBalance),
      creditLimit: 0,
      dueDays: 0,
      notes: input.notes.trim(),
      balance: Math.max(0, input.payableBalance),
      createdAt: nowStamp(),
    };
    set((current) => ({
      suppliers: [supplier, ...current.suppliers],
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      auditLogs: addAudit(current, 'Created supplier', 'Inventory', `${supplier.name} supplier added.`, { amount: supplier.payableBalance, entityType: 'Supplier', entityId: supplier.id }),
      lastNotice: `${supplier.name} supplier added.`,
    }));
    void createSupplierInBackend(supplier)
      .then((response) => set((current) => ({
        suppliers: response.bootstrap.suppliers ?? current.suppliers,
        parties: applyPartyBalances(response.bootstrap.parties ?? current.parties, response.bootstrap.partyLedger ?? current.partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;
  },
  updateSupplier: (supplierId, patch) => {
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
  },
  deleteSupplier: (supplierId) => {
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
    void deleteSupplierInBackend(supplierId)
      .then((response) => set((current) => ({
        parties: response.bootstrap.parties ?? current.parties,
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;
  },
  recordCreditPayment: (customerId, amount, paymentMethod, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to clear credit.' });
      return false;
    }
    const customer = state.customers.find((item) => item.id === customerId);
    if (!customer) return false;
    const currentBalance = creditBalanceFor(customerId, state.creditLedger);
    const paidAmount = Math.min(Math.max(0, amount), currentBalance);
    if (!paidAmount) {
      set({ lastNotice: 'Enter a payment amount greater than zero.' });
      return false;
    }
    const entry: CreditLedgerEntry = {
      id: makeId('CRD'),
      customerId,
      customerName: customer.name,
      type: 'Payment Received',
      amount: paidAmount,
      date: today(),
      paymentMethod,
      note: note.trim() || 'Credit payment received.',
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    const creditLedger = [entry, ...state.creditLedger];
    const customers = applyCreditBalances(state.customers, creditLedger);
    const cleared = creditBalanceFor(customerId, creditLedger) <= 0;
    const sales = cleared
      ? state.sales.map((sale) => (
        sale.customerId === customerId && sale.payment === 'Credit' && !sale.creditClearedAt
          ? { ...sale, creditClearedAt: nowStamp(), auditTrail: [`Credit cleared by ${state.currentUser.name} on ${nowStamp()}`, ...sale.auditTrail] }
          : sale
      ))
      : state.sales;
    const pmtJE: JournalEntry = {
      id: makeId('JRN'),
      date: today(),
      source: 'Receipt',
      sourceId: entry.id,
      memo: `Credit payment: ${customer.name} — ${paidAmount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: paidAmount, credit: 0 },
        { accountId: 'acct-ar', accountName: 'Accounts Receivable', debit: 0, credit: paidAmount },
      ],
    };
    set({
      creditLedger,
      customers,
      sales,
      journalEntries: [pmtJE, ...state.journalEntries],
      auditLogs: addAudit(state, 'Cleared credit', 'Customers', `${customer.name} paid ${paidAmount}.`, { amount: paidAmount, entityType: 'CreditLedgerEntry', entityId: entry.id }),
      lastNotice: cleared ? `${customer.name} credit cleared.` : `${customer.name} credit payment saved.`,
    });
    void createCreditEntryInBackend(entry)
      .then((response) => set({
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? creditLedger,
        sales: response.bootstrap.sales,
      }))
      .catch(() => undefined);
    return true;
  },
  updateCreditEntry: (entryId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to edit credit entries.' });
      return;
    }
    const creditLedger = state.creditLedger.map((entry) => (
      entry.id === entryId ? { ...entry, ...patch } : entry
    ));
    set({
      creditLedger,
      customers: applyCreditBalances(state.customers, creditLedger),
      auditLogs: addAudit(state, 'Updated credit entry', 'Customers', entryId, { entityType: 'CreditLedgerEntry', entityId: entryId }),
      lastNotice: 'Credit entry updated.',
    });
    void patchCreditEntryInBackend(entryId, patch)
      .then((response) => set({
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? creditLedger,
      }))
      .catch(() => undefined);
  },
  deleteCreditEntry: (entryId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to delete credit entries.' });
      return false;
    }
    const creditLedger = state.creditLedger.filter((entry) => entry.id !== entryId);
    set({
      creditLedger,
      customers: applyCreditBalances(state.customers, creditLedger),
      auditLogs: addAudit(state, 'Deleted credit entry', 'Customers', entryId, { entityType: 'CreditLedgerEntry', entityId: entryId }),
      lastNotice: 'Credit entry deleted.',
    });
    void deleteCreditEntryInBackend(entryId)
      .then((response) => set({
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? creditLedger,
      }))
      .catch(() => undefined);
    return true;
  },
});
