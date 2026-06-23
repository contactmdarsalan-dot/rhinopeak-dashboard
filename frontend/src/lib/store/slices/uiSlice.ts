import { StateCreator } from 'zustand';
import {
  type PermissionKey,
  type PaymentMethod,
  type SaleStatus,
  type UserRole,
  type WorkspaceRole,
  type ReportTemplate,
  systemWorkspaceRoles,
} from '@/lib/domain';
import { AppState } from '../index';

export type BackendStatus = 'idle' | 'online' | 'offline';
export type ActivePage =
  | 'dashboard'
  | 'quick-add'
  | 'scan-bill'
  | 'sales'
  | 'purchases'
  | 'expenses'
  | 'analytics'
  | 'parties'
  | 'customers'
  | 'inventory'
  | 'cash-bank'
  | 'accounting'
  | 'advanced-accounting'
  | 'bank-reconciliation'
  | 'tax-compliance'
  | 'audit-trail'
  | 'documents'
  | 'reminders'
  | 'reports'
  | 'team'
  | 'billing'
  | 'invoicing'
  | 'guide'
  | 'ai-chat'
  | 'settings';

export const pagePermissionMap: Record<ActivePage, PermissionKey> = {
  dashboard: 'dashboard.view',
  'quick-add': 'sales.create',
  'scan-bill': 'expenses.view',
  sales: 'sales.view',
  purchases: 'purchases.view',
  expenses: 'expenses.view',
  analytics: 'analytics.view',
  parties: 'parties.view',
  customers: 'customers.view',
  inventory: 'inventory.view',
  'cash-bank': 'cashbank.view',
  accounting: 'accounting.view',
  'advanced-accounting': 'accounting.view',
  'bank-reconciliation': 'accounting.view',
  'tax-compliance': 'accounting.view',
  'audit-trail': 'accounting.view',
  documents: 'documents.view',
  reminders: 'reminders.manage',
  reports: 'reports.view',
  team: 'team.view',
  invoicing: 'sales.view',
  billing: 'billing.manage',
  guide: 'dashboard.view',
  'ai-chat': 'analytics.view',
  settings: 'settings.manage',
};

export const paymentMethods: PaymentMethod[] = ['Cash', 'Card', 'eSewa', 'FonePay', 'Khalti', 'Bank', 'Credit'];
export const saleStatuses: SaleStatus[] = ['Completed', 'Pending', 'Refunded'];
export const userRoles: UserRole[] = systemWorkspaceRoles.map((role) => role.name);
export const reportTemplates: ReportTemplate[] = ['Minimal', 'Detailed', 'Executive'];
export const defaultExpenseCategories = ['Rent', 'Salary', 'Transport', 'Utilities', 'Marketing', 'Repair', 'Miscellaneous'];

function permissionsForRole(roleDefinitions: WorkspaceRole[], roleName: UserRole): PermissionKey[] {
  const role = roleDefinitions.find((item) => item.name === roleName);
  return role?.permissions ?? [];
}

function roleCan(roleDefinitions: WorkspaceRole[], roleName: UserRole, permission: PermissionKey): boolean {
  if (roleName === 'Owner') return true;
  return permissionsForRole(roleDefinitions, roleName).includes(permission);
}

export type Theme = 'light' | 'dark' | 'system';

export interface UiSlice {
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  globalSearch: string;
  setGlobalSearch: (value: string) => void;
  lastNotice: string | null;
  clearNotice: () => void;
  backendStatus: BackendStatus;
  backendMessage: string;
  markBackendOffline: (message: string) => void;
  markBackendOnline: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  pdfGenerating: boolean;
  setPdfGenerating: (generating: boolean) => void;
}

export const createUiSlice: StateCreator<AppState, [], [], UiSlice> = (set, get) => ({
  activePage: 'dashboard',
  setActivePage: (page) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, pagePermissionMap[page])) {
      set({ lastNotice: 'You do not have permission to open that module.' });
      return;
    }
    set({ activePage: page });
  },
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  globalSearch: '',
  setGlobalSearch: (value) => set({ globalSearch: value }),
  lastNotice: null,
  clearNotice: () => set({ lastNotice: null }),
  backendStatus: 'idle',
  backendMessage: '',
  markBackendOffline: (message) => set({ backendStatus: 'offline', backendMessage: message }),
  markBackendOnline: () => set({ backendStatus: 'online', backendMessage: '' }),
  theme: 'light',
  setTheme: (theme) => {
    localStorage.setItem('rhinopeak-theme', theme);
    set({ theme });
  },
  pdfGenerating: false,
  setPdfGenerating: (generating) => set({ pdfGenerating: generating }),
});
