// @ts-nocheck
import { addAudit, nowStamp, makeId, roleCan, today, journalFromStockMovement, journalFromWorkOrder, reverseJournalEntry, applyInventoryDelta, inventoryCategoriesFrom, journalFromPurchase, getStockStatus, defaultInventoryCategories } from './dataHelpers';
import { createPurchaseInBackend, createProductInBackend, patchProductInBackend, deleteProductInBackend, createInventoryCategoryInBackend, patchInventoryCategoryInBackend, deleteInventoryCategoryInBackend, createMovementInBackend, patchMovementInBackend, deleteMovementInBackend, createWorkOrderInBackend, deleteWorkOrderInBackend } from '@/lib/api';
import { isPaidPlan, planLimits } from '@/lib/domain';
import type { Purchase, PurchaseLineItem, InventoryProduct, InventoryMovement, WorkOrder, JournalEntry, JournalLine } from '@/lib/domain';

export const createInventorySlice = (set: SetFn, get: GetFn) => ({
  inventory: [],
  inventoryCategories: defaultInventoryCategories,
  inventoryMovements: [],
  workOrders: [],
  addInventoryProduct: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to add products.' });
      return false;
    }
    if (!isPaidPlan(state.plan) && state.inventory.length >= planLimits[state.plan].products) {
      set({ lastNotice: 'Free plan limit reached: 20 inventory products. Upgrade to Pro for unlimited products.' });
      return false;
    }

    const product: InventoryProduct = {
      id: makeId('PRD'),
      ...input,
      status: getStockStatus(input.stock, input.reorderLevel),
      productImage: input.productImage ?? '',
      maxStock: input.maxStock ?? 100,
    };

    set((current) => ({
      inventory: [product, ...current.inventory],
      auditLogs: addAudit(current, 'Created product', 'Inventory', `${product.name} added to catalog.`, { entityType: 'InventoryProduct', entityId: product.id }),
      lastNotice: `${product.name} added to inventory.`,
    }));
    void createProductInBackend(product).catch(() => undefined);

    // Auto-generate supplier bill when stock > 0, supplier is specified, and generateBill is not false
    const billSupplierName = (input.billSupplier || input.supplier).trim();
    if (input.stock > 0 && billSupplierName && input.generateBill !== false) {
      const purchaseId = makeId('PUR');
      const billNo = `PB-${Date.now().toString().slice(-6)}`;
      const todayStr = today();
      const lineTotal = input.stock * input.costPrice;
      const foundSupplier = state.suppliers.find((s) => s.name.toLowerCase() === billSupplierName.toLowerCase());

      const items: PurchaseLineItem[] = [{
        productId: product.id,
        productName: product.name,
        quantity: input.stock,
        unit: input.unit || 'pcs',
        unitCost: input.costPrice,
        discount: 0,
        tax: 0,
        lineTotal,
      }];

      const purchase: Purchase = {
        id: purchaseId,
        supplierId: foundSupplier?.id ?? '',
        supplierName: billSupplierName,
        billNo,
        date: todayStr,
        dueDate: todayStr,
        items,
        subtotal: lineTotal,
        discountTotal: 0,
        taxTotal: 0,
        amount: lineTotal,
        payment: 'Credit',
        status: 'Received',
        notes: `Auto-generated bill for initial stock of ${product.name}`,
        attachmentIds: [],
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
      };

      const movement: InventoryMovement = {
        id: makeId('MOV'),
        productId: product.id,
        productName: product.name,
        delta: input.stock,
        reason: 'Purchase',
        note: purchase.billNo,
        user: state.currentUser.name,
        createdAt: nowStamp(),
        referenceId: purchase.id,
      };

      set((current) => ({
        purchases: [purchase, ...current.purchases],
        inventoryMovements: [movement, ...current.inventoryMovements],
        journalEntries: [journalFromPurchase(purchase), ...current.journalEntries],
        suppliers: foundSupplier
          ? current.suppliers.map((s) =>
              s.id === foundSupplier.id
                ? { ...s, payableBalance: s.payableBalance + lineTotal }
                : s
            )
          : current.suppliers,
        auditLogs: addAudit(current, 'Auto-generated supplier bill', 'Purchases', `${purchase.billNo} for ${purchase.supplierName}.`, { amount: purchase.amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchase.id }),
        lastNotice: `${product.name} added to inventory. Supplier bill ${purchase.billNo} generated.`,
      }));
      void createPurchaseInBackend(purchase).catch(() => undefined);
    }

    return true;
  },
  updateInventoryProduct: (productId, patch, generateBill, billSupplier) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit products.' });
      return;
    }
    const product = state.inventory.find((item) => item.id === productId);
    if (!product) return;
    const nextPatch = {
      ...patch,
      status: getStockStatus(patch.stock ?? product.stock, patch.reorderLevel ?? product.reorderLevel),
    };
    set((current) => ({
      inventory: current.inventory.map((item) => (
        item.id === productId ? { ...item, ...nextPatch } : item
      )),
      auditLogs: addAudit(current, 'Updated product', 'Inventory', `${product.name} edited.`, { entityType: 'InventoryProduct', entityId: productId }),
      lastNotice: `${product.name} updated.`,
    }));
    void patchProductInBackend(productId, nextPatch)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
      }))
      .catch(() => undefined);

    // Auto-generate supplier bill when stock is increased, supplier is specified, and generateBill is not false
    const oldStock = product.stock;
    const newStock = patch.stock ?? oldStock;
    const stockDelta = newStock - oldStock;
    const defaultSupplier = (patch.supplier ?? product.supplier).trim();
    const effectiveSupplier = (billSupplier || defaultSupplier).trim();
    if (stockDelta > 0 && effectiveSupplier && generateBill !== false) {
      const purchaseId = makeId('PUR');
      const billNo = `PB-${Date.now().toString().slice(-6)}`;
      const todayStr = today();
      const unitCost = patch.costPrice ?? product.costPrice;
      const lineTotal = stockDelta * unitCost;
      const foundSupplier = state.suppliers.find((s) => s.name.toLowerCase() === effectiveSupplier.toLowerCase());

      const items: PurchaseLineItem[] = [{
        productId,
        productName: product.name,
        quantity: stockDelta,
        unit: product.unit || 'pcs',
        unitCost,
        discount: 0,
        tax: 0,
        lineTotal,
      }];

      const purchase: Purchase = {
        id: purchaseId,
        supplierId: foundSupplier?.id ?? '',
        supplierName: effectiveSupplier,
        billNo,
        date: todayStr,
        dueDate: todayStr,
        items,
        subtotal: lineTotal,
        discountTotal: 0,
        taxTotal: 0,
        amount: lineTotal,
        payment: 'Credit',
        status: 'Received',
        notes: `Auto-generated bill for stock increase of ${product.name}\,`,
        attachmentIds: [],
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
      };

      const movement: InventoryMovement = {
        id: makeId('MOV'),
        productId,
        productName: product.name,
        delta: stockDelta,
        reason: 'Purchase',
        note: purchase.billNo,
        user: state.currentUser.name,
        createdAt: nowStamp(),
        referenceId: purchase.id,
      };

      set((current) => ({
        purchases: [purchase, ...current.purchases],
        inventoryMovements: [movement, ...current.inventoryMovements],
        journalEntries: [journalFromPurchase(purchase), ...current.journalEntries],
        suppliers: foundSupplier
          ? current.suppliers.map((s) =>
              s.id === foundSupplier.id
                ? { ...s, payableBalance: s.payableBalance + lineTotal }
                : s
            )
          : current.suppliers,
        auditLogs: addAudit(current, 'Auto-generated supplier bill', 'Purchases', `${purchase.billNo} for ${purchase.supplierName}.`, { amount: purchase.amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchase.id }),
        lastNotice: `${product.name} updated. Supplier bill ${purchase.billNo} generated.`,
      }));
      void createPurchaseInBackend(purchase).catch(() => undefined);
    }
  },
  deleteInventoryProduct: (productId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to delete products.' });
      return false;
    }
    const product = state.inventory.find((item) => item.id === productId);
    if (!product) return false;
    set((current) => ({
      inventory: current.inventory.filter((item) => item.id !== productId),
      inventoryMovements: current.inventoryMovements.filter((movement) => movement.productId !== productId),
      auditLogs: addAudit(current, 'Deleted product', 'Inventory', `${product.name} deleted.`, { entityType: 'InventoryProduct', entityId: productId }),
      lastNotice: `${product.name} deleted from inventory.`,
    }));
    void deleteProductInBackend(productId)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
      }))
      .catch(() => undefined);
    return true;
  },
  addInventoryCategory: (name) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit categories.' });
      return false;
    }
    const cleanName = name.trim();
    if (!cleanName) {
      set({ lastNotice: 'Category name is required.' });
      return false;
    }
    const categories = inventoryCategoriesFrom(state.inventoryCategories, state.inventory);
    if (categories.some((category) => category.toLowerCase() === cleanName.toLowerCase())) {
      set({ lastNotice: 'That category already exists.' });
      return false;
    }
    set((current) => ({
      inventoryCategories: inventoryCategoriesFrom([...current.inventoryCategories, cleanName], current.inventory),
      auditLogs: addAudit(current, 'Created category', 'Inventory', `${cleanName} category added.`),
      lastNotice: `${cleanName} category added.`,
    }));
    void createInventoryCategoryInBackend(cleanName)
      .then((response) => set((current) => ({
        inventoryCategories: inventoryCategoriesFrom([...current.inventoryCategories, ...response.categories], current.inventory),
      })))
      .catch(() => undefined);
    return true;
  },
  renameInventoryCategory: (oldName, newName) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit categories.' });
      return false;
    }
    const cleanOldName = oldName.trim();
    const cleanNewName = newName.trim();
    if (!cleanOldName || !cleanNewName) {
      set({ lastNotice: 'Category name is required.' });
      return false;
    }
    if (cleanOldName.toLowerCase() !== cleanNewName.toLowerCase()) {
      const categories = inventoryCategoriesFrom(state.inventoryCategories, state.inventory);
      if (categories.some((category) => category.toLowerCase() === cleanNewName.toLowerCase())) {
        set({ lastNotice: 'That category already exists.' });
        return false;
      }
    }
    const updatedInventory = state.inventory.map((product) => (
      product.category.toLowerCase() === cleanOldName.toLowerCase()
        ? { ...product, category: cleanNewName }
        : product
    ));
    const renamedProducts = updatedInventory.filter((product) => product.category === cleanNewName);

    set((current) => ({
      inventory: updatedInventory,
      inventoryCategories: inventoryCategoriesFrom(
        current.inventoryCategories.map((category) => (
          category.toLowerCase() === cleanOldName.toLowerCase() ? cleanNewName : category
        )),
        updatedInventory
      ),
      auditLogs: addAudit(current, 'Renamed category', 'Inventory', `${cleanOldName} changed to ${cleanNewName}.`),
      lastNotice: `${cleanOldName} changed to ${cleanNewName}.`,
    }));
    void patchInventoryCategoryInBackend(cleanOldName, cleanNewName)
      .then((response) => set((current) => ({
        inventory: response.bootstrap.inventory,
        inventoryCategories: inventoryCategoriesFrom([...current.inventoryCategories, ...response.categories], response.bootstrap.inventory),
      })))
      .catch(() => {
        renamedProducts.forEach((product) => {
          void createProductInBackend(product).catch(() => undefined);
        });
      });
    return true;
  },
  deleteInventoryCategory: (name) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit categories.' });
      return false;
    }
    const cleanName = name.trim();
    const usedCount = state.inventory.filter((product) => product.category.toLowerCase() === cleanName.toLowerCase()).length;
    if (usedCount) {
      set({ lastNotice: 'Move products to another category before deleting this category.' });
      return false;
    }
    set((current) => ({
      inventoryCategories: inventoryCategoriesFrom(
        current.inventoryCategories.filter((category) => category.toLowerCase() !== cleanName.toLowerCase()),
        current.inventory
      ),
      auditLogs: addAudit(current, 'Deleted category', 'Inventory', `${cleanName} category deleted.`),
      lastNotice: `${cleanName} category deleted.`,
    }));
    void deleteInventoryCategoryInBackend(cleanName)
      .then((response) => set((current) => ({
        inventoryCategories: inventoryCategoriesFrom(response.categories, current.inventory),
      })))
      .catch(() => undefined);
    return true;
  },
  recordStockMovement: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to record stock movements.' });
      return false;
    }
    const product = state.inventory.find((item) => item.id === input.productId);
    if (!product) return false;

    const inventory = applyInventoryDelta(state.inventory, input.productId, input.delta);
    const movement: InventoryMovement = {
      id: makeId('MOV'),
      productId: product.id,
      productName: product.name,
      delta: input.delta,
      reason: input.reason,
      note: input.note,
      user: state.currentUser.name,
      createdAt: nowStamp(),
      supplier: input.supplier,
      costPerUnit: input.costPerUnit,
    };

    const journalEntry = journalFromStockMovement(movement, product, state.currentUser.name);

    set({
      inventory,
      inventoryMovements: [movement, ...state.inventoryMovements],
      journalEntries: journalEntry ? [journalEntry, ...state.journalEntries] : state.journalEntries,
      auditLogs: addAudit(state, 'Recorded stock movement', 'Inventory', `${product.name}: ${input.delta > 0 ? '+' : ''}${input.delta}.`, { entityType: 'InventoryMovement', entityId: movement.id }),
      lastNotice: 'Stock movement saved.',
    });
    void createMovementInBackend(movement)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
        inventoryMovements: response.bootstrap.inventoryMovements,
        journalEntries: response.bootstrap.journalEntries ?? get().journalEntries,
      }))
      .catch(() => undefined);
    return true;
  },
  updateStockMovement: (movementId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit stock movements.' });
      return;
    }
    set((current) => ({
      inventoryMovements: current.inventoryMovements.map((movement) => (
        movement.id === movementId ? { ...movement, ...patch } : movement
      )),
      auditLogs: addAudit(current, 'Updated stock movement', 'Inventory', movementId, { entityType: 'InventoryMovement', entityId: movementId }),
      lastNotice: 'Stock movement updated.',
    }));
    void patchMovementInBackend(movementId, patch).catch(() => undefined);
  },
  deleteStockMovement: (movementId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to delete stock movements.' });
      return false;
    }
    set((current) => ({
      inventoryMovements: current.inventoryMovements.filter((movement) => movement.id !== movementId),
      auditLogs: addAudit(current, 'Deleted stock movement', 'Inventory', movementId, { entityType: 'InventoryMovement', entityId: movementId }),
      lastNotice: 'Stock movement deleted.',
    }));
    void deleteMovementInBackend(movementId).catch(() => undefined);
    return true;
  },
  addWorkOrder: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to add work orders.' });
      return false;
    }
    const wo: WorkOrder = { ...input, createdAt: nowStamp() };
    const journalEntry = wo.quantityProduced > 0 ? journalFromWorkOrder(wo, state.inventory, state.currentUser.name) : null;
    set((current) => ({
      workOrders: [wo, ...current.workOrders],
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Added Work Order', 'Manufacturing', wo.orderNo, { entityType: 'WorkOrder', entityId: wo.id }),
      lastNotice: 'Work order saved.',
    }));
    void createWorkOrderInBackend(wo).catch(() => undefined);
    return true;
  },
  updateWorkOrder: (woId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to update work orders.' });
      return;
    }
    const previous = state.workOrders.find((wo) => wo.id === woId);
    if (!previous) return;
    const updated: WorkOrder = { ...previous, ...patch };
    const producedChanged = updated.quantityProduced > 0 && previous.quantityProduced !== updated.quantityProduced;
    const journalEntry = producedChanged ? journalFromWorkOrder(updated, state.inventory, state.currentUser.name) : null;
    set((current) => ({
      workOrders: current.workOrders.map((wo) => wo.id === woId ? updated : wo),
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Updated Work Order', 'Manufacturing', updated.orderNo, { entityType: 'WorkOrder', entityId: woId }),
      lastNotice: 'Work order updated.',
    }));
  },
  deleteWorkOrder: (woId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to delete work orders.' });
      return false;
    }
    const woJE = state.journalEntries.find((je) => je.source === 'Manufacturing' && je.sourceId === woId);
    set((current) => ({
      workOrders: current.workOrders.filter((wo) => wo.id !== woId),
      journalEntries: woJE ? [reverseJournalEntry(woJE, `Work Order ${woId} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted Work Order', 'Manufacturing', woId, { entityType: 'WorkOrder', entityId: woId }),
      lastNotice: 'Work order deleted.',
    }));
    void deleteWorkOrderInBackend(woId).catch(() => undefined);
    return true;
  },
  postManufacturingConsumption: (workOrderId, items, date) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view') && !roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.view')) {
      set({ lastNotice: 'Insufficient permissions to post manufacturing consumption.' });
      return false;
    }
    if (items.length === 0) return false;
    const totalCost = items.reduce((s, i) => s + (i.costPrice * i.quantity), 0);
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: workOrderId,
      memo: `Material consumed for Work Order ${workOrderId} — ${totalCost}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-wip', accountName: 'Work in Progress', debit: totalCost, credit: 0 },
        { accountId: 'acct-inventory', accountName: 'Inventory', debit: 0, credit: totalCost },
      ],
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted material consumption', 'Manufacturing', `WO ${workOrderId}: ${items.length} items consumed.`, { entityType: 'WorkOrder', entityId: workOrderId, amount: totalCost }),
      lastNotice: `Material consumption posted for Work Order ${workOrderId}.`,
    }));
    return true;
  },
  postScrapEntry: (workOrderId, scrapAmount, date, note) => {
    const state = get();
    if (scrapAmount <= 0) return false;
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: workOrderId,
      memo: `Scrap: ${note || 'Work Order scrap'} — ${scrapAmount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-cogs', accountName: 'Cost of Goods Sold', debit: scrapAmount, credit: 0 },
        { accountId: 'acct-wip', accountName: 'Work in Progress', debit: 0, credit: scrapAmount },
      ],
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted scrap loss', 'Manufacturing', `WO ${workOrderId}: ${scrapAmount} scrap.`, { entityType: 'WorkOrder', entityId: workOrderId, amount: scrapAmount }),
      lastNotice: `Scrap entry posted for Work Order ${workOrderId}.`,
    }));
    return true;
  },
  postByproductCredit: (workOrderId, byproductValue, date, note) => {
    const state = get();
    if (byproductValue <= 0) return false;
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: workOrderId,
      memo: `Byproduct: ${note || 'Byproduct recovery'} — ${byproductValue}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-wip', accountName: 'Work in Progress', debit: 0, credit: byproductValue },
        { accountId: 'acct-inventory', accountName: 'Inventory', debit: byproductValue, credit: 0 },
      ],
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted byproduct credit', 'Manufacturing', `WO ${workOrderId}: ${byproductValue} byproduct.`, { entityType: 'WorkOrder', entityId: workOrderId, amount: byproductValue }),
      lastNotice: `Byproduct credit posted for Work Order ${workOrderId}.`,
    }));
    return true;
  },
  postFinishedGoods: (batchRecordId, productName, quantity, actualCost, standardCost, date, note) => {
    const state = get();
    if (quantity <= 0 || actualCost <= 0) return false;
    const variance = standardCost > 0 ? actualCost - standardCost : 0;
    const varianceAbs = Math.abs(variance);
    const lines: JournalLine[] = [
      { accountId: 'acct-finished-goods', accountName: 'Finished Goods', debit: quantity > 0 ? actualCost : 0, credit: 0 },
      { accountId: 'acct-wip', accountName: 'Work in Progress', debit: 0, credit: actualCost },
    ];
    if (variance !== 0 && varianceAbs > 0.01) {
      lines.push({
        accountId: variance > 0 ? 'acct-cogs' : 'acct-inv-adjustment',
        accountName: variance > 0 ? 'Cost of Goods Sold' : 'Inventory Adjustments',
        debit: variance > 0 ? varianceAbs : 0,
        credit: variance < 0 ? varianceAbs : 0,
      });
    }
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: batchRecordId,
      memo: `Finished goods: ${note || productName} x${quantity} — actual ${actualCost}${variance !== 0 ? `, variance ${variance > 0 ? '+' : ''}${variance}` : ''}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines,
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted finished goods', 'Manufacturing', `Batch ${batchRecordId}: ${productName} x${quantity}.`, { entityType: 'BatchRecord', entityId: batchRecordId, amount: actualCost }),
      lastNotice: `Finished goods posted for ${productName}.`,
    }));
    return true;
  },
});
