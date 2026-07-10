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
  | 'suppliers'
  | 'purchase-returns'
  | 'expenses'
  | 'analytics'
  | 'parties'
  | 'customers'
  | 'inventory'
  | 'stock-transfers'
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
  | 'credit-notes'
  | 'debit-notes'
  | 'invoice-templates'
  | 'wms'
  | 'procurement'
  | 'qc-advanced'
  | 'labor-tracking'
  | 'costing-advanced'
  | 'bank-feeds'
  | 'e-invoice'
  | 'manufacturing'
  | 'guide'
  | 'ai-chat'
  | 'payroll'
  | 'loan-management'
  | 'period-locking'
  | 'order-to-cash'
  | 'procure-to-pay'
  | 'org-structure'
  | 'pos'
  | 'notifications'
  | 'advisor'
  | 'plugins-marketplace'
  | 'settings';

export const pagePermissionMap: Record<ActivePage, PermissionKey> = {
  dashboard: 'dashboard.view',
  'quick-add': 'sales.create',
  'scan-bill': 'expenses.view',
  sales: 'sales.view',
  purchases: 'purchases.view',
  suppliers: 'parties.view',
  'purchase-returns': 'purchases.view',
  expenses: 'expenses.view',
  analytics: 'analytics.view',
  parties: 'parties.view',
  customers: 'customers.view',
  inventory: 'inventory.view',
  'stock-transfers': 'inventory.manage',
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
  'credit-notes': 'sales.view',
  'debit-notes': 'purchases.view',
  'invoice-templates': 'settings.manage',
  billing: 'billing.manage',
  wms: 'inventory.manage',
  procurement: 'inventory.manage',
  'qc-advanced': 'inventory.manage',
  'labor-tracking': 'inventory.manage',
  'costing-advanced': 'inventory.manage',
  'bank-feeds': 'inventory.manage',
  'e-invoice': 'inventory.manage',
  manufacturing: 'inventory.manage',
  guide: 'dashboard.view',
  'ai-chat': 'analytics.view',
  'payroll': 'accounting.view',
  'loan-management': 'accounting.view',
  'period-locking': 'accounting.view',
  'order-to-cash': 'sales.view',
  'procure-to-pay': 'inventory.manage',
  'org-structure': 'settings.manage',
  pos: 'sales.create',
  notifications: 'dashboard.view',
  advisor: 'analytics.view',
  'plugins-marketplace': 'settings.manage',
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

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'loading';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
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
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  notifications: any[];
  addNotification: (notification: any) => void;
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'> & { id?: string }) => string;
  removeToast: (id: string) => void;
  clearToasts: () => void;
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
    localStorage.setItem('rhinokhata-theme', theme);
    set({ theme });
  },
  pdfGenerating: false,
  setPdfGenerating: (generating) => set({ pdfGenerating: generating }),
  unreadCount: 0,
  setUnreadCount: (count) => set({ unreadCount: count }),
  notifications: [],
  addNotification: (notification) => set((state) => ({
    notifications: [notification, ...state.notifications].slice(0, 50),
    unreadCount: state.unreadCount + 1,
  })),
  toasts: [],
  addToast: (toast) => {
    const id = toast.id || (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2, 10));
    const item: ToastItem = { ...toast, id };
    set((state) => ({ toasts: [...state.toasts, item] }));
    if (toast.type !== 'loading' && (toast.duration ?? 4000) > 0) {
      setTimeout(() => {
        const state = get();
        state.removeToast(id);
      }, toast.duration ?? 4000);
    }
    return id;
  },
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clearToasts: () => set({ toasts: [] }),
});
