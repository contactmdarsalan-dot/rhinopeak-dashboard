import { addAudit, makeId, roleCan, nowStamp, today } from './dataHelpers';
import { patchSettingsInBackend } from '@/lib/api';
import { emptySettings } from '@/lib/domain';
import type { Customer, InvoiceTemplate, PriceLevel, ExchangeRate, Address, InvoiceNumberSeries, Currency, AppLanguage, AppSettings } from '@/lib/domain';
import type { AppState } from '../index';

type SetFn = (partial: AppState | Partial<AppState> | ((state: AppState) => AppState | Partial<AppState>)) => void;
type GetFn = () => AppState;

export const createSettingsSlice = (set: SetFn, get: GetFn) => ({
  invoiceTemplates: [
    {
      id: 'tpl-a4',
      name: 'Nepal A4 bill',
      format: 'A4',
      showLogo: true,
      showTaxBreakup: true,
      showDiscount: true,
      showQrCode: true,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: emptySettings.receiptFooter,
      terms: 'Goods once sold can be returned only with bill.',
      isDefault: true,
    },
    {
      id: 'tpl-thermal',
      name: 'Thermal receipt',
      format: 'Thermal',
      showLogo: false,
      showTaxBreakup: false,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Small',
      pageSize: 'Thermal',
      footer: emptySettings.receiptFooter,
      terms: '',
      isDefault: false,
    },
    {
      id: 'tpl-mini',
      name: 'Mini bill',
      format: 'Mini',
      showLogo: true,
      showTaxBreakup: false,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A5',
      footer: 'Thank you.',
      terms: '',
      isDefault: false,
    },
    {
      id: 'tpl-pos',
      name: 'POS receipt',
      format: 'POS',
      showLogo: false,
      showTaxBreakup: false,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Small',
      pageSize: 'Thermal',
      footer: 'Thank you for your visit.',
      terms: '',
      isDefault: false,
    },
    {
      id: 'tpl-proforma',
      name: 'Proforma invoice',
      format: 'Proforma',
      showLogo: true,
      showTaxBreakup: true,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: 'This is a proforma invoice â€” not a tax invoice.',
      terms: 'Valid for 15 days from date.',
      isDefault: false,
    },
    {
      id: 'tpl-quotation',
      name: 'Quotation',
      format: 'Quotation',
      showLogo: true,
      showTaxBreakup: false,
      showDiscount: false,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: 'This is a quotation â€” prices subject to change.',
      terms: 'Valid for 7 days from date.',
      isDefault: false,
    },
    {
      id: 'tpl-sales-order',
      name: 'Sales Order',
      format: 'Sales Order',
      showLogo: true,
      showTaxBreakup: false,
      showDiscount: false,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: 'This is a sales order â€” subject to final invoice.',
      terms: '',
      isDefault: false,
    },
  ],
  invoiceNumberSeries: [
    {
      id: 'series-default',
      name: 'Default Invoice Series',
      prefix: 'RP',
      suffix: '',
      nextNumber: 1,
      format: '{PREFIX}-{NUMBER}',
      resetFrequency: 'Yearly',
      active: true,
    },
    {
      id: 'series-proforma',
      name: 'Proforma Series',
      prefix: 'PF',
      suffix: '',
      nextNumber: 1,
      format: '{PREFIX}-{NUMBER}',
      resetFrequency: 'Yearly',
      active: true,
    },
    {
      id: 'series-quotation',
      name: 'Quotation Series',
      prefix: 'QT',
      suffix: '',
      nextNumber: 1,
      format: '{PREFIX}-{NUMBER}',
      resetFrequency: 'Yearly',
      active: true,
    },
  ],
  priceLevels: [
    { id: 'pl-retail', name: 'Retail', type: 'Retail', multiplier: 1, description: 'Standard retail price', isDefault: true, createdAt: nowStamp() },
    { id: 'pl-wholesale', name: 'Wholesale', type: 'Wholesale', multiplier: 0.85, description: '15% discount off retail', isDefault: false, createdAt: nowStamp() },
    { id: 'pl-dealer', name: 'Dealer', type: 'Dealer', multiplier: 0.78, description: '22% discount off retail', isDefault: false, createdAt: nowStamp() },
    { id: 'pl-distributor', name: 'Distributor', type: 'Distributor', multiplier: 0.72, description: '28% discount off retail', isDefault: false, createdAt: nowStamp() },
    { id: 'pl-special', name: 'Special discount', type: 'Special', multiplier: 0.9, description: '10% special discount', isDefault: false, createdAt: nowStamp() },
  ],
  exchangeRates: [
    { id: 'er-1', from: 'USD', to: 'NPR', rate: 133.50, date: today() },
    { id: 'er-2', from: 'EUR', to: 'NPR', rate: 145.20, date: today() },
    { id: 'er-3', from: 'GBP', to: 'NPR', rate: 169.80, date: today() },
    { id: 'er-4', from: 'INR', to: 'NPR', rate: 1.60, date: today() },
    { id: 'er-5', from: 'AED', to: 'NPR', rate: 36.35, date: today() },
    { id: 'er-6', from: 'USD', to: 'EUR', rate: 0.92, date: today() },
  ],
  settings: emptySettings,
  updateSettings: (patch: Partial<AppSettings>) => {
    const current = get();
    if (!roleCan(current.roleDefinitions, current.currentUser.role, 'settings.manage')) {
      current.addToast?.({ type: 'error', message: 'You need Manage settings permission to update settings.' });
      return;
    }
    set((state) => ({
      settings: { ...state.settings, ...patch },
      auditLogs: addAudit(state, 'Updated settings', 'Settings', 'Business settings changed.'),
    }));
    current.addToast?.({ type: 'success', message: 'Settings saved.', duration: 2500 });
    void patchSettingsInBackend(patch).catch(() => {
      current.addToast?.({ type: 'error', message: 'Failed to sync settings with server.' });
    });
  },
  setLanguage: (language: AppLanguage) => set((state) => ({
    settings: { ...state.settings, language },
  })),
  addInvoiceTemplate: (template: Omit<InvoiceTemplate, 'id'>) => {
    const newTemplate: InvoiceTemplate = { id: makeId('TPL'), ...template };
    set((state) => ({ invoiceTemplates: [...state.invoiceTemplates, newTemplate] }));
    return newTemplate;
  },
  updateInvoiceTemplate: (templateId: string, patch: Partial<InvoiceTemplate>) => set((state) => ({
    invoiceTemplates: state.invoiceTemplates.map((t) => t.id === templateId ? { ...t, ...patch } : t),
  })),
  deleteInvoiceTemplate: (templateId: string) => set((state) => ({
    invoiceTemplates: state.invoiceTemplates.filter((t) => t.id !== templateId),
  })),
  addPriceLevel: (level: Omit<PriceLevel, 'id' | 'createdAt'>) => {
    const newLevel: PriceLevel = { id: makeId('PL'), createdAt: nowStamp(), ...level };
    set((state) => ({ priceLevels: [...state.priceLevels, newLevel] }));
    return newLevel;
  },
  updatePriceLevel: (levelId: string, patch: Partial<PriceLevel>) => set((state) => ({
    priceLevels: state.priceLevels.map((p) => p.id === levelId ? { ...p, ...patch } : p),
  })),
  deletePriceLevel: (levelId: string) => set((state) => ({
    priceLevels: state.priceLevels.filter((p) => p.id !== levelId),
  })),
  addExchangeRate: (rate: Omit<ExchangeRate, 'id'>) => {
    const newRate: ExchangeRate = { id: makeId('ER'), ...rate };
    set((state) => ({ exchangeRates: [...state.exchangeRates, newRate] }));
    return newRate;
  },
  updateExchangeRate: (rateId: string, patch: Partial<ExchangeRate>) => set((state) => ({
    exchangeRates: state.exchangeRates.map((r) => r.id === rateId ? { ...r, ...patch } : r),
  })),
  deleteExchangeRate: (rateId: string) => set((state) => ({
    exchangeRates: state.exchangeRates.filter((r) => r.id !== rateId),
  })),
  convertCurrency: (amount: number, from: Currency, to: Currency, date?: string) => {
    const state = get();
    if (from === to) return amount;
    const rateEntry = state.exchangeRates.find((r) => {
      const dateMatch = date ? r.date === date : true;
      return r.from === from && r.to === to && dateMatch;
    }) ?? state.exchangeRates.find((r) => r.from === from && r.to === to);
    if (rateEntry) return Math.round(amount * rateEntry.rate * 100) / 100;
    const inverseRate = state.exchangeRates.find((r) => r.from === to && r.to === from);
    if (inverseRate) return Math.round((amount / inverseRate.rate) * 100) / 100;
    return amount;
  },
  addCustomerAddress: (customerId: string, address: Omit<Address, 'id'>) => {
    const newAddress: Address = { id: makeId('ADDR'), ...address };
    set((state) => ({
      customers: state.customers.map((c) => {
        if (c.id !== customerId) return c;
        const newAddresses = [...(c.addresses ?? []), newAddress];
        const update: Partial<Customer> = { addresses: newAddresses };
        if (address.isDefault) {
          update.billingAddress = address.type === 'Shipping' ? c.billingAddress : newAddress;
          update.shippingAddress = address.type === 'Billing' ? c.shippingAddress : newAddress;
          if (address.type === 'Both') { update.billingAddress = newAddress; update.shippingAddress = newAddress; }
        }
        return { ...c, ...update };
      }),
    }));
    return newAddress;
  },
  updateCustomerAddress: (customerId: string, addressId: string, patch: Partial<Address>) => set((state) => ({
    customers: state.customers.map((c) => {
      if (c.id !== customerId) return c;
      const updatedAddrs = (c.addresses ?? []).map((a) => a.id === addressId ? { ...a, ...patch } : a);
      const updatedAddr = updatedAddrs.find((a) => a.id === addressId);
      const update: Partial<Customer> = { addresses: updatedAddrs };
      if (updatedAddr?.isDefault) {
        if (updatedAddr.type === 'Billing' || updatedAddr.type === 'Both') update.billingAddress = updatedAddr;
        if (updatedAddr.type === 'Shipping' || updatedAddr.type === 'Both') update.shippingAddress = updatedAddr;
      }
      return { ...c, ...update };
    }),
  })),
  deleteCustomerAddress: (customerId: string, addressId: string) => set((state) => ({
    customers: state.customers.map((c) => {
      if (c.id !== customerId) return c;
      const remaining = (c.addresses ?? []).filter((a) => a.id !== addressId);
      const deletedAddr = (c.addresses ?? []).find((a) => a.id === addressId);
      const update: Partial<Customer> = { addresses: remaining };
      if (deletedAddr?.isDefault) {
        if (deletedAddr.type === 'Billing' || deletedAddr.type === 'Both') update.billingAddress = undefined;
        if (deletedAddr.type === 'Shipping' || deletedAddr.type === 'Both') update.shippingAddress = undefined;
      }
      return { ...c, ...update };
    }),
  })),
  addInvoiceNumberSeries: (series: Omit<InvoiceNumberSeries, 'id'>) => {
    const newSeries: InvoiceNumberSeries = { id: makeId('SER'), ...series };
    set((state) => ({ invoiceNumberSeries: [...state.invoiceNumberSeries, newSeries] }));
    return newSeries;
  },
  updateInvoiceNumberSeries: (seriesId: string, patch: Partial<InvoiceNumberSeries>) => set((state) => ({
    invoiceNumberSeries: state.invoiceNumberSeries.map((s) => s.id === seriesId ? { ...s, ...patch } : s),
  })),
  deleteInvoiceNumberSeries: (seriesId: string) => set((state) => ({
    invoiceNumberSeries: state.invoiceNumberSeries.filter((s) => s.id !== seriesId),
  })),
});
