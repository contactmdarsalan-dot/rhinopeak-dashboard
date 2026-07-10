export type PlanType = 'free' | 'professional' | 'enterprise' | 'pro';

/** Map deprecated 'pro' to 'professional' for backward compatibility */
export function resolvePlan(plan: PlanType): PlanType {
  if (plan === 'pro') return 'professional';
  return plan;
}

/** Map of plan slugs to their feature limits */
export type PlanLimits = {
  salesEntries: number;
  customerProfiles: number;
  products: number;
  teamSeats: number;
  branches: number;
  monthlySales: number;
};

/** Nepal GST/VAT rate */
export const VAT_RATE = 0.13;
export const VAT_RATE_LABEL = '13%';

/**
 * Dynamic plan limits keyed by plan slug.
 * 'free' and 'starter' have hard limits; 'professional' and 'enterprise' use -1 for unlimited.
 * Includes 'pro' as an alias for 'professional' for backward compatibility.
 */
export const planLimits: Record<PlanType, PlanLimits> = {
  free: { salesEntries: 100, customerProfiles: 50, products: 20, teamSeats: 1, branches: 1, monthlySales: 100 },
  professional: { salesEntries: -1, customerProfiles: -1, products: -1, teamSeats: 10, branches: 3, monthlySales: -1 },
  enterprise: { salesEntries: -1, customerProfiles: -1, products: -1, teamSeats: -1, branches: -1, monthlySales: -1 },
  pro: { salesEntries: -1, customerProfiles: -1, products: -1, teamSeats: 10, branches: 3, monthlySales: -1 },
};

/** Human-readable plan labels used throughout the UI */
export const planLabels: Record<PlanType, string> = {
  free: 'Free',
  professional: 'Professional',
  enterprise: 'Enterprise',
  pro: 'Pro',
};

/** Whether a plan is a paid (non-free) tier */
export function isPaidPlan(plan: PlanType): boolean {
  return plan === 'professional' || plan === 'enterprise' || plan === 'pro';
}
export type UserRole = string;

export const BUSINESS_INDUSTRIES = [
  // Core industries
  'Retail & Wholesale',
  'Restaurant',
  'Hotel',
  'Pharmacy',
  'Manufacturing & Production',
  'Construction',
  // Service industries
  'Hospital & Clinic',
  'NGO',
  'Travel Agency & Tours',
  'E-commerce',
  'Logistics & Fleet',
  'Real Estate',
  'Agriculture',
  'Education',
  'Automobile',
  'Salon & Spa',
  'Gym & Fitness',
  'Coworking Space',
  // General
  'Service Company',
  'Consultancy',
  'Freelancer',
  'Startup',
  'Other',
] as const;

export type BusinessIndustry = (typeof BUSINESS_INDUSTRIES)[number];

export const INDUSTRY_SLUGS: Record<string, string> = {
  'Retail & Wholesale': 'retail',
  'Restaurant': 'restaurant',
  'Hotel': 'hotel',
  'Pharmacy': 'pharmacy',
  'Manufacturing & Production': 'manufacturing',
  'Construction': 'construction',
  'Hospital & Clinic': 'hospital',
  'NGO': 'ngo',
  'Travel Agency & Tours': 'travel',
  'E-commerce': 'ecommerce',
  'Logistics & Fleet': 'logistics',
  'Real Estate': 'real-estate',
  'Agriculture': 'agriculture',
  'Education': 'education',
  'Automobile': 'automobile',
  'Salon & Spa': 'salon',
  'Gym & Fitness': 'gym',
  'Coworking Space': 'coworking',
  'Service Company': 'service-company',
  'Consultancy': 'consultancy',
  'Freelancer': 'freelancer',
  'Startup': 'startup',
  'Other': 'other',
};

export function getIndustryDisplayName(slug: string): string {
  const found = Object.entries(INDUSTRY_SLUGS).find(([, s]) => s === slug);
  return found?.[0] ?? slug;
}

export function getIndustrySlug(displayName: string): string {
  return INDUSTRY_SLUGS[displayName] ?? displayName.toLowerCase().replace(/ & /g, '-');
}
export type SaleStatus = 'Completed' | 'Pending' | 'Refunded';
export type PaymentMethod = 'Cash' | 'Card' | 'eSewa' | 'FonePay' | 'Khalti' | 'Bank' | 'Credit';
export type Currency = 'NPR' | 'USD' | 'EUR' | 'GBP' | 'INR' | 'AUD' | 'CAD' | 'BDT' | 'LKR' | 'AED';
export type InvoiceFormatType = 'A4' | 'Thermal' | 'Mini' | 'POS' | 'Proforma' | 'Quotation' | 'Sales Order';
export type PriceLevelType = 'Retail' | 'Wholesale' | 'Dealer' | 'Distributor' | 'Special';
export type CustomerSegment = 'VIP' | 'Regular' | 'Occasional' | 'At-Risk';
export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';
export type MovementReason = 'Stock In' | 'Sale' | 'Purchase' | 'Damage' | 'Theft' | 'Return' | 'Correction' | 'Transfer';
export type ReportTemplate = 'Minimal' | 'Detailed' | 'Executive' | 'Accounting';
export type AppLanguage = 'en' | 'ne';
export type PermissionArea = string;
export type PermissionKey = string;

export interface PermissionDefinition {
  key: PermissionKey;
  label: string;
  area: PermissionArea;
  description: string;
}

export interface WorkspaceRole {
  id: string;
  name: UserRole;
  description: string;
  systemRole: boolean;
  permissions: PermissionKey[];
  createdAt: string;
}

export interface Business {
  id: string;
  name: string;
  category: string;
  address: string;
  phone?: string;
  email?: string;
  taxId?: string;
  logoUrl?: string;
  currency?: 'NPR' | 'USD' | 'EUR';
  isPrimary?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleId?: string;
  permissions?: PermissionKey[];
  status: 'Active' | 'Invited';
  lastActive: string;
  phone?: string;
  avatarUrl?: string;
  locale?: string;
  isEmailVerified?: boolean;
  invitedBy?: string;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  billingAddress?: Address;
  shippingAddress?: Address;
  addresses?: Address[];
  notes: string;
  tags: string[];
  totalSpent: number;
  orders: number;
  lastOrder: string;
  segment: CustomerSegment;
  birthday: string;
  company?: string;
  source?: string;
  taxId?: string;
  creditLimit?: number;
  balance?: number;
  priceLevelId?: string;
  currency?: Currency;
  preferredLanguage?: AppLanguage;
  createdAt?: string;
  updatedAt?: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  pan: string;
  contactPerson: string;
  payableBalance: number;
  notes: string;
  createdAt: string;
  updatedAt?: string;
}

export type CreditEntryType = 'Credit Sale' | 'Payment Received' | 'Adjustment';

export interface CreditLedgerEntry {
  id: string;
  customerId: string;
  customerName: string;
  saleId?: string;
  invoiceNo?: string;
  type: CreditEntryType;
  amount: number;
  date: string;
  dueDate?: string;
  paymentMethod?: PaymentMethod;
  note: string;
  createdBy: string;
  createdAt: string;
}

export type PartyType = 'Customer' | 'Supplier' | 'Both';
export type PartyLedgerType = 'Sale Credit' | 'Purchase Credit' | 'Payment Received' | 'Payment Paid' | 'Adjustment';
export type PartyLedgerDirection = 'Receivable' | 'Payable';

export interface Party {
  id: string;
  name: string;
  type: PartyType;
  phone: string;
  email: string;
  address: string;
  pan: string;
  openingBalance: number;
  creditLimit: number;
  dueDays: number;
  notes: string;
  balance: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PartyLedgerEntry {
  id: string;
  partyId: string;
  partyName: string;
  direction: PartyLedgerDirection;
  type: PartyLedgerType;
  amount: number;
  date: string;
  dueDate?: string;
  referenceId?: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface InventoryProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  reorderLevel: number;
  price: number;
  costPrice: number;
  supplier: string;
  status: StockStatus;
  description?: string;
  brand?: string;
  unit?: string;
  barcode?: string;
  location?: string;
  taxRate?: number;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
  productImage?: string;
  maxStock?: number;
}

export interface SaleLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  sku?: string;
  unit?: string;
  costPrice?: number;
  lineTotal?: number;
}

export interface Sale {
  id: string;
  customerId: string;
  customer: string;
  products: string;
  items: SaleLineItem[];
  amount: number;
  payment: PaymentMethod;
  status: SaleStatus;
  date: string;
  createdBy: string;
  deletedAt?: string;
  auditTrail: string[];
  invoiceNo?: string;
  invoiceSeriesId?: string;
  businessId?: string;
  currency?: Currency;
  exchangeRate?: number;
  priceLevelId?: string;
  priceLevelName?: string;
  subtotal?: number;
  discountTotal?: number;
  taxTotal?: number;
  taxableAmount?: number;
  vatAmount?: number;
  invoiceType?: 'Tax Invoice' | 'Abbreviated Tax Invoice' | 'Normal Bill';
  buyerPan?: string;
  billingAddressId?: string;
  shippingAddressId?: string;
  creditDueDate?: string;
  creditClearedAt?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PurchaseStatus = 'Received' | 'Pending' | 'Returned';

export interface PurchaseLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  discount: number;
  tax: number;
  lineTotal: number;
}

