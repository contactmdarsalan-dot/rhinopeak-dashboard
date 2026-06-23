import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  createUiSlice,
  type UiSlice,
  type ActivePage,
  type BackendStatus,
  pagePermissionMap,
  paymentMethods,
  saleStatuses,
  userRoles,
  reportTemplates,
  defaultExpenseCategories,
} from './slices/uiSlice';
import {
  createAuthSlice,
  type AuthSlice,
  type CurrentUser,
  type UserSession,
} from './slices/authSlice';
import {
  createDataSlice,
  type DataSlice,
  type AppSettings,
  type NewSaleInput,
  type NewCustomerInput,
  type PartyInput,
  type SupplierInput,
  type NewInventoryInput,
  type StockMovementInput,
  type NewPurchaseInput,
  type NewExpenseInput,
  type CashBankAccountInput,
  type MoneyMovementInput,
  type DocumentInput,
  type ReportInput,
  type RoleInput,
  getStockStatus,
  canUseProFeature,
  permissionsForRole,
  roleCan,
} from './slices/dataSlice';

export type AppState = UiSlice & AuthSlice & DataSlice;

export const useAppStore = create<AppState>()(
  persist(
    (...a) => {
      const store = {
        ...createUiSlice(...a),
        ...createAuthSlice(...a),
        ...createDataSlice(...a),
      };
      // Register the in-memory getState/setState so api.ts can read the live
      // session token without depending on (potentially-deferred) localStorage
      // writes, and can update the session after a token refresh.
      import('@/lib/api').then(({ registerStoreGetState, registerStoreSetState }) => {
        registerStoreGetState(() => useAppStore.getState());
        registerStoreSetState((partial) => useAppStore.setState(partial));
      });
      return store;
    },
    {
      name: 'rhinopeak-saas-state-v2',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        activePage: state.activePage,
        sidebarCollapsed: state.sidebarCollapsed,
        globalSearch: state.globalSearch,
        theme: state.theme,
        isAuthenticated: state.isAuthenticated,
        currentUser: state.currentUser,
        session: state.session,
        plan: state.plan,
        billingCycle: state.billingCycle,
        trialEndsAt: state.trialEndsAt,
        businesses: state.businesses,
        activeBusinessId: state.activeBusinessId,
        teamMembers: state.teamMembers,
        roleDefinitions: state.roleDefinitions,
        sales: state.sales,
        parties: state.parties,
        partyLedger: state.partyLedger,
        purchases: state.purchases,
        expenses: state.expenses,
        expenseCategories: state.expenseCategories,
        cashBankAccounts: state.cashBankAccounts,
        moneyMovements: state.moneyMovements,
        journalEntries: state.journalEntries,
        accounts: state.accounts,
        invoiceTemplates: state.invoiceTemplates,
        invoiceNumberSeries: state.invoiceNumberSeries,
        priceLevels: state.priceLevels,
        exchangeRates: state.exchangeRates,
        documents: state.documents,
        billScans: state.billScans,
        reminderTemplates: state.reminderTemplates,
        reminderLogs: state.reminderLogs,
        syncOperations: state.syncOperations,
        customers: state.customers,
        suppliers: state.suppliers,
        creditLedger: state.creditLedger,
        inventory: state.inventory,
        inventoryCategories: state.inventoryCategories,
        inventoryMovements: state.inventoryMovements,
        reports: state.reports,
        auditLogs: state.auditLogs,
        billingHistory: state.billingHistory,
        platformOrganizations: state.platformOrganizations,
        featureFlags: state.featureFlags,
        supportTickets: state.supportTickets,
        settings: state.settings,
        lastNotice: state.lastNotice,
        backendStatus: state.backendStatus,
        backendMessage: state.backendMessage,
      }),
    }
  )
);

export {
  type ActivePage,
  type BackendStatus,
  type CurrentUser,
  type UserSession,
  type AppSettings,
  type NewSaleInput,
  type NewCustomerInput,
  type PartyInput,
  type SupplierInput,
  type NewInventoryInput,
  type StockMovementInput,
  type NewPurchaseInput,
  type NewExpenseInput,
  type CashBankAccountInput,
  type MoneyMovementInput,
  type DocumentInput,
  type ReportInput,
  type RoleInput,
  pagePermissionMap,
  paymentMethods,
  saleStatuses,
  userRoles,
  reportTemplates,
  defaultExpenseCategories,
  getStockStatus,
  canUseProFeature,
  permissionsForRole,
  roleCan,
};
