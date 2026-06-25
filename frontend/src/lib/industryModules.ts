import type { ActivePage } from '@/lib/store/slices/uiSlice';
import { BUSINESS_INDUSTRIES, type BusinessIndustry } from './domain';

const CORE: ActivePage[] = [
  'dashboard', 'quick-add', 'scan-bill', 'analytics', 'ai-chat',
  'parties', 'customers', 'team',
  'guide', 'documents', 'reminders', 'reports', 'billing', 'settings',
];

const COMMERCE: ActivePage[] = [
  'sales', 'purchases', 'suppliers', 'purchase-returns',
  'invoicing', 'inventory', 'stock-transfers',
];

const FINANCE_CORE: ActivePage[] = [
  'expenses', 'cash-bank', 'accounting',
  'credit-notes', 'debit-notes', 'invoice-templates',
  'tax-compliance', 'audit-trail',
];

const FINANCE_ADVANCED: ActivePage[] = [
  'advanced-accounting', 'bank-reconciliation', 'bank-feeds', 'e-invoice', 'payroll',
];

const MANUFACTURING: ActivePage[] = [
  'manufacturing', 'qc-advanced', 'labor-tracking', 'procurement', 'costing-advanced',
];

const WAREHOUSING: ActivePage[] = ['wms'];

const EXTRA: ActivePage[] = [
  'loan-management', 'period-locking', 'order-to-cash', 'procure-to-pay', 'org-structure',
];

function all(...groups: ActivePage[][]): ActivePage[] {
  return [...new Set(groups.flat())];
}

export const INDUSTRY_MODULES: Record<BusinessIndustry, ActivePage[]> = {
  'Manufacturing & Production': all(CORE, COMMERCE, FINANCE_CORE, FINANCE_ADVANCED, MANUFACTURING, WAREHOUSING, EXTRA),

  'Retail & Wholesale': all(CORE, COMMERCE, FINANCE_CORE, ['e-invoice']),

  'Dairy & Agriculture': all(CORE, COMMERCE, WAREHOUSING, FINANCE_CORE),

  'Food & Beverage': all(CORE, COMMERCE, ['qc-advanced', 'procurement'], FINANCE_CORE, ['e-invoice']),

  'Pharmaceuticals': all(CORE, COMMERCE, WAREHOUSING, MANUFACTURING, FINANCE_CORE, FINANCE_ADVANCED, EXTRA),

  'Hospitality & Hotels': all(CORE, ['sales', 'purchases', 'suppliers', 'invoicing', 'inventory'], FINANCE_CORE, ['e-invoice', 'payroll']),

  'Trading & Distribution': all(CORE, COMMERCE, WAREHOUSING, ['procurement'], FINANCE_CORE, FINANCE_ADVANCED),

  'SMEs & Startups': all(
    CORE,
    ['sales', 'purchases', 'suppliers', 'invoicing', 'inventory'],
    ['expenses', 'cash-bank', 'accounting', 'credit-notes', 'debit-notes', 'invoice-templates'],
  ),
};

export function getIndustryModules(industry: string | undefined): ActivePage[] | null {
  if (!industry) return null;
  const match = BUSINESS_INDUSTRIES.find((i) => i === industry);
  if (!match) return null;
  return INDUSTRY_MODULES[match];
}