export interface Purchase {
  id: string;
  supplierId: string;
  supplierName: string;
  billNo: string;
  date: string;
  dueDate: string;
  items: PurchaseLineItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  amount: number;
  payment: PaymentMethod;
  status: PurchaseStatus;
  notes: string;
  attachmentIds: string[];
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Expense {
  id: string;
  category: string;
  vendor: string;
  amount: number;
  taxAmount: number;
  paymentAccountId: string;
  paymentMethod: PaymentMethod;
  date: string;
  recurring: boolean;
  note: string;
  attachmentIds: string[];
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export type CashBankAccountType = 'Cash' | 'Bank' | 'Wallet';

export interface CashBankAccount {
  id: string;
  name: string;
  type: CashBankAccountType;
  institution: string;
  accountNumber: string;
  openingBalance: number;
  balance: number;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type MoneyMovementType = 'Receipt' | 'Payment' | 'Transfer' | 'Deposit' | 'Withdrawal' | 'Adjustment';

export interface MoneyMovement {
  id: string;
  accountId: string;
  accountName: string;
  type: MoneyMovementType;
  amount: number;
  date: string;
  partyId?: string;
  partyName?: string;
  referenceId?: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export type AccountGroupSlug =
  | 'current_assets'
  | 'fixed_assets'
  | 'investments'
  | 'contra_asset'
  | 'current_liabilities'
  | 'long_term_liabilities'
  | 'capital_account'
  | 'direct_income'
  | 'indirect_income'
  | 'direct_expenses'
  | 'indirect_expenses';

export interface AccountGroup {
  slug: string;
  name: string;
  parent: string | null;
  nature: AccountType;
  affectsGrossProfit: boolean;
  description: string;
}

export interface TrialBalanceRow {
  accountId: string;
  code: string;
  name: string;
  groupName: string;
  nature: AccountType;
  normalBalance: NormalBalance;
  debit: number;
  credit: number;
}

export interface TrialBalanceResponse {
  rows: TrialBalanceRow[];
  totalDebit: number;
  totalCredit: number;
  asAt: string;
}

export interface PLAccountRow {
  accountId: string;
  code: string;
  name: string;
  groupName: string;
  affectsGrossProfit: boolean;
  amount: number;
}

export interface ProfitLossResponse {
  fromDate: string | null;
  toDate: string;
  income: { rows: PLAccountRow[]; total: number; grossTotal: number };
  expense: { rows: PLAccountRow[]; total: number; grossTotal: number };
  grossProfit: number;
  netProfit: number;
  isProfit: boolean;
}

export interface BalanceSheetRow {
  accountId: string;
  code: string;
  name: string;
  groupName: string;
  amount: number;
  isNegative?: boolean;
  normalBalance?: NormalBalance;
}

export interface BalanceSheetResponse {
  asAt: string;
  assets: { rows: BalanceSheetRow[]; total: number };
  contraAssets?: { rows: BalanceSheetRow[]; total: number } | null;
  netAssets?: number;
  liabilities: { rows: BalanceSheetRow[]; total: number };
  equity: { rows: BalanceSheetRow[]; total: number };
  totalAssets: number;
  totalLiabilitiesEquity: number;
  isBalanced: boolean;
}

export interface AccountingEquation {
  assets: number;
  contraAssets: number;
  netAssets: number;
  liabilities: number;
  equity: number;
  revenue: number;
  expenses: number;
  netProfit: number;
  rightSide: number;
  difference: number;
}

export interface UnbalancedEntry {
  journalId: string;
  date: string;
  difference: number;
}

export interface AccountingValidationResponse {
  valid: boolean;
  equation: AccountingEquation;
  unbalancedEntries: UnbalancedEntry[];
  unbalancedCount: number;
  errors: string[];
  asAt: string;
}

export interface LedgerTransaction {
  journalId: string;
  date: string;
  memo: string;
  source: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface AccountLedgerResponse {
  account: {
    accountId: string;
    code: string;
    name: string;
    groupName: string;
    nature: AccountType;
    openingBalance: number;
    currentBalance: number;
  };
  transactions: LedgerTransaction[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export type AccountType = 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense' | 'ContraAsset';

export type NormalBalance = 'D' | 'C';

export type VoucherType = 'payment' | 'receipt' | 'contra' | 'credit_note' | 'debit_note' | 'sales' | 'purchase' | 'journal' | 'deferred_revenue' | 'dividend' | 'inventory_writeoff';

export interface VoucherTypeMeta {
  slug: string;
  name: string;
  prefix: string;
  description: string;
}

export interface Voucher {
  journalId: string;
  voucherType: VoucherType;
  date: string;
  memo: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  locked: boolean;
  createdBy: string;
  createdAt: string;
  partyId?: string;
  partyName?: string;
  paymentMethod?: string;
}

export interface VoucherCreatePayload {
  voucherType: VoucherType;
  date?: string;
  memo?: string;
  amount?: number;
  fromAccountId?: string;
  toAccountId?: string;
  debitAccountId?: string;
  creditAccountId?: string;
  salesAccountId?: string;
  purchaseAccountId?: string;
  salesReturnAccountId?: string;
  purchaseReturnAccountId?: string;
  receivableAccountId?: string;
  payableAccountId?: string;
  vatAccountId?: string;
  taxAmount?: number;
  partyId?: string;
  partyName?: string;
  paymentMethod?: string;
}

export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  system: boolean;
  active: boolean;
  normalBalance?: NormalBalance;
}

export interface JournalLine {
  accountId: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  source: 'Sale' | 'Purchase' | 'Expense' | 'Receipt' | 'Payment' | 'Adjustment' | 'Inventory' | 'Manufacturing';
  sourceId: string;
  memo: string;
  lines: JournalLine[];
  locked: boolean;
  createdBy: string;
  createdAt: string;
}

export interface Address {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  zip?: string;
  country: string;
  isDefault: boolean;
  type: 'Billing' | 'Shipping' | 'Both';
}

export interface PriceLevel {
  id: string;
  name: string;
  type: PriceLevelType;
  multiplier: number;
  description: string;
  isDefault: boolean;
  createdAt: string;
}

export interface ExchangeRate {
  id: string;
  from: Currency;
  to: Currency;
  rate: number;
  date: string;
}

export interface InvoiceTemplate {
  id: string;
  name: string;
  format: InvoiceFormatType;
  showLogo: boolean;
  footer: string;
  terms: string;
  isDefault: boolean;
  showTaxBreakup: boolean;
  showDiscount: boolean;
  showQrCode: boolean;
  colorTheme: string;
  fontSize: 'Small' | 'Medium' | 'Large';
  pageSize: 'A4' | 'A5' | 'Letter' | 'Thermal';
}

export interface InvoiceNumberSeries {
  id: string;
  name: string;
  prefix: string;
  suffix: string;
  nextNumber: number;
  format: string;
  resetFrequency: 'Never' | 'Yearly' | 'Monthly';
  active: boolean;
}

export interface DocumentAttachment {
  id: string;
  name: string;
  recordType: 'Sale' | 'Purchase' | 'Expense' | 'Party' | 'Other';
  recordId: string;
  fileName: string;
  mimeType: string;
  size: number;
  dataUrl?: string;
  uploadedBy: string;
  createdAt: string;
}

export interface BillScanItem {
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
  tax: number;
  lineTotal: number;
}

export interface AiVendorMatch {
  matchedType: 'supplier' | 'customer' | 'none';
  matchedId: string | null;
  matchedName: string | null;
}

export interface AiItemMatch {
  matchedProductId: string | null;
  matchedProductName: string | null;
  matchConfidence: 'high' | 'medium' | 'low' | null;
}

export interface ParsedBillScan {
  vendorName: string;
  billNumber: string;
  billDate: string;
  paymentMethod: PaymentMethod;
  currency: 'NPR' | 'USD' | 'EUR' | string;
  subtotal: number;
  discountAmount: number;
  vatAmount: number;
  totalAmount: number;
  items: BillScanItem[];
  confidence?: number;
  category?: string;
  notes?: string;
  rawText?: string;
  /** AI-enhanced vendor match */
  vendorMatch?: AiVendorMatch;
  /** AI-suggested expense category */
  aiCategory?: string;
}

export interface BillScan {
  id: string;
  sourceType: 'camera' | 'upload' | 'manual' | string;
  status: 'Uploaded' | 'Parsed' | 'Needs Review' | 'Approved' | 'Rejected' | string;
  fileName: string;
  mimeType: string;
  size: number;
  imageDataUrl?: string;
  rawText: string;
  parsed?: Partial<ParsedBillScan>;
  approved?: Partial<ParsedBillScan>;
  confidence: number;
  targetRecordType?: 'Sale' | 'Purchase' | 'Expense' | string;
  targetRecordId?: string;
  pdfDocumentId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ReminderTemplate {
  id: string;
  name: string;
  channel: 'WhatsApp' | 'SMS' | 'Manual';
  language: AppLanguage;
  message: string;
  daysOffset: number;
  active: boolean;
}

export interface ReminderLog {
  id: string;
  partyId: string;
  partyName: string;
  channel: 'WhatsApp' | 'SMS' | 'Manual';
  message: string;
  amount: number;
  dueDate: string;
  status: 'Draft' | 'Sent' | 'Failed';
  createdBy: string;
  createdAt: string;
}

export interface SyncOperation {
  id: string;
  operationKey: string;
  entity: string;
  entityId: string;
  action: 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  status: 'Pending' | 'Synced' | 'Failed' | 'Conflict';
  error?: string;
  createdAt: string;
  syncedAt?: string;
}

export interface DeviceSyncState {
  deviceId: string;
  lastPulledAt: string;
  lastPushedAt: string;
  pendingCount: number;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  reason: MovementReason;
  note: string;
  user: string;
  createdAt: string;
  businessId?: string;
  stockBefore?: number;
  stockAfter?: number;
  referenceId?: string;
  supplier?: string;
  costPerUnit?: number;
}

export interface AuditLog {
  id: string;
  user: string;
  action: string;
  module: string;
  detail: string;
  createdAt: string;
  actorId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
  /** Financial amount in the default currency (e.g. sale total, expense amount) */
  amount?: number;
  /** Invoice / bill / receipt / voucher reference number */
  referenceNo?: string;
  /** Entity type being audited: 'Sale' | 'Purchase' | 'Expense' | 'Party' | 'Customer' | 'Supplier' | 'Product' | etc. */
  entityType?: string;
  /** Primary-key ID of the audited entity */
  entityId?: string;
}

export interface GeneratedReport {
  id: string;
  title: string;
  type: 'Sales' | 'Inventory' | 'Customers' | 'Executive' | 'Accounting' | 'Purchases' | 'Expenses' | 'Parties';
  template: ReportTemplate;
  range: string;
  status: 'Ready' | 'Scheduled';
  createdAt: string;
  createdBy?: string;
  format?: 'HTML' | 'PDF' | 'CSV';
  downloadUrl?: string;
  scheduledAt?: string;
}

export interface BillingRecord {
  id: string;
  description: string;
  gateway: 'Stripe' | 'eSewa' | 'Khalti';
  amount: number;
  date: string;
  status: 'Paid' | 'Trial' | 'Pending';
  plan?: PlanType;
  billingCycle?: 'monthly' | 'annual';
  currency?: 'NPR' | 'USD' | 'EUR';
  invoiceNo?: string;
  paidAt?: string;
}

export type PlatformOrgStatus = 'Active' | 'Trial' | 'At Risk' | 'Suspended' | 'Expired';
export type SupportPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface PlatformOrganization {
  id: string;
  name: string;
  owner: string;
  email: string;
  market: string;
  category: string;
  plan: PlanType;
  status: PlatformOrgStatus;
  mrr: number;
  users: number;
  salesEntries: number;
  storageGb: number;
  healthScore: number;
  lastSeen: string;
  joinedAt: string;
  country?: string;
  timezone?: string;
  subscriptionStatus?: 'trial' | 'active' | 'past_due' | 'cancelled' | 'suspended' | 'expired';
}

export interface FeatureFlag {
  id: string;
  name: string;
  area: 'Billing' | 'Reports' | 'Analytics' | 'Security' | 'Platform';
  enabled: boolean;
  rollout: number;
  recommendedRollout?: number;
  rolloutFactors?: {
    adoption: number;
    avgHealth: number;
    ticketImpact: number;
    timeRamp: number;
    riskCap: number;
  };
  risk: 'Low' | 'Medium' | 'High';
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupportTicket {
  id: string;
  orgId: string;
  orgName: string;
  subject: string;
  priority: SupportPriority;
  status: 'Open' | 'Watching' | 'Resolved';
  createdAt: string;
  assignedTo?: string;
  channel?: 'Email' | 'Phone' | 'Chat' | 'Portal';
  lastUpdatedAt?: string;
}

export interface AppSettings {
  businessName: string;
  panVatNumber: string;
  currency: Currency;
  language: AppLanguage;
  timezone: string;
  fiscalYearStart: 'January' | 'April' | 'July' | 'October';
  dateFormat: string;
  numberFormat: string;
  taxRate: number;
  invoicePrefix: string;
  defaultInvoiceTemplateId: string;
  defaultPriceLevelId: string;
  receiptFooter: string;
  defaultPaymentMethod: PaymentMethod;
  compactTables: boolean;
  lowStockAlerts: boolean;
  dailySalesSummary: boolean;
  newCustomerSignup: boolean;
  twoFactorEnabled: boolean;
  scheduledReports: boolean;
}



export interface PlanFeature {
  id: string;
  name: string;
  description: string;
  category: 'analytics' | 'sales' | 'inventory' | 'reports' | 'team' | 'support' | 'integration' | 'compliance';
  createdAt: string;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  featureIds: string[];
  highlighted: boolean;
  isActive: boolean;
  sortOrder: number;
  badgeText?: string;
  ctaText: string;
  ctaHref: string;
  createdAt: string;
  updatedAt?: string;
}

export const permissionCatalog: PermissionDefinition[] = [
  { key: 'dashboard.view', label: 'View dashboard', area: 'Dashboard', description: 'Open KPI dashboard and workspace overview.' },
  { key: 'sales.view', label: 'View sales', area: 'Sales', description: 'Read sales entries, filters, and history.' },
  { key: 'sales.create', label: 'Create sales', area: 'Sales', description: 'Record new sales and import sales data.' },
  { key: 'sales.update', label: 'Update sales', area: 'Sales', description: 'Change payment status and sale metadata.' },
  { key: 'sales.delete', label: 'Delete sales', area: 'Sales', description: 'Soft-delete sales into the audit trail.' },
  { key: 'parties.view', label: 'View parties', area: 'Parties', description: 'Read customers, suppliers, and ledger balances.' },
  { key: 'parties.manage', label: 'Manage parties', area: 'Parties', description: 'Create parties, update balances, and record settlements.' },
  { key: 'purchases.view', label: 'View purchases', area: 'Purchases', description: 'Read supplier bills and purchase history.' },
  { key: 'purchases.manage', label: 'Manage purchases', area: 'Purchases', description: 'Create supplier bills, returns, and supplier payments.' },
  { key: 'expenses.view', label: 'View expenses', area: 'Expenses', description: 'Read expense records and category summaries.' },
  { key: 'expenses.manage', label: 'Manage expenses', area: 'Expenses', description: 'Record expenses and upload receipts.' },
  { key: 'customers.view', label: 'View customers', area: 'Customers', description: 'Read CRM profiles and purchase history.' },
  { key: 'customers.manage', label: 'Manage customers', area: 'Customers', description: 'Create and edit customer profiles.' },
  { key: 'inventory.view', label: 'View inventory', area: 'Inventory', description: 'Read product catalog and stock levels.' },
  { key: 'inventory.manage', label: 'Manage inventory', area: 'Inventory', description: 'Create products and record stock movements.' },
  { key: 'cashbank.view', label: 'View cash and bank', area: 'Cash & Bank', description: 'Read cash drawer, bank, wallet, and movement ledgers.' },
  { key: 'cashbank.manage', label: 'Manage cash and bank', area: 'Cash & Bank', description: 'Record receipts, payments, transfers, and daily cash closing.' },
  { key: 'accounting.view', label: 'View accounting', area: 'Accounting', description: 'Read journals, Nepal VAT summaries, and accounting statements.' },
  { key: 'analytics.view', label: 'View analytics', area: 'Dashboard', description: 'Open charts, comparisons, and growth insights.' },
  { key: 'reports.view', label: 'View reports', area: 'Reports', description: 'Read generated reports and export history.' },
  { key: 'reports.generate', label: 'Generate reports', area: 'Reports', description: 'Create scheduled or downloadable reports.' },
  { key: 'documents.view', label: 'View documents', area: 'Documents', description: 'Read uploaded bills and receipts.' },
  { key: 'documents.manage', label: 'Manage documents', area: 'Documents', description: 'Upload, link, and remove bill images or receipt files.' },
  { key: 'reminders.manage', label: 'Manage reminders', area: 'Reminders', description: 'Create WhatsApp/SMS reminder drafts and track reminder history.' },
  { key: 'sync.manage', label: 'Manage sync', area: 'Settings', description: 'Push and inspect offline/mobile sync operations.' },
  { key: 'team.view', label: 'View team', area: 'Team', description: 'Read team members, roles, and activity history.' },
  { key: 'users.invite', label: 'Invite users', area: 'Team', description: 'Invite new users into the workspace.' },
  { key: 'users.manage', label: 'Manage users', area: 'Team', description: 'Change user roles and remove team members.' },
  { key: 'roles.manage', label: 'Manage roles', area: 'Team', description: 'Create custom roles and assign feature permissions.' },
  { key: 'billing.manage', label: 'Manage billing', area: 'Billing', description: 'Upgrade plan, downgrade plan, and export billing history.' },
  { key: 'settings.manage', label: 'Manage settings', area: 'Settings', description: 'Edit workspace settings, notifications, and security controls.' },
  { key: 'manufacturing.view', label: 'View manufacturing', area: 'Manufacturing', description: 'Read BOMs, routings, work orders, batch records, cost cards, GRNs, GDNs, and OEE dashboards.' },
  { key: 'manufacturing.manage', label: 'Manage manufacturing', area: 'Manufacturing', description: 'Create and edit BOMs, routings, work orders, batch records, cost cards, GRNs, GDNs, approve workflow.' },
  // Hotel
  { key: 'bookings.view', label: 'View bookings', area: 'Hotel', description: 'Read booking records and reservation history.' },
  { key: 'bookings.manage', label: 'Manage bookings', area: 'Hotel', description: 'Create, update, and cancel bookings and reservations.' },
  { key: 'rooms.view', label: 'View rooms', area: 'Hotel', description: 'Read room inventory, status, and availability.' },
  { key: 'rooms.manage', label: 'Manage rooms', area: 'Hotel', description: 'Assign rooms, update room status, and manage room types.' },
  { key: 'housekeeping.view', label: 'View housekeeping', area: 'Hotel', description: 'Read housekeeping schedules and room status.' },
  { key: 'housekeeping.manage', label: 'Manage housekeeping', area: 'Hotel', description: 'Update housekeeping status and assign cleaning tasks.' },
  // Restaurant
  { key: 'kitchen.view', label: 'View kitchen', area: 'Restaurant', description: 'Read kitchen orders and preparation queue.' },
  { key: 'kitchen.manage', label: 'Manage kitchen', area: 'Restaurant', description: 'Update order status and manage kitchen operations.' },
  { key: 'tables.view', label: 'View tables', area: 'Restaurant', description: 'Read table layout and occupancy status.' },
  { key: 'delivery.view', label: 'View delivery', area: 'Restaurant', description: 'Read delivery orders and rider status.' },
  { key: 'delivery.manage', label: 'Manage delivery', area: 'Restaurant', description: 'Assign riders and manage delivery operations.' },
  { key: 'pos.view', label: 'View POS', area: 'Restaurant', description: 'Read POS transactions and order history.' },
  { key: 'pos.manage', label: 'Manage POS', area: 'Restaurant', description: 'Process POS transactions and manage POS settings.' },
  // Pharmacy
  { key: 'prescriptions.view', label: 'View prescriptions', area: 'Pharmacy', description: 'Read prescription records and history.' },
  { key: 'prescriptions.manage', label: 'Manage prescriptions', area: 'Pharmacy', description: 'Create, fill, and manage prescriptions.' },
  { key: 'batch.view', label: 'View batch', area: 'Pharmacy', description: 'Read batch and lot number records.' },
  { key: 'batch.manage', label: 'Manage batch', area: 'Pharmacy', description: 'Create and manage batch/lot tracking records.' },
  { key: 'expiry.view', label: 'View expiry', area: 'Pharmacy', description: 'Read expiry date records and alerts.' },
  { key: 'expiry.manage', label: 'Manage expiry', area: 'Pharmacy', description: 'Manage expiry tracking and disposition.' },
  // Manufacturing
  { key: 'bom.view', label: 'View BOM', area: 'Manufacturing', description: 'Read bill of materials and product structures.' },
  { key: 'bom.manage', label: 'Manage BOM', area: 'Manufacturing', description: 'Create and edit bills of materials.' },
  { key: 'work_orders.view', label: 'View work orders', area: 'Manufacturing', description: 'Read work order records and status.' },
  { key: 'work_orders.manage', label: 'Manage work orders', area: 'Manufacturing', description: 'Create, schedule, and close work orders.' },
  { key: 'routing.view', label: 'View routing', area: 'Manufacturing', description: 'Read production routing and process flows.' },
  { key: 'routing.manage', label: 'Manage routing', area: 'Manufacturing', description: 'Create and edit production routings.' },
  { key: 'work_centers.view', label: 'View work centers', area: 'Manufacturing', description: 'Read work center definitions and capacity.' },
  { key: 'work_centers.manage', label: 'Manage work centers', area: 'Manufacturing', description: 'Create and manage work centers.' },
  { key: 'costing.view', label: 'View costing', area: 'Manufacturing', description: 'Read cost cards and production cost data.' },
  { key: 'costing.manage', label: 'Manage costing', area: 'Manufacturing', description: 'Create and update cost cards and costing data.' },
  { key: 'procurement.view', label: 'View procurement', area: 'Manufacturing', description: 'Read procurement requests and supplier quotes.' },
  { key: 'procurement.manage', label: 'Manage procurement', area: 'Manufacturing', description: 'Create purchase requests and manage procurement.' },
  { key: 'labor_tracking.view', label: 'View labor tracking', area: 'Manufacturing', description: 'Read labor hours and attendance records.' },
  { key: 'labor_tracking.manage', label: 'Manage labor tracking', area: 'Manufacturing', description: 'Record and manage labor time tracking.' },
  { key: 'quality_control.view', label: 'View quality control', area: 'Manufacturing', description: 'Read QC inspection records and results.' },
  { key: 'quality_control.manage', label: 'Manage quality control', area: 'Manufacturing', description: 'Create QC inspections and manage quality records.' },
  { key: 'batch_records.view', label: 'View batch records', area: 'Manufacturing', description: 'Read batch production records.' },
  { key: 'batch_records.manage', label: 'Manage batch records', area: 'Manufacturing', description: 'Create and manage batch production records.' },
  // Construction
  { key: 'projects.view', label: 'View projects', area: 'Construction', description: 'Read project records and status.' },
  { key: 'projects.manage', label: 'Manage projects', area: 'Construction', description: 'Create and manage construction projects.' },
  { key: 'boq.view', label: 'View BOQ', area: 'Construction', description: 'Read bill of quantities and estimates.' },
  { key: 'boq.manage', label: 'Manage BOQ', area: 'Construction', description: 'Create and edit bills of quantities.' },
  { key: 'project_planning.view', label: 'View project planning', area: 'Construction', description: 'Read project plans, timelines, and milestones.' },
  { key: 'project_planning.manage', label: 'Manage project planning', area: 'Construction', description: 'Create and update project plans and schedules.' },
  { key: 'site_photos.view', label: 'View site photos', area: 'Construction', description: 'Read site photos and visual progress records.' },
  { key: 'site_photos.manage', label: 'Manage site photos', area: 'Construction', description: 'Upload and manage site photos.' },
  { key: 'equipment.view', label: 'View equipment', area: 'Construction', description: 'Read equipment inventory and status.' },
  { key: 'equipment.manage', label: 'Manage equipment', area: 'Construction', description: 'Manage equipment assignment and maintenance.' },
  { key: 'attendance.view', label: 'View attendance', area: 'Construction', description: 'Read site attendance records.' },
  { key: 'attendance.manage', label: 'Manage attendance', area: 'Construction', description: 'Record and manage site attendance.' },
  { key: 'account.delete', label: 'Delete account', area: 'Settings', description: 'Export and clear account data.' },
];

export const allPermissions = permissionCatalog.map((permission) => permission.key);

export const systemWorkspaceRoles: WorkspaceRole[] = [
  {
    id: 'role-owner',
    name: 'Owner',
    description: 'Full tenant owner access, including billing, roles, settings, and account deletion.',
    systemRole: true,
    permissions: allPermissions,
    createdAt: '',
  },
  {
    id: 'role-manager',
    name: 'Manager',
    description: 'Operational manager access across sales, CRM, inventory, analytics, reports, and team visibility.',
    systemRole: true,
    permissions: [
      'dashboard.view',
      'sales.view',
      'sales.create',
      'sales.update',
      'parties.view',
      'parties.manage',
      'purchases.view',
      'purchases.manage',
      'expenses.view',
      'expenses.manage',
      'customers.view',
      'customers.manage',
      'inventory.view',
      'inventory.manage',
      'cashbank.view',
      'cashbank.manage',
      'accounting.view',
      'analytics.view',
      'reports.view',
      'reports.generate',
      'documents.view',
      'documents.manage',
      'reminders.manage',
      'team.view',
      'users.invite',
      'settings.manage',
      'manufacturing.view',
      'manufacturing.manage',
    ],
    createdAt: '',
  },
  {
    id: 'role-staff',
    name: 'Staff',
    description: 'Frontline user with limited sales entry and stock movement permissions.',
    systemRole: true,
    permissions: [
      'dashboard.view',
      'sales.view',
      'sales.create',
      'parties.view',
      'purchases.view',
      'expenses.view',
      'customers.view',
      'inventory.view',
      'inventory.manage',
      'cashbank.view',
      'documents.view',
      'reminders.manage',
      'manufacturing.view',
    ],
    createdAt: '',
  },
  {
    id: 'role-viewer',
    name: 'Viewer',
    description: 'Read-only access for dashboard, analytics, reports, and operational history.',
    systemRole: true,
    permissions: [
      'dashboard.view',
      'sales.view',
      'parties.view',
      'purchases.view',
      'expenses.view',
      'customers.view',
      'inventory.view',
      'cashbank.view',
      'accounting.view',
      'analytics.view',
      'reports.view',
      'documents.view',
    ],
    createdAt: '',
  },
];

// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Advanced Accounting Types
// ═══════════════════════════════════════════════════════════════════════

export interface CashFlowRow {
  name: string;
  amount: number;
}

export interface CashFlowResponse {
  fromDate: string | null;
  toDate: string;
  operatingActivities: {
    netProfit: number;
    adjustments: {
      depreciation: number;
      changesInReceivables: number;
      changesInPayables: number;
      changesInInventory: number;
    };
    netCashFromOperations: number;
  };
  investingActivities: { netCashFromInvesting: number };
  financingActivities: { netCashFromFinancing: number };
  netCashChange: number;
  openingCash: number;
  closingCash: number;
  isBalanced: boolean;
}

export interface FundFlowResponse {
  fromDate: string | null;
  toDate: string;
  sources: { items: { name: string; amount: number }[]; total: number };
  applications: { items: { name: string; amount: number }[]; total: number };
  isBalanced: boolean;
}

export interface RatioItem {
  value: number;
  benchmark: string;
  formula: string;
}

export interface RatioAnalysisResponse {
  asAt: string;
  ratios: {
    liquidity: { currentRatio: RatioItem; quickRatio: RatioItem };
    profitability: { grossProfitMargin: RatioItem; netProfitMargin: RatioItem; returnOnEquity: RatioItem; returnOnAssets: RatioItem };
    leverage: { debtEquityRatio: RatioItem };
    efficiency: { assetTurnover: RatioItem; debtorDays: RatioItem; creditorDays: RatioItem };
  };
}

export interface CostCenter {
  costCenterId: string;
  name: string;
  description: string;
  department: string;
  budgetAmount: number;
  actualAmount: number;
  active: boolean;
  createdAt: string;
}

export interface CostCenterReport {
  costCenterId: string;
  name: string;
  department: string;
  budgetAmount: number;
  actualAmount: number;
  variance: number;
  variancePercent: number;
}

export interface Budget {
  budgetId: string;
  name: string;
  fiscalYear: string;
  period: string;
  category: string;
  budgetedAmount: number;
  actualAmount: number;
  notes: string;
  active: boolean;
  createdAt: string;
}

export interface BudgetVarianceReport {
  budgets: {
    budgetId: string;
    name: string;
    category: string;
    budgetedAmount: number;
    actualAmount: number;
    variance: number;
    variancePercent: number;
    status: 'Under Budget' | 'Over Budget' | 'On Track';
  }[];
  totalBudgeted: number;
  totalActual: number;
  totalVariance: number;
}

export interface AgeingBucket {
  label: string;
  fromDays: number;
  toDays: number;
  amount: number;
  count: number;
}

export interface AgeingAnalysisResponse {
  type: 'Receivables' | 'Payables';
  asAt: string;
  buckets: AgeingBucket[];
  totalAmount: number;
}

export interface ComparativeBalanceSheetResponse {
  currentPeriod: string;
  previousPeriod: string;
  accounts: {
    name: string;
    groupName: string;
    currentAmount: number;
    previousAmount: number;
    change: number;
    changePercent: number;
  }[];
}

// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Inventory Management Types
// ═══════════════════════════════════════════════════════════════════════

export interface Godown {
  godownId: string;
  name: string;
  address: string;
  parentId: string | null;
  inCharge: string;
  active: boolean;
  createdAt: string;
}

export interface StockGroup {
  stockGroupId: string;
  name: string;
  description: string;
  parentId: string | null;
  active: boolean;
  createdAt: string;
}

export interface Batch {
  batchId: string;
  productId: string;
  productName: string;
  batchNo: string;
  manufacturingDate: string;
  expiryDate: string;
  quantity: number;
  costPrice: number;
  godownId: string;
  active: boolean;
  createdAt: string;
}

export interface StockValuationRow {
  productId: string;
  productName: string;
  sku: string;
  stock: number;
  unit: string;
  costPrice: number;
  salePrice: number;
  valuationMethod: string;
  valuation: number;
  potentialRevenue: number;
  expectedProfit: number;
}

export interface StockValuationResponse {
  method: string;
  items: StockValuationRow[];
  totalValuation: number;
  totalRevenue: number;
  totalProfit: number;
}

export type OrderStatus = 'Draft' | 'Pending' | 'Confirmed' | 'Approved' | 'Shipped' | 'Delivered' | 'Received' | 'Cancelled';

export interface PurchaseOrder {
  orderId: string;
  orderNo: string;
  supplierName: string;
  orderDate: string;
  expectedDate: string;
  items: { productId: string; productName: string; quantity: number; unit: string; rate: number; amount: number }[];
  totalAmount: number;
  status: OrderStatus;
  notes: string;
  createdAt: string;
}

export interface SalesOrder {
  orderId: string;
  orderNo: string;
  customerName: string;
  orderDate: string;
  deliveryDate: string;
  items: { productId: string; productName: string; quantity: number; unit: string; rate: number; amount: number }[];
  totalAmount: number;
  status: OrderStatus;
  notes: string;
  createdAt: string;
}

export interface StockTransfer {
  transferId: string;
  referenceNo: string;
  fromGodown: string;
  toGodown: string;
  items: { productId: string; productName: string; quantity: number; unit: string }[];
  totalItems: number;
  status: 'Draft' | 'Transferred' | 'Received';
  notes: string;
  createdAt: string;
}

export interface ReorderItem {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  reorderLevel: number;
  suggestedOrder: number;
  unit: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface ReorderAnalysisResponse {
  items: ReorderItem[];
  totalItems: number;
  highPriorityCount: number;
}

export interface BatchExpiryReport {
  batches: Batch[];
  expiringCount: number;
}

// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Bank Reconciliation Types
// ═══════════════════════════════════════════════════════════════════════

export interface BankStatement {
  statementId: string;
  bankAccountId: string;
  bankAccountName: string;
  statementPeriod: string;
  openingBalance: number;
  closingBalance: number;
  entries: { date: string; description: string; amount: number; type: string; reference: string }[];
  status: 'Imported' | 'Partially Reconciled' | 'Reconciled';
  matchedCount: number;
  unmatchedCount: number;
  difference: number;
  importedAt: string;
}

export interface BankReconciliationResponse {
  statementId: string;
  statementPeriod: string;
  bankAccountName: string;
  bookBalance: number;
  statementBalance: number;
  difference: number;
  matchedCount: number;
  unmatchedBankCount: number;
  unmatchedBookCount: number;
  matched: { statementEntry: Record<string, unknown>; journalEntry: Record<string, unknown>; journalId: string }[];
  unmatchedBankEntries: Record<string, unknown>[];
  unmatchedBookEntries: Record<string, unknown>[];
  isReconciled: boolean;
  reconciledAt: string;
}

export interface ReconciliationSummary {
  totalStatements: number;
  reconciled: number;
  partiallyReconciled: number;
  pending: number;
  recentStatements: BankStatement[];
}

// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Tax Compliance Types
// ═══════════════════════════════════════════════════════════════════════

export interface VATSummary {
  fromDate: string | null;
  toDate: string;
  outputVAT: number;
  inputVAT: number;
  netVATPayable: number;
  taxableSales: number;
  taxablePurchases: number;
  salesCount: number;
  purchaseCount: number;
  vatRate: number;
  complianceStatus: string;
}

export interface VATFilingReport {
  period: string;
  fromDate: string;
  toDate: string;
  summary: VATSummary;
  sales: { date: string; memo: string; amount: number; vat: number }[];
  purchases: { date: string; memo: string; amount: number; vat: number }[];
  totalSales: number;
  totalPurchases: number;
  filingReady: boolean;
}

export type TDSStatus = 'Pending' | 'Filed' | 'Paid';

export interface TDSRecord {
  tdsId: string;
  partyName: string;
  partyPan: string;
  section: string;
  nature: string;
  invoiceAmount: number;
  tdsRate: number;
  tdsAmount: number;
  netAmount: number;
  date: string;
  dueDate: string;
  filedDate: string;
  status: TDSStatus;
  remarks: string;
  createdAt: string;
}

export interface TDSSummary {
  fromDate: string | null;
  toDate: string;
  totalEntries: number;
  totalTDSDeducted: number;
  totalTDSFiled: number;
  pendingTDS: number;
  filingRate: number;
}

export interface TaxLiabilityResponse {
  asAt: string;
  vatPayable: number;
  tdsPayable: number;
  totalTaxLiability: number;
  vatCompliance: string;
  tdsCompliance: string;
}

// ═══════════════════════════════════════════════════════════════════════
// IRD Nepal Annex 5 & 6 Compliance Types
// ═══════════════════════════════════════════════════════════════════════

export interface Annex5Entry {
  invoiceNo: string;
  memo: string;
  taxableAmount: number;
  vatAmount: number;
  totalAmount: number;
}

export interface Annex5Schedule {
  entries: Annex5Entry[];
  count: number;
  totalTaxable: number;
  totalVAT: number;
  totalAmount: number;
}

export interface Annex5Summary {
  outputVAT: number;
  inputVAT: number;
  netVATPayable: number;
  totalSales: number;
  totalPurchases: number;
  vatRatio: number;
}

export interface Annex5Response {
  reportType: string;
  fiscalYear: string;
  month: number;
  monthName: string;
  nepaliMonth: string;
  generatedAt: string;
  pan: string;
  scheduleA: Annex5Schedule;
  scheduleB: Annex5Schedule;
  summary: Annex5Summary;
  isBalanced: boolean;
}

export interface Annex6Part1 {
  businessName: string;
  pan: string;
  vatRegNo: string;
  companyRegNo: string;
  address: string;
  phone: string;
  email: string;
  businessType: string;
}

export interface Annex6Part2 {
  totalRevenue: number;
  totalExpenses: number;
  grossProfit: number;
  netProfit: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  isBalanced: boolean;
}

export interface Annex6Part3Entry {
  category: string;
  count: number;
  totalDebit: number;
  totalCredit: number;
}

export interface Annex6Part4Entry {
  partyName: string;
  pan: string;
  totalTransactionAmount: number;
  relationship: string;
}

export interface Annex6Part5 {
  totalRevenue: number;
  taxableIncome: number;
  applicableTaxRate: number;
  estimatedTaxLiability: number;
  notes: string;
}

export interface Annex6Response {
  reportType: string;
  fiscalYear: string;
  nepaliFiscalYear: string;
  generatedAt: string;
  pan: string;
  part1: Annex6Part1;
  part2: Annex6Part2;
  part3: Annex6Part3Entry[];
  part4: Annex6Part4Entry[];
  part5: Annex6Part5;
  totalTransactions: number;
  status: string;
}

export interface ControlAccountValidationResult {
  accountName: string;
  subLedgerTotal: number;
  glBalance: number;
  difference: number;
}

export interface ControlAccountValidationResponse {
  valid: boolean;
  results: ControlAccountValidationResult[];
  errors: string[];
}

export interface ExpiringBatchInfo {
  productId: string;
  productName: string;
  batchNo: string;
  batchId: string;
  expiryDate: string;
  quantity: number;
  daysUntilExpiry: number;
}

export interface ExpiringBatchesResponse {
  expiringBatches: ExpiringBatchInfo[];
  total: number;
}

// ═══════════════════════════════════════════════════════════════════════
// Manufacturing ERP Types
// ═══════════════════════════════════════════════════════════════════════

export interface WorkCenter {
  id: string; code: string; name: string; department: string;
  location: string; description: string; capacityPerShift: number;
  capacityUnit: string; active: boolean; createdAt?: string; updatedAt?: string;
}

export interface BOMItem {
  componentId: string; componentName: string; quantity: number;
  unit: string; scrapPercent: number;
  /** For cost roll-up: cost per unit of this component (if known) */
  costPerUnit?: number;
  /** If true, this component is itself a sub-assembly (links to another BOM by productId/version) */
  isSubAssembly?: boolean;
  /** Optional link to child BOM id for multi-level drill-down */
  childBomId?: string;
}

export interface BOM {
  id: string; productId: string; productName: string; version: string;
  description: string; items: BOMItem[]; revisionNo: number;
  status: string; effectiveDate: string;
  /** Parent BOM id for multi-level hierarchy. Null for top-level assemblies. */
  parentBomId?: string;
  /** Whether this BOM's product is manufactured internally (vs purchased) */
  isAssembly?: boolean;
  /** Optional link to a Routing id for the manufacturing process */
  routingId?: string;
  /** Standard cost from cost card if available */
  standardCost?: number;
  createdAt?: string; updatedAt?: string;
}

export interface RoutingOperation {
  operationNo: number; operationName: string; workCenterId: string;
  workCenterName: string; setupTime: number; runTime: number; queueTime: number;
}

export interface Routing {
  id: string; name: string; productId: string; productName: string;
  operations: RoutingOperation[]; active: boolean; version: string;
  totalSetupTime: number; totalRunTime: number; createdAt?: string; updatedAt?: string;
}

export interface WorkOrder {
  id: string; orderNo: string; productId: string; productName: string;
  bomId: string; bomVersion: string; routingId: string; quantity: number;
  quantityProduced: number; quantityScrapped: number; scheduledStart: string;
  scheduledEnd: string; actualStart: string; actualEnd: string; priority: string;
  status: string; notes: string;
  /** Operation-level tracking – mirrors routing steps with actual progress */
  operations?: WorkOrderOperation[];
  /** Assigned work center for scheduling */
  workCenterId?: string;
  workCenterName?: string;
  createdAt?: string; updatedAt?: string;
}

export interface WorkOrderOperation {
  operationNo: number;
  operationName: string;
  workCenterId: string;
  workCenterName: string;
  plannedSetupMin: number;
  plannedRunMin: number;
  actualSetupMin?: number;
  actualRunMin?: number;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Skipped';
  operatorName?: string;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
}

export interface MaterialCheckItem {
  componentId: string;
  componentName: string;
  requiredQty: number;
  availableStock: number;
  shortQty: number;
  unit: string;
  status: 'Available' | 'Short' | 'Out of Stock';
}

export interface BMRMaterial {
  componentId: string; componentName: string; lotNo: string;
  quantityIssued: number; quantityUsed: number; quantityReturned: number;
  /** Lot traceability — supplier, QC status, received/expiry dates */
  supplierName?: string;
  receivedDate?: string;
  expiryDate?: string;
  qcStatus?: 'Passed' | 'Quarantine' | 'Rejected';
}

export interface BMRSignoff {
  operatorName: string; step: string; timestamp: string; notes: string;
}

export interface BMRIPC {
  parameter: string; value: string; target: string; result: string;
}

export interface BatchRecord {
  id: string; batchNo: string; productId: string; productName: string;
  bomId: string; bomVersion: string; workOrderId: string;
  manufacturingDate: string; expiryDate: string;
  rawMaterials: BMRMaterial[]; equipment: string[]; operatorSignoffs: BMRSignoff[];
  inProcessControls: BMRIPC[]; yieldExpected: number; yieldActual: number;
  yieldPercent: number; deviation: string; qaDecision: string;
  qaInspector: string; status: string;
  /** QA hold/release workflow */
  holdRecords?: QAHold[];
  qaDecisionDate?: string;
  coaGenerated?: boolean;
  createdAt?: string; updatedAt?: string;
}

export interface QAHold {
  id: string;
  batchNo: string;
  reason: string;
  heldBy: string;
  heldAt: string;
  releasedBy?: string;
  releasedAt?: string;
  releaseNotes?: string;
  status: 'Active' | 'Released';
}

export interface COATestResult {
  parameter: string;
  testMethod: string;
  specification: string;
  result: string;
  resultUnit: string;
  status: 'Pass' | 'Fail' | 'N/A';
  testedBy: string;
  testedAt: string;
}

export interface CertificateOfAnalysis {
  id: string;
  certificateNo: string;
  batchNo: string;
  productId: string;
  productName: string;
  issueDate: string;
  issuedBy: string;
  testResults: COATestResult[];
  overallStatus: 'Pass' | 'Fail' | 'Pending';
  notes: string;
  signatureUrl?: string;
  createdAt?: string;
}

export interface CostComponent {
  name: string; category: string; amount: number; basis: string; notes: string;
}

export interface StandardCostCard {
  id: string; productId: string; productName: string; version: string;
  revisionNo: number; status: string; effectiveDate: string;
  directMaterials: CostComponent[]; directLabor: CostComponent[];
  variableOverhead: CostComponent[]; fixedOverhead: CostComponent[];
  totalStandardCost: number; marginPercent: number; sellingPrice: number;
  createdAt?: string; updatedAt?: string;
}

export interface GRNItem {
  itemId: string; itemName: string; orderedQty: number; receivedQty: number;
  acceptedQty: number; rejectedQty: number; unit: string;
  costPrice?: number;
}

export interface GRN {
  id: string; grnNo: string; poReference: string; supplierId: string; supplierName: string;
  receivedDate: string; receivedBy: string; status: string;
  inspectionStatus: string; items: GRNItem[]; notes: string;
  createdAt?: string; updatedAt?: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Costing & MRP Types (Phase 5)
// ═══════════════════════════════════════════════════════════════════════

/** Purchase Price Variance record — compares standard cost vs actual purchase cost */
export interface PPVRecord {
  id: string;
  productId: string;
  productName: string;
  poReference: string;
  supplierName: string;
  purchaseDate: string;
  quantity: number;
  unit: string;
  /** Standard (expected) cost per unit */
  standardCost: number;
  /** Actual purchase cost per unit */
  actualCost: number;
  /** Variance per unit (actual - standard) */
  unitVariance: number;
  /** Total variance (unitVariance * quantity) */
  totalVariance: number;
  /** Favorable if actual < standard, Unfavorable if actual > standard */
  varianceType: 'Favorable' | 'Unfavorable';
  /** Possible cause of variance */
  cause?: string;
  createdAt?: string;
}

/** Single MRP netting calculation step */
export interface MRPNettingItem {
  productId: string;
  productName: string;
  period: string; // e.g. "2026-W01", "2026-01"
  /** Gross requirements from demand (sales orders, forecasts) */
  grossRequirements: number;
  /** Scheduled receipts from purchase/work orders already placed */
  scheduledReceipts: number;
  /** Projected on-hand balance at end of period */
  projectedOnHand: number;
  /** Net requirements after accounting for on-hand and scheduled receipts */
  netRequirements: number;
  /** Planned order release quantity (to cover net requirements) */
  plannedOrderRelease: number;
  /** Lead time offset in periods */
  leadTimeOffset: number;
  unit: string;
}

/** MRP planning item — product-level MRP summary with time-phased netting grid */
export interface MRPPlanningItem {
  productId: string;
  productName: string;
  sku: string;
  /** Current on-hand inventory */
  onHand: number;
  /** Safety stock quantity */
  safetyStock: number;
  /** Lead time in days */
  leadTimeDays: number;
  /** Order policy: Fixed quantity or Lot-for-lot */
  orderPolicy: 'Fixed Qty' | 'Lot-for-Lot';
  /** Fixed order quantity (if Fixed Qty policy) */
  fixedOrderQty?: number;
  /** Time-phased netting grid */
  periods: MRPNettingItem[];
  createdAt?: string;
}

/** Landed cost component added to a purchased item */
export interface LandedCostComponent {
  name: string;
  /** e.g. 'Freight', 'Insurance', 'Customs Duty', 'Handling', 'Inspection' */
  category: 'Freight' | 'Insurance' | 'Customs Duty' | 'Handling' | 'Inspection' | 'Other';
  amount: number;
  allocationBasis: 'By Quantity' | 'By Value' | 'By Volume' | 'Fixed';
  notes: string;
}

/** Landed cost summary for a purchase or product */
export interface LandedCostSummary {
  id: string;
  productId: string;
  productName: string;
  poReference?: string;
  supplierName?: string;
  /** Original purchase cost before landed costs */
  baseCost: number;
  /** Quantity received */
  quantity: number;
  unit: string;
  /** Landed cost components added */
  components: LandedCostComponent[];
  /** Total landed cost added (sum of components) */
  totalLandedCost: number;
  /** Total cost = baseCost + totalLandedCost */
  totalCost: number;
  /** Landed cost per unit */
  landedCostPerUnit: number;
  /** Effective cost per unit after landed costs */
  effectiveUnitCost: number;
  currency?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GDNItem {
  itemId: string; itemName: string; quantity: number; unit: string; batchNo: string;
  costPrice?: number;
}

export interface GDN {
  id: string; gdnNo: string; referenceNo: string; dispatchType: string;
  customerId: string; customerName: string; workOrderRef: string;
  dispatchDate: string; dispatchedBy: string; status: string;
  items: GDNItem[]; notes: string; createdAt?: string; updatedAt?: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Costing Engine Types
// ═══════════════════════════════════════════════════════════════════════

export interface MarginalCostResult {
  productId: string;
  productName: string;
  version: string;
  directMaterials: number;
  directLabor: number;
  variableOverhead: number;
  fixedOverhead: number;
  variableCost: number;
  fixedCost: number;
  totalCost: number;
  sellingPrice: number;
  contributionMargin: number;
  contributionRatio: number;
  error?: string;
  periodFixedCosts?: number;
  breakEvenUnits?: number;
  breakEvenRevenue?: number;
  marginOfSafety?: string;
}

export interface AbsorptionCostResult {
  productId: string;
  productName: string;
  directMaterials: number;
  directLabor: number;
  variableOverhead: number;
  fixedOverhead: number;
  overheadRate: number;
  absorbedOverhead: number;
  totalAbsorptionCost: number;
  underOverAbsorption: number;
  sellingPrice: number;
  profitPerUnit: number;
  error?: string;
}

export interface VarianceAnalysisResult {
  productId: string;
  productName: string;
  period: string;
  batchCount: number;
  totalProduced: number;
  standard: { materialCost: number; laborCost: number; variableOverhead: number; fixedOverhead: number; totalCost: number };
  actual: { materialCost: number; laborCost: number; overheadCost: number; totalCost: number };
  variances: { materialVariance: number; laborVariance: number; overheadVariance: number; totalVariance: number; favorable: boolean };
  variancePercent: number;
}

export interface ScrapCostResult {
  productId: string;
  period: string;
  totalProduced: number;
  totalRejected: number;
  standardCostPerUnit: number;
  scrapValue: number;
  scrapRate: number;
  yieldVariance: number;
  expectedYield: number;
  actualYield: number;
}

export interface ByproductCostResult {
  productId: string;
  productName: string;
  byproductValue: number;
  netProductionCost: number;
  costReduction: number;
  totalCost: number;
  variableCost: number;
  fixedCost: number;
}

// ═══════════════════════════════════════════════════════════════════════
// MRP Engine Types
// ═══════════════════════════════════════════════════════════════════════

export interface MRPPeriod {
  period: string;
  weekStart: string;
  weekEnd: string;
  grossRequirements: number;
  scheduledReceipts: number;
  projectedOnHand: number;
  netRequirements: number;
  plannedOrderRelease: number;
}

export interface MRPComponent {
  componentId: string;
  componentName: string;
  qtyPerUnit: number;
  totalRequired: number;
  onHand: number;
  netRequirement: number;
  unit: string;
}

export interface MRPResult {
  productId: string;
  productName: string;
  bomVersion: string;
  horizonWeeks: number;
  demandQty: number;
  onHand: number;
  leadTimeDays: number;
  safetyStock: number;
  periods: MRPPeriod[];
  components: MRPComponent[];
  error?: string;
}

export interface MrpExplosionNode {
  componentId: string;
  componentName: string;
  qtyPerUnit: number;
  demandQty: number;
  onHand: number;
  netRequirement: number;
  unit: string;
  hasChildren: boolean;
  level: number;
  children: MrpExplosionNode[];
}

export interface MrpExplosion {
  productId: string;
  productName: string;
  bomVersion: string;
  demandQty: number;
  levels: number;
  totalComponents: number;
  leafComponents: number;
  tree: MrpExplosionNode[];
  error?: string;
}

export interface CapacityPlan {
  workCenterId: string;
  workCenterName: string;
  availableHours: number;
  loadHours: number;
  utilization: number;
  status: string;
  workOrderCount: number;
}

export interface CapacityResult {
  period: string;
  workCenters: CapacityPlan[];
  overallUtilization: number;
  overloadedCount: number;
}

export interface PurchaseRequisition {
  id: string;
  componentId: string;
  componentName: string;
  quantity: number;
  unit: string;
  alreadyOnOrder: boolean;
  existingPOReference: string;
  priority: string;
}

export interface RequisitionResult {
  requisitions: PurchaseRequisition[];
  count: number;
  totalValue: number;
}

// ═══════════════════════════════════════════════════════════════════════
// QMS Types
// ═══════════════════════════════════════════════════════════════════════

export interface NCR {
  id: string;
  title: string;
  description: string;
  source: string;
  severity: string;
  category: string;
  productId: string;
  productName: string;
  batchNo: string;
  detectedBy: string;
  detectedAt: string;
  status: string;
  rootCause: string;
  correctiveAction: string;
  preventiveAction: string;
  closedBy: string;
  closedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CAPA {
  id: string;
  title: string;
  description: string;
  ncrId: string;
  rootCause: string;
  actionType: string;
  assignedTo: string;
  dueDate: string;
  priority: string;
  status: string;
  implementation: string;
  verification: string;
  effectivenessCheck: string;
  closedBy: string;
  closedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface InspectionPlan {
  id: string;
  title: string;
  productId: string;
  productName: string;
  checks: InspectionCheck[];
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface InspectionCheck {
  parameter: string;
  specification: string;
  method: string;
  frequency: string;
  tool: string;
}

export interface QMSDashboard {
  totalNCRs: number;
  openNCRs: number;
  criticalNCRs: number;
  totalCAPAs: number;
  openCAPAs: number;
  overdueCAPAs: number;
  complianceRate: number;
}

// ═══════════════════════════════════════════════════════════════════════
// OEE / KPI Types
// ═══════════════════════════════════════════════════════════════════════

export interface OEEMetric {
  id: string;
  workCenterId: string;
  workCenterName: string;
  date: string;
  availability: number;
  performance: number;
  quality: number;
  oee: number;
  plannedProductionTime: number;
  actualProductionTime: number;
  idealCycleTime: number;
  totalPieces: number;
  goodPieces: number;
  rejectPieces: number;
  createdAt?: string;
}

export interface OEESummary {
  workCenters: { workCenterId: string; workCenterName: string; avgOEE: number }[];
  overallOEE: number;
  availability: number;
  performance: number;
  quality: number;
  totalGoodPieces: number;
  totalRejectPieces: number;
}

export interface DowntimeEntry {
  id: string;
  workCenterId: string;
  workCenterName: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  category: 'Breakdown' | 'Setup' | 'Maintenance' | 'Material Shortage' | 'Operator' | 'Quality' | 'Other';
  reason: string;
  notes: string;
  createdAt?: string;
}

export interface ProductionKPI {
  totalProduced: number;
  totalRejected: number;
  rejectionRate: number;
  yieldPercent: number;
  throughputPerHour: number;
  onTimeDelivery: number;
  scheduleAdherence: number;
  energyCostPerUnit: number;
}

export interface ShiftRecord {
  id: string;
  workCenterId: string;
  workCenterName: string;
  date: string;
  shift: 'Morning' | 'Afternoon' | 'Night';
  produced: number;
  rejected: number;
  downtimeMinutes: number;
}

// ═══════════════════════════════════════════════════════════════════════
// Approval Workflow Types
// ═══════════════════════════════════════════════════════════════════════

export interface ApprovalLevel {
  level: number;
  role: string;
  label: string;
}

export interface ApprovalConfig {
  enabled: boolean;
  documentType: string;
  levels: ApprovalLevel[];
}

export interface ApprovalRecord {
  id: string;
  workspaceId: string;
  documentType: string;
  documentId: string;
  submittedBy: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  currentLevel: number;
  levels: ApprovalLevel[];
  approvals: {
    level: number;
    approvedBy: string;
    approvedAt: string;
    comments: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalStatus {
  status: string;
  currentLevel: number;
  totalLevels: number;
  approvals: { level: number; approvedBy: string; approvedAt: string }[];
}

export interface PendingApproval {
  id: string;
  approvalId: string;
  documentType: string;
  documentId: string;
  submittedBy: string;
  submittedAt: string;
  level: number;
  label: string;
}

export interface ApprovalHistory {
  id: string;
  approvalId: string;
  documentType: string;
  documentId: string;
  status: string;
  submittedBy: string;
  submittedAt: string;
  updatedAt: string;
}

// ═══════════════════════════════════════════════════════════════════════
// IRD Compliance Types
// ═══════════════════════════════════════════════════════════════════════

export interface ComplianceCheckItem {
  label: string;
  status: 'Complete' | 'Pending' | 'Overdue';
}

export interface IRDComplianceStatus {
  overallStatus: string;
  checks: ComplianceCheckItem[];
  lastFiled: string;
  lastFiledPeriod: string;
  nextDueDate: string;
}

export interface IRDSalesReport {
  fiscalYear: string;
  period: string;
  totalSales: number;
  taxableSales: number;
  exemptSales: number;
  vatAmount: number;
  entries: { invoiceNo: string; date: string; customer: string; pan: string; amount: number; vat: number }[];
}

export interface IRDPurchaseReport {
  fiscalYear: string;
  period: string;
  totalPurchases: number;
  taxablePurchases: number;
  exemptPurchases: number;
  vatAmount: number;
  entries: { billNo: string; date: string; supplier: string; pan: string; amount: number; vat: number }[];
}

export interface VATReturnSummary {
  fiscalYear: string;
  period: string;
  salesVAT: number;
  purchaseVAT: number;
  netVAT: number;
  status: string;
}

export interface TDSCertificate {
  fiscalYear: string;
  panNumber: string;
  supplierName: string;
  tdsAmount: number;
  entries: { billNo: string; date: string; amount: number; tdsRate: number; tdsAmount: number }[];
}

// ═══════════════════════════════════════════════════════════════════════
// ISO/GMP Compliance Types
// ═══════════════════════════════════════════════════════════════════════

export interface ComplianceDocument {
  id: string;
  title: string;
  documentType: string; // SOP, WI, Form, Template, Policy, Manual
  documentNumber: string;
  revision: number;
  department: string;
  description: string;
  content: string;
  status: string; // Draft, Under Review, Approved, Obsolete
  author: string;
  reviewer: string;
  approver: string;
  effectiveDate: string;
  reviewDate: string;
  tags: string[];
  changeHistory: { revision: number; date: string; change: string; author: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface ESignature {
  id: string;
  documentId: string;
  documentTitle: string;
  signerName: string;
  signerRole: string;
  signatureType: string; // Review, Approve, Acknowledge, Witness
  comments: string;
  signedAt: string;
  ipAddress: string;
  createdAt: string;
}

export interface ComplianceChecklist {
  id: string;
  title: string;
  area: string; // GMP, ISO 9001, ISO 14001, ISO 45001, HACCP, Food Safety
  items: { question: string; required: boolean; category: string }[];
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditResult {
  id: string;
  checklistId: string;
  checklistTitle: string;
  area: string;
  auditor: string;
  auditDate: string;
  department: string;
  responses: { itemIndex: number; passed: boolean; notes: string }[];
  overallStatus: string; // Pass, Fail, Conditional
  correctiveActions: string;
  score: number;
  createdAt: string;
}

export interface ComplianceDashboard {
  totalDocuments: number;
  sopCount: number;
  approvedDocuments: number;
  draftDocuments: number;
  totalAudits: number;
  passedAudits: number;
  auditPassRate: number;
}

// ═══════════════════════════════════════════════════════════════════════
// IoT / Machine Integration Types
// ═══════════════════════════════════════════════════════════════════════

export interface IoTMachine {
  id: string;
  name: string;
  machineCode: string;
  workCenterId: string;
  workCenterName: string;
  type: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  installationDate: string;
  status: string; // Active, Idle, Maintenance, Down
  specifications: Record<string, unknown>;
  sensors: { sensorId: string; type: string; unit: string; location: string }[];
  connectionType: string;
  connectionEndpoint: string;
  apiKey: string;
  lastReadingAt?: string;
  lastValue?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SensorReading {
  id: string;
  machineId: string;
  sensorId: string;
  value: number;
  unit: string;
  timestamp: string;
  createdAt: string;
}

export interface ProductionCounter {
  id: string;
  machineId: string;
  goodCount: number;
  rejectCount: number;
  totalCount: number;
  runTimeMinutes: number;
  downtimeMinutes: number;
  timestamp: string;
  shift: string;
  operator: string;
  createdAt: string;
}

export interface IotDashboard {
  totalMachines: number;
  activeMachines: number;
  idleMachines: number;
  downMachines: number;
  totalGoodCount: number;
  totalRejectCount: number;
  totalRunMinutes: number;
  yieldPercent: number;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 2: WMS Types
// ═══════════════════════════════════════════════════════════════════════

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: string;
  inCharge: string;
  description?: string;
  phone?: string;
  email?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Zone {
  id: string;
  warehouseId: string;
  name: string;
  code: string;
  zoneType: 'storage' | 'picking' | 'quarantine' | 'returns' | 'bulk';
  description?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Aisle {
  id: string;
  zoneId: string;
  name: string;
  code: string;
  description?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Bin {
  id: string;
  aisleId: string;
  name: string;
  code: string;
  binType: 'storage' | 'picking' | 'quarantine' | 'returns' | 'damage';
  capacity: number;
  currentWeight?: number;
  barcode?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseHierarchy {
  warehouse: Warehouse;
  zones: (Zone & { aisles: (Aisle & { bins: Bin[] })[] })[];
}

export interface BinTransfer {
  id: string;
  referenceNo: string;
  fromBinId: string;
  toBinId: string;
  items: { productId: string; productName: string; quantity: number; batchId?: string }[];
  status: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface FifoFefoAllocation {
  allocations: { batchId: string; batchNo: string; allocatedQty: number; unitCost: number }[];
  method: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 3: QC Types
// ═══════════════════════════════════════════════════════════════════════

export interface QcTicket {
  id: string;
  grnId: string;
  batchId: string;
  productId: string;
  productName: string;
  inspector: string;
  sampleSize: number;
  testResults?: { testName: string; result: string; passed: boolean }[];
  status: 'Open' | 'Closed';
  disposition?: 'Passed' | 'Rejected' | 'Partial';
  rejectedQty?: number;
  passedQty?: number;
  closedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QcDashboard {
  totalTickets: number;
  openTickets: number;
  passed: number;
  rejected: number;
  quarantinedBatches: number;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 4: Costing Types
// ═══════════════════════════════════════════════════════════════════════

export interface AvcoResult {
  movingAverageCost: number;
  previousCost: number;
  previousStock: number;
  incomingQty: number;
  totalQty: number;
  method: string;
}

export interface AvcoStatus {
  productId: string;
  productName: string;
  currentStock: number;
  movingAverageCost: number;
  totalValue: number;
  method: string;
}

export interface CostLayer {
  id: string;
  productId: string;
  batchId: string;
  quantity: number;
  remainingQty: number;
  unitCost: number;
  receivedAt: string;
  createdAt: string;
}

export interface FifoConsumption {
  consumption: { layerId: string; batchId: string; consumedQty: number; unitCost: number; subtotal: number }[];
  totalCost: number;
  method: string;
}

export interface CostLayerSummary {
  productId: string;
  productName: string;
  sellingPrice: number;
  movingAverageCost: number;
  avcoMargin: number;
  avcoMarginPercent: number;
  fifoActiveLayers: number;
  fifoActiveQuantity: number;
  fifoAverageCost: number;
  fifoValuation: number;
  fifoLayers: CostLayer[];
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 1: Procurement Types
// ═══════════════════════════════════════════════════════════════════════

export interface ReorderAnalysis {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  reorderLevel: number;
  averageDailyDemand: number;
  leadTimeDays: number;
  leadTimeDemand: number;
  safetyStock: number;
  reorderPoint: number;
  suggestedOrderQty: number;
  estimatedDaysRemaining: number;
  serviceLevel: number;
  daysAnalyzed: number;
  salesVelocity: {
    totalSold: number;
    saleCount: number;
    daysAnalyzed: number;
    velocityPerDay: number;
    velocityPerWeek: number;
    velocityPerMonth: number;
    daysBetweenSales: number;
  };
}

export interface ProcurementProposal {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  suggestedQty: number;
  forecastedConsumption: number;
  leadTimeDemand: number;
  safetyStock: number;
  reorderPoint: number;
  currentStock: number;
  avgDailyDemand: number;
  vendorId: string;
  vendorName: string;
  confidence: number;
  status: 'Draft' | 'Approved' | 'Rejected' | 'Placed';
  poId?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 5: Bank Feed Types
// ═══════════════════════════════════════════════════════════════════════

export interface BankFeedConnection {
  id: string;
  accountId: string;
  accountName: string;
  provider: 'mt940' | 'openbanking' | 'nchl' | 'manual';
  status: string;
  config?: Record<string, unknown>;
  lastSyncAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Mt940ParseResult {
  entries: { date: string; entryDate: string; type: string; amount: number; currency: string; raw: string }[];
  totalEntries: number;
}

export interface AutoReconcileResult {
  statementId: string;
  totalEntries: number;
  matchedCount: number;
  unmatchedCount: number;
  autoReconciled: boolean;
  matched: { statementEntry: unknown; bookEntry: unknown; confidence: number; autoMatched: boolean }[];
  unmatchedBankEntries: unknown[];
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 6: E-Invoice & Forex Types
// ═══════════════════════════════════════════════════════════════════════

export interface EInvoiceLog {
  id: string;
  referenceId: string;
  referenceType: string;
  jurisdiction: string;
  payload: Record<string, unknown>;
  format: string;
  status: string;
  gatewayResponse?: string;
  submittedAt?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ForexValuation {
  id: string;
  referenceId: string;
  referenceType: string;
  originalCurrency: string;
  originalAmount: number;
  fxRate: number;
  baseCurrencyAmount: number;
  gainLoss: number;
  valuationDate: string;
  createdAt: string;
}

export interface ForexSummary {
  byCurrency: { currency: string; count: number; totalGainLoss: number }[];
  totalUnrealizedGainLoss: number;
  isGain: boolean;
  valuationsCount: number;
}

export interface ForexCalculateResult {
  baseCurrency: string;
  entriesAnalyzed: number;
  totalUnrealizedGainLoss: number;
  isGain: boolean;
  valuations: ForexValuation[];
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 7: Labor Tracking Types
// ═══════════════════════════════════════════════════════════════════════

export interface WorkOrderLabor {
  id: string;
  workOrderId: string;
  employeeName: string;
  employeeId?: string;
  task: string;
  hourlyRate: number;
  hoursWorked: number;
  totalCost: number;
  clockedInAt: string;
  clockedOutAt?: string;
  status: 'Active' | 'Completed';
  createdAt: string;
}

export interface MachineRunLog {
  id: string;
  machineId: string;
  machineName: string;
  workOrderId: string;
  runtimeHours: number;
  downtimeHours: number;
  operatorName?: string;
  notes?: string;
  recordedAt: string;
  createdAt: string;
}

export interface WorkOrderCostSummary {
  workOrderId: string;
  workOrderNo: string;
  productName: string;
  materialCost: number;
  laborCost: number;
  laborEntries: number;
  machineCost: number;
  machineHours: number;
  machineEntries: number;
  totalCost: number;
  overheadRate: number;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 3a: Payroll Module Types
// ═══════════════════════════════════════════════════════════════════════

export type EmployeeStatus = 'Active' | 'Resigned' | 'Terminated' | 'On Leave';
export type SalaryType = 'Monthly' | 'Weekly' | 'Daily' | 'Hourly';
export type TaxRegime = 'With TDS' | 'Exempt' | 'Not Registered';
export type PayrollStatus = 'Draft' | 'Approved' | 'Paid';

export interface Employee {
  id: string;
  code: string;
  name: string;
  department: string;
  designation: string;
  pan: string;
  citizenshipNo: string;
  phone: string;
  email: string;
  address: string;
  bankName: string;
  bankAccount: string;
  joinedDate: string;
  resignedDate?: string;
  status: EmployeeStatus;
  salaryType: SalaryType;
  basicSalary: number;
  allowances: number;
  deductions: number;
  tdsRate: number;
  taxRegime: TaxRegime;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface SalaryStructure {
  id: string;
  employeeId: string;
  effectiveFrom: string;
  basicSalary: number;
  houseRentAllowance: number;
  medicalAllowance: number;
  travelAllowance: number;
  specialAllowance: number;
  employerPf: number;
  employerSsf: number;
  employeePf: number;
  employeeSsf: number;
  taxRegime: TaxRegime;
  tdsAmount: number;
  grossSalary: number;
  netPayable: number;
  createdBy: string;
  createdAt: string;
}

export interface PayrollEntry {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  designation: string;
  bankName: string;
  bankAccount: string;
  pan: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  tdsDeduction: number;
  grossPay: number;
  netPay: number;
  workingDays: number;
  absentDays: number;
  overtimeHours: number;
  overtimeAmount: number;
  notes: string;
}

export interface PayrollRun {
  id: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  paymentDate: string;
  status: PayrollStatus;
  totalGrossPay: number;
  totalDeductions: number;
  totalTds: number;
  totalNetPay: number;
  employeeCount: number;
  entries: PayrollEntry[];
  approvedBy?: string;
  approvedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 3b: Loan Management Types
// ═══════════════════════════════════════════════════════════════════════

export type LoanStatus = 'Active' | 'Closed' | 'Defaulted';

export interface Loan {
  id: string;
  lender: string;
  loanNo: string;
  amount: number;
  outstanding: number;
  interestRate: number;
  tenureMonths: number;
  startDate: string;
  endDate: string;
  status: LoanStatus;
  monthlyEMI: number;
  totalInterest: number;
  paidEMIs: number;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface LoanRepaymentSchedule {
  id: string;
  loanId: string;
  installmentNo: number;
  dueDate: string;
  principal: number;
  interest: number;
  total: number;
  paidDate?: string;
  status: 'Pending' | 'Paid' | 'Overdue';
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 3c: Period Locking Types
// ═══════════════════════════════════════════════════════════════════════

export type PeriodStatus = 'Open' | 'Closed';

export interface FiscalPeriod {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  closedAt?: string;
  closedBy?: string;
  notes?: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 4a / 4b: Process Cycle Types
// ═══════════════════════════════════════════════════════════════════════

export interface QuoteItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
}

export type QuoteStatus = 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Converted';

export interface Quote {
  id: string;
  quoteNo: string;
  customerName: string;
  customerContact: string;
  date: string;
  validUntil: string;
  items: QuoteItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  status: QuoteStatus;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
  convertedToSO?: string;
}

export type SalesOrderStatus = 'Draft' | 'Confirmed' | 'In Production' | 'Shipped' | 'Delivered' | 'Invoiced' | 'Cancelled';

export interface SalesOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
  deliveredQty: number;
}

export interface SalesOrderRecord {
  id: string;
  orderNo: string;
  quoteId?: string;
  customerName: string;
  customerContact: string;
  orderDate: string;
  deliveryDate: string;
  items: SalesOrderItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  status: SalesOrderStatus;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
  invoiceId?: string;
}

export type DeliveryNoteStatus = 'Draft' | 'Dispatched' | 'Delivered' | 'Partially Delivered';

export interface DeliveryNoteItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  batchNo?: string;
  costPrice?: number;
}

export interface DeliveryNote {
  id: string;
  dnNo: string;
  orderRef: string;
  orderType: 'SalesOrder' | 'GDN';
  customerName: string;
  dispatchDate: string;
  deliveryDate?: string;
  items: DeliveryNoteItem[];
  totalItems: number;
  status: DeliveryNoteStatus;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export type POStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Sent' | 'Partially Received' | 'Received' | 'Cancelled';

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
  receivedQty: number;
}

export interface PurchaseOrderRecord {
  id: string;
  poNo: string;
  supplierName: string;
  supplierContact: string;
  orderDate: string;
  expectedDate: string;
  items: PurchaseOrderItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  status: POStatus;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
  grnIds?: string[];
}

export interface PurchaseRequisitionRecord {
  id: string;
  prNo: string;
  requestedBy: string;
  department: string;
  date: string;
  requiredDate: string;
  items: { productId: string; productName: string; quantity: number; unit: string; estimatedCost: number; notes: string }[];
  totalEstimated: number;
  status: 'Draft' | 'Pending' | 'Approved' | 'Converted' | 'Rejected';
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
  convertedToPO?: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 5b: Multi-branch / Department / Cost Center
// ═══════════════════════════════════════════════════════════════════════

export interface Branch {
  id: string;
  code: string;
  name: string;
  address: string;
  phone: string;
  active: boolean;
  createdAt: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  branchId: string;
  active: boolean;
  createdAt: string;
}

export interface CostCenterRecord {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  budgetAmount: number;
  active: boolean;
  createdAt: string;
}

export const emptySettings: AppSettings = {
  businessName: '',
  panVatNumber: '',
  currency: 'NPR',
  language: 'en',
  timezone: 'Asia/Kathmandu',
  fiscalYearStart: 'July',
  dateFormat: 'YYYY-MM-DD',
  numberFormat: 'en-NP',
  taxRate: 13,
  invoicePrefix: 'RP',
  defaultInvoiceTemplateId: '',
  defaultPriceLevelId: '',
  receiptFooter: 'Thank you for your business.',
  defaultPaymentMethod: 'Cash',
  compactTables: false,
  lowStockAlerts: true,
  dailySalesSummary: false,
  newCustomerSignup: false,
  twoFactorEnabled: false,
  scheduledReports: false,
};
