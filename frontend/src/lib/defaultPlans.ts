import type { Plan, PlanFeature } from '@/lib/domain';

/** Nepal-specific plan features with IRD/VAT compliance */
export const defaultPlanFeatures: PlanFeature[] = [
  // Free plan features
  { id: 'pf-1', name: 'Single user', description: '1 user seat', category: 'team', createdAt: '2025-01-01' },
  { id: 'pf-2', name: 'Up to 3 users', description: 'Team of up to 3 members', category: 'team', createdAt: '2025-01-01' },
  { id: 'pf-3', name: 'Up to 10 users', description: 'Team of up to 10 members', category: 'team', createdAt: '2025-01-01' },
  { id: 'pf-4', name: 'Unlimited users', description: 'No user limit', category: 'team', createdAt: '2025-01-01' },

  // Sales & Transactions
  { id: 'pf-5', name: '100 sales entries/month', description: 'Monthly transaction limit', category: 'sales', createdAt: '2025-01-01' },
  { id: 'pf-6', name: '500 sales entries/month', description: 'Monthly transaction limit', category: 'sales', createdAt: '2025-01-01' },
  { id: 'pf-7', name: 'Unlimited sales entries', description: 'No transaction limits', category: 'sales', createdAt: '2025-01-01' },

  // Inventory
  { id: 'pf-8', name: 'Up to 20 products', description: 'Product catalog limit', category: 'inventory', createdAt: '2025-01-01' },
  { id: 'pf-9', name: 'Up to 100 products', description: 'Product catalog limit', category: 'inventory', createdAt: '2025-01-01' },
  { id: 'pf-10', name: 'Unlimited products', description: 'No product catalog limit', category: 'inventory', createdAt: '2025-01-01' },

  // Customers
  { id: 'pf-11', name: 'Up to 50 customers', description: 'Customer profile limit', category: 'sales', createdAt: '2025-01-01' },
  { id: 'pf-12', name: 'Up to 200 customers', description: 'Customer profile limit', category: 'sales', createdAt: '2025-01-01' },
  { id: 'pf-13', name: 'Unlimited customers', description: 'No customer limit', category: 'sales', createdAt: '2025-01-01' },

  // Core features
  { id: 'pf-14', name: 'Sales & inventory tracking', description: 'Track sales and stock levels', category: 'sales', createdAt: '2025-01-01' },
  { id: 'pf-15', name: 'Customer & party management', description: 'Manage profiles and sales history', category: 'sales', createdAt: '2025-01-01' },
  { id: 'pf-16', name: 'Basic reports', description: 'Standard reporting features', category: 'reports', createdAt: '2025-01-01' },
  { id: 'pf-17', name: 'Advanced analytics & reports', description: 'In-depth analytics and custom reports', category: 'analytics', createdAt: '2025-01-01' },
  { id: 'pf-18', name: 'Nepal IRD-compliant invoices', description: 'VAT 13%, TDS, PAN-ready invoices', category: 'compliance', createdAt: '2025-01-01' },
  { id: 'pf-19', name: 'Real-time dashboard', description: 'Live business performance metrics', category: 'analytics', createdAt: '2025-01-01' },
  { id: 'pf-20', name: 'Automated alerts & notifications', description: 'Low stock, overdue payment alerts', category: 'compliance', createdAt: '2025-01-01' },
  { id: 'pf-21', name: 'Multi-currency support', description: 'NPR, USD, INR and more', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-22', name: 'Full inventory & billing control', description: 'Complete inventory and invoice management', category: 'inventory', createdAt: '2025-01-01' },
  { id: 'pf-23', name: 'Team permissions & roles', description: 'RBAC with granular access control', category: 'team', createdAt: '2025-01-01' },
  { id: 'pf-24', name: 'API access', description: 'Programmatic data access', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-25', name: 'eSewa & Khalti payment links', description: 'Share payment links on invoices', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-26', name: 'WhatsApp invoice sharing', description: 'Share invoices via WhatsApp', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-27', name: 'Multi-branch support', description: 'Manage up to 3 branches', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-28', name: 'Unlimited branches', description: 'No branch/location limit', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-29', name: 'Tally Prime sync', description: 'Sync data with Tally Prime', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-30', name: 'Priority support', description: 'Dedicated support channel', category: 'support', createdAt: '2025-01-01' },
  { id: 'pf-31', name: 'Dedicated account manager', description: 'Personal onboarding and support', category: 'support', createdAt: '2025-01-01' },
  { id: 'pf-32', name: 'Manufacturing module', description: 'BOM, work orders, MRP, OEE', category: 'integration', createdAt: '2025-01-01' },
  { id: 'pf-33', name: 'Bikram Sambat (BS) calendar', description: 'Nepali date support for fiscal year', category: 'compliance', createdAt: '2025-01-01' },
  { id: 'pf-34', name: 'Annex 5/6 reports', description: 'IRD-compliant annexure reports', category: 'compliance', createdAt: '2025-01-01' },
  { id: 'pf-35', name: 'Custom branding & white-label', description: 'Custom brand on invoices and portal', category: 'compliance', createdAt: '2025-01-01' },
  { id: 'pf-36', name: 'Auto VAT 13% calculation', description: 'Automatic VAT on invoices and reports', category: 'compliance', createdAt: '2025-01-01' },
];

export const defaultPlans: Plan[] = [
  {
    id: 'plan-free',
    name: 'Free',
    slug: 'free',
    description: 'For small shops starting out',
    monthlyPrice: 0,
    annualPrice: 0,
    currency: 'NPR',
    featureIds: ['pf-1', 'pf-5', 'pf-8', 'pf-11', 'pf-14', 'pf-16', 'pf-18'],
    highlighted: false,
    isActive: true,
    sortOrder: 1,
    badgeText: '',
    ctaText: 'Get started free',
    ctaHref: '/signup',
    createdAt: '2025-01-01',
  },
  {
    id: 'plan-starter',
    name: 'Starter',
    slug: 'starter',
    description: 'Perfect for small shops and new businesses',
    monthlyPrice: 2499,
    annualPrice: 1999,
    currency: 'NPR',
    featureIds: ['pf-2', 'pf-6', 'pf-9', 'pf-12', 'pf-15', 'pf-16', 'pf-18', 'pf-19', 'pf-20', 'pf-21', 'pf-33', 'pf-36'],
    highlighted: false,
    isActive: true,
    sortOrder: 2,
    badgeText: '',
    ctaText: 'Start 14-day free trial',
    ctaHref: '/signup',
    createdAt: '2025-01-01',
  },
  {
    id: 'plan-professional',
    name: 'Professional',
    slug: 'professional',
    description: 'Ideal for growing businesses with teams',
    monthlyPrice: 5999,
    annualPrice: 4999,
    currency: 'NPR',
    featureIds: ['pf-3', 'pf-7', 'pf-10', 'pf-13', 'pf-17', 'pf-19', 'pf-20', 'pf-21', 'pf-22', 'pf-23', 'pf-24', 'pf-25', 'pf-26', 'pf-27', 'pf-29', 'pf-30', 'pf-33', 'pf-34', 'pf-36'],
    highlighted: true,
    isActive: true,
    sortOrder: 3,
    badgeText: 'Save 17% yearly',
    ctaText: 'Start 14-day free trial',
    ctaHref: '/signup',
    createdAt: '2025-01-01',
  },
  {
    id: 'plan-enterprise',
    name: 'Enterprise',
    slug: 'enterprise',
    description: 'Built for large businesses and multi-location operations',
    monthlyPrice: 0,
    annualPrice: 0,
    currency: 'NPR',
    featureIds: ['pf-4', 'pf-7', 'pf-10', 'pf-13', 'pf-17', 'pf-22', 'pf-23', 'pf-24', 'pf-25', 'pf-26', 'pf-28', 'pf-30', 'pf-31', 'pf-32', 'pf-33', 'pf-34', 'pf-35', 'pf-36'],
    highlighted: false,
    isActive: true,
    sortOrder: 4,
    badgeText: '',
    ctaText: 'Contact us',
    ctaHref: '/contact',
    createdAt: '2025-01-01',
  },
];

/** VAT-inclusive pricing helper */
export function priceWithVat(price: number): number {
  return Math.round(price * 1.13);
}

export function formatNepaliPrice(price: number): string {
  if (price <= 0) return 'Custom';
  return `NPR ${price.toLocaleString('en-NP')}`;
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function nowStamp(): string {
  return new Date().toLocaleDateString('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }).replace(',', '');
}
