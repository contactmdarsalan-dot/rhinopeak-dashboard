import type { ActivePage } from './store/slices/uiSlice';
import { type BusinessIndustry, BUSINESS_INDUSTRIES } from './domain';
import { getIndustryModules } from './industryModules';

export interface ModuleDef {
  key: string;
  label: string;
  description: string;
  icon?: string;
}

export interface IndustryConfig {
  label: string;
  description: string;
  modules: ModuleDef[];
  pages: ActivePage[];
}

const MODULES = {
  pos: { key: 'pos', label: 'Point of Sale', description: 'Barcode scanning, cart, payment, receipt' } as ModuleDef,
  prescriptionAI: { key: 'prescriptionAI', label: 'Prescription Scanner', description: 'AI-powered prescription OCR and medicine matching' } as ModuleDef,
  menuManager: { key: 'menuManager', label: 'Menu Management', description: 'Categories, modifiers, recipes, prep instructions' } as ModuleDef,
  hotelBooking: { key: 'hotelBooking', label: 'Hotel Booking', description: 'Room management, check-in/out, housekeeping' } as ModuleDef,
};

const INDUSTRY_CONFIGS: Record<string, IndustryConfig> = {
  'Manufacturing & Production': {
    label: 'Manufacturing & Production',
    description: 'Production planning, BOM, QC, costing',
    modules: [],
    pages: getIndustryModules('Manufacturing & Production') ?? [],
  },
  'Retail & Wholesale': {
    label: 'Retail & Wholesale',
    description: 'POS, inventory, supplier management',
    modules: [MODULES.pos],
    pages: getIndustryModules('Retail & Wholesale') ?? [],
  },
  'Mart / Supermarket': {
    label: 'Mart / Supermarket',
    description: 'High-speed POS, departments, promotions, membership',
    modules: [MODULES.pos],
    pages: getIndustryModules('Mart / Supermarket') ?? [],
  },
  'Dairy & Agriculture': {
    label: 'Dairy & Agriculture',
    description: 'Supply chain, warehouse, finance',
    modules: [],
    pages: getIndustryModules('Dairy & Agriculture') ?? [],
  },
  'Food & Beverage': {
    label: 'Food & Beverage',
    description: 'QC, procurement, e-invoice',
    modules: [],
    pages: getIndustryModules('Food & Beverage') ?? [],
  },
  'Pharmaceuticals': {
    label: 'Pharmaceuticals',
    description: 'Prescription scanning, medicine DB, batch tracking, compliance',
    modules: [MODULES.prescriptionAI],
    pages: getIndustryModules('Pharmaceuticals') ?? [],
  },
  'Hospitality & Hotels': {
    label: 'Hospitality & Hotels',
    description: 'Hotel booking, POS, housekeeping',
    modules: [MODULES.pos, MODULES.hotelBooking, MODULES.menuManager],
    pages: getIndustryModules('Hospitality & Hotels') ?? [],
  },
  'Restaurant': {
    label: 'Restaurant',
    description: 'Restaurant POS, menu management, KDS, online ordering',
    modules: [MODULES.pos, MODULES.menuManager],
    pages: getIndustryModules('Restaurant') ?? [],
  },
  'Trading & Distribution': {
    label: 'Trading & Distribution',
    description: 'Multi-warehouse, procurement, advanced finance',
    modules: [],
    pages: getIndustryModules('Trading & Distribution') ?? [],
  },
  'SMEs & Startups': {
    label: 'SMEs & Startups',
    description: 'Simple sales, expenses, accounting',
    modules: [],
    pages: getIndustryModules('SMEs & Startups') ?? [],
  },
  'Travel Agency & Tours': {
    label: 'Travel Agency & Tours',
    description: 'Trip planning, bookings, vendor management, travel finance',
    modules: [],
    pages: getIndustryModules('Travel Agency & Tours') ?? [],
  },
};

export function getIndustryConfig(industry: string | undefined): IndustryConfig | null {
  if (!industry) return null;
  const match = BUSINESS_INDUSTRIES.find((i) => i === industry);
  if (!match) return null;
  return INDUSTRY_CONFIGS[match];
}

export function hasIndustryModule(industry: string | undefined, moduleKey: string): boolean {
  const config = getIndustryConfig(industry);
  if (!config) return false;
  return config.modules.some((m) => m.key === moduleKey);
}

export function getAllowedPages(industry: string | undefined): ActivePage[] | null {
  if (!industry) return null;
  return getIndustryModules(industry);
}
