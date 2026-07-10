// @ts-nocheck
import { addAudit, nowStamp, makeId, roleCan, today, journalFromPurchase, journalFromGRN, journalFromGDN, reverseJournalEntry, applyInventoryDelta } from './dataHelpers';
import { createPurchaseInBackend, patchPurchaseInBackend, deletePurchaseInBackend, patchSupplierInBackend, createGRNInBackend, deleteGRNInBackend, createGDNInBackend, deleteGDNInBackend } from '@/lib/api';
import type { Purchase, PurchaseLineItem, GRN, GDN, PurchaseOrderRecord, POStatus, PurchaseRequisitionRecord, JournalEntry } from '@/lib/domain';

export const createPurchasesSlice = (set: SetFn, get: GetFn) => ({
  purchases: [],
  grns: [],
  gdns: [],
  purchaseOrders: [],
  purchaseRequisitions: [],
  addPurchase: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to add purchases.' });
      return false;
    }
    const supplier = input.supplierId ? state.suppliers.find((item) => item.id === input.supplierId) : undefined;
    const items = input.items.map((item) => {
      const product = state.inventory.find((entry) => entry.id === item.productId);
      const quantity = Math.max(0.01, item.quantity);
      const unitCost = Math.max(0, item.unitCost);
      const discount = Math.max(0, item.discount);
      const tax = Math.max(0, item.tax);
      return {
        productId: product?.id ?? item.productId,
        productName: product?.name ?? item.productName ?? 'Purchase item',
        quantity,
        unit: product?.unit ?? 'pcs',
        unitCost,
        discount,
        tax,
        lineTotal: quantity * unitCost - discount + tax,
      };
    }) as PurchaseLineItem[];
    if (!items.length) {
      set({ lastNotice: 'Add at least one purchase item.' });
      return false;
    }
    const purchase: Purchase = {
      id: makeId('PUR'),
      supplierId: supplier?.id ?? input.supplierId ?? '',
      supplierName: (supplier?.name ?? input.supplierName.trim()) || 'Supplier',
      billNo: input.billNo.trim() || `PB-${Date.now().toString().slice(-6)}`,
      date: input.date,
      dueDate: input.dueDate,
      items,
      subtotal: items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0),
      discountTotal: items.reduce((sum, item) => sum + item.discount, 0),
      taxTotal: items.reduce((sum, item) => sum + item.tax, 0),
      amount: items.reduce((sum, item) => sum + item.lineTotal, 0),
      payment: input.payment,
      status: input.status,
      notes: input.notes.trim(),
      attachmentIds: [],
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    if (purchase.status === 'Received') {
      items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, item.quantity);
        inventoryMovements = [{
          id: makeId('MOV'),
          productId: item.productId,
          productName: item.productName,
          delta: item.quantity,
          reason: 'Purchase',
          note: purchase.billNo,
          user: state.currentUser.name,
          createdAt: nowStamp(),
          referenceId: purchase.id,
        }, ...inventoryMovements];
      });
    }
    const supplierPayable = purchase.payment === 'Credit' ? purchase.amount : 0;
    set((current) => ({
      purchases: [purchase, ...current.purchases],
      suppliers: supplierPayable && purchase.supplierId
        ? current.suppliers.map((item) => item.id === purchase.supplierId ? { ...item, payableBalance: item.payableBalance + supplierPayable } : item)
        : current.suppliers,
      inventory,
      inventoryMovements,
      journalEntries: [journalFromPurchase(purchase), ...current.journalEntries],
      auditLogs: addAudit(current, 'Created purchase', 'Purchases', `${purchase.billNo} for ${purchase.supplierName}.`, { amount: purchase.amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchase.id }),
      lastNotice: `${purchase.billNo} saved.`,
    }));
    void createPurchaseInBackend(purchase)
      .then((response) => set({
        purchases: response.bootstrap.purchases ?? get().purchases,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
        inventory: response.bootstrap.inventory,
        inventoryMovements: response.bootstrap.inventoryMovements,
        journalEntries: response.bootstrap.journalEntries ?? get().journalEntries,
      }))
      .catch(() => undefined);
    return true;
  },
  updatePurchase: (purchaseId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to edit purchases.' });
      return;
    }
    set((current) => ({
      purchases: current.purchases.map((purchase) => purchase.id === purchaseId ? { ...purchase, ...patch, updatedAt: nowStamp() } : purchase),
      auditLogs: addAudit(current, 'Updated purchase', 'Purchases', purchaseId, { entityType: 'Purchase', entityId: purchaseId }),
      lastNotice: 'Purchase updated.',
    }));
    void patchPurchaseInBackend(purchaseId, patch)
      .then((response) => set({
        purchases: response.bootstrap.purchases ?? get().purchases,
      }))
      .catch(() => undefined);
  },
  deletePurchase: (purchaseId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to delete purchases.' });
      return false;
    }
    const purchase = state.purchases.find((entry) => entry.id === purchaseId);
    const purchaseRef = purchase?.billNo ?? purchaseId;
    const purchaseJE = purchase ? state.journalEntries.find((je) => je.source === 'Purchase' && je.sourceId === purchaseId) : null;
    set((current) => ({
      purchases: current.purchases.filter((p) => p.id !== purchaseId),
      journalEntries: purchaseJE ? [reverseJournalEntry(purchaseJE, `Purchase ${purchaseRef} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted purchase', 'Purchases', purchaseId, { entityType: 'Purchase', entityId: purchaseId }),
      lastNotice: 'Purchase deleted.',
    }));
    void deletePurchaseInBackend(purchaseId).catch(() => undefined);
    return true;
  },
  recordSupplierPayment: (supplierId, amount, paymentMethod, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to pay suppliers.' });
      return false;
    }
    const supplier = state.suppliers.find((item) => item.id === supplierId);
    if (!supplier || amount <= 0) return false;
    const pmtJE: JournalEntry = {
      id: makeId('JRN'),
      date: today(),
      source: 'Payment',
      sourceId: supplierId,
      memo: `Supplier payment: ${supplier.name} — ${amount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-ap', accountName: 'Accounts Payable', debit: amount, credit: 0 },
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: amount },
      ],
    };
    set((current) => ({
      suppliers: current.suppliers.map((item) => item.id === supplierId ? { ...item, payableBalance: Math.max(0, item.payableBalance - amount) } : item),
      journalEntries: [pmtJE, ...current.journalEntries],
      auditLogs: addAudit(current, 'Paid supplier', 'Purchases', `${supplier.name}: ${amount} by ${paymentMethod}.`, { amount, entityType: 'Supplier', entityId: supplierId }),
      lastNotice: 'Supplier payment saved.',
    }));
    void patchSupplierInBackend(supplierId, { payableBalance: Math.max(0, supplier.payableBalance - amount), notes: note || supplier.notes }).catch(() => undefined);
    return true;
  },
  addPurchaseOrder: (poData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const po: PurchaseOrderRecord = {
      ...poData, id: makeId('PO'), createdBy: user, createdAt: nowStamp(),
      poNo: poData.poNo || 'PO-' + Date.now().toString().slice(-6),
    };
    set({ purchaseOrders: [...state.purchaseOrders, po], lastNotice: 'PO created: ' + po.poNo });
    return po;
  },
  updatePurchaseOrder: (poId, patch) => {
    const state = get();
    set({
      purchaseOrders: state.purchaseOrders.map(p => p.id === poId ? { ...p, ...patch, updatedAt: nowStamp() } : p),
      lastNotice: 'Purchase Order updated',
    });
  },
  deletePurchaseOrder: (poId) => {
    const state = get();
    set({ purchaseOrders: state.purchaseOrders.filter(p => p.id !== poId), lastNotice: 'PO deleted' });
    return true;
  },
  receivePurchaseOrder: (poId, receivedItems) => {
    const state = get();
    const po = state.purchaseOrders.find(p => p.id === poId);
    if (!po) { set({ lastNotice: 'PO not found' }); return false; }
    const updatedItems = po.items.map(item => {
      const received = receivedItems.find(r => r.productId === item.productId);
      return received ? { ...item, receivedQty: (item.receivedQty || 0) + received.receivedQty } : item;
    });
    const allReceived = updatedItems.every(i => i.receivedQty >= i.quantity);
    const partiallyReceived = updatedItems.some(i => i.receivedQty > 0);
    const status: POStatus = allReceived ? 'Received' : partiallyReceived ? 'Partially Received' : 'Sent';
    set({
      purchaseOrders: state.purchaseOrders.map(p => p.id === poId ? { ...p, items: updatedItems, status } : p),
      lastNotice: 'PO updated: ' + po.poNo + ' (' + status + ')',
    });
    return true;
  },
  addPurchaseRequisition: (prData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const pr: PurchaseRequisitionRecord = {
      ...prData, id: makeId('PR'), createdBy: user, createdAt: nowStamp(),
      prNo: prData.prNo || 'PR-' + Date.now().toString().slice(-6),
    };
    set({ purchaseRequisitions: [...state.purchaseRequisitions, pr], lastNotice: 'PR created: ' + pr.prNo });
    return pr;
  },
  updatePurchaseRequisition: (prId, patch) => {
    const state = get();
    set({
      purchaseRequisitions: state.purchaseRequisitions.map(p => p.id === prId ? { ...p, ...patch, updatedAt: nowStamp() } : p),
      lastNotice: 'PR updated',
    });
  },
  deletePurchaseRequisition: (prId) => {
    const state = get();
    set({ purchaseRequisitions: state.purchaseRequisitions.filter(p => p.id !== prId), lastNotice: 'PR deleted' });
    return true;
  },
  convertPRToPO: (prId) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const pr = state.purchaseRequisitions.find(p => p.id === prId);
    if (!pr) { set({ lastNotice: 'PR not found' }); return null; }
    const po: PurchaseOrderRecord = {
      id: makeId('PO'), poNo: 'PO-' + Date.now().toString().slice(-6), supplierName: '',
      supplierContact: '', orderDate: today(), expectedDate: '',
      items: pr.items.map(i => ({
        productId: i.productId, productName: i.productName, quantity: i.quantity,
        unit: i.unit, rate: i.estimatedCost, amount: i.quantity * i.estimatedCost, receivedQty: 0,
      })),
      subtotal: pr.totalEstimated, discountTotal: 0, taxTotal: 0, total: pr.totalEstimated,
      status: 'Draft', notes: 'From PR: ' + pr.prNo, createdBy: user, createdAt: nowStamp(),
    };
    set({
      purchaseOrders: [...state.purchaseOrders, po],
      purchaseRequisitions: state.purchaseRequisitions.map(p =>
        p.id === prId ? { ...p, status: 'Converted' as const, convertedToPO: po.id } : p
      ),
      lastNotice: 'PR converted to PO: ' + po.poNo,
    });
    return po.id;
  },
  addGRN: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to add GRN.' });
      return false;
    }
    const grn: GRN = { ...input, createdAt: nowStamp() };
    const journalEntry = journalFromGRN(grn, state.inventory);
    set((current) => ({
      grns: [grn, ...current.grns],
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Added GRN', 'Inventory', grn.grnNo, { entityType: 'GRN', entityId: grn.id }),
      lastNotice: 'GRN saved.',
    }));
    void createGRNInBackend(grn).catch(() => undefined);
    return true;
  },
  deleteGRN: (grnId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to delete GRN.' });
      return false;
    }
    const grnJE = state.journalEntries.find((je) => je.memo.startsWith('GRN:') && je.sourceId === grnId);
    set((current) => ({
      grns: current.grns.filter((g) => g.id !== grnId),
      journalEntries: grnJE ? [reverseJournalEntry(grnJE, `GRN ${grnId} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted GRN', 'Inventory', grnId, { entityType: 'GRN', entityId: grnId }),
      lastNotice: 'GRN deleted.',
    }));
    void deleteGRNInBackend(grnId).catch(() => undefined);
    return true;
  },
  addGDN: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to add GDN.' });
      return false;
    }
    const gdn: GDN = { ...input, createdAt: nowStamp() };
    const journalEntry = journalFromGDN(gdn, state.inventory);
    set((current) => ({
      gdns: [gdn, ...current.gdns],
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Added GDN', 'Inventory', gdn.gdnNo, { entityType: 'GDN', entityId: gdn.id }),
      lastNotice: 'GDN saved.',
    }));
    void createGDNInBackend(gdn).catch(() => undefined);
    return true;
  },
  deleteGDN: (gdnId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to delete GDN.' });
      return false;
    }
    const gdnJE = state.journalEntries.find((je) => je.memo.startsWith('GDN:') && je.sourceId === gdnId);
    set((current) => ({
      gdns: current.gdns.filter((g) => g.id !== gdnId),
      journalEntries: gdnJE ? [reverseJournalEntry(gdnJE, `GDN ${gdnId} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted GDN', 'Inventory', gdnId, { entityType: 'GDN', entityId: gdnId }),
      lastNotice: 'GDN deleted.',
    }));
    void deleteGDNInBackend(gdnId).catch(() => undefined);
    return true;
  },
  bulkDeletePurchases: (purchaseIds) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission.' });
      return false;
    }
    let deleted = 0;
    set((current) => {
      const remaining = current.purchases.filter((p) => {
        if (purchaseIds.includes(p.id)) {
          deleted++;
          return false;
        }
        return true;
      });
      return {
        purchases: remaining,
        journalEntries: current.journalEntries.filter((je) => !purchaseIds.includes(je.sourceId) || je.source !== 'Purchase'),
        auditLogs: addAudit(current, 'Bulk deleted purchases', 'Purchases', `${deleted} purchases removed.`),
        lastNotice: `${deleted} purchase(s) deleted.`,
      };
    });
    return true;
  },
});
