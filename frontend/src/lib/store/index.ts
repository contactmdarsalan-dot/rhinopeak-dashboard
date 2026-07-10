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
import { registerStoreGetState, registerStoreSetState } from '@/lib/api';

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
      registerStoreGetState(() => useAppStore.getState());
      registerStoreSetState((partial) => useAppStore.setState(partial));
      return store;
    },
    {
      name: 'rhinokhata-saas-state-v2',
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
        activeBusinessId: state.activeBusinessId,
        businesses: state.businesses?.slice(0, 1),
        settings: state.settings,
        lastNotice: state.lastNotice,
        backendStatus: state.backendStatus,
        backendMessage: state.backendMessage,
        unreadCount: state.unreadCount,
        notifications: state.notifications?.slice(0, 20) ?? [],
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
