import sys

DS = "C:/My Files/Projects/RhinoPeak Business Dashboard/rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts"

with open(DS, 'r', encoding='utf-8') as f:
    c = f.read()

changes = 0

# ===== Step 1: Update recordCreditNote with inventory return =====
old_cn = """  recordCreditNote: (saleId, amount, reason) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create')) {
      set({ lastNotice: 'You need Create sales permission to issue credit notes.' });
      return false;
    }
    const sale = state.sales.find((s) => s.id === saleId);
    if (!sale || amount <= 0) return false;
    const cn: JournalEntry = {
      id: makeId('JRN'),
      date: today(),
      source: 'Sale',
      sourceId: saleId,
      memo: `CREDIT NOTE: ${sale.invoiceNo ?? saleId}  ${reason}  ${amount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: sale.payment === 'Credit' ? 'acct-ar' : 'acct-cash', accountName: sale.payment === 'Credit' ? 'Accounts Receivable' : 'Cash / Bank', debit: 0, credit: amount },
        { accountId: 'acct-sales', accountName: 'Sales Revenue', debit: amount, credit: 0 },
        { accountId: 'acct-vat', accountName: 'VAT Payable', debit: 0, credit: 0 },
      ],
    };
    set((current) => ({
      journalEntries: [cn, ...current.journalEntries],
      auditLogs: addAudit(current, 'Issued credit note', 'Sales', `${sale.invoiceNo ?? saleId}: ${amount} credited.`, { amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `Credit note issued for ${sale.invoiceNo ?? saleId}.`,
    }));
    return true;
  },"""

new_cn = """  recordCreditNote: (saleId, amount, reason) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create')) {
      set({ lastNotice: 'You need Create sales permission to issue credit notes.' });
      return false;
    }
    const sale = state.sales.find((s) => s.id === saleId);
    if (!sale || amount <= 0) return false;
    const ratio = amount / Math.max(1, sale.amount);
    const returnItems = sale.items.map((i) => ({
      productId: i.productId,
      qty: Math.round(i.quantity * ratio * 100) / 100,
      costPrice: i.costPrice ?? 0,
    }));
    const entries = [
      {
        id: makeId('JRN'),
        date: today(),
        source: 'Sale',
        sourceId: saleId,
        memo: `Credit Note: ${sale.invoiceNo ?? saleId} - ${reason} (${amount})`,
        locked: false,
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
        lines: [
          { accountId: 'acct-sales-return', accountName: 'Sales Returns', debit: amount, credit: 0 },
          { accountId: 'acct-ar', accountName: 'Accounts Receivable', debit: 0, credit: amount },
        ],
      },
    ];
    const totalCOGS = returnItems.reduce((s, i) => s + i.qty * i.costPrice, 0);
    if (totalCOGS > 0) {
      entries.push({
        id: makeId('JRN'),
        date: today(),
        source: 'Sale',
        sourceId: saleId,
        memo: `COGS Reversal: Credit Note ${sale.invoiceNo ?? saleId}`,
        locked: false,
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
        lines: [
          { accountId: 'acct-inventory', accountName: 'Inventory', debit: totalCOGS, credit: 0 },
          { accountId: 'acct-cogs', accountName: 'Cost of Sales', debit: 0, credit: totalCOGS },
        ],
      });
    }
    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    returnItems.forEach((ri) => {
      if (ri.productId) {
        inventory = inventory.map((p) =>
          p.id === ri.productId
            ? { ...p, stock: Math.max(0, p.stock + ri.qty), status: p.stock + ri.qty <= p.reorderLevel ? 'Low Stock' as const : p.stock + ri.qty <= 0 ? 'Out of Stock' as const : 'In Stock' as const }
            : p
        );
        inventoryMovements = [{
          id: makeId('MOV'),
          productId: ri.productId,
          productName: ri.productId,
          delta: ri.qty,
          reason: 'Return',
          note: `Credit Note: ${sale.invoiceNo ?? saleId}`,
          user: state.currentUser.name,
          createdAt: nowStamp(),
        }, ...inventoryMovements];
      }
    });
    set((current) => ({
      journalEntries: [...entries, ...current.journalEntries],
      inventory,
      inventoryMovements,
      auditLogs: addAudit(current, 'Issued credit note', 'Sales', `${sale.invoiceNo ?? saleId}: ${amount} credited. Inventory returned.`, { amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `Credit note issued. Inventory returned.`,
    }));
    return true;
  },"""

if old_cn in c:
    c = c.replace(old_cn, new_cn, 1)
    changes += 1
    print("Step 1: recordCreditNote updated with inventory return")
else:
    print("Step 1: Could not find recordCreditNote pattern, checking for partial match...")
    # Partial check
    if "recordCreditNote:" in c:
        print("  recordCreditNote declaration exists")

# ===== Step 2: Update recordDebitNote with inventory return =====
old_dn = """  recordDebitNote: (purchaseId, amount, reason) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to issue debit notes.' });
      return false;
    }
    const purchase = state.purchases.find((p) => p.id === purchaseId);
    if (!purchase || amount <= 0) return false;
    const dn: JournalEntry = {
      id: makeId('JRN'),
      date: today(),
      source: 'Purchase',
      sourceId: purchaseId,
      memo: `DEBIT NOTE: ${purchase.billNo ?? purchaseId}  ${reason}  ${amount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: purchase.payment === 'Credit' ? 'acct-ap' : 'acct-cash', accountName: purchase.payment === 'Credit' ? 'Accounts Payable' : 'Cash / Bank', debit: 0, credit: amount },
        { accountId: 'acct-inventory', accountName: 'Inventory', debit: amount, credit: 0 },
        { accountId: 'acct-vat', accountName: 'VAT Input', debit: 0, credit: 0 },
      ],
    };
    set((current) => ({
      journalEntries: [dn, ...current.journalEntries],
      auditLogs: addAudit(current, 'Issued debit note', 'Purchases', `${purchase.billNo ?? purchaseId}: ${amount} debited.`, { amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchaseId }),
      lastNotice: `Debit note issued for ${purchase.billNo ?? purchaseId}.`,
    }));
    return true;
  },"""

new_dn = """  recordDebitNote: (purchaseId, amount, reason) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to issue debit notes.' });
      return false;
    }
    const purchase = state.purchases.find((p) => p.id === purchaseId);
    if (!purchase || amount <= 0) return false;
    const ratio = amount / Math.max(1, purchase.amount);
    const returnItems = purchase.items.map((i) => ({
      productId: i.productId,
      qty: Math.round(i.quantity * ratio * 100) / 100,
      costPrice: i.unitCost,
    }));
    const entries = [
      {
        id: makeId('JRN'),
        date: today(),
        source: 'Purchase',
        sourceId: purchaseId,
        memo: `Debit Note: ${purchase.billNo} - ${reason} (${amount})`,
        locked: false,
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
        lines: [
          { accountId: 'acct-ap', accountName: 'Accounts Payable', debit: amount, credit: 0 },
          { accountId: 'acct-purchase-return', accountName: 'Purchase Returns', debit: 0, credit: amount },
        ],
      },
    ];
    const totalCOGS = returnItems.reduce((s, i) => s + i.qty * i.costPrice, 0);
    if (totalCOGS > 0) {
      entries.push({
        id: makeId('JRN'),
      
