export type PlanType = 'free' | 'pro';
export type UserRole = string;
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
export type PermissionArea =
  | 'Dashboard'
  | 'Sales'
  | 'Parties'
  | 'Customers'
  | 'Purchases'
  | 'Expenses'
  | 'Inventory'
  | 'Cash & Bank'
  | 'Accounting'
  | 'Documents'
  | 'Reminders'
  | 'Reports'
  | 'Team'
  | 'Billing'
  | 'Settings';
export type PermissionKey =
  | 'dashboard.view'
  | 'sales.view'
  | 'sales.create'
  | 'sales.update'
  | 'sales.delete'
  | 'parties.view'
  | 'parties.manage'
  | 'purchases.view'
  | 'purchases.manage'
  | 'expenses.view'
  | 'expenses.manage'
  | 'customers.view'
  | 'customers.manage'
  | 'inventory.view'
  | 'inventory.manage'
  | 'cashbank.view'
  | 'cashbank.manage'
  | 'accounting.view'
  | 'analytics.view'
  | 'reports.view'
  | 'reports.generate'
  | 'documents.view'
  | 'documents.manage'
  | 'reminders.manage'
  | 'sync.manage'
  | 'team.view'
  | 'users.invite'
  | 'users.manage'
  | 'roles.manage'
  | 'billing.manage'
  | 'settings.manage'
  | 'account.delete';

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
  source: 'Sale' | 'Purchase' | 'Expense' | 'Receipt' | 'Payment' | 'Adjustment';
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

export const planLimits = {
  salesEntries: 100,
  customerProfiles: 50,
  products: 20,
  teamSeats: 1,
};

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
