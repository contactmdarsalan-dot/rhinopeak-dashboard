import { BUSINESS_INDUSTRIES } from './domain';

export const INDUSTRY_INVENTORY_CATEGORIES: Record<string, string[]> = {
  'Manufacturing & Production': [
    'Raw Materials', 'Work in Progress', 'Finished Goods',
    'Packaging', 'Tools & Equipment', 'Spare Parts', 'Supplies', 'General',
  ],
  'Retail & Wholesale': [
    'Electronics', 'Clothing', 'Food & Beverage', 'Household',
    'Personal Care', 'Stationery', 'Toys', 'General',
  ],
  'Mart / Supermarket': [
    'Dairy', 'Grocery', 'Beverage', 'Snacks', 'Household',
    'Personal Care', 'Frozen Foods', 'Bakery', 'General',
  ],
  'Restaurant': [
    'Produce', 'Meat & Seafood', 'Dairy', 'Dry Goods',
    'Beverages', 'Cleaning', 'Disposables', 'Condiments', 'General',
  ],
  'Dairy & Agriculture': [
    'Dairy Products', 'Feed & Fodder', 'Seeds & Fertilizers',
    'Equipment', 'Livestock', 'Veterinary', 'Poultry', 'General',
  ],
  'Food & Beverage': [
    'Raw Ingredients', 'Packaging', 'Finished Products',
    'Beverages', 'Additives', 'Cleaning Supplies', 'General',
  ],
  'Pharmaceuticals': [
    'Medicines', 'Medical Supplies', 'Equipment',
    'Personal Care', 'Vitamins', 'Surgical', 'Diagnostics', 'General',
  ],
  'Hospitality & Hotels': [
    'Housekeeping', 'Food & Beverage', 'Linens', 'Amenities',
    'Maintenance', 'Mini Bar', 'Stationery', 'General',
  ],
  'Trading & Distribution': [
    'Electronics', 'Hardware', 'Stationery', 'Packaging',
    'Construction', 'Automotive', 'Industrial', 'General',
  ],
  'SMEs & Startups': [
    'Office Supplies', 'Equipment', 'Services',
    'Merchandise', 'Consumables', 'General',
  ],
  'Travel Agency & Tours': [
    'Trekking Gear', 'Camping Equipment', 'Clothing & Apparel',
    'Travel Accessories', 'Maps & Guides', 'Souvenirs', 'General',
  ],
};

export function getDefaultInventoryCategories(industry: string | undefined): string[] {
  if (!industry) return ['General'];

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useAppStore } = require('@/lib/store');
    const state = useAppStore.getState?.();
    if (state?.industryCategories?.length > 1) return state.industryCategories;

    const stateIndustries = state?.industries ?? [];
    const slug = industry.toLowerCase().trim();
    const match = stateIndustries.find((ind: { slug: string }) => ind.slug === slug);
    if (match?.defaultInventoryCategories?.length) return match.defaultInventoryCategories;
  } catch {
    /* store not available — fall through */
  }

  const cleaned = industry.trim();
  const legacyMatch = BUSINESS_INDUSTRIES.find((i) => i.toLowerCase() === cleaned.toLowerCase());
  if (legacyMatch) return INDUSTRY_INVENTORY_CATEGORIES[legacyMatch];

  return ['General'];
}
