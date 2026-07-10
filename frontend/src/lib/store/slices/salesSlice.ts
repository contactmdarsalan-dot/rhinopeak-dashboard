// @ts-nocheck
import { addAudit, nowStamp, makeId, roleCan, today, saleTotal, journalFromSale, journalFromSaleCOGS, reverseJournalEntry, applyInventoryDelta, applyCreditBalances, recalculateCustomers, activeMonthSalesCount } from './dataHelpers';
import { createSaleInBackend, patchSaleInBackend, deleteSaleInBackend } from '@/lib/api';
import { isPaidPlan, planLimits } from '@/lib/domain';
import type { Sale, SaleLineItem, Customer, CreditLedgerEntry, Quote, QuoteItem, QuoteStatus, SalesOrderRecord, SalesOrderStatus, DeliveryNote } from '@/lib/domain';

export const createSalesSlice = (set: SetFn, get: GetFn) => ({
  sales: [],
  quotes: [],
  salesOrders: [],
  deliveryNotes: [],
  addSale: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create')) {
      set({ lastNotice: 'You need Create sales permission to record sales.' });
      return false;
    }
    if (!isPaidPlan(state.plan) && activeMonthSalesCount(state.sales) >= planLimits[state.plan].salesEntries) {
      set({ lastNotice: 'Free plan limit reached: 100 sales entries this month. Upgrade to Pro for unlimited sales.' });
      return false;
    }

    const priceLevel = input.priceLevelId
      ? state.priceLevels.find((p) => p.id === input.priceLevelId)
      : null;
    const priceMultiplier = priceLevel?.multiplier ?? 1;

    const lineItems = input.items
      .map((item) => {
        if (input.quickSaleProductName && !item.productId) {
          return {
            productId: '',
            productName: input.quickSaleProductName.trim(),
            quantity: Math.max(0.01, item.quantity),
            unitPrice: Math.max(0, input.quickSaleUnitPrice ?? 0),
            discount: Math.max(0, item.discount),
            tax: Math.max(0, item.tax),
            sku: '',
            unit: 'pcs' as const,
            costPrice: 0,
          } satisfies SaleLineItem;
        }
        const product = state.inventory.find((entry) => entry.id === item.productId);
        if (!product) return null;
        const basePrice = product.price * priceMultiplier;
        return {
          productId: product.id,
          productName: product.name,
          quantity: Math.max(0.01, item.quantity),
          unitPrice: Math.round(basePrice * 100) / 100,
          discount: Math.max(0, item.discount),
          tax: Math.max(0, item.tax),
          sku: product.sku,
          unit: product.unit ?? 'pcs',
          costPrice: product.costPrice,
        } satisfies SaleLineItem;
      })
      .filter(Boolean) as SaleLineItem[];

    if (!lineItems.length) {
      set({ lastNotice: 'Add at least one product before confirming the sale.' });
      return false;
    }

    const existingCustomer = input.customerId
      ? state.customers.find((customer) => customer.id === input.customerId)
      : state.customers.find((customer) => customer.name.toLowerCase() === input.customerName.trim().toLowerCase());

    if (!existingCustomer && !isPaidPlan(state.plan) && state.customers.length >= planLimits[state.plan].customerProfiles) {
      set({ lastNotice: 'Free plan limit reached: 50 customer profiles. Upgrade to Pro for unlimited CRM.' });
      return false;
    }

    const customer: Customer = existingCustomer ?? {
      id: makeId('CUST'),
      name: input.customerName.trim(),
      email: input.customerContact.includes('@') ? input.customerContact.trim() : '',
      phone: input.customerContact.includes('@') ? '' : input.customerContact.trim(),
      address: '',
      notes: 'Created from sale entry.',
      tags: ['new'],
      totalSpent: 0,
      orders: 0,
      lastOrder: input.date,
      segment: 'Occasional',
      birthday: '',
    };

    const sale: Sale = {
      id: makeId('ORD'),
      customerId: customer.id,
      customer: customer.name,
      products: lineItems.map((item) => `${item.productName} x ${item.quantity}${item.unit ? ` ${item.unit}` : ''}`).join(', '),
      items: lineItems,
      amount: saleTotal(lineItems, input.status),
      payment: input.payment,
      status: input.status,
      date: input.date,
      createdBy: state.currentUser.name,
      invoiceNo: `${state.settings.invoicePrefix || 'RP'}-${Date.now().toString().slice(-6)}`,
      invoiceType: input.invoiceType ?? 'Tax Invoice',
      buyerPan: input.buyerPan?.trim() ?? '',
      creditDueDate: input.payment === 'Credit' ? input.creditDueDate : undefined,
      notes: input.notes?.trim() ?? '',
      currency: input.currency,
      exchangeRate: input.exchangeRate,
      priceLevelId: input.priceLevelId,
      priceLevelName: priceLevel?.name,
      billingAddressId: input.billingAddressId,
      shippingAddressId: input.shippingAddressId,
      subtotal: lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
      discountTotal: lineItems.reduce((sum, item) => sum + item.discount, 0),
      taxTotal: lineItems.reduce((sum, item) => sum + item.tax, 0),
      taxableAmount: lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice - item.discount, 0),
      vatAmount: lineItems.reduce((sum, item) => sum + item.tax, 0),
      auditTrail: [`Created by ${state.currentUser.name} on ${nowStamp()}`],
    };

    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    if (input.status !== 'Refunded') {
      lineItems.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, -item.quantity);
        inventoryMovements = [
          {
            id: makeId('MOV'),
            productId: item.productId,
            productName: item.productName,
            delta: -item.quantity,
            reason: 'Sale',
            note: sale.id,
            user: state.currentUser.name,
            createdAt: nowStamp(),
          },
          ...inventoryMovements,
        ];
      });
    }

    const creditEntry: CreditLedgerEntry | null = input.payment === 'Credit' && sale.status !== 'Refunded'
      ? {
          id: makeId('CRD'),
          customerId: customer.id,
          customerName: customer.name,
          saleId: sale.id,
          invoiceNo: sale.invoiceNo,
          type: 'Credit Sale',
          amount: sale.amount,
          date: input.date,
          dueDate: input.creditDueDate,
          paymentMethod: 'Credit',
          note: sale.products,
          createdBy: state.currentUser.name,
          createdAt: nowStamp(),
        }
      : null;

    const sales = [sale, ...state.sales];
    const creditLedger = creditEntry ? [creditEntry, ...state.creditLedger] : state.creditLedger;
    const customers = applyCreditBalances(recalculateCustomers(
      existingCustomer ? state.customers : [customer, ...state.customers],
      sales
    ), creditLedger);

    set({
      sales,
      customers,
      creditLedger,
      inventory,
      inventoryMovements,
      journalEntries: (() => {
        const entries = [journalFromSale(sale)];
        const cogs = journalFromSaleCOGS(sale);
        if (cogs) entries.push(cogs);
        return [...entries, ...state.journalEntries];
      })(),
      auditLogs: addAudit(state, 'Created sale', 'Sales', `${sale.id} for ${customer.name}.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: sale.id }),
      lastNotice: `${sale.id} recorded successfully.`,
    });
    void createSaleInBackend(sale)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? get().creditLedger,
        journalEntries: response.bootstrap.journalEntries ?? get().journalEntries,
      }))
      .catch(() => undefined);
    return true;
  },
  updateSale: (saleId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.update')) {
      set({ lastNotice: 'You need Update sales permission to edit sales.' });
      return;
    }
    const sale = state.sales.find((entry) => entry.id === saleId);
    if (!sale) return;
    const nextPatch = {
      ...patch,
      auditTrail: [`Edited by ${state.currentUser.name} on ${nowStamp()}`, ...sale.auditTrail],
      updatedAt: nowStamp(),
    };
    const sales = state.sales.map((entry) => (
      entry.id === saleId ? { ...entry, ...nextPatch } : entry
    ));
    set({
      sales,
      customers: recalculateCustomers(state.customers, sales),
      auditLogs: addAudit(state, 'Updated sale', 'Sales', `${saleId} edited.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `${saleId} updated.`,
    });
    void patchSaleInBackend(saleId, nextPatch).catch(() => undefined);
  },
  updateSaleStatus: (saleId, status) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.update')) {
      set({ lastNotice: 'You need Update sales permission to change sale status.' });
      return false;
    }
    const sale = state.sales.find((entry) => entry.id === saleId);
    if (!sale) return false;

    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    let journalEntries = state.journalEntries;
    if (sale.status !== 'Refunded' && status === 'Refunded') {
      sale.items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, item.quantity);
        inventoryMovements = [
          {
            id: makeId('MOV'),
            productId: item.productId,
            productName: item.productName,
            delta: item.quantity,
            reason: 'Return',
            note: `${sale.id} refunded`,
            user: state.currentUser.name,
            createdAt: nowStamp(),
          },
          ...inventoryMovements,
        ];
      });
      const saleJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.includes(sale.customer));
      const cogsJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.startsWith('COGS'));
      if (saleJE) journalEntries = [reverseJournalEntry(saleJE, `Sale ${sale.invoiceNo ?? saleId} refunded`), ...journalEntries];
      if (cogsJE) journalEntries = [reverseJournalEntry(cogsJE, `COGS reversal for ${sale.invoiceNo ?? saleId}`), ...journalEntries];
    }
    if (sale.status === 'Refunded' && status !== 'Refunded') {
      sale.items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, -item.quantity);
      });
    }

    const sales = state.sales.map((entry) => {
      if (entry.id !== saleId) return entry;
      return {
        ...entry,
        status,
        amount: saleTotal(entry.items, status),
        auditTrail: [`Status changed to ${status} by ${state.currentUser.name} on ${nowStamp()}`, ...entry.auditTrail],
      };
    });

    set({
      sales,
      customers: recalculateCustomers(state.customers, sales),
      inventory,
      inventoryMovements,
      journalEntries,
      auditLogs: addAudit(state, 'Updated sale status', 'Sales', `${saleId} changed to ${status}.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `${saleId} updated.`,
    });
    void patchSaleInBackend(saleId, { status }).catch(() => undefined);
    return true;
  },
  softDeleteSale: (saleId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.delete')) {
      set({ lastNotice: 'You need Delete sales permission to remove sales.' });
      return false;
    }
    const sale = state.sales.find((entry) => entry.id === saleId);
    if (!sale || sale.deletedAt) return false;

    let inventory = state.inventory;
    let journalEntries = state.journalEntries;
    if (sale.status !== 'Refunded') {
      sale.items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, item.quantity);
      });
      const saleJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.includes(sale.customer));
      const cogsJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.startsWith('COGS'));
      if (saleJE) journalEntries = [reverseJournalEntry(saleJE, `Sale ${sale.invoiceNo ?? saleId} deleted`), ...journalEntries];
      if (cogsJE) journalEntries = [reverseJournalEntry(cogsJE, `COGS reversal for ${sale.invoiceNo ?? saleId}`), ...journalEntries];
    }

    const sales = state.sales.map((entry) => (
      entry.id === saleId
        ? {
            ...entry,
            deletedAt: nowStamp(),
            auditTrail: [`Soft-deleted by ${state.currentUser.name} on ${nowStamp()}`, ...entry.auditTrail],
          }
        : entry
    ));

    set({
      sales,
      customers: recalculateCustomers(state.customers, sales),
      inventory,
      journalEntries,
      auditLogs: addAudit(state, 'Soft-deleted sale', 'Sales', `${saleId} removed from active sales.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `${saleId} moved to audit trail.`,
    });
    void deleteSaleInBackend(saleId).catch(() => undefined);
    return true;
  },
  importSales: (sales) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create')) {
      set({ lastNotice: 'You need Create sales permission to import sales.' });
      return;
    }
    set((current) => ({
      sales: [...sales, ...current.sales],
      auditLogs: addAudit(current, 'Imported sales', 'Sales', `${sales.length} CSV rows imported.`),
      lastNotice: `${sales.length} sales imported.`,
    }));
  },
  addQuote: (quoteData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const items = quoteData.items || [];
    const subtotal = quoteData.subtotal ?? items.reduce((s: number, i: QuoteItem) => s + i.amount, 0);
    const quote: Quote = {
      ...quoteData, id: makeId('QT'), subtotal, createdBy: user, createdAt: nowStamp(),
      status: quoteData.status || 'Draft',
      quoteNo: quoteData.quoteNo || 'QT-' + Date.now().toString().slice(-6),
    };
    set({ quotes: [...state.quotes, quote], lastNotice: 'Quote created: ' + quote.quoteNo });
    return quote;
  },
  updateQuote: (quoteId, patch) => {
    const state = get();
    set({
      quotes: state.quotes.map(q => q.id === quoteId ? { ...q, ...patch, updatedAt: nowStamp() } : q),
      lastNotice: 'Quote updated',
    });
  },
  deleteQuote: (quoteId) => {
    const state = get();
    set({ quotes: state.quotes.filter(q => q.id !== quoteId), lastNotice: 'Quote deleted' });
    return true;
  },
  convertQuoteToSO: (quoteId) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const quote = state.quotes.find(q => q.id === quoteId);
    if (!quote) { set({ lastNotice: 'Quote not found' }); return null; }
    const so: SalesOrderRecord = {
      id: makeId('SO'), orderNo: 'SO-' + Date.now().toString().slice(-6), quoteId: quote.id,
      customerName: quote.customerName, customerContact: quote.customerContact,
      orderDate: today(), deliveryDate: '', status: 'Draft',
      items: quote.items.map(i => ({ ...i, deliveredQty: 0 })),
      subtotal: quote.subtotal, discountTotal: 0, taxTotal: 0, total: quote.total,
      notes: 'Converted from Quote ' + quote.quoteNo, createdBy: user, createdAt: nowStamp(),
    };
    set({
      salesOrders: [...state.salesOrders, so],
      quotes: state.quotes.map(q => q.id === quoteId ? { ...q, status: 'Converted' as QuoteStatus, convertedToSO: so.id } : q),
      lastNotice: 'Quote converted to Sales Order: ' + so.orderNo,
    });
    return so.id;
  },
  addSalesOrder: (soData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const so: SalesOrderRecord = {
      ...soData, id: makeId('SO'), createdBy: user, createdAt: nowStamp(),
      orderNo: soData.orderNo || 'SO-' + Date.now().toString().slice(-6),
    };
    set({ salesOrders: [...state.salesOrders, so], lastNotice: 'Sales Order created: ' + so.orderNo });
    return so;
  },
  updateSalesOrder: (soId, patch) => {
    const state = get();
    set({
      salesOrders: state.salesOrders.map(s => s.id === soId ? { ...s, ...patch, updatedAt: nowStamp() } : s),
      lastNotice: 'Sales Order updated',
    });
  },
  deleteSalesOrder: (soId) => {
    const state = get();
    set({ salesOrders: state.salesOrders.filter(s => s.id !== soId), lastNotice: 'Sales Order deleted' });
    return true;
  },
  convertSOToInvoice: (soId) => {
    const state = get();
    const so = state.salesOrders.find(s => s.id === soId);
    if (!so) { set({ lastNotice: 'Sales Order not found' }); return null; }
    const invoiceNo = 'INV-' + Date.now().toString().slice(-6);
    const sale = {
      id: makeId('SALE'), customerId: so.customerName, customer: so.customerName,
      customerContact: so.customerContact, products: '', items: so.items.map(i => ({
        productId: i.productId, productName: i.productName, quantity: i.quantity,
        unitPrice: i.rate, discount: 0, tax: 0,
      })), amount: so.total, payment: 'Credit' as const, status: 'Pending' as const,
      date: today(), createdBy: state.currentUser?.name ?? 'system', auditTrail: [],
      invoiceNo, deletedAt: undefined,
      businessId: undefined, currency: undefined, exchangeRate: undefined,
      priceLevelId: undefined, priceLevelName: undefined, subtotal: so.subtotal,
      discountTotal: 0, taxTotal: 0, taxableAmount: 0, vatAmount: 0,
      invoiceType: 'Tax Invoice' as const, buyerPan: undefined,
      billingAddressId: undefined, shippingAddressId: undefined, creditDueDate: undefined,
      creditClearedAt: undefined, notes: 'From SO: ' + so.orderNo, createdAt: nowStamp(),
      updatedAt: undefined,
    };
    set({
      sales: [...state.sales, sale],
      salesOrders: state.salesOrders.map(s => s.id === soId ? { ...s, status: 'Invoiced' as SalesOrderStatus, invoiceId: sale.id } : s),
      lastNotice: 'Sales Order converted to Invoice: ' + invoiceNo,
    });
    return sale.id;
  },
  addDeliveryNote: (dnData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const dn: DeliveryNote = {
      ...dnData, id: makeId('DN'), createdBy: user, createdAt: nowStamp(),
      dnNo: dnData.dnNo || 'DN-' + Date.now().toString().slice(-6),
    };
    set({ deliveryNotes: [...state.deliveryNotes, dn], lastNotice: 'Delivery Note created: ' + dn.dnNo });
    return dn;
  },
  updateDeliveryNote: (dnId, patch) => {
    const state = get();
    set({
      deliveryNotes: state.deliveryNotes.map(d => d.id === dnId ? { ...d, ...patch, updatedAt: nowStamp() } : d),
      lastNotice: 'Delivery Note updated',
    });
  },
  deleteDeliveryNote: (dnId) => {
    const state = get();
    set({ deliveryNotes: state.deliveryNotes.filter(d => d.id !== dnId), lastNotice: 'Delivery Note deleted' });
    return true;
  },
  bulkDeleteSales: (saleIds) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.delete')) {
      set({ lastNotice: 'You need Delete sales permission.' });
      return false;
    }
    let deleted = 0;
    set((current) => {
      const remaining = current.sales.filter((s) => {
        if (saleIds.includes(s.id)) {
          deleted++;
          return false;
        }
        return true;
      });
      return {
        sales: remaining,
        journalEntries: current.journalEntries.filter((je) => !saleIds.includes(je.sourceId) || (je.source !== 'Sale' && je.source !== 'Adjustment')),
        auditLogs: addAudit(current, 'Bulk deleted sales', 'Sales', `${deleted} sales removed.`),
        lastNotice: `${deleted} sale(s) deleted.`,
      };
    });
    return true;
  },
});
