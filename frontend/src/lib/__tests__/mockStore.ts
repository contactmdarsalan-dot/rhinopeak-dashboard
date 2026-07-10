import { vi } from 'vitest';
import { emptySettings, systemWorkspaceRoles } from '@/lib/domain';
import type {
  Sale, Customer, Supplier, InventoryProduct, InventoryMovement, PlanType, PermissionKey,
  GDN, GRN
} from '@/lib/domain';

export interface MockStoreOverrides {
  plan?: PlanType;
  sales?: Sale[];
  customers?: Customer[];
  suppliers?: Supplier[];
  inventory?: InventoryProduct[];
  inventoryMovements?: InventoryMovement[];
  hasPermission?: (permission: PermissionKey) => boolean;
  lowStockAlerts?: boolean;
}

export function createMockStore(overrides: MockStoreOverrides = {}) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    activePage: 'dashboard' as const, setActivePage: vi.fn(),
    sidebarCollapsed: false, toggleSidebar: vi.fn(),
    globalSearch: '', setGlobalSearch: vi.fn(),
    isAuthenticated: true,
    currentUser: { id: 'user-1', name: 'Test Owner', email: 'owner@test.com', role: 'Owner' as const },
    session: { accessToken: 't', refreshToken: 't', expiresAt: '2099-01-01' },
    completeAuth: vi.fn(), logout: vi.fn(), deleteAccount: vi.fn(),
    plan: overrides.plan ?? 'free', billingCycle: 'monthly' as const, trialEndsAt: '',
    businesses: [], activeBusinessId: '', switchBusiness: vi.fn(), addBusiness: vi.fn(),
    teamMembers: [],
    roleDefinitions: systemWorkspaceRoles,
    sales: overrides.sales ?? [
      { id: 'ORD-001', customerId: 'CUST-001', customer: 'Test Customer', products: 'Milk x 2',
        items: [{ productId: 'P1', productName: 'Milk', quantity: 2, unitPrice: 120, discount: 0, tax: 31.2 }],
        amount: 271.2, payment: 'Cash', status: 'Completed', date: today,
        createdBy: 'Owner', auditTrail: [], invoiceNo: 'RP-001' },
      { id: 'ORD-002', customerId: 'CUST-002', customer: 'Credit Customer', products: 'Soap x 3',
        items: [{ productId: 'P2', productName: 'Soap', quantity: 3, unitPrice: 25, discount: 0, tax: 9.75 }],
        amount: 84.75, payment: 'Credit', status: 'Completed', date: today,
        createdBy: 'Owner', auditTrail: [], invoiceNo: 'RP-002' },
    ],
    parties: [], partyLedger: [], purchases: [], expenses: [],
    expenseCategories: ['Rent', 'Salary', 'Transport', 'Utilities', 'Marketing', 'Repair', 'Miscellaneous'],
    cashBankAccounts: [
      { id: 'cash-main', name: 'Shop cash', type: 'Cash' as const, institution: '', accountNumber: '', openingBalance: 5000, balance: 5000, active: true, createdAt: '' },
    ],
    moneyMovements: [], journalEntries: [], accounts: [],
    invoiceTemplates: [
      { id: 'tpl-a4', name: 'Nepal A4 bill', format: 'A4' as const, showLogo: true, showTaxBreakup: true, showDiscount: true, showQrCode: false, colorTheme: '#0B7C66', fontSize: 'Medium' as const, pageSize: 'A4' as const, footer: 'Thank you.', terms: '', isDefault: true },
    ],
    invoiceNumberSeries: [],
    priceLevels: [
      { id: 'pl-retail', name: 'Retail', type: 'Retail' as const, multiplier: 1, description: 'Standard price', isDefault: true, createdAt: '' },
      { id: 'pl-wholesale', name: 'Wholesale', type: 'Wholesale' as const, multiplier: 0.85, description: 'Wholesale price', isDefault: false, createdAt: '' },
    ],
    exchangeRates: [],
    documents: [], billScans: [], reminderTemplates: [], reminderLogs: [], syncOperations: [],
    customers: overrides.customers ?? [
      { id: 'CUST-001', name: 'Test Customer', email: 'test@test.com', phone: '9800000001', address: '', notes: '', tags: [], totalSpent: 0, orders: 0, lastOrder: today, segment: 'Occasional' as const, birthday: '' },
      { id: 'CUST-002', name: 'Credit Customer', email: 'credit@test.com', phone: '9800000002', address: '', notes: '', tags: [], totalSpent: 0, orders: 0, lastOrder: today, segment: 'Occasional' as const, birthday: '' },
    ],
    suppliers: overrides.suppliers ?? [] as Supplier[], creditLedger: [],
    inventory: overrides.inventory ?? [
      { id: 'P1', name: 'Milk', sku: '', category: 'Dairy', stock: 25, reorderLevel: 5, price: 120, costPrice: 95, supplier: '', status: 'In Stock' as const, unit: 'ltr' },
      { id: 'P2', name: 'Rice', sku: '', category: 'Grocery', stock: 2, reorderLevel: 10, price: 80, costPrice: 60, supplier: '', status: 'Low Stock' as const, unit: 'kg' },
      { id: 'P3', name: 'Soap', sku: '', category: 'Household', stock: 0, reorderLevel: 20, price: 25, costPrice: 18, supplier: '', status: 'Out of Stock' as const, unit: 'pcs' },
    ],
    inventoryCategories: ['General', 'Dairy', 'Grocery', 'Beverage', 'Household'],
    inventoryMovements: overrides.inventoryMovements ?? [],
    reports: [], auditLogs: [], billingHistory: [],
    platformOrganizations: [], featureFlags: [], supportTickets: [],
    settings: { ...emptySettings, lowStockAlerts: overrides.lowStockAlerts ?? true, defaultInvoiceTemplateId: '', defaultPriceLevelId: '' },
    lastNotice: null, backendStatus: 'online' as const, backendMessage: 'OK',
    clearNotice: vi.fn(), hydrateFromBackend: vi.fn(), markBackendOffline: vi.fn(),
    hasPermission: overrides.hasPermission ?? (() => true),
    canAccessPage: () => true,
    addSale: vi.fn(() => true), updateSale: vi.fn(), updateSaleStatus: vi.fn(() => true),
    softDeleteSale: vi.fn(() => true), importSales: vi.fn(),
    addParty: vi.fn(() => true), updateParty: vi.fn(), deleteParty: vi.fn(() => true),
    recordPartyLedgerEntry: vi.fn(() => true),
    addPurchase: vi.fn(() => true), updatePurchase: vi.fn(), deletePurchase: vi.fn(() => true),
    recordSupplierPayment: vi.fn(() => true),
    addExpense: vi.fn(() => true), updateExpense: vi.fn(), deleteExpense: vi.fn(() => true),
    addExpenseCategory: vi.fn(() => true), renameExpenseCategory: vi.fn(() => true), deleteExpenseCategory: vi.fn(() => true),
    addCashBankAccount: vi.fn(() => true), updateCashBankAccount: vi.fn(), deleteCashBankAccount: vi.fn(() => true),
    recordMoneyMovement: vi.fn(() => true), updateMoneyMovement: vi.fn(), deleteMoneyMovement: vi.fn(() => true),
    addDocument: vi.fn(() => true), updateDocument: vi.fn(), deleteDocument: vi.fn(() => true),
    createReminderTemplate: vi.fn(() => true), updateReminderTemplate: vi.fn(), deleteReminderTemplate: vi.fn(() => true),
    sendReminder: vi.fn(() => true), updateReminderLog: vi.fn(), deleteReminderLog: vi.fn(() => true),
    queueSyncOperation: vi.fn(), updateSyncOperation: vi.fn(), deleteSyncOperation: vi.fn(() => true),
    addCustomer: vi.fn(() => true), updateCustomer: vi.fn(), deleteCustomer: vi.fn(() => true),
    addSupplier: vi.fn(() => true), updateSupplier: vi.fn(), deleteSupplier: vi.fn(() => true),
    recordCreditPayment: vi.fn(() => true), updateCreditEntry: vi.fn(), deleteCreditEntry: vi.fn(() => true),
    addInventoryProduct: vi.fn(() => true), updateInventoryProduct: vi.fn(), deleteInventoryProduct: vi.fn(() => true),
    addInventoryCategory: vi.fn(() => true), renameInventoryCategory: vi.fn(() => true), deleteInventoryCategory: vi.fn(() => true),
    recordStockMovement: vi.fn(() => true), updateStockMovement: vi.fn(), deleteStockMovement: vi.fn(() => true),
    generateReport: vi.fn(() => true), updateReport: vi.fn(), deleteReport: vi.fn(() => true),
    upgradePlan: vi.fn(), downgradePlan: vi.fn(),
    inviteUser: vi.fn(() => true), updateUserRole: vi.fn(), removeUser: vi.fn(),
    createRole: vi.fn(() => true), updateRole: vi.fn(), deleteRole: vi.fn(() => true),
    updateSettings: vi.fn(), setLanguage: vi.fn(),
    addInvoiceTemplate: vi.fn(() => ({ id: 'new-tpl' })), updateInvoiceTemplate: vi.fn(), deleteInvoiceTemplate: vi.fn(),
    addPriceLevel: vi.fn(() => ({ id: 'new-pl', createdAt: '' })), updatePriceLevel: vi.fn(), deletePriceLevel: vi.fn(),
    addExchangeRate: vi.fn(() => ({ id: 'new-er' })), updateExchangeRate: vi.fn(), deleteExchangeRate: vi.fn(),
    addCustomerAddress: vi.fn(() => ({ id: 'new-addr' })), updateCustomerAddress: vi.fn(), deleteCustomerAddress: vi.fn(),
    addInvoiceNumberSeries: vi.fn(() => ({ id: 'new-ser' })), updateInvoiceNumberSeries: vi.fn(), deleteInvoiceNumberSeries: vi.fn(),
    convertCurrency: vi.fn((amount: number) => amount),
    gdns: [] as GDN[], grns: [] as GRN[],
    addGDN: vi.fn(() => true), deleteGDN: vi.fn(() => true),
    addGRN: vi.fn(() => true), deleteGRN: vi.fn(() => true),
  };
}

export type MockStore = ReturnType<typeof createMockStore>;
