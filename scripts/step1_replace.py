import sys

DS = "C:/My Files/Projects/RhinoPeak Business Dashboard/rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts"

with open(DS, 'r', encoding='utf-8') as f:
    c = f.read()

changes = 0

# ===== Step 1: Update recordCreditNote implementation =====
# Find the implementation (2nd occurrence of the pattern)
idx1 = c.find('recordCreditNote: (saleId')
if idx1 < 0:
    print('ERROR: recordCreditNote not found')
    sys.exit(1)
idx2 = c.find('recordCreditNote: (saleId', idx1 + 1)
if idx2 < 0:
    print('ERROR: recordCreditNote implementation not found (2nd occurrence)')
    sys.exit(1)

# Find the end of the implementation
arrow_idx = c.find(' => {', idx2)
old_end = c.find('return true;\n  },', arrow_idx) + len('return true;\n  },')

old_credit = c[idx2:old_end]

# New recordCreditNote implementation
new_credit = """  recordCreditNote: (saleId, amount, reason) => {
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
        memo: "" + "Credit Note: " + (sale.invoiceNo ?? saleId) + " - " + reason + " (" + amount + ")""",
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
        memo: "" + "COGS Reversal: Credit Note " + (sale.invoiceNo ?? saleId) + " (" + totalCOGS + ")"",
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
            ? { ...p, stock: Math.max(0, p.stock + ri.qty), status: (p.stock + ri.qty) <= p.reorderLevel ? 'Low Stock' as const : 'In Stock' as const }
            : p
        );
        inventoryMovements = [{
          id: makeId('MOV'),
          productId: ri.productId,
          productName: ri.productId,
          delta: ri.qty,
          reason: 'Return',
          note: "Credit Note: " + (sale.invoiceNo ?? saleId),
          user: state.currentUser.name,
          createdAt: nowStamp(),
        }, ...inventoryMovements];
      }
    });
    set((current) => ({
      journalEntries: [...entries, ...current.journalEntries],
      inventory,
      inventoryMovements,
      auditLogs: addAudit(current, 'Issued credit note', 'Sales', "" + (sale.invoiceNo ?? saleId) + ": " + amount + " credited. Inventory returned."", { amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: "Credit note issued for " + (sale.invoiceNo ?? saleId) + ". Inventory returned.",
    }));
    return true;
  },"""

c = c[:idx2] + new_credit + c[old_end:]
changes += 1
print('Step 1: recordCreditNote updated')

# ===== Step 2: Update recordDebitNote implementation =====
idx1b = c.find('recordDebitNote: (purchaseId')
if idx1b < 0:
    print('ERROR: recordDebitNote not found')
    sys.exit(1)
idx2b = c.find('recordDebitNote: (purchaseId', idx1b + 1)
if idx2b < 0:
    print('ERROR: recordDebitNote implementation not found')
    sys.exit(1)

arrow_idx = c.find(' => {', idx2b)
old_end_b = c.find('return true;\n  },', arrow_idx) + len('return true;\n  },')

old_debit = c[idx2b:old_end_b]

new_debit = """  recordDebitNote: (purchaseId, amount, reason) => {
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
        memo: "" + "Debit Note: " + (purchase.billNo ?? purchaseId) + " - " + reason + " (" + amount + ")"",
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
        date: today(),
        source: 'Purchase',
        sourceId: purchaseId,
        memo: "" + "Inventory Return: Debit Note " + (purchase.billNo ?? purchaseId) + " (" + totalCOGS + ")"",
        locked: false,
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
        lines: [
          { accountId: 'acct-ap', accountName: 'Accounts Payable', debit: totalCOGS, credit: 0 },
          { accountId: 'acct-inventory', accountName: 'Inventory', debit: 0, credit: totalCOGS },
        ],
      });
    }
    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    returnItems.forEach((ri) => {
      if (ri.productId) {
        inventory = inventory.map((p) =>
          p.id === ri.productId
            ? { ...p, stock: Math.max(0, p.stock - ri.qty), status: (p.stock - ri.qty) <= p.reorderLevel ? 'Low Stock' as const : (p.stock - ri.qty) <= 0 ? 'Out of Stock' as const : 'In Stock' as const }
            : p
        );
        inventoryMovements = [{
          id: makeId('MOV'),
          productId: ri.productId,
          productName: ri.productId,
          delta: -ri.qty,
          reason: 'Return',
          note: "Debit Note: " + (purchase.billNo ?? purchaseId),
          user: state.currentUser.name,
          createdAt: nowStamp(),
        }, ...inventoryMovements];
      }
    });
    set((current) => ({
      journalEntries: [...entries, ...current.journalEntries],
      inventory,
      inventoryMovements,
      auditLogs: addAudit(current, 'Issued debit note', 'Purchases', "" + (purchase.billNo ?? purchaseId) + ": " + amount + " debited. Inventory returned."", { amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchaseId }),
      lastNotice: "Debit note issued. Inventory returned.",
    }));
    return true;
  },"""

c = c[:idx2b] + new_debit + c[old_end_b:]
changes += 1
print('Step 2: recordDebitNote updated')

# Write back
with open(DS, 'w', encoding='utf-8') as f:
    f.write(c)

print(f'Done. {changes} changes made.')
