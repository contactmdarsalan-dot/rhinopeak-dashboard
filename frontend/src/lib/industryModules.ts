import type { ActivePage } from '@/lib/store/slices/uiSlice';
import { BUSINESS_INDUSTRIES } from './domain';

const CORE: ActivePage[] = [
  'dashboard', 'quick-add', 'scan-bill', 'analytics', 'ai-chat',
  'parties', 'customers', 'team', 'notifications',
  'guide', 'documents', 'reminders', 'reports', 'billing', 'settings',
  'plugins-marketplace',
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

export const INDUSTRY_MODULES: Record<string, ActivePage[]> = {
  // ── Core Industries ──
  'Manufacturing & Production': all(CORE, COMMERCE, FINANCE_CORE, FINANCE_ADVANCED, MANUFACTURING, WAREHOUSING, EXTRA),

  'Retail & Wholesale': all(CORE, COMMERCE, FINANCE_CORE, ['e-invoice', 'pos']),

  'Mart / Supermarket': all(CORE, COMMERCE, FINANCE_CORE, ['e-invoice', 'pos']),

  'Restaurant': all(CORE, ['sales', 'purchases', 'suppliers', 'invoicing', 'inventory'], FINANCE_CORE, ['e-invoice', 'payroll', 'pos']),

  'Hotel': all(CORE, ['sales', 'purchases', 'suppliers', 'invoicing', 'inventory'], FINANCE_CORE, ['e-invoice', 'payroll']),

  'Pharmacy': all(CORE, COMMERCE, FINANCE_CORE, ['e-invoice', 'pos']),

  'Construction': all(CORE, COMMERCE, ['procurement', 'labor-tracking', 'costing-advanced'], FINANCE_CORE),

  // ── Service Industries ──
  'Hospital & Clinic': all(CORE, ['sales', 'purchases', 'suppliers', 'invoicing'], FINANCE_CORE, ['payroll']),

  'NGO': all(CORE, FINANCE_CORE),

  'Travel Agency & Tours': all(CORE, ['sales', 'purchases', 'suppliers', 'invoicing', 'inventory'], FINANCE_CORE, ['tax-compliance', 'e-invoice']),

  'E-commerce': all(CORE, COMMERCE, FINANCE_CORE, ['e-invoice']),

  'Logistics & Fleet': all(CORE, COMMERCE, WAREHOUSING, ['procurement'], FINANCE_CORE),

  'Real Estate': all(CORE, ['sales', 'invoicing', 'customers'], FINANCE_CORE, ['loan-management']),

  'Agriculture': all(CORE, COMMERCE, WAREHOUSING, FINANCE_CORE),

  'Dairy & Agriculture': all(CORE, COMMERCE, WAREHOUSING, FINANCE_CORE),

  'Education': all(CORE, ['sales', 'invoicing'], FINANCE_CORE),

  'Automobile': all(CORE, COMMERCE, FINANCE_CORE, ['e-invoice', 'payroll']),

  'Salon & Spa': all(CORE, ['sales', 'purchases', 'invoicing', 'inventory'], ['expenses', 'cash-bank', 'accounting']),

  'Gym & Fitness': all(CORE, ['sales', 'purchases', 'invoicing', 'inventory'], ['expenses', 'cash-bank', 'accounting']),

  'Coworking Space': all(CORE, ['sales', 'purchases', 'invoicing', 'inventory'], FINANCE_CORE),

  // ── General ──
  'Service Company': all(CORE, ['sales', 'invoicing'], FINANCE_CORE),

  'Consultancy': all(CORE, ['sales', 'invoicing'], FINANCE_CORE),

  'Freelancer': all(CORE, ['sales', 'invoicing'], ['expenses', 'cash-bank']),

  'Startup': all(CORE, ['sales', 'purchases', 'invoicing'], ['expenses', 'cash-bank', 'accounting']),

  'Other': all(CORE, FINANCE_CORE),

  // ── Legacy aliases (mapped from BUSINESS_INDUSTRIES) ──
  'Hospitality & Hotels': all(CORE, ['sales', 'purchases', 'suppliers', 'invoicing', 'inventory'], FINANCE_CORE, ['e-invoice', 'payroll']),

  'Pharmaceuticals': all(CORE, COMMERCE, WAREHOUSING, MANUFACTURING, FINANCE_CORE, FINANCE_ADVANCED, EXTRA),

  'SMEs & Startups': all(CORE, ['sales', 'purchases', 'suppliers', 'invoicing', 'inventory'], ['expenses', 'cash-bank', 'accounting', 'credit-notes', 'debit-notes', 'invoice-templates']),

  'Food & Beverage': all(CORE, COMMERCE, ['qc-advanced', 'procurement'], FINANCE_CORE, ['e-invoice']),

  'Trading & Distribution': all(CORE, COMMERCE, WAREHOUSING, ['procurement'], FINANCE_CORE, FINANCE_ADVANCED),
};

export function getIndustryModules(industry: string | undefined): ActivePage[] | null {
  if (!industry) return null;

  // Try dynamic store data first (slug-based from backend)
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useAppStore } = require('@/lib/store');
    const state = useAppStore.getState?.();
    const dynamicModules = state?.industryModules as ActivePage[] | undefined;
    if (dynamicModules?.length) return dynamicModules;

    const stateIndustries = state?.industries ?? [];
    const slug = industry.toLowerCase().trim();
    const match = stateIndustries.find((ind: { slug: string }) => ind.slug === slug);
    if (match?.activeModules?.length) return match.activeModules as ActivePage[];
  } catch {
    /* store not available — fall through */
  }

  // Legacy display-name-based lookup (fallback)
  const cleaned = industry.trim();
  const legacyMatch = BUSINESS_INDUSTRIES.find((i) => i.toLowerCase() === cleaned.toLowerCase());
  if (legacyMatch) return INDUSTRY_MODULES[legacyMatch];

  if (typeof window !== 'undefined') {
    console.warn(`[industryModules] Unknown industry "${industry}" — showing all modules`);
  }
  return null;
}
