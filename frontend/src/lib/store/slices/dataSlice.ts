import { StateCreator } from 'zustand';
import {
  createCustomerInBackend,
  createCreditEntryInBackend,
  createCashBankAccountInBackend,
  createDocumentInBackend,
  createExpenseInBackend,
  createExpenseCategoryInBackend,
  createGRNInBackend,
  createGDNInBackend,
  createWorkOrderInBackend,
  createInventoryCategoryInBackend,
  createMovementInBackend,
  createMoneyMovementInBackend,
  createPartyInBackend,
  createPartyLedgerEntryInBackend,
  createProductInBackend,
  createPurchaseInBackend,
  createReminderLogInBackend,
  createReminderTemplateInBackend,
  createReportInBackend,
  createRoleInBackend,
  createSaleInBackend,
  createSupplierInBackend,
  deleteCashBankAccountInBackend,
  deleteCreditEntryInBackend,
  deleteCustomerInBackend,
  deleteDocumentInBackend,
  deleteExpenseInBackend,
  deleteExpenseCategoryInBackend,
  deletePartyInBackend,
  deleteProductInBackend,
  deletePurchaseInBackend,
  deleteRoleInBackend,
  deleteGRNInBackend,
  deleteGDNInBackend,
  deleteWorkOrderInBackend,
  deleteInventoryCategoryInBackend,
  deleteMovementInBackend,
  deleteMoneyMovementInBackend,
  deleteReminderLogInBackend,
  deleteReminderTemplateInBackend,
  deleteReportInBackend,
  deleteSyncOperationInBackend,
  deleteSaleInBackend,
  deleteSupplierInBackend,
  inviteUserInBackend,
  patchBillingPlanInBackend,
  patchCashBankAccountInBackend,
  patchCustomerInBackend,
  patchCreditEntryInBackend,
  patchDocumentInBackend,
  patchExpenseInBackend,
  patchExpenseCategoryInBackend,
  patchInventoryCategoryInBackend,
  patchMoneyMovementInBackend,
  patchMovementInBackend,
  patchPartyInBackend,
  patchProductInBackend,
  patchPurchaseInBackend,
  patchReminderLogInBackend,
  patchReminderTemplateInBackend,
  patchReportInBackend,
  patchRoleInBackend,
  patchSaleInBackend,
  patchSettingsInBackend,
  patchSupplierInBackend,
  patchSyncOperationInBackend,
  patchUserRoleInBackend,
  closePeriodInBackend,
  type BackendBootstrap,
} from '@/lib/api';
import {
  emptySettings,
  planLimits,
  isPaidPlan,
  systemWorkspaceRoles,
  type AppLanguage,
  type AppSettings as DomainAppSettings,
  type Account,
  type AuditLog,
  type BillScan,
  type BillingRecord,
  type Business,
  type CashBankAccount,
  type CashBankAccountType,
  type Customer,
  type CreditLedgerEntry,
  type CustomerSegment,
  type DocumentAttachment,
  type Expense,
  type GeneratedReport,
  type InventoryMovement,
  type InventoryProduct,
  type InvoiceTemplate,
  type InvoiceNumberSeries,
  type PriceLevel,
  type ExchangeRate,
  type Address,
  type Currency,
  type JournalEntry,
  type JournalLine,
  type MoneyMovement,
  type MoneyMovementType,
  type MovementReason,
  type Party,
  type PartyLedgerDirection,
  type PartyLedgerEntry,
  type PartyLedgerType,
  type PartyType,
  type PaymentMethod,
  type FeatureFlag,
  type GRN,
  type GDN,
  type WorkOrder,
  type PermissionKey,
  type PlanType,
  type PlatformOrganization,
  type Purchase,
  type PurchaseLineItem,
  type PurchaseStatus,
  type ReminderLog,
  type ReminderTemplate,
  type ReportTemplate,
  type Sale,
  type SaleLineItem,
  type SaleStatus,
  type StockStatus,
  type SupportTicket,
  type Supplier,
  type SyncOperation,
  type TeamMember,
  type UserRole,
  type WorkspaceRole,
  type Employee,
  type SalaryStructure,
  type PayrollRun,
  type PayrollEntry,
  type PayrollStatus,
  type Loan,
  type LoanRepaymentSchedule,
  type FiscalPeriod,
  type Quote,
  type SalesOrderRecord,
  type DeliveryNote,
  type PurchaseOrderRecord,
  type PurchaseRequisitionRecord,
  type Branch,
  type Department,
  type CostCenterRecord,
  type PeriodStatus,
  type QuoteItem,
  type QuoteStatus,
  type SalesOrderStatus,
  type POStatus,
} from '@/lib/domain';
import { validateJournalEntry } from '@/lib/accountingValidation';
import { journalFromCreditExpense, journalFromFixedAsset, journalFromCreditNoteFull, journalFromDebitNoteFull, journalFromCapitalIntro, journalFromDrawings, journalFromInterestAccrual, journalFromGeneralAccrual, journalFromLoan, journalFromLoanRepayment, journalFromBadDebt } from '@/lib/accountingTransactions';
import { daysBetween } from '@/lib/utils';
import type { AppState } from '../index';
import type { ActivePage } from './uiSlice';
import { pagePermissionMap } from './uiSlice';

export interface NewSaleInput {
  customerId?: string;
  customerName: string;
  customerContact: string;
  date: string;
  payment: PaymentMethod;
  status: SaleStatus;
  invoiceType?: Sale['invoiceType'];
  buyerPan?: string;
  creditDueDate?: string;
  notes?: string;
  currency?: Currency;
  exchangeRate?: number;
  priceLevelId?: string;
  billingAddressId?: string;
  shippingAddressId?: string;
  items: Array<{
    productId: string;
    quantity: number;
    discount: number;
    tax: number;
  }>;
  quickSaleProductName?: string;
  quickSaleUnitPrice?: number;
}

export interface NewCustomerInput {
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  tags: string[];
}

export interface PartyInput {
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
}

export interface SupplierInput {
  name: string;
  phone: string;
  email: string;
  address: string;
  pan: string;
  contactPerson: string;
  payableBalance: number;
  notes: string;
}

export interface NewInventoryInput {
  name: string;
  sku: string;
  category: string;
  unit: string;
  stock: number;
  reorderLevel: number;
  price: number;
  costPrice: number;
  supplier: string;
  productImage?: string;
  maxStock?: number;
  generateBill?: boolean;
  billSupplier?: string;
}

export interface StockMovementInput {
  productId: string;
  delta: number;
  reason: MovementReason;
  note: string;
  supplier?: string;
  costPerUnit?: number;
}

export interface NewPurchaseInput {
  supplierId?: string;
  supplierName: string;
  billNo: string;
  date: string;
  dueDate: string;
  payment: PaymentMethod;
  status: PurchaseStatus;
  notes: string;
  items: Array<{
    productId: string;
    productName?: string;
    quantity: number;
    unitCost: number;
    discount: number;
    tax: number;
  }>;
}

export interface NewExpenseInput {
  category: string;
  vendor: string;
  amount: number;
  taxAmount: number;
  paymentAccountId: string;
  paymentMethod: PaymentMethod;
  date: string;
  recurring: boolean;
  note: string;
}

export interface CashBankAccountInput {
  name: string;
  type: CashBankAccountType;
  institution: string;
  accountNumber: string;
  openingBalance: number;
}

export interface MoneyMovementInput {
  accountId: string;
  type: MoneyMovementType;
  amount: number;
  date: string;
  partyId?: string;
  partyName?: string;
  referenceId?: string;
  note: string;
  /** For Transfer/contra entries: the destination/source account */
  toAccountId?: string;
  toAccountName?: string;
}

export interface DocumentInput {
  name: string;
  recordType: DocumentAttachment['recordType'];
  recordId: string;
  fileName: string;
  mimeType: string;
  size: number;
  dataUrl?: string;
}

export interface ReportInput {
  title: string;
  type: GeneratedReport['type'];
  template: ReportTemplate;
  range: string;
  scheduled?: boolean;
}

export interface RoleInput {
  name: string;
  description: string;
  permissions: PermissionKey[];
}

export type AppSettings = DomainAppSettings;

import { defaultExpenseCategories } from './uiSlice';

const defaultInventoryCategories = ['General', 'Dairy', 'Grocery', 'Beverage', 'Household'];

const seedAccounts = [
  { id: 'acct-cash', code: '1000', name: 'Cash', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-bank', code: '1010', name: 'Bank', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-ar', code: '1100', name: 'Accounts Receivable', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-inventory', code: '1200', name: 'Inventory', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-wip', code: '1300', name: 'Work in Progress', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-finished-goods', code: '1400', name: 'Finished Goods', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-fixed-assets', code: '1500', name: 'Fixed Assets', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-accum-depr', code: '1510', name: 'Accumulated Depreciation', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-ap', code: '2000', name: 'Accounts Payable', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-vat', code: '2100', name: 'VAT Payable', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-salary-payable', code: '2200', name: 'Salary Payable', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-grn-clearing', code: '2300', name: 'GRN Clearing / Accruals', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-capital', code: '3000', name: 'Capital', type: 'Equity' as const, system: true, active: true },
  { id: 'acct-sales', code: '4000', name: 'Sales Revenue', type: 'Income' as const, system: true, active: true },
  { id: 'acct-purchases', code: '5000', name: 'Purchases', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-cogs', code: '5010', name: 'Cost of Sales', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-expenses', code: '5100', name: 'Operating Expenses', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-inv-adjustment', code: '5200', name: 'Inventory Adjustments', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-damage-loss', code: '5210', name: 'Damage Loss', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-theft-loss', code: '5220', name: 'Theft Loss', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-salary-expense', code: '5300', name: 'Salary Expense', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-depreciation', code: '5400', name: 'Depreciation Expense', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-sales-return', code: '4500', name: 'Sales Returns', type: 'Income' as const, system: true, active: true },
  { id: 'acct-purchase-return', code: '5500', name: 'Purchase Returns', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-interest-payable', code: '2400', name: 'Interest Payable', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-drawings', code: '3100', name: 'Drawings', type: 'Equity' as const, system: true, active: true },
  { id: 'acct-interest-expense', code: '5410', name: 'Interest Expense', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-bad-debt', code: '5420', name: 'Bad Debt Expense', type: 'Expense' as const, system: true, active: true },
  { id: 'acct-ecl-provision', code: '1150', name: 'ECL Provision', type: 'Asset' as const, system: true, active: true },
  { id: 'acct-accrued-liability', code: '2500', name: 'Accrued Liabilities', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-loan-payable', code: '2600', name: 'Loan Payable', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-unearned-revenue', code: '2700', name: 'Unearned Revenue', type: 'Liability' as const, system: true, active: true },
  { id: 'acct-capital-intro', code: '3010', name: 'Capital Introduction', type: 'Equity' as const, system: true, active: true },
];

function inventoryCategoriesFrom(categories: string[], inventory: InventoryProduct[] = []) {
  const names = [...defaultInventoryCategories, ...categories, ...inventory.map((product) => product.category)]
    .map((name) => name.trim())
    .filter(Boolean);
  return Array.from(new Map(names.map((name) => [name.toLowerCase(), name])).values())
    .sort((a, b) => a.localeCompare(b));
}

function expenseCategoriesFrom(categories: string[], expenses: Expense[] = []) {
  const names = [...defaultExpenseCategories, ...categories, ...expenses.map((expense) => expense.category)]
    .map((name) => name.trim())
    .filter(Boolean);
  return Array.from(new Map(names.map((name) => [name.toLowerCase(), name])).values())
    .sort((a, b) => a.localeCompare(b));
}

export function getStockStatus(stock: number, reorderLevel: number): StockStatus {
  if (stock <= 0) return 'Out of Stock';
  if (stock <= reorderLevel) return 'Low Stock';
  return 'In Stock';
}

export function canUseProFeature(plan: PlanType): boolean {
  return isPaidPlan(plan);
}

export function permissionsForRole(roleDefinitions: WorkspaceRole[], roleName: UserRole): PermissionKey[] {
  const role = roleDefinitions.find((item) => item.name === roleName);
  return role?.permissions ?? [];
}

export function roleCan(roleDefinitions: WorkspaceRole[], roleName: UserRole, permission: PermissionKey): boolean {
  if (roleName === 'Owner') return true;
  return permissionsForRole(roleDefinitions, roleName).includes(permission);
}

function nowStamp() {
  return new Date().toLocaleString('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

function saleTotal(items: SaleLineItem[], status: SaleStatus) {
  if (status === 'Refunded') return 0;
  return items.reduce((sum, item) => {
    return sum + item.quantity * item.unitPrice - item.discount + item.tax;
  }, 0);
}

function addAudit(state: AppState, action: string, module: string, detail: string, meta?: { amount?: number; referenceNo?: string; entityType?: string; entityId?: string }): AuditLog[] {
  const { amount, referenceNo, entityType, entityId } = meta ?? {};
  return [
    {
      id: makeId('AUD'),
      user: state.currentUser.name,
      action,
      module,
      detail,
      createdAt: nowStamp(),
      amount,
      referenceNo,
      entityType,
      entityId,
    },
    ...state.auditLogs,
  ].slice(0, 100);
}

function segmentCustomer(totalSpent: number, orders: number, lastOrder: string): CustomerSegment {
  if (totalSpent >= 200000 || orders >= 6) return 'VIP';
  if (daysBetween(lastOrder, today()) > 21) return 'At-Risk';
  if (orders >= 3) return 'Regular';
  return 'Occasional';
}

function recalculateCustomers(customers: Customer[], sales: Sale[]): Customer[] {
  const completed = sales.filter((sale) => !sale.deletedAt && sale.status === 'Completed');

  return customers.map((customer) => {
    const customerSales = completed.filter((sale) => sale.customerId === customer.id);
    if (!customerSales.length) return customer;

    const totalSpent = customerSales.reduce((sum, sale) => sum + sale.amount, 0);
    const orders = customerSales.length;
    const lastOrder = customerSales
      .map((sale) => sale.date)
      .sort()
      .at(-1) ?? customer.lastOrder;

    return {
      ...customer,
      totalSpent,
      orders,
      lastOrder,
      segment: segmentCustomer(totalSpent, orders, lastOrder),
    };
  });
}

function creditBalanceFor(customerId: string, ledger: CreditLedgerEntry[]) {
  return ledger
    .filter((entry) => entry.customerId === customerId)
    .reduce((sum, entry) => {
      if (entry.type === 'Payment Received') return sum - entry.amount;
      return sum + entry.amount;
    }, 0);
}

function applyCreditBalances(customers: Customer[], ledger: CreditLedgerEntry[]): Customer[] {
  return customers.map((customer) => ({
    ...customer,
    balance: Math.max(0, creditBalanceFor(customer.id, ledger)),
  }));
}

function partyBalanceFor(partyId: string, ledger: PartyLedgerEntry[]) {
  return ledger
    .filter((entry) => entry.partyId === partyId)
    .reduce((sum, entry) => {
      const signed = entry.type === 'Payment Received' || entry.type === 'Payment Paid'
        ? -entry.amount
        : entry.amount;
      return sum + signed;
    }, 0);
}

function applyPartyBalances(parties: Party[], ledger: PartyLedgerEntry[]): Party[] {
  return parties.map((party) => ({
    ...party,
    balance: Math.max(0, party.openingBalance + partyBalanceFor(party.id, ledger)),
  }));
}

function applyCashBankBalance(accounts: CashBankAccount[], movement: MoneyMovement): CashBankAccount[] {
  return accounts.map((account) => {
    if (account.id !== movement.accountId) return account;
    const positive = movement.type === 'Receipt' || movement.type === 'Deposit';
    const negative = movement.type === 'Payment' || movement.type === 'Withdrawal';
    const delta = positive ? movement.amount : negative ? -movement.amount : 0;
    return { ...account, balance: Math.max(0, account.balance + delta), updatedAt: nowStamp() };
  });
}

function journalFromSale(sale: Sale): JournalEntry {
  const paid = sale.payment !== 'Credit';
  return {
    id: makeId('JRN'),
    date: sale.date,
    source: 'Sale',
    sourceId: sale.id,
    memo: `${sale.invoiceNo ?? sale.id} - ${sale.customer}`,
    locked: false,
    createdBy: sale.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: paid ? 'acct-cash' : 'acct-ar', accountName: paid ? 'Cash / Bank' : 'Accounts Receivable', debit: sale.amount, credit: 0 },
      { accountId: 'acct-sales', accountName: 'Sales Revenue', debit: 0, credit: Math.max(0, sale.amount - (sale.vatAmount ?? sale.taxTotal ?? 0)) },
      { accountId: 'acct-vat', accountName: 'VAT Payable', debit: 0, credit: sale.vatAmount ?? sale.taxTotal ?? 0 },
    ],
  };
}

function journalFromPurchase(purchase: Purchase): JournalEntry {
  return {
    id: makeId('JRN'),
    date: purchase.date,
    source: 'Purchase',
    sourceId: purchase.id,
    memo: `${purchase.billNo} - ${purchase.supplierName}`,
    locked: false,
    createdBy: purchase.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-inventory', accountName: 'Inventory', debit: Math.max(0, purchase.amount - purchase.taxTotal), credit: 0 },
      { accountId: 'acct-vat', accountName: 'VAT Input', debit: purchase.taxTotal, credit: 0 },
      { accountId: purchase.payment === 'Credit' ? 'acct-ap' : 'acct-cash', accountName: purchase.payment === 'Credit' ? 'Accounts Payable' : 'Cash / Bank', debit: 0, credit: purchase.amount },
    ],
  };
}

function journalFromSaleCOGS(sale: Sale): JournalEntry | null {
  const totalCOGS = sale.items.reduce((sum, item) => sum + item.quantity * (item.costPrice ?? 0), 0);
  if (totalCOGS <= 0) return null;
  return {
    id: makeId('JRN'),
    date: sale.date,
    source: 'Sale',
    sourceId: sale.id,
    memo: `COGS: ${sale.invoiceNo ?? sale.id} - ${sale.customer}`,
    locked: false,
    createdBy: sale.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-cogs', accountName: 'Cost of Sales', debit: totalCOGS, credit: 0 },
      { accountId: 'acct-inventory', accountName: 'Inventory', debit: 0, credit: totalCOGS },
    ],
  };
}

function journalFromMoneyMovement(movement: MoneyMovement): JournalEntry | null {
  const isCredit = movement.type === 'Payment' || movement.type === 'Withdrawal';
  const offsetName = movement.partyName || movement.note || movement.type;
  const source: JournalEntry['source'] = movement.type === 'Payment' || movement.type === 'Withdrawal' ? 'Payment' : 'Receipt';
  return {
    id: makeId('JRN'),
    date: movement.date,
    source,
    sourceId: movement.id,
    memo: `${movement.type}: ${movement.accountName} - ${offsetName}`,
    locked: false,
    createdBy: movement.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: movement.accountId, accountName: movement.accountName, debit: isCredit ? 0 : movement.amount, credit: isCredit ? movement.amount : 0 },
      { accountId: 'acct-expenses', accountName: 'Operating Expenses', debit: isCredit ? movement.amount : 0, credit: isCredit ? 0 : movement.amount },
    ],
  };
}

function journalFromContra(movement: MoneyMovement, fromAccount: CashBankAccount, toAccount: CashBankAccount): JournalEntry {
  return {
    id: makeId('JRN'),
    date: movement.date,
    source: 'Payment',
    sourceId: movement.id,
    memo: `Contra: ${fromAccount.name} → ${toAccount.name} — ${movement.amount}`,
    locked: false,
    createdBy: movement.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: toAccount.id, accountName: toAccount.name, debit: movement.amount, credit: 0 },
      { accountId: fromAccount.id, accountName: fromAccount.name, debit: 0, credit: movement.amount },
    ],
  };
}

function journalFromExpense(expense: Expense): JournalEntry {
  return {
    id: makeId('JRN'),
    date: expense.date,
    source: 'Expense',
    sourceId: expense.id,
    memo: `${expense.category} - ${expense.vendor || 'Expense'}`,
    locked: false,
    createdBy: expense.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-expenses', accountName: 'Operating Expenses', debit: Math.max(0, expense.amount - expense.taxAmount), credit: 0 },
      { accountId: 'acct-vat', accountName: 'VAT Input', debit: expense.taxAmount, credit: 0 },
      { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: expense.amount },
    ],
  };
}

function journalFromStockMovement(movement: InventoryMovement, product: InventoryProduct, user: string): JournalEntry | null {
  const value = Math.abs(movement.delta) * (movement.costPerUnit ?? product.costPrice ?? 0);
  if (value <= 0) return null;
  const isPositive = movement.delta > 0;
  let debitAcct: string, debitName: string, creditAcct: string, creditName: string;
  switch (movement.reason) {
    case 'Stock In':
    case 'Correction':
      if (isPositive) {
        debitAcct = 'acct-inventory'; debitName = 'Inventory';
        creditAcct = 'acct-inv-adjustment'; creditName = 'Inventory Adjustments';
      } else {
        debitAcct = 'acct-inv-adjustment'; debitName = 'Inventory Adjustments';
        creditAcct = 'acct-inventory'; creditName = 'Inventory';
      }
      break;
    case 'Damage':
      debitAcct = 'acct-damage-loss'; debitName = 'Damage Loss';
      creditAcct = 'acct-inventory'; creditName = 'Inventory';
      break;
    case 'Theft':
      debitAcct = 'acct-theft-loss'; debitName = 'Theft Loss';
      creditAcct = 'acct-inventory'; creditName = 'Inventory';
      break;
    case 'Return':
      debitAcct = 'acct-inventory'; debitName = 'Inventory';
      creditAcct = 'acct-cogs'; creditName = 'Cost of Sales';
      break;
    case 'Transfer':
      if (isPositive) {
        debitAcct = 'acct-inventory'; debitName = 'Inventory';
        creditAcct = 'acct-inv-adjustment'; creditName = 'Inventory Adjustments';
      } else {
        debitAcct = 'acct-inv-adjustment'; debitName = 'Inventory Adjustments';
        creditAcct = 'acct-inventory'; creditName = 'Inventory';
      }
      break;
    default:
      return null;
  }
  return {
    id: makeId('JRN'),
    date: movement.createdAt.slice(0, 10),
    source: 'Inventory',
    sourceId: movement.id,
    memo: `${movement.reason}: ${product.name} (${movement.delta > 0 ? '+' : ''}${movement.delta})`,
    locked: false,
    createdBy: user,
    createdAt: nowStamp(),
    lines: [
      { accountId: debitAcct, accountName: debitName, debit: value, credit: 0 },
      { accountId: creditAcct, accountName: creditName, debit: 0, credit: value },
    ],
  };
}

function journalFromGRN(grn: GRN, inventory: InventoryProduct[]): JournalEntry | null {
  const totalAccepted = grn.items.reduce((s, i) => s + i.acceptedQty, 0);
  if (totalAccepted <= 0) return null;
  const totalValue = grn.items.reduce((sum, item) => {
    const product = inventory.find((p) => p.id === item.itemId);
    return sum + item.acceptedQty * (item.costPrice ?? product?.costPrice ?? 100);
  }, 0);
  return {
    id: makeId('JRN'),
    date: grn.receivedDate,
    source: 'Inventory',
    sourceId: grn.id,
    memo: `GRN: ${grn.grnNo} - ${grn.supplierName}`,
    locked: false,
    createdBy: grn.receivedBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-inventory', accountName: 'Inventory', debit: totalValue, credit: 0 },
      { accountId: 'acct-grn-clearing', accountName: 'GRN Clearing', debit: 0, credit: totalValue },
    ],
  };
}

function journalFromGDN(gdn: GDN, inventory: InventoryProduct[]): JournalEntry | null {
  const totalQty = gdn.items.reduce((s, i) => s + i.quantity, 0);
  if (totalQty <= 0) return null;
  const totalValue = gdn.items.reduce((sum, item) => {
    const product = inventory.find((p) => p.id === item.itemId);
    return sum + item.quantity * (item.costPrice ?? product?.costPrice ?? 100);
  }, 0);
  return {
    id: makeId('JRN'),
    date: gdn.dispatchDate,
    source: 'Inventory',
    sourceId: gdn.id,
    memo: `GDN: ${gdn.gdnNo} - ${gdn.customerName}`,
    locked: false,
    createdBy: gdn.dispatchedBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-cogs', accountName: 'Cost of Sales', debit: totalValue, credit: 0 },
      { accountId: 'acct-inventory', accountName: 'Inventory', debit: 0, credit: totalValue },
    ],
  };
}

function journalFromWorkOrder(wo: WorkOrder, inventory: InventoryProduct[], createdBy: string): JournalEntry | null {
  if (wo.quantityProduced <= 0) return null;
  const product = inventory.find((p) => p.id === wo.productId);
  const costPerUnit = product?.costPrice ?? 200;
  const totalValue = wo.quantityProduced * costPerUnit;
  return {
    id: makeId('JRN'),
    date: wo.actualEnd || wo.scheduledEnd,
    source: 'Manufacturing',
    sourceId: wo.id,
    memo: `Work Order: ${wo.orderNo} - ${wo.productName}`,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-finished-goods', accountName: 'Finished Goods', debit: totalValue, credit: 0 },
      { accountId: 'acct-wip', accountName: 'Work in Progress', debit: 0, credit: totalValue },
    ],
  };
}

export function reverseJournalEntry(original: JournalEntry, reason: string): JournalEntry {
  return {
    id: makeId('JRN'),
    date: today(),
    source: original.source,
    sourceId: original.sourceId,
    memo: `REVERSAL: ${reason} — ${original.memo}`,
    locked: false,
    createdBy: original.createdBy,
    createdAt: nowStamp(),
    lines: original.lines.map((line) => ({
      accountId: line.accountId,
      accountName: line.accountName,
      debit: line.credit,
      credit: line.debit,
    })),
  };
}

function applyInventoryDelta(inventory: InventoryProduct[], productId: string, delta: number): InventoryProduct[] {
  return inventory.map((product) => {
    if (product.id !== productId) return product;
    const stock = Math.max(0, product.stock + delta);
    return {
      ...product,
      stock,
      status: getStockStatus(stock, product.reorderLevel),
    };
  });
}

function activeMonthSalesCount(sales: Sale[]) {
  const month = today().slice(0, 7);
  return sales.filter((sale) => !sale.deletedAt && sale.date.startsWith(month)).length;
}

export interface DataSlice {
  plan: PlanType;
  billingCycle: 'monthly' | 'annual';
  trialEndsAt: string;
  businesses: Business[];
  activeBusinessId: string;
  teamMembers: TeamMember[];
  roleDefinitions: WorkspaceRole[];
  sales: Sale[];
  parties: Party[];
  partyLedger: PartyLedgerEntry[];
  purchases: Purchase[];
  expenses: Expense[];
  expenseCategories: string[];
  cashBankAccounts: CashBankAccount[];
  moneyMovements: MoneyMovement[];
  journalEntries: JournalEntry[];
  accounts: Account[];
  invoiceTemplates: InvoiceTemplate[];
  invoiceNumberSeries: InvoiceNumberSeries[];
  priceLevels: PriceLevel[];
  exchangeRates: ExchangeRate[];
  documents: DocumentAttachment[];
  billScans: BillScan[];
  reminderTemplates: ReminderTemplate[];
  reminderLogs: ReminderLog[];
  syncOperations: SyncOperation[];
  customers: Customer[];
  suppliers: Supplier[];
  creditLedger: CreditLedgerEntry[];
  inventory: InventoryProduct[];
  inventoryCategories: string[];
  inventoryMovements: InventoryMovement[];
  grns: GRN[];
  gdns: GDN[];
  workOrders: WorkOrder[];
  reports: GeneratedReport[];
  auditLogs: AuditLog[];
  billingHistory: BillingRecord[];
  platformOrganizations: PlatformOrganization[];
  featureFlags: FeatureFlag[];
  supportTickets: SupportTicket[];
  settings: AppSettings;
  employees: Employee[];
  payrollRuns: PayrollRun[];
  salaryStructures: SalaryStructure[];
  loans: Loan[];
  loanSchedules: LoanRepaymentSchedule[];
  fiscalPeriods: FiscalPeriod[];
  quotes: Quote[];
  salesOrders: SalesOrderRecord[];
  deliveryNotes: DeliveryNote[];
  purchaseOrders: PurchaseOrderRecord[];
  purchaseRequisitions: PurchaseRequisitionRecord[];
  branches: Branch[];
  departments: Department[];
  costCenterRecords: CostCenterRecord[];
  hasPermission: (permission: PermissionKey) => boolean;
  canAccessPage: (page: ActivePage) => boolean;
  isFeatureEnabled: (flagId: string) => boolean;
  hydrateFromBackend: (payload: BackendBootstrap) => void;
  switchBusiness: (businessId: string) => void;
  addBusiness: (name: string, category: string, address: string) => boolean;
  addSale: (input: NewSaleInput) => boolean;
  updateSale: (saleId: string, patch: Partial<Sale>) => void;
  updateSaleStatus: (saleId: string, status: SaleStatus) => boolean;
  softDeleteSale: (saleId: string) => boolean;
  importSales: (sales: Sale[]) => void;
  addParty: (input: PartyInput) => boolean;
  updateParty: (partyId: string, patch: Partial<Party>) => void;
  deleteParty: (partyId: string) => boolean;
  recordPartyLedgerEntry: (partyId: string, type: PartyLedgerType, direction: PartyLedgerDirection, amount: number, note: string) => boolean;
  addPurchase: (input: NewPurchaseInput) => boolean;
  updatePurchase: (purchaseId: string, patch: Partial<Purchase>) => void;
  deletePurchase: (purchaseId: string) => boolean;
  recordSupplierPayment: (supplierId: string, amount: number, paymentMethod: PaymentMethod, note: string) => boolean;
  addExpense: (input: NewExpenseInput) => boolean;
  updateExpense: (expenseId: string, patch: Partial<Expense>) => void;
  deleteExpense: (expenseId: string) => boolean;
  addExpenseCategory: (name: string) => boolean;
  renameExpenseCategory: (oldName: string, newName: string) => boolean;
  deleteExpenseCategory: (name: string) => boolean;
  addCashBankAccount: (input: CashBankAccountInput) => boolean;
  updateCashBankAccount: (accountId: string, patch: Partial<CashBankAccount>) => void;
  deleteCashBankAccount: (accountId: string) => boolean;
  recordMoneyMovement: (input: MoneyMovementInput) => boolean;
  updateMoneyMovement: (movementId: string, patch: Partial<MoneyMovement>) => void;
  deleteMoneyMovement: (movementId: string) => boolean;
  addDocument: (input: DocumentInput) => boolean;
  updateDocument: (documentId: string, patch: Partial<DocumentAttachment>) => void;
  deleteDocument: (documentId: string) => boolean;
  createReminderTemplate: (template: Omit<ReminderTemplate, 'id'>) => boolean;
  updateReminderTemplate: (templateId: string, patch: Partial<ReminderTemplate>) => void;
  deleteReminderTemplate: (templateId: string) => boolean;
  sendReminder: (partyId: string, channel: ReminderLog['channel'], message: string, amount: number, dueDate: string) => boolean;
  updateReminderLog: (logId: string, patch: Partial<ReminderLog>) => void;
  deleteReminderLog: (logId: string) => boolean;
  queueSyncOperation: (operation: Omit<SyncOperation, 'id' | 'createdAt' | 'status'>) => void;
  updateSyncOperation: (operationId: string, patch: Partial<SyncOperation>) => void;
  deleteSyncOperation: (operationId: string) => boolean;
  addCustomer: (input: NewCustomerInput) => boolean;
  updateCustomer: (customerId: string, patch: Partial<Customer>) => void;
  deleteCustomer: (customerId: string) => boolean;
  addSupplier: (input: SupplierInput) => boolean;
  updateSupplier: (supplierId: string, patch: Partial<Supplier>) => void;
  deleteSupplier: (supplierId: string) => boolean;
  recordCreditPayment: (customerId: string, amount: number, paymentMethod: PaymentMethod, note: string) => boolean;
  updateCreditEntry: (entryId: string, patch: Partial<CreditLedgerEntry>) => void;
  deleteCreditEntry: (entryId: string) => boolean;
  addInventoryProduct: (input: NewInventoryInput) => boolean;
  updateInventoryProduct: (productId: string, patch: Partial<InventoryProduct>, generateBill?: boolean, billSupplier?: string) => void;
  deleteInventoryProduct: (productId: string) => boolean;
  addInventoryCategory: (name: string) => boolean;
  renameInventoryCategory: (oldName: string, newName: string) => boolean;
  deleteInventoryCategory: (name: string) => boolean;
  recordStockMovement: (input: StockMovementInput) => boolean;
  updateStockMovement: (movementId: string, patch: Partial<InventoryMovement>) => void;
  deleteStockMovement: (movementId: string) => boolean;
  addGRN: (input: GRN) => boolean;
  deleteGRN: (grnId: string) => boolean;
  addGDN: (input: GDN) => boolean;
  deleteGDN: (gdnId: string) => boolean;
  addWorkOrder: (input: WorkOrder) => boolean;
  updateWorkOrder: (woId: string, patch: Partial<WorkOrder>) => void;
  deleteWorkOrder: (woId: string) => boolean;
  generateReport: (input: ReportInput) => boolean;
  updateReport: (reportId: string, patch: Partial<GeneratedReport>) => void;
  deleteReport: (reportId: string) => boolean;
  upgradePlan: (gateway: BillingRecord['gateway'], cycle: 'monthly' | 'annual') => void;
  downgradePlan: () => void;
  inviteUser: (name: string, email: string, role: UserRole) => boolean;
  updateUserRole: (userId: string, role: UserRole) => void;
  removeUser: (userId: string) => void;
  createRole: (input: RoleInput) => boolean;
  updateRole: (roleId: string, patch: Partial<WorkspaceRole>) => void;
  deleteRole: (roleId: string) => boolean;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setLanguage: (language: AppLanguage) => void;
  addInvoiceTemplate: (template: Omit<InvoiceTemplate, 'id'>) => InvoiceTemplate;
  updateInvoiceTemplate: (templateId: string, patch: Partial<InvoiceTemplate>) => void;
  deleteInvoiceTemplate: (templateId: string) => void;
  addPriceLevel: (level: Omit<PriceLevel, 'id' | 'createdAt'>) => PriceLevel;
  updatePriceLevel: (levelId: string, patch: Partial<PriceLevel>) => void;
  deletePriceLevel: (levelId: string) => void;
  addExchangeRate: (rate: Omit<ExchangeRate, 'id'>) => ExchangeRate;
  updateExchangeRate: (rateId: string, patch: Partial<ExchangeRate>) => void;
  deleteExchangeRate: (rateId: string) => void;
  addCustomerAddress: (customerId: string, address: Omit<Address, 'id'>) => Address;
  updateCustomerAddress: (customerId: string, addressId: string, patch: Partial<Address>) => void;
  deleteCustomerAddress: (customerId: string, addressId: string) => void;
  addInvoiceNumberSeries: (series: Omit<InvoiceNumberSeries, 'id'>) => InvoiceNumberSeries;
  updateInvoiceNumberSeries: (seriesId: string, patch: Partial<InvoiceNumberSeries>) => void;
  deleteInvoiceNumberSeries: (seriesId: string) => void;
  convertCurrency: (amount: number, from: Currency, to: Currency, date?: string) => number;
  recordCreditNote: (saleId: string, amount: number, reason: string) => boolean;
  recordDebitNote: (purchaseId: string, amount: number, reason: string) => boolean;
  postDepreciation: (amount: number, date: string, note: string) => boolean;
  closePeriod: (periodEndDate: string) => Promise<boolean>;
  recordSalaryPayment: (employeeName: string, amount: number, date: string, note: string) => boolean;
  postManufacturingConsumption: (workOrderId: string, items: { productId: string; productName: string; quantity: number; costPrice: number }[], date: string) => boolean;
  postScrapEntry: (workOrderId: string, scrapAmount: number, date: string, note: string) => boolean;
  postByproductCredit: (workOrderId: string, byproductValue: number, date: string, note: string) => boolean;
  postFinishedGoods: (batchRecordId: string, productName: string, quantity: number, actualCost: number, standardCost: number, date: string, note: string) => boolean;
  generateSampleData: () => void;
  bulkDeleteSales: (saleIds: string[]) => boolean;
  bulkDeletePurchases: (purchaseIds: string[]) => boolean;
  recordCreditExpense: (expenseId: string) => boolean;
  recordFixedAssetPurchase: (assetName: string, amount: number, isCredit: boolean) => boolean;
  recordFullCreditNote: (saleId: string, amount: number, reason: string) => boolean;
  recordFullDebitNote: (purchaseId: string, amount: number, reason: string) => boolean;
  recordCapitalIntroduction: (amount: number, source: string) => boolean;
  recordOwnerDrawings: (amount: number, purpose: string) => boolean;
  postInterestAccrual: (amount: number, note: string) => boolean;
  postGeneralAccrual: (amount: number, expenseCategory: string, note: string) => boolean;
  recordLoanReceived: (lender: string, amount: number, date: string) => boolean;
  recordLoanPayment: (amount: number, principal: number, interest: number, date: string) => boolean;
  recordBadDebt: (amount: number, debtorName: string) => boolean;
  addLoan: (loan: Omit<Loan, 'id' | 'createdAt' | 'createdBy'>) => Loan;
  updateLoan: (loanId: string, patch: Partial<Loan>) => void;
  recordLoanPaymentSchedule: (loanId: string, installmentNo: number, amount: number, interest: number, principal: number) => boolean;
  addFiscalPeriod: (period: Omit<FiscalPeriod, 'id'>) => FiscalPeriod;
  closeFiscalPeriod: (periodId: string) => boolean;
  openFiscalPeriod: (periodId: string) => boolean;
  deleteFiscalPeriod: (periodId: string) => boolean;
  addQuote: (quote: Omit<Quote, 'id' | 'createdAt' | 'createdBy'>) => Quote;
  updateQuote: (quoteId: string, patch: Partial<Quote>) => void;
  deleteQuote: (quoteId: string) => boolean;
  convertQuoteToSO: (quoteId: string) => string | null;
  addSalesOrder: (so: Omit<SalesOrderRecord, 'id' | 'createdAt' | 'createdBy'>) => SalesOrderRecord;
  updateSalesOrder: (soId: string, patch: Partial<SalesOrderRecord>) => void;
  deleteSalesOrder: (soId: string) => boolean;
  convertSOToInvoice: (soId: string) => string | null;
  addDeliveryNote: (dn: Omit<DeliveryNote, 'id' | 'createdAt' | 'createdBy'>) => DeliveryNote;
  updateDeliveryNote: (dnId: string, patch: Partial<DeliveryNote>) => void;
  deleteDeliveryNote: (dnId: string) => boolean;
  addPurchaseOrder: (po: Omit<PurchaseOrderRecord, 'id' | 'createdAt' | 'createdBy'>) => PurchaseOrderRecord;
  updatePurchaseOrder: (poId: string, patch: Partial<PurchaseOrderRecord>) => void;
  deletePurchaseOrder: (poId: string) => boolean;
  receivePurchaseOrder: (poId: string, receivedItems: { productId: string; receivedQty: number }[]) => boolean;
  addPurchaseRequisition: (pr: Omit<PurchaseRequisitionRecord, 'id' | 'createdAt' | 'createdBy'>) => PurchaseRequisitionRecord;
  updatePurchaseRequisition: (prId: string, patch: Partial<PurchaseRequisitionRecord>) => void;
  deletePurchaseRequisition: (prId: string) => boolean;
  convertPRToPO: (prId: string) => string | null;
  addBranch: (branch: Omit<Branch, 'id' | 'createdAt'>) => Branch;
  updateBranch: (branchId: string, patch: Partial<Branch>) => void;
  deleteBranch: (branchId: string) => boolean;
  addDepartment: (dept: Omit<Department, 'id' | 'createdAt'>) => Department;
  updateDepartment: (deptId: string, patch: Partial<Department>) => void;
  deleteDepartment: (deptId: string) => boolean;
  addCostCenterRecord: (cc: Omit<CostCenterRecord, 'id' | 'createdAt'>) => CostCenterRecord;
  updateCostCenterRecord: (ccId: string, patch: Partial<CostCenterRecord>) => void;
  deleteCostCenterRecord: (ccId: string) => boolean;
  addEmployee: (emp: Omit<Employee, 'id' | 'createdAt' | 'createdBy'>) => Employee;
  updateEmployee: (employeeId: string, patch: Partial<Employee>) => void;
  deleteEmployee: (employeeId: string) => boolean;
  addSalaryStructure: (structure: Omit<SalaryStructure, 'id' | 'createdAt' | 'createdBy'>) => SalaryStructure;
  createPayrollRun: (periodStart: string, periodEnd: string, paymentDate: string) => PayrollRun;
  approvePayrollRun: (runId: string) => boolean;
  markPayrollPaid: (runId: string) => boolean;
  deletePayrollRun: (runId: string) => boolean;
}

export const createDataSlice: StateCreator<AppState, [], [], DataSlice> = (set, get) => ({
  plan: 'free',
  billingCycle: 'monthly',
  trialEndsAt: '',
  businesses: [],
  activeBusinessId: '',
  teamMembers: [],
  roleDefinitions: systemWorkspaceRoles,
  sales: [],
  parties: [],
  partyLedger: [],
  purchases: [],
  expenses: [],
  expenseCategories: defaultExpenseCategories,
  cashBankAccounts: [
    {
      id: 'cash-main',
      name: 'Shop cash',
      type: 'Cash',
      institution: '',
      accountNumber: '',
      openingBalance: 0,
      balance: 0,
      active: true,
      createdAt: nowStamp(),
    },
  ],
  moneyMovements: [],
  journalEntries: [],
  accounts: seedAccounts,
  invoiceTemplates: [
    {
      id: 'tpl-a4',
      name: 'Nepal A4 bill',
      format: 'A4',
      showLogo: true,
      showTaxBreakup: true,
      showDiscount: true,
      showQrCode: true,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: emptySettings.receiptFooter,
      terms: 'Goods once sold can be returned only with bill.',
      isDefault: true,
    },
    {
      id: 'tpl-thermal',
      name: 'Thermal receipt',
      format: 'Thermal',
      showLogo: false,
      showTaxBreakup: false,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Small',
      pageSize: 'Thermal',
      footer: emptySettings.receiptFooter,
      terms: '',
      isDefault: false,
    },
    {
      id: 'tpl-mini',
      name: 'Mini bill',
      format: 'Mini',
      showLogo: true,
      showTaxBreakup: false,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A5',
      footer: 'Thank you.',
      terms: '',
      isDefault: false,
    },
    {
      id: 'tpl-pos',
      name: 'POS receipt',
      format: 'POS',
      showLogo: false,
      showTaxBreakup: false,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Small',
      pageSize: 'Thermal',
      footer: 'Thank you for your visit.',
      terms: '',
      isDefault: false,
    },
    {
      id: 'tpl-proforma',
      name: 'Proforma invoice',
      format: 'Proforma',
      showLogo: true,
      showTaxBreakup: true,
      showDiscount: true,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: 'This is a proforma invoice â€” not a tax invoice.',
      terms: 'Valid for 15 days from date.',
      isDefault: false,
    },
    {
      id: 'tpl-quotation',
      name: 'Quotation',
      format: 'Quotation',
      showLogo: true,
      showTaxBreakup: false,
      showDiscount: false,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: 'This is a quotation â€” prices subject to change.',
      terms: 'Valid for 7 days from date.',
      isDefault: false,
    },
    {
      id: 'tpl-sales-order',
      name: 'Sales Order',
      format: 'Sales Order',
      showLogo: true,
      showTaxBreakup: false,
      showDiscount: false,
      showQrCode: false,
      colorTheme: '#0B7C66',
      fontSize: 'Medium',
      pageSize: 'A4',
      footer: 'This is a sales order â€” subject to final invoice.',
      terms: '',
      isDefault: false,
    },
  ],
  invoiceNumberSeries: [
    {
      id: 'series-default',
      name: 'Default Invoice Series',
      prefix: 'RP',
      suffix: '',
      nextNumber: 1,
      format: '{PREFIX}-{NUMBER}',
      resetFrequency: 'Yearly',
      active: true,
    },
    {
      id: 'series-proforma',
      name: 'Proforma Series',
      prefix: 'PF',
      suffix: '',
      nextNumber: 1,
      format: '{PREFIX}-{NUMBER}',
      resetFrequency: 'Yearly',
      active: true,
    },
    {
      id: 'series-quotation',
      name: 'Quotation Series',
      prefix: 'QT',
      suffix: '',
      nextNumber: 1,
      format: '{PREFIX}-{NUMBER}',
      resetFrequency: 'Yearly',
      active: true,
    },
  ],
  priceLevels: [
    { id: 'pl-retail', name: 'Retail', type: 'Retail', multiplier: 1, description: 'Standard retail price', isDefault: true, createdAt: nowStamp() },
    { id: 'pl-wholesale', name: 'Wholesale', type: 'Wholesale', multiplier: 0.85, description: '15% discount off retail', isDefault: false, createdAt: nowStamp() },
    { id: 'pl-dealer', name: 'Dealer', type: 'Dealer', multiplier: 0.78, description: '22% discount off retail', isDefault: false, createdAt: nowStamp() },
    { id: 'pl-distributor', name: 'Distributor', type: 'Distributor', multiplier: 0.72, description: '28% discount off retail', isDefault: false, createdAt: nowStamp() },
    { id: 'pl-special', name: 'Special discount', type: 'Special', multiplier: 0.9, description: '10% special discount', isDefault: false, createdAt: nowStamp() },
  ],
  exchangeRates: [
    { id: 'er-1', from: 'USD', to: 'NPR', rate: 133.50, date: today() },
    { id: 'er-2', from: 'EUR', to: 'NPR', rate: 145.20, date: today() },
    { id: 'er-3', from: 'GBP', to: 'NPR', rate: 169.80, date: today() },
    { id: 'er-4', from: 'INR', to: 'NPR', rate: 1.60, date: today() },
    { id: 'er-5', from: 'AED', to: 'NPR', rate: 36.35, date: today() },
    { id: 'er-6', from: 'USD', to: 'EUR', rate: 0.92, date: today() },
  ],
  documents: [],
  billScans: [],
  reminderTemplates: [],
  reminderLogs: [],
  syncOperations: [],
  customers: [],
  suppliers: [],
  creditLedger: [],
  inventory: [],
  inventoryCategories: defaultInventoryCategories,
  inventoryMovements: [],
  grns: [],
  gdns: [],
  workOrders: [],
  reports: [],
  auditLogs: [],
  billingHistory: [],
  platformOrganizations: [],
  featureFlags: [],
  supportTickets: [],
  settings: emptySettings,
  employees: [],
  payrollRuns: [],
  salaryStructures: [],
  loans: [],
  loanSchedules: [],
  fiscalPeriods: [],
  quotes: [],
  salesOrders: [],
  deliveryNotes: [],
  purchaseOrders: [],
  purchaseRequisitions: [],
  branches: [],
  departments: [],
  costCenterRecords: [],

  hasPermission: (permission) => {
    const state = get();
    return roleCan(state.roleDefinitions, state.currentUser.role, permission);
  },

  canAccessPage: (page) => {
    const state = get();
    return roleCan(state.roleDefinitions, state.currentUser.role, pagePermissionMap[page]);
  },

  isFeatureEnabled: (flagId) => {
    const state = get();
    const flag = state.featureFlags.find((f) => f.id === flagId);
    return flag ? flag.enabled : false;
  },

  hydrateFromBackend: (payload) => set((state) => {
    const syncedMember = payload.teamMembers.find((member) => member.email.toLowerCase() === state.currentUser.email.toLowerCase());
    return {
      plan: payload.plan ?? state.plan,
      billingCycle: payload.billingCycle ?? state.billingCycle,
      trialEndsAt: payload.trialEndsAt ?? state.trialEndsAt,
      businesses: payload.businesses.length ? payload.businesses : state.businesses,
      activeBusinessId: payload.activeBusinessId || payload.businesses[0]?.id || state.activeBusinessId,
      teamMembers: payload.teamMembers.length ? payload.teamMembers : state.teamMembers,
      roleDefinitions: payload.roleDefinitions?.length ? payload.roleDefinitions : state.roleDefinitions,
      currentUser: syncedMember
        ? {
            id: syncedMember.id,
            name: syncedMember.name,
            email: syncedMember.email,
            role: syncedMember.role,
          }
        : state.currentUser,
      sales: payload.sales,
      partyLedger: payload.partyLedger ?? state.partyLedger,
      purchases: payload.purchases ?? state.purchases,
      expenses: payload.expenses ?? state.expenses,
      expenseCategories: expenseCategoriesFrom([...(state.expenseCategories ?? []), ...(payload.expenseCategories ?? [])], payload.expenses ?? state.expenses),
      cashBankAccounts: payload.cashBankAccounts ?? state.cashBankAccounts,
      moneyMovements: payload.moneyMovements ?? state.moneyMovements,
      journalEntries: payload.journalEntries ?? state.journalEntries,
      documents: payload.documents ?? state.documents,
      billScans: payload.billScans ?? state.billScans,
      reminderTemplates: payload.reminderTemplates ?? state.reminderTemplates,
      reminderLogs: payload.reminderLogs ?? state.reminderLogs,
      syncOperations: payload.syncOperations ?? state.syncOperations,
      customers: applyCreditBalances(payload.customers, payload.creditLedger ?? state.creditLedger),
      parties: (() => {
        const base = applyPartyBalances(payload.parties ?? state.parties, payload.partyLedger ?? state.partyLedger);
        const existingPartyNames = new Set(base.map((p) => p.name.toLowerCase()));
        const customerParties = (payload.customers ?? state.customers).filter(
          (c) => !existingPartyNames.has(c.name.toLowerCase())
        );
        if (!customerParties.length) return base;
        return applyPartyBalances(
          [
            ...base,
            ...customerParties.map((c) => ({
              id: makeId('PTY'),
              name: c.name,
              type: 'Customer' as const,
              phone: c.phone,
              email: c.email,
              address: c.address,
              pan: '',
              openingBalance: 0,
              creditLimit: c.creditLimit ?? 0,
              dueDays: 0,
              notes: c.notes,
              balance: 0,
              createdAt: c.createdAt || nowStamp(),
            } satisfies Party)),
          ],
          payload.partyLedger ?? state.partyLedger
        );
      })(),
      suppliers: payload.suppliers
        ? (() => {
            const existingNames = new Set((payload.suppliers ?? state.suppliers).map((s) => s.name.toLowerCase()));
            const partySuppliers = (payload.parties ?? state.parties).filter(
              (p) => (p.type === 'Supplier' || p.type === 'Both') && !existingNames.has(p.name.toLowerCase())
            );
            return [
              ...(payload.suppliers ?? state.suppliers),
              ...partySuppliers.map((p) => ({
                id: makeId('SUP'),
                name: p.name,
                phone: p.phone,
                email: p.email,
                address: p.address,
                pan: p.pan,
                contactPerson: '',
                payableBalance: Math.max(0, p.openingBalance),
                notes: p.notes,
                createdAt: p.createdAt || nowStamp(),
              } satisfies Supplier)),
            ];
          })()
        : state.suppliers,
      creditLedger: payload.creditLedger ?? state.creditLedger,
      inventory: payload.inventory,
      inventoryCategories: inventoryCategoriesFrom([...(state.inventoryCategories ?? []), ...(payload.inventoryCategories ?? [])], payload.inventory),
      inventoryMovements: payload.inventoryMovements,
      grns: payload.grns ?? state.grns,
      gdns: payload.gdns ?? state.gdns,
      workOrders: payload.workOrders ?? state.workOrders,
      reports: payload.reports,
      auditLogs: payload.auditLogs,
      billingHistory: payload.billingHistory,
      platformOrganizations: payload.platformOrganizations,
      featureFlags: payload.featureFlags,
      supportTickets: payload.supportTickets,
      settings: payload.settings as unknown as AppSettings,
    };
  }),

  switchBusiness: (businessId) => set((state) => {
    const business = state.businesses.find((item) => item.id === businessId);
    return {
      activeBusinessId: businessId,
      settings: business ? { ...state.settings, businessName: business.name } : state.settings,
    };
  }),

  addBusiness: (name, category, address) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'You need Manage settings permission to add businesses.' });
      return false;
    }
    if (!isPaidPlan(state.plan)) {
      set({ lastNotice: 'Multi-business accounts are available on Pro.' });
      return false;
    }

    set((state) => ({
      businesses: [
        ...state.businesses,
        {
          id: makeId('BIZ'),
          name: name.trim(),
          category: category.trim() || 'Retail',
          address: address.trim() || 'Nepal',
        },
      ],
      auditLogs: addAudit(state, 'Added business', 'Settings', `${name} was added to the account.`),
      lastNotice: `${name} added.`,
    }));
    return true;
  },

  addSale: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create')) {
      set({ lastNotice: 'You need Create sales permission to record sales.' });
      return false;
    }
    if (!isPaidPlan(state.plan) && activeMonthSalesCount(state.sales) >= planLimits[state.plan].salesEntries) {
      set({ lastNotice: 'Free plan limit reached: 100 sales entries this month. Upgrade to Pro for unlimited sales.' });
      return false;
    }

    const priceLevel = input.priceLevelId
      ? state.priceLevels.find((p) => p.id === input.priceLevelId)
      : null;
    const priceMultiplier = priceLevel?.multiplier ?? 1;

    const lineItems = input.items
      .map((item) => {
        if (input.quickSaleProductName && !item.productId) {
          return {
            productId: '',
            productName: input.quickSaleProductName.trim(),
            quantity: Math.max(0.01, item.quantity),
            unitPrice: Math.max(0, input.quickSaleUnitPrice ?? 0),
            discount: Math.max(0, item.discount),
            tax: Math.max(0, item.tax),
            sku: '',
            unit: 'pcs' as const,
            costPrice: 0,
          } satisfies SaleLineItem;
        }
        const product = state.inventory.find((entry) => entry.id === item.productId);
        if (!product) return null;
        const basePrice = product.price * priceMultiplier;
        return {
          productId: product.id,
          productName: product.name,
          quantity: Math.max(0.01, item.quantity),
          unitPrice: Math.round(basePrice * 100) / 100,
          discount: Math.max(0, item.discount),
          tax: Math.max(0, item.tax),
          sku: product.sku,
          unit: product.unit ?? 'pcs',
          costPrice: product.costPrice,
        } satisfies SaleLineItem;
      })
      .filter(Boolean) as SaleLineItem[];

    if (!lineItems.length) {
      set({ lastNotice: 'Add at least one product before confirming the sale.' });
      return false;
    }

    const existingCustomer = input.customerId
      ? state.customers.find((customer) => customer.id === input.customerId)
      : state.customers.find((customer) => customer.name.toLowerCase() === input.customerName.trim().toLowerCase());

    if (!existingCustomer && !isPaidPlan(state.plan) && state.customers.length >= planLimits[state.plan].customerProfiles) {
      set({ lastNotice: 'Free plan limit reached: 50 customer profiles. Upgrade to Pro for unlimited CRM.' });
      return false;
    }

    const customer: Customer = existingCustomer ?? {
      id: makeId('CUST'),
      name: input.customerName.trim(),
      email: input.customerContact.includes('@') ? input.customerContact.trim() : '',
      phone: input.customerContact.includes('@') ? '' : input.customerContact.trim(),
      address: '',
      notes: 'Created from sale entry.',
      tags: ['new'],
      totalSpent: 0,
      orders: 0,
      lastOrder: input.date,
      segment: 'Occasional',
      birthday: '',
    };

    const sale: Sale = {
      id: makeId('ORD'),
      customerId: customer.id,
      customer: customer.name,
      products: lineItems.map((item) => `${item.productName} x ${item.quantity}${item.unit ? ` ${item.unit}` : ''}`).join(', '),
      items: lineItems,
      amount: saleTotal(lineItems, input.status),
      payment: input.payment,
      status: input.status,
      date: input.date,
      createdBy: state.currentUser.name,
      invoiceNo: `${state.settings.invoicePrefix || 'RP'}-${Date.now().toString().slice(-6)}`,
      invoiceType: input.invoiceType ?? 'Tax Invoice',
      buyerPan: input.buyerPan?.trim() ?? '',
      creditDueDate: input.payment === 'Credit' ? input.creditDueDate : undefined,
      notes: input.notes?.trim() ?? '',
      currency: input.currency,
      exchangeRate: input.exchangeRate,
      priceLevelId: input.priceLevelId,
      priceLevelName: priceLevel?.name,
      billingAddressId: input.billingAddressId,
      shippingAddressId: input.shippingAddressId,
      subtotal: lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
      discountTotal: lineItems.reduce((sum, item) => sum + item.discount, 0),
      taxTotal: lineItems.reduce((sum, item) => sum + item.tax, 0),
      taxableAmount: lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice - item.discount, 0),
      vatAmount: lineItems.reduce((sum, item) => sum + item.tax, 0),
      auditTrail: [`Created by ${state.currentUser.name} on ${nowStamp()}`],
    };

    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    if (input.status !== 'Refunded') {
      lineItems.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, -item.quantity);
        inventoryMovements = [
          {
            id: makeId('MOV'),
            productId: item.productId,
            productName: item.productName,
            delta: -item.quantity,
            reason: 'Sale',
            note: sale.id,
            user: state.currentUser.name,
            createdAt: nowStamp(),
          },
          ...inventoryMovements,
        ];
      });
    }

    const creditEntry: CreditLedgerEntry | null = input.payment === 'Credit' && sale.status !== 'Refunded'
      ? {
          id: makeId('CRD'),
          customerId: customer.id,
          customerName: customer.name,
          saleId: sale.id,
          invoiceNo: sale.invoiceNo,
          type: 'Credit Sale',
          amount: sale.amount,
          date: input.date,
          dueDate: input.creditDueDate,
          paymentMethod: 'Credit',
          note: sale.products,
          createdBy: state.currentUser.name,
          createdAt: nowStamp(),
        }
      : null;

    const sales = [sale, ...state.sales];
    const creditLedger = creditEntry ? [creditEntry, ...state.creditLedger] : state.creditLedger;
    const customers = applyCreditBalances(recalculateCustomers(
      existingCustomer ? state.customers : [customer, ...state.customers],
      sales
    ), creditLedger);

    set({
      sales,
      customers,
      creditLedger,
      inventory,
      inventoryMovements,
      journalEntries: (() => {
        const entries = [journalFromSale(sale)];
        const cogs = journalFromSaleCOGS(sale);
        if (cogs) entries.push(cogs);
        return [...entries, ...state.journalEntries];
      })(),
      auditLogs: addAudit(state, 'Created sale', 'Sales', `${sale.id} for ${customer.name}.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: sale.id }),
      lastNotice: `${sale.id} recorded successfully.`,
    });
    void createSaleInBackend(sale)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? get().creditLedger,
        journalEntries: response.bootstrap.journalEntries ?? get().journalEntries,
      }))
      .catch(() => undefined);
    return true;
  },

  updateSale: (saleId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.update')) {
      set({ lastNotice: 'You need Update sales permission to edit sales.' });
      return;
    }
    const sale = state.sales.find((entry) => entry.id === saleId);
    if (!sale) return;
    const nextPatch = {
      ...patch,
      auditTrail: [`Edited by ${state.currentUser.name} on ${nowStamp()}`, ...sale.auditTrail],
      updatedAt: nowStamp(),
    };
    const sales = state.sales.map((entry) => (
      entry.id === saleId ? { ...entry, ...nextPatch } : entry
    ));
    set({
      sales,
      customers: recalculateCustomers(state.customers, sales),
      auditLogs: addAudit(state, 'Updated sale', 'Sales', `${saleId} edited.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `${saleId} updated.`,
    });
    void patchSaleInBackend(saleId, nextPatch).catch(() => undefined);
  },

  updateSaleStatus: (saleId, status) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.update')) {
      set({ lastNotice: 'You need Update sales permission to change sale status.' });
      return false;
    }
    const sale = state.sales.find((entry) => entry.id === saleId);
    if (!sale) return false;

    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    let journalEntries = state.journalEntries;
    if (sale.status !== 'Refunded' && status === 'Refunded') {
      sale.items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, item.quantity);
        inventoryMovements = [
          {
            id: makeId('MOV'),
            productId: item.productId,
            productName: item.productName,
            delta: item.quantity,
            reason: 'Return',
            note: `${sale.id} refunded`,
            user: state.currentUser.name,
            createdAt: nowStamp(),
          },
          ...inventoryMovements,
        ];
      });
      const saleJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.includes(sale.customer));
      const cogsJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.startsWith('COGS'));
      if (saleJE) journalEntries = [reverseJournalEntry(saleJE, `Sale ${sale.invoiceNo ?? saleId} refunded`), ...journalEntries];
      if (cogsJE) journalEntries = [reverseJournalEntry(cogsJE, `COGS reversal for ${sale.invoiceNo ?? saleId}`), ...journalEntries];
    }
    if (sale.status === 'Refunded' && status !== 'Refunded') {
      sale.items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, -item.quantity);
      });
    }

    const sales = state.sales.map((entry) => {
      if (entry.id !== saleId) return entry;
      return {
        ...entry,
        status,
        amount: saleTotal(entry.items, status),
        auditTrail: [`Status changed to ${status} by ${state.currentUser.name} on ${nowStamp()}`, ...entry.auditTrail],
      };
    });

    set({
      sales,
      customers: recalculateCustomers(state.customers, sales),
      inventory,
      inventoryMovements,
      journalEntries,
      auditLogs: addAudit(state, 'Updated sale status', 'Sales', `${saleId} changed to ${status}.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `${saleId} updated.`,
    });
    void patchSaleInBackend(saleId, { status }).catch(() => undefined);
    return true;
  },

  softDeleteSale: (saleId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.delete')) {
      set({ lastNotice: 'You need Delete sales permission to remove sales.' });
      return false;
    }
    const sale = state.sales.find((entry) => entry.id === saleId);
    if (!sale || sale.deletedAt) return false;

    let inventory = state.inventory;
    let journalEntries = state.journalEntries;
    if (sale.status !== 'Refunded') {
      sale.items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, item.quantity);
      });
      const saleJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.includes(sale.customer));
      const cogsJE = state.journalEntries.find((je) => je.source === 'Sale' && je.sourceId === saleId && je.memo.startsWith('COGS'));
      if (saleJE) journalEntries = [reverseJournalEntry(saleJE, `Sale ${sale.invoiceNo ?? saleId} deleted`), ...journalEntries];
      if (cogsJE) journalEntries = [reverseJournalEntry(cogsJE, `COGS reversal for ${sale.invoiceNo ?? saleId}`), ...journalEntries];
    }

    const sales = state.sales.map((entry) => (
      entry.id === saleId
        ? {
            ...entry,
            deletedAt: nowStamp(),
            auditTrail: [`Soft-deleted by ${state.currentUser.name} on ${nowStamp()}`, ...entry.auditTrail],
          }
        : entry
    ));

    set({
      sales,
      customers: recalculateCustomers(state.customers, sales),
      inventory,
      journalEntries,
      auditLogs: addAudit(state, 'Soft-deleted sale', 'Sales', `${saleId} removed from active sales.`, { amount: sale.amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `${saleId} moved to audit trail.`,
    });
    void deleteSaleInBackend(saleId).catch(() => undefined);
    return true;
  },

  importSales: (sales) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create')) {
      set({ lastNotice: 'You need Create sales permission to import sales.' });
      return;
    }
    set((current) => ({
      sales: [...sales, ...current.sales],
      auditLogs: addAudit(current, 'Imported sales', 'Sales', `${sales.length} CSV rows imported.`),
      lastNotice: `${sales.length} sales imported.`,
    }));
  },

  addParty: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to add parties.' });
      return false;
    }
    const party: Party = {
      id: makeId('PTY'),
      name: input.name.trim() || 'Party',
      type: input.type,
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      openingBalance: Math.max(0, input.openingBalance),
      creditLimit: Math.max(0, input.creditLimit),
      dueDays: Math.max(0, input.dueDays),
      notes: input.notes.trim(),
      balance: Math.max(0, input.openingBalance),
      createdAt: nowStamp(),
    };
    // When party type is Supplier or Both, also create a Supplier record for inventory
    const isSupplier = input.type === 'Supplier' || input.type === 'Both';
    const supplier = isSupplier ? {
      id: makeId('SUP'),
      name: input.name.trim() || 'Party',
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      contactPerson: '',
      payableBalance: Math.max(0, input.openingBalance),
      notes: input.notes.trim(),
      createdAt: nowStamp(),
    } satisfies Supplier : null;
    set((current) => ({
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      suppliers: supplier ? [supplier, ...current.suppliers] : current.suppliers,
      auditLogs: addAudit(current, 'Created party', 'Parties', `${party.name} added as ${party.type}.`, { amount: party.openingBalance, entityType: 'Party', entityId: party.id }),
      lastNotice: `${party.name} added.`,
    }));
    void createPartyInBackend(party)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
    return true;
  },

  updateParty: (partyId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to edit parties.' });
      return;
    }
    const party = state.parties.find((p) => p.id === partyId);
    const matchingSupplier = party ? state.suppliers.find((s) => s.name.toLowerCase() === party.name.toLowerCase()) : undefined;
    const oldType = party?.type;
    const newType = patch.type ?? oldType;
    // When type changes to non-supplier, remove the matching supplier
    const shouldRemoveSupplier = matchingSupplier && oldType !== newType && newType !== 'Supplier' && newType !== 'Both';
    // When type changes to supplier, create a supplier record if none exists
    const shouldAddSupplier = !matchingSupplier && (newType === 'Supplier' || newType === 'Both');
    const newSupplier = shouldAddSupplier ? {
      id: makeId('SUP'),
      name: (patch.name ?? party?.name ?? '').trim(),
      phone: (patch.phone ?? party?.phone ?? '').trim(),
      email: (patch.email ?? party?.email ?? '').trim(),
      address: (patch.address ?? party?.address ?? '').trim(),
      pan: (patch.pan ?? party?.pan ?? '').trim(),
      contactPerson: '',
      payableBalance: 0,
      notes: (patch.notes ?? party?.notes ?? '').trim(),
      createdAt: nowStamp(),
    } satisfies Supplier : null;
    set((current) => ({
      parties: applyPartyBalances(
        current.parties.map((p) => p.id === partyId ? { ...p, ...patch, updatedAt: nowStamp() } : p),
        current.partyLedger
      ),
      suppliers: shouldRemoveSupplier
        ? current.suppliers.filter((s) => s.id !== matchingSupplier!.id)
        : newSupplier
          ? [newSupplier, ...current.suppliers]
          : (matchingSupplier && patch.name
            ? current.suppliers.map((s) => s.id === matchingSupplier.id ? { ...s, name: patch.name!.trim(), updatedAt: nowStamp() } : s)
            : current.suppliers),
      auditLogs: addAudit(current, 'Updated party', 'Parties', `${partyId} changed.`, { entityType: 'Party', entityId: partyId }),
      lastNotice: 'Party updated.',
    }));
    void patchPartyInBackend(partyId, patch)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
  },

  deleteParty: (partyId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to delete parties.' });
      return false;
    }
    const party = state.parties.find((p) => p.id === partyId);
    const matchingSupplier = party ? state.suppliers.find((s) => s.name.toLowerCase() === party.name.toLowerCase()) : undefined;
    set((current) => ({
      parties: current.parties.filter((p) => p.id !== partyId),
      partyLedger: current.partyLedger.filter((entry) => entry.partyId !== partyId),
      suppliers: matchingSupplier ? current.suppliers.filter((s) => s.id !== matchingSupplier.id) : current.suppliers,
      auditLogs: addAudit(current, 'Deleted party', 'Parties', partyId, { entityType: 'Party', entityId: partyId }),
      lastNotice: 'Party deleted.',
    }));
    void deletePartyInBackend(partyId)
      .then((response) => set({
        parties: response.bootstrap.parties ?? get().parties,
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
      }))
      .catch(() => undefined);
    return true;
  },

  recordPartyLedgerEntry: (partyId, type, direction, amount, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'parties.manage')) {
      set({ lastNotice: 'You need Manage parties permission to record ledger entries.' });
      return false;
    }
    const party = state.parties.find((item) => item.id === partyId);
    if (!party || amount <= 0) return false;
    const entry: PartyLedgerEntry = {
      id: makeId('PLG'),
      partyId,
      partyName: party.name,
      direction,
      type,
      amount,
      date: today(),
      note,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    set((current) => {
      const ledger = [entry, ...current.partyLedger];
      return {
        partyLedger: ledger,
        parties: applyPartyBalances(current.parties, ledger),
        auditLogs: addAudit(current, 'Recorded party ledger', 'Parties', `${party.name}: ${type} ${amount}.`, { amount, entityType: 'Party', entityId: partyId }),
        lastNotice: 'Party ledger updated.',
      };
    });
    void createPartyLedgerEntryInBackend(entry)
      .then((response) => set({
        parties: applyPartyBalances(response.bootstrap.parties ?? get().parties, response.bootstrap.partyLedger ?? get().partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? get().partyLedger,
      }))
      .catch(() => undefined);
    return true;
  },

  addPurchase: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to add purchases.' });
      return false;
    }
    const supplier = input.supplierId ? state.suppliers.find((item) => item.id === input.supplierId) : undefined;
    const items = input.items.map((item) => {
      const product = state.inventory.find((entry) => entry.id === item.productId);
      const quantity = Math.max(0.01, item.quantity);
      const unitCost = Math.max(0, item.unitCost);
      const discount = Math.max(0, item.discount);
      const tax = Math.max(0, item.tax);
      return {
        productId: product?.id ?? item.productId,
        productName: product?.name ?? item.productName ?? 'Purchase item',
        quantity,
        unit: product?.unit ?? 'pcs',
        unitCost,
        discount,
        tax,
        lineTotal: quantity * unitCost - discount + tax,
      };
    }) as PurchaseLineItem[];
    if (!items.length) {
      set({ lastNotice: 'Add at least one purchase item.' });
      return false;
    }
    const purchase: Purchase = {
      id: makeId('PUR'),
      supplierId: supplier?.id ?? input.supplierId ?? '',
      supplierName: (supplier?.name ?? input.supplierName.trim()) || 'Supplier',
      billNo: input.billNo.trim() || `PB-${Date.now().toString().slice(-6)}`,
      date: input.date,
      dueDate: input.dueDate,
      items,
      subtotal: items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0),
      discountTotal: items.reduce((sum, item) => sum + item.discount, 0),
      taxTotal: items.reduce((sum, item) => sum + item.tax, 0),
      amount: items.reduce((sum, item) => sum + item.lineTotal, 0),
      payment: input.payment,
      status: input.status,
      notes: input.notes.trim(),
      attachmentIds: [],
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    let inventory = state.inventory;
    let inventoryMovements = state.inventoryMovements;
    if (purchase.status === 'Received') {
      items.forEach((item) => {
        inventory = applyInventoryDelta(inventory, item.productId, item.quantity);
        inventoryMovements = [{
          id: makeId('MOV'),
          productId: item.productId,
          productName: item.productName,
          delta: item.quantity,
          reason: 'Purchase',
          note: purchase.billNo,
          user: state.currentUser.name,
          createdAt: nowStamp(),
          referenceId: purchase.id,
        }, ...inventoryMovements];
      });
    }
    const supplierPayable = purchase.payment === 'Credit' ? purchase.amount : 0;
    set((current) => ({
      purchases: [purchase, ...current.purchases],
      suppliers: supplierPayable && purchase.supplierId
        ? current.suppliers.map((item) => item.id === purchase.supplierId ? { ...item, payableBalance: item.payableBalance + supplierPayable } : item)
        : current.suppliers,
      inventory,
      inventoryMovements,
      journalEntries: [journalFromPurchase(purchase), ...current.journalEntries],
      auditLogs: addAudit(current, 'Created purchase', 'Purchases', `${purchase.billNo} for ${purchase.supplierName}.`, { amount: purchase.amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchase.id }),
      lastNotice: `${purchase.billNo} saved.`,
    }));
    void createPurchaseInBackend(purchase)
      .then((response) => set({
        purchases: response.bootstrap.purchases ?? get().purchases,
        suppliers: response.bootstrap.suppliers ?? get().suppliers,
        inventory: response.bootstrap.inventory,
        inventoryMovements: response.bootstrap.inventoryMovements,
        journalEntries: response.bootstrap.journalEntries ?? get().journalEntries,
      }))
      .catch(() => undefined);
    return true;
  },

  updatePurchase: (purchaseId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to edit purchases.' });
      return;
    }
    set((current) => ({
      purchases: current.purchases.map((purchase) => purchase.id === purchaseId ? { ...purchase, ...patch, updatedAt: nowStamp() } : purchase),
      auditLogs: addAudit(current, 'Updated purchase', 'Purchases', purchaseId, { entityType: 'Purchase', entityId: purchaseId }),
      lastNotice: 'Purchase updated.',
    }));
    void patchPurchaseInBackend(purchaseId, patch)
      .then((response) => set({
        purchases: response.bootstrap.purchases ?? get().purchases,
      }))
      .catch(() => undefined);
  },

  deletePurchase: (purchaseId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to delete purchases.' });
      return false;
    }
    const purchase = state.purchases.find((entry) => entry.id === purchaseId);
    const purchaseRef = purchase?.billNo ?? purchaseId;
    const purchaseJE = purchase ? state.journalEntries.find((je) => je.source === 'Purchase' && je.sourceId === purchaseId) : null;
    set((current) => ({
      purchases: current.purchases.filter((p) => p.id !== purchaseId),
      journalEntries: purchaseJE ? [reverseJournalEntry(purchaseJE, `Purchase ${purchaseRef} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted purchase', 'Purchases', purchaseId, { entityType: 'Purchase', entityId: purchaseId }),
      lastNotice: 'Purchase deleted.',
    }));
    void deletePurchaseInBackend(purchaseId).catch(() => undefined);
    return true;
  },

  recordSupplierPayment: (supplierId, amount, paymentMethod, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to pay suppliers.' });
      return false;
    }
    const supplier = state.suppliers.find((item) => item.id === supplierId);
    if (!supplier || amount <= 0) return false;
    const pmtJE: JournalEntry = {
      id: makeId('JRN'),
      date: today(),
      source: 'Payment',
      sourceId: supplierId,
      memo: `Supplier payment: ${supplier.name} — ${amount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-ap', accountName: 'Accounts Payable', debit: amount, credit: 0 },
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: amount },
      ],
    };
    set((current) => ({
      suppliers: current.suppliers.map((item) => item.id === supplierId ? { ...item, payableBalance: Math.max(0, item.payableBalance - amount) } : item),
      journalEntries: [pmtJE, ...current.journalEntries],
      auditLogs: addAudit(current, 'Paid supplier', 'Purchases', `${supplier.name}: ${amount} by ${paymentMethod}.`, { amount, entityType: 'Supplier', entityId: supplierId }),
      lastNotice: 'Supplier payment saved.',
    }));
    void patchSupplierInBackend(supplierId, { payableBalance: Math.max(0, supplier.payableBalance - amount), notes: note || supplier.notes }).catch(() => undefined);
    return true;
  },

  addExpense: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'You need Manage expenses permission to add expenses.' });
      return false;
    }
    const account = state.cashBankAccounts.find((item) => item.id === input.paymentAccountId) ?? state.cashBankAccounts[0];
    const expense: Expense = {
      id: makeId('EXP'),
      category: input.category.trim() || 'Miscellaneous',
      vendor: input.vendor.trim(),
      amount: Math.max(0, input.amount),
      taxAmount: Math.max(0, input.taxAmount),
      paymentAccountId: account?.id ?? '',
      paymentMethod: input.paymentMethod,
      date: input.date,
      recurring: input.recurring,
      note: input.note.trim(),
      attachmentIds: [],
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    const movement: MoneyMovement | null = account ? {
      id: makeId('MOVM'),
      accountId: account.id,
      accountName: account.name,
      type: 'Payment',
      amount: expense.amount,
      date: expense.date,
      referenceId: expense.id,
      note: `${expense.category} ${expense.vendor}`.trim(),
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    } : null;
    set((current) => ({
      expenses: [expense, ...current.expenses],
      moneyMovements: movement ? [movement, ...current.moneyMovements] : current.moneyMovements,
      cashBankAccounts: movement ? applyCashBankBalance(current.cashBankAccounts, movement) : current.cashBankAccounts,
      journalEntries: [journalFromExpense(expense), ...current.journalEntries],
      auditLogs: addAudit(current, 'Created expense', 'Expenses', `${expense.category}: ${expense.amount}.`, { amount: expense.amount, entityType: 'Expense', entityId: expense.id }),
      lastNotice: 'Expense saved.',
    }));
    void createExpenseInBackend(expense)
      .then((response) => set({
        expenses: response.bootstrap.expenses ?? get().expenses,
        moneyMovements: response.bootstrap.moneyMovements ?? get().moneyMovements,
        cashBankAccounts: response.bootstrap.cashBankAccounts ?? get().cashBankAccounts,
        journalEntries: response.bootstrap.journalEntries ?? get().journalEntries,
      }))
      .catch(() => undefined);
    return true;
  },

  updateExpense: (expenseId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'You need Manage expenses permission to edit expenses.' });
      return;
    }
    set((current) => ({
      expenses: current.expenses.map((expense) => expense.id === expenseId ? { ...expense, ...patch, updatedAt: nowStamp() } : expense),
      auditLogs: addAudit(current, 'Updated expense', 'Expenses', expenseId, { entityType: 'Expense', entityId: expenseId }),
      lastNotice: 'Expense updated.',
    }));
    void patchExpenseInBackend(expenseId, patch).catch(() => undefined);
  },

  deleteExpense: (expenseId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'You need Manage expenses permission to delete expenses.' });
      return false;
    }
    const expense = state.expenses.find((entry) => entry.id === expenseId);
    const expenseJE = expense ? state.journalEntries.find((je) => je.source === 'Expense' && je.sourceId === expenseId) : null;
    const assocMovement = expense ? state.moneyMovements.find((m) => m.referenceId === expenseId) : null;
    const reversalJE = expenseJE ? reverseJournalEntry(expenseJE, `Expense ${expenseId} deleted`) : null;
    set((current) => ({
      expenses: current.expenses.filter((e) => e.id !== expenseId),
      moneyMovements: assocMovement ? current.moneyMovements.filter((m) => m.id !== assocMovement.id) : current.moneyMovements,
      cashBankAccounts: assocMovement ? applyCashBankBalance(current.cashBankAccounts, { ...assocMovement, type: assocMovement.type === 'Payment' ? 'Receipt' as const : 'Deposit' as const }) : current.cashBankAccounts,
      journalEntries: reversalJE ? [reversalJE, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted expense', 'Expenses', expenseId, { entityType: 'Expense', entityId: expenseId }),
      lastNotice: 'Expense deleted.',
    }));
    void deleteExpenseInBackend(expenseId).catch(() => undefined);
    return true;
  },

  addExpenseCategory: (name) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'You need Manage expenses permission to edit categories.' });
      return false;
    }
    const cleanName = name.trim();
    if (!cleanName) {
      set({ lastNotice: 'Category name is required.' });
      return false;
    }
    if (state.expenseCategories.some((category) => category.toLowerCase() === cleanName.toLowerCase())) {
      set({ lastNotice: 'That expense category already exists.' });
      return false;
    }
    set((current) => ({
      expenseCategories: expenseCategoriesFrom([...current.expenseCategories, cleanName], current.expenses),
      auditLogs: addAudit(current, 'Created expense category', 'Expenses', cleanName),
      lastNotice: `${cleanName} category added.`,
    }));
    void createExpenseCategoryInBackend(cleanName)
      .then((response) => set((current) => ({
        expenseCategories: expenseCategoriesFrom([...current.expenseCategories, ...response.categories], current.expenses),
      })))
      .catch(() => undefined);
    return true;
  },

  renameExpenseCategory: (oldName, newName) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'You need Manage expenses permission to edit categories.' });
      return false;
    }
    const cleanOldName = oldName.trim();
    const cleanNewName = newName.trim();
    if (!cleanOldName || !cleanNewName) {
      set({ lastNotice: 'Category name is required.' });
      return false;
    }
    if (cleanOldName.toLowerCase() !== cleanNewName.toLowerCase() && state.expenseCategories.some((category) => category.toLowerCase() === cleanNewName.toLowerCase())) {
      set({ lastNotice: 'That expense category already exists.' });
      return false;
    }
    const updatedExpenses = state.expenses.map((expense) => (
      expense.category.toLowerCase() === cleanOldName.toLowerCase() ? { ...expense, category: cleanNewName, updatedAt: nowStamp() } : expense
    ));
    set((current) => ({
      expenses: updatedExpenses,
      expenseCategories: expenseCategoriesFrom(
        current.expenseCategories.map((category) => category.toLowerCase() === cleanOldName.toLowerCase() ? cleanNewName : category),
        updatedExpenses
      ),
      auditLogs: addAudit(current, 'Renamed expense category', 'Expenses', `${cleanOldName} changed to ${cleanNewName}.`),
      lastNotice: `${cleanOldName} changed to ${cleanNewName}.`,
    }));
    void patchExpenseCategoryInBackend(cleanOldName, cleanNewName)
      .then((response) => set((current) => ({
        expenses: response.bootstrap.expenses ?? current.expenses,
        expenseCategories: expenseCategoriesFrom([...current.expenseCategories, ...response.categories], response.bootstrap.expenses ?? current.expenses),
      })))
      .catch(() => undefined);
    return true;
  },

  deleteExpenseCategory: (name) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'You need Manage expenses permission to edit categories.' });
      return false;
    }
    const cleanName = name.trim();
    const usedCount = state.expenses.filter((expense) => expense.category.toLowerCase() === cleanName.toLowerCase()).length;
    if (usedCount) {
      set({ lastNotice: 'Move expenses to another category before deleting this category.' });
      return false;
    }
    set((current) => ({
      expenseCategories: expenseCategoriesFrom(current.expenseCategories.filter((category) => category.toLowerCase() !== cleanName.toLowerCase()), current.expenses),
      auditLogs: addAudit(current, 'Deleted expense category', 'Expenses', cleanName),
      lastNotice: `${cleanName} category deleted.`,
    }));
    void deleteExpenseCategoryInBackend(cleanName)
      .then((response) => set((current) => ({
        expenseCategories: expenseCategoriesFrom(response.categories, current.expenses),
      })))
      .catch(() => undefined);
    return true;
  },

  addCashBankAccount: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'cashbank.manage')) {
      set({ lastNotice: 'You need Manage cash and bank permission to add accounts.' });
      return false;
    }
    const account: CashBankAccount = {
      id: makeId('ACB'),
      name: input.name.trim() || `${input.type} account`,
      type: input.type,
      institution: input.institution.trim(),
      accountNumber: input.accountNumber.trim(),
      openingBalance: Math.max(0, input.openingBalance),
      balance: Math.max(0, input.openingBalance),
      active: true,
      createdAt: nowStamp(),
    };
    set((current) => ({
      cashBankAccounts: [account, ...current.cashBankAccounts],
      auditLogs: addAudit(current, 'Created cash/bank account', 'Cash & Bank', account.name, { amount: account.openingBalance, entityType: 'CashBankAccount', entityId: account.id }),
      lastNotice: `${account.name} added.`,
    }));
    void createCashBankAccountInBackend(account).catch(() => undefined);
    return true;
  },

  updateCashBankAccount: (accountId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'cashbank.manage')) {
      set({ lastNotice: 'You need Manage cash and bank permission to edit accounts.' });
      return;
    }
    set((current) => ({
      cashBankAccounts: current.cashBankAccounts.map((account) => account.id === accountId ? { ...account, ...patch, updatedAt: nowStamp() } : account),
      auditLogs: addAudit(current, 'Updated cash/bank account', 'Cash & Bank', accountId, { entityType: 'CashBankAccount', entityId: accountId }),
      lastNotice: 'Cash/bank account updated.',
    }));
    void patchCashBankAccountInBackend(accountId, patch)
      .then((response) => set({
        cashBankAccounts: response.bootstrap.cashBankAccounts ?? get().cashBankAccounts,
      }))
      .catch(() => undefined);
  },

  deleteCashBankAccount: (accountId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'cashbank.manage')) {
      set({ lastNotice: 'You need Manage cash and bank permission to delete accounts.' });
      return false;
    }
    if (state.moneyMovements.some((movement) => movement.accountId === accountId)) {
      set({ lastNotice: 'This account has ledger entries. Mark it inactive instead of deleting it.' });
      return false;
    }
    set((current) => ({
      cashBankAccounts: current.cashBankAccounts.filter((account) => account.id !== accountId),
      auditLogs: addAudit(current, 'Deleted cash/bank account', 'Cash & Bank', accountId, { entityType: 'CashBankAccount', entityId: accountId }),
      lastNotice: 'Cash/bank account deleted.',
    }));
    void deleteCashBankAccountInBackend(accountId)
      .then((response) => set({
        cashBankAccounts: response.bootstrap.cashBankAccounts ?? get().cashBankAccounts,
      }))
      .catch(() => undefined);
    return true;
  },

  recordMoneyMovement: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'cashbank.manage')) {
      set({ lastNotice: 'You need Manage cash and bank permission to record money movement.' });
      return false;
    }
    const account = state.cashBankAccounts.find((item) => item.id === input.accountId);
    if (!account || input.amount <= 0) return false;

    // Contra / Transfer between two cash/bank accounts
    if (input.type === 'Transfer' && input.toAccountId) {
      const toAccount = state.cashBankAccounts.find((item) => item.id === input.toAccountId);
      if (!toAccount) {
        set({ lastNotice: 'Destination account not found for transfer.' });
        return false;
      }
      const movement: MoneyMovement = {
        id: makeId('MOVM'),
        accountId: account.id,
        accountName: account.name,
        type: 'Transfer',
        amount: Math.max(0, input.amount),
        date: input.date,
        partyId: input.partyId,
        partyName: input.partyName,
        referenceId: input.referenceId,
        note: `→ ${toAccount.name}: ${input.note.trim()}`,
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
      };
      const journalEntry = journalFromContra(movement, account, toAccount);
      const outMovement: MoneyMovement = { ...movement, id: makeId('MOVM'), type: 'Payment', note: `Transfer from ${account.name}` };
      const inMovement: MoneyMovement = { ...movement, id: makeId('MOVM'), accountId: toAccount.id, accountName: toAccount.name, type: 'Receipt', note: `Transfer from ${account.name}` };
      set((current) => ({
        moneyMovements: [outMovement, inMovement, ...current.moneyMovements],
        cashBankAccounts: applyCashBankBalance(applyCashBankBalance(current.cashBankAccounts, outMovement), inMovement),
        journalEntries: [journalEntry, ...current.journalEntries],
        auditLogs: addAudit(current, 'Contra transfer', 'Cash & Bank', `${account.name} → ${toAccount.name}: ${movement.amount}.`, { amount: movement.amount, entityType: 'MoneyMovement', entityId: movement.id }),
        lastNotice: `Transfer saved: ${account.name} → ${toAccount.name}.`,
      }));
      void createMoneyMovementInBackend(movement).catch(() => undefined);
      return true;
    }

    const movement: MoneyMovement = {
      id: makeId('MOVM'),
      accountId: account.id,
      accountName: account.name,
      type: input.type,
      amount: Math.max(0, input.amount),
      date: input.date,
      partyId: input.partyId,
      partyName: input.partyName,
      referenceId: input.referenceId,
      note: input.note.trim(),
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    const journalEntry = journalFromMoneyMovement(movement);

    set((current) => ({
      moneyMovements: [movement, ...current.moneyMovements],
      cashBankAccounts: applyCashBankBalance(current.cashBankAccounts, movement),
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Recorded money movement', 'Cash & Bank', `${movement.type}: ${movement.amount}.`, { amount: movement.amount, referenceNo: movement.referenceId, entityType: 'MoneyMovement', entityId: movement.id }),
      lastNotice: 'Money movement saved.',
    }));
    void createMoneyMovementInBackend(movement)
      .then((response) => set((current) => ({
        journalEntries: response.bootstrap.journalEntries ?? current.journalEntries,
      })))
      .catch(() => undefined);
    return true;
  },

  updateMoneyMovement: (movementId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'cashbank.manage')) {
      set({ lastNotice: 'You need Manage cash & bank permission to edit money movements.' });
      return;
    }
    set((current) => ({
      moneyMovements: current.moneyMovements.map((movement) => (
        movement.id === movementId ? { ...movement, ...patch } : movement
      )),
      auditLogs: addAudit(current, 'Updated money movement', 'Cash & Bank', movementId, { entityType: 'MoneyMovement', entityId: movementId }),
      lastNotice: 'Money movement updated.',
    }));
    void patchMoneyMovementInBackend(movementId, patch).catch(() => undefined);
  },

  deleteMoneyMovement: (movementId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'cashbank.manage')) {
      set({ lastNotice: 'You need Manage cash & bank permission to delete money movements.' });
      return false;
    }
    const movement = state.moneyMovements.find((m) => m.id === movementId);
    const movJE = movement ? state.journalEntries.find((je) => (je.source === 'Receipt' || je.source === 'Payment') && je.sourceId === movementId) : null;
    const reversalJE = movJE ? reverseJournalEntry(movJE, `Money movement ${movementId} deleted`) : null;
    const balanceRestore = movement ? applyCashBankBalance(state.cashBankAccounts, {
      ...movement,
      type: (movement.type === 'Payment' || movement.type === 'Withdrawal' ? 'Receipt' : 'Payment') as MoneyMovement['type'],
    }) : state.cashBankAccounts;
    set((current) => ({
      moneyMovements: current.moneyMovements.filter((m) => m.id !== movementId),
      cashBankAccounts: balanceRestore,
      journalEntries: reversalJE ? [reversalJE, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted money movement', 'Cash & Bank', movementId, { entityType: 'MoneyMovement', entityId: movementId }),
      lastNotice: 'Money movement deleted.',
    }));
    void deleteMoneyMovementInBackend(movementId).catch(() => undefined);
    return true;
  },

  addDocument: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'documents.manage')) {
      set({ lastNotice: 'You need Manage documents permission to upload bills.' });
      return false;
    }
    const document: DocumentAttachment = {
      id: makeId('DOC'),
      name: input.name.trim() || input.fileName,
      recordType: input.recordType,
      recordId: input.recordId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      size: input.size,
      dataUrl: input.dataUrl,
      uploadedBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    set((current) => ({
      documents: [document, ...current.documents],
      auditLogs: addAudit(current, 'Uploaded document', 'Documents', document.name),
      lastNotice: 'Document saved.',
    }));
    void createDocumentInBackend(document).catch(() => undefined);
    return true;
  },

  updateDocument: (documentId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'documents.manage')) {
      set({ lastNotice: 'You need Manage documents permission to edit files.' });
      return;
    }
    set((current) => ({
      documents: current.documents.map((document) => (
        document.id === documentId ? { ...document, ...patch } : document
      )),
      auditLogs: addAudit(current, 'Updated document', 'Documents', documentId),
      lastNotice: 'Document updated.',
    }));
    void patchDocumentInBackend(documentId, patch).catch(() => undefined);
  },

  deleteDocument: (documentId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'documents.manage')) {
      set({ lastNotice: 'You need Manage documents permission to delete files.' });
      return false;
    }
    set((current) => ({
      documents: current.documents.filter((document) => document.id !== documentId),
      auditLogs: addAudit(current, 'Deleted document', 'Documents', documentId),
      lastNotice: 'Document deleted.',
    }));
    void deleteDocumentInBackend(documentId).catch(() => undefined);
    return true;
  },

  createReminderTemplate: (template) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to create templates.' });
      return false;
    }
    const record: ReminderTemplate = { ...template, id: makeId('RMT') };
    set((current) => ({
      reminderTemplates: [record, ...current.reminderTemplates],
      auditLogs: addAudit(current, 'Created reminder template', 'Reminders', record.name),
      lastNotice: 'Reminder template saved.',
    }));
    void createReminderTemplateInBackend(record).catch(() => undefined);
    return true;
  },

  updateReminderTemplate: (templateId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to edit templates.' });
      return;
    }
    set((current) => ({
      reminderTemplates: current.reminderTemplates.map((template) => (
        template.id === templateId ? { ...template, ...patch } : template
      )),
      auditLogs: addAudit(current, 'Updated reminder template', 'Reminders', templateId),
      lastNotice: 'Reminder template updated.',
    }));
    void patchReminderTemplateInBackend(templateId, patch).catch(() => undefined);
  },

  deleteReminderTemplate: (templateId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to delete templates.' });
      return false;
    }
    set((current) => ({
      reminderTemplates: current.reminderTemplates.filter((template) => template.id !== templateId),
      auditLogs: addAudit(current, 'Deleted reminder template', 'Reminders', templateId),
      lastNotice: 'Reminder template deleted.',
    }));
    void deleteReminderTemplateInBackend(templateId).catch(() => undefined);
    return true;
  },

  sendReminder: (partyId, channel, message, amount, dueDate) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to send reminders.' });
      return false;
    }
    const party = state.parties.find((item) => item.id === partyId);
    if (!party) return false;
    const log: ReminderLog = {
      id: makeId('RML'),
      partyId,
      partyName: party.name,
      channel,
      message,
      amount,
      dueDate,
      status: channel === 'Manual' ? 'Draft' : 'Sent',
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    set((current) => ({
      reminderLogs: [log, ...current.reminderLogs],
      auditLogs: addAudit(current, 'Created reminder', 'Reminders', `${party.name}: ${channel}.`),
      lastNotice: channel === 'WhatsApp' ? 'Reminder saved. Open WhatsApp link from the reminder list.' : 'Reminder saved.',
    }));
    void createReminderLogInBackend(log).catch(() => undefined);
    return true;
  },

  updateReminderLog: (logId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to edit reminders.' });
      return;
    }
    set((current) => ({
      reminderLogs: current.reminderLogs.map((log) => (
        log.id === logId ? { ...log, ...patch } : log
      )),
      auditLogs: addAudit(current, 'Updated reminder', 'Reminders', logId),
      lastNotice: 'Reminder updated.',
    }));
    void patchReminderLogInBackend(logId, patch).catch(() => undefined);
  },

  deleteReminderLog: (logId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reminders.manage')) {
      set({ lastNotice: 'You need Manage reminders permission to delete reminders.' });
      return false;
    }
    set((current) => ({
      reminderLogs: current.reminderLogs.filter((log) => log.id !== logId),
      auditLogs: addAudit(current, 'Deleted reminder', 'Reminders', logId),
      lastNotice: 'Reminder deleted.',
    }));
    void deleteReminderLogInBackend(logId).catch(() => undefined);
    return true;
  },

  queueSyncOperation: (operation) => set((state) => ({
    syncOperations: [{
      ...operation,
      id: makeId('SYN'),
      status: 'Pending',
      createdAt: nowStamp(),
    }, ...state.syncOperations],
  })),

  updateSyncOperation: (operationId, patch) => {
    set((current) => ({
      syncOperations: current.syncOperations.map((operation) => (
        operation.id === operationId ? { ...operation, ...patch } : operation
      )),
      auditLogs: addAudit(current, 'Updated sync operation', 'Sync', operationId),
      lastNotice: 'Sync operation updated.',
    }));
    void patchSyncOperationInBackend(operationId, patch).catch(() => undefined);
  },

  deleteSyncOperation: (operationId) => {
    set((current) => ({
      syncOperations: current.syncOperations.filter((operation) => operation.id !== operationId),
      auditLogs: addAudit(current, 'Deleted sync operation', 'Sync', operationId),
      lastNotice: 'Sync operation deleted.',
    }));
    void deleteSyncOperationInBackend(operationId).catch(() => undefined);
    return true;
  },

  addCustomer: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to add customers.' });
      return false;
    }
    if (!isPaidPlan(state.plan) && state.customers.length >= planLimits[state.plan].customerProfiles) {
      set({ lastNotice: 'Free plan limit reached: 50 customer profiles. Upgrade to Pro for unlimited CRM.' });
      return false;
    }

    const customer: Customer = {
      id: makeId('CUST'),
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      notes: input.notes.trim(),
      tags: input.tags,
      totalSpent: 0,
      orders: 0,
      lastOrder: today(),
      segment: 'Occasional',
      birthday: '',
    };
    const party: Party = {
      id: makeId('PTY'),
      name: customer.name,
      type: 'Customer',
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      pan: '',
      openingBalance: 0,
      creditLimit: 0,
      dueDays: 0,
      notes: customer.notes,
      balance: 0,
      createdAt: nowStamp(),
    };

    set((current) => ({
      customers: [customer, ...current.customers],
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      auditLogs: addAudit(current, 'Created customer', 'Customers', `${customer.name} profile added.`, { entityType: 'Customer', entityId: customer.id }),
      lastNotice: `${customer.name} added to CRM.`,
    }));
    void createCustomerInBackend(customer).catch(() => undefined);
    return true;
  },

  updateCustomer: (customerId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to edit customers.' });
      return;
    }
    const customer = state.customers.find((c) => c.id === customerId);
    const matchingParty = customer ? state.parties.find((p) => p.name.toLowerCase() === customer.name.toLowerCase() && p.type === 'Customer') : undefined;
    set((state) => ({
      customers: state.customers.map((customer) => (
        customer.id === customerId ? { ...customer, ...patch } : customer
      )),
      parties: matchingParty && patch.name
        ? state.parties.map((p) => p.id === matchingParty.id ? { ...p, name: patch.name!.trim(), updatedAt: nowStamp() } : p)
        : state.parties,
      auditLogs: addAudit(state, 'Updated customer', 'Customers', `${customerId} profile edited.`, { entityType: 'Customer', entityId: customerId }),
      lastNotice: 'Customer updated.',
    }));
    void patchCustomerInBackend(customerId, patch).catch(() => undefined);
    if (matchingParty && patch.name) void patchPartyInBackend(matchingParty.id, { name: patch.name.trim() }).catch(() => undefined);
  },

  deleteCustomer: (customerId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to delete customers.' });
      return false;
    }
    const customer = state.customers.find((item) => item.id === customerId);
    if (!customer) return false;
    const matchingParty = state.parties.find((p) => p.name.toLowerCase() === customer.name.toLowerCase() && p.type === 'Customer');
    set((current) => ({
      customers: current.customers.filter((item) => item.id !== customerId),
      creditLedger: current.creditLedger.filter((entry) => entry.customerId !== customerId),
      parties: matchingParty ? current.parties.filter((p) => p.id !== matchingParty.id) : current.parties,
      partyLedger: matchingParty ? current.partyLedger.filter((entry) => entry.partyId !== matchingParty.id) : current.partyLedger,
      auditLogs: addAudit(current, 'Deleted customer', 'Customers', `${customer.name} profile deleted.`, { entityType: 'Customer', entityId: customerId }),
      lastNotice: `${customer.name} deleted from CRM.`,
    }));
    void deleteCustomerInBackend(customerId)
      .then((response) => set({
        customers: response.bootstrap.customers,
      }))
      .catch(() => undefined);
    return true;
  },

  addSupplier: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to add suppliers.' });
      return false;
    }
    const name = input.name.trim();
    if (!name) {
      set({ lastNotice: 'Supplier name is required.' });
      return false;
    }
    const supplier: Supplier = {
      id: makeId('SUP'),
      name,
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      contactPerson: input.contactPerson.trim(),
      payableBalance: Math.max(0, input.payableBalance),
      notes: input.notes.trim(),
      createdAt: nowStamp(),
    };
    const party: Party = {
      id: makeId('PTY'),
      name,
      type: 'Supplier',
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
      pan: input.pan.trim(),
      openingBalance: Math.max(0, input.payableBalance),
      creditLimit: 0,
      dueDays: 0,
      notes: input.notes.trim(),
      balance: Math.max(0, input.payableBalance),
      createdAt: nowStamp(),
    };
    set((current) => ({
      suppliers: [supplier, ...current.suppliers],
      parties: applyPartyBalances([party, ...current.parties], current.partyLedger),
      auditLogs: addAudit(current, 'Created supplier', 'Inventory', `${supplier.name} supplier added.`, { amount: supplier.payableBalance, entityType: 'Supplier', entityId: supplier.id }),
      lastNotice: `${supplier.name} supplier added.`,
    }));
    void createSupplierInBackend(supplier)
      .then((response) => set((current) => ({
        suppliers: response.bootstrap.suppliers ?? current.suppliers,
        parties: applyPartyBalances(response.bootstrap.parties ?? current.parties, response.bootstrap.partyLedger ?? current.partyLedger),
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;
  },

  updateSupplier: (supplierId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit suppliers.' });
      return;
    }
    const supplier = state.suppliers.find((s) => s.id === supplierId);
    const matchingParty = supplier ? state.parties.find((p) => p.name.toLowerCase() === supplier.name.toLowerCase() && (p.type === 'Supplier' || p.type === 'Both')) : undefined;
    set((current) => ({
      suppliers: current.suppliers.map((s) => (
        s.id === supplierId
          ? { ...s, ...patch, payableBalance: Math.max(0, patch.payableBalance ?? s.payableBalance), updatedAt: nowStamp() }
          : s
      )),
      parties: matchingParty && patch.name
        ? current.parties.map((p) => p.id === matchingParty.id ? { ...p, name: patch.name!.trim(), updatedAt: nowStamp() } : p)
        : current.parties,
      auditLogs: addAudit(current, 'Updated supplier', 'Inventory', `${supplierId} supplier edited.`, { entityType: 'Supplier', entityId: supplierId }),
      lastNotice: 'Supplier updated.',
    }));
    void patchSupplierInBackend(supplierId, patch).catch(() => undefined);
    if (matchingParty && patch.name) void patchPartyInBackend(matchingParty.id, { name: patch.name.trim() }).catch(() => undefined);
  },

  deleteSupplier: (supplierId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to delete suppliers.' });
      return false;
    }
    const supplier = state.suppliers.find((item) => item.id === supplierId);
    if (!supplier) return false;
    // Also remove matching Party record
    const matchingParty = state.parties.find((p) => p.name.toLowerCase() === supplier.name.toLowerCase() && (p.type === 'Supplier' || p.type === 'Both'));
    set((current) => ({
      suppliers: current.suppliers.filter((item) => item.id !== supplierId),
      parties: matchingParty ? current.parties.filter((p) => p.id !== matchingParty.id) : current.parties,
      partyLedger: matchingParty ? current.partyLedger.filter((entry) => entry.partyId !== matchingParty.id) : current.partyLedger,
      auditLogs: addAudit(current, 'Deleted supplier', 'Inventory', `${supplier.name} supplier deleted.`, { entityType: 'Supplier', entityId: supplierId }),
      lastNotice: `${supplier.name} supplier deleted.`,
    }));
    void deleteSupplierInBackend(supplierId)
      .then((response) => set((current) => ({
        parties: response.bootstrap.parties ?? current.parties,
        partyLedger: response.bootstrap.partyLedger ?? current.partyLedger,
      })))
      .catch(() => undefined);
    return true;
  },

  recordCreditPayment: (customerId, amount, paymentMethod, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to clear credit.' });
      return false;
    }
    const customer = state.customers.find((item) => item.id === customerId);
    if (!customer) return false;
    const currentBalance = creditBalanceFor(customerId, state.creditLedger);
    const paidAmount = Math.min(Math.max(0, amount), currentBalance);
    if (!paidAmount) {
      set({ lastNotice: 'Enter a payment amount greater than zero.' });
      return false;
    }
    const entry: CreditLedgerEntry = {
      id: makeId('CRD'),
      customerId,
      customerName: customer.name,
      type: 'Payment Received',
      amount: paidAmount,
      date: today(),
      paymentMethod,
      note: note.trim() || 'Credit payment received.',
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
    };
    const creditLedger = [entry, ...state.creditLedger];
    const customers = applyCreditBalances(state.customers, creditLedger);
    const cleared = creditBalanceFor(customerId, creditLedger) <= 0;
    const sales = cleared
      ? state.sales.map((sale) => (
        sale.customerId === customerId && sale.payment === 'Credit' && !sale.creditClearedAt
          ? { ...sale, creditClearedAt: nowStamp(), auditTrail: [`Credit cleared by ${state.currentUser.name} on ${nowStamp()}`, ...sale.auditTrail] }
          : sale
      ))
      : state.sales;
    const pmtJE: JournalEntry = {
      id: makeId('JRN'),
      date: today(),
      source: 'Receipt',
      sourceId: entry.id,
      memo: `Credit payment: ${customer.name} — ${paidAmount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: paidAmount, credit: 0 },
        { accountId: 'acct-ar', accountName: 'Accounts Receivable', debit: 0, credit: paidAmount },
      ],
    };
    set({
      creditLedger,
      customers,
      sales,
      journalEntries: [pmtJE, ...state.journalEntries],
      auditLogs: addAudit(state, 'Cleared credit', 'Customers', `${customer.name} paid ${paidAmount}.`, { amount: paidAmount, entityType: 'CreditLedgerEntry', entityId: entry.id }),
      lastNotice: cleared ? `${customer.name} credit cleared.` : `${customer.name} credit payment saved.`,
    });
    void createCreditEntryInBackend(entry)
      .then((response) => set({
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? creditLedger,
        sales: response.bootstrap.sales,
      }))
      .catch(() => undefined);
    return true;
  },

  updateCreditEntry: (entryId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to edit credit entries.' });
      return;
    }
    const creditLedger = state.creditLedger.map((entry) => (
      entry.id === entryId ? { ...entry, ...patch } : entry
    ));
    set({
      creditLedger,
      customers: applyCreditBalances(state.customers, creditLedger),
      auditLogs: addAudit(state, 'Updated credit entry', 'Customers', entryId, { entityType: 'CreditLedgerEntry', entityId: entryId }),
      lastNotice: 'Credit entry updated.',
    });
    void patchCreditEntryInBackend(entryId, patch)
      .then((response) => set({
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? creditLedger,
      }))
      .catch(() => undefined);
  },

  deleteCreditEntry: (entryId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'customers.manage')) {
      set({ lastNotice: 'You need Manage customers permission to delete credit entries.' });
      return false;
    }
    const creditLedger = state.creditLedger.filter((entry) => entry.id !== entryId);
    set({
      creditLedger,
      customers: applyCreditBalances(state.customers, creditLedger),
      auditLogs: addAudit(state, 'Deleted credit entry', 'Customers', entryId, { entityType: 'CreditLedgerEntry', entityId: entryId }),
      lastNotice: 'Credit entry deleted.',
    });
    void deleteCreditEntryInBackend(entryId)
      .then((response) => set({
        customers: response.bootstrap.customers,
        creditLedger: response.bootstrap.creditLedger ?? creditLedger,
      }))
      .catch(() => undefined);
    return true;
  },

  addInventoryProduct: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to add products.' });
      return false;
    }
    if (!isPaidPlan(state.plan) && state.inventory.length >= planLimits[state.plan].products) {
      set({ lastNotice: 'Free plan limit reached: 20 inventory products. Upgrade to Pro for unlimited products.' });
      return false;
    }

    const product: InventoryProduct = {
      id: makeId('PRD'),
      ...input,
      status: getStockStatus(input.stock, input.reorderLevel),
      productImage: input.productImage ?? '',
      maxStock: input.maxStock ?? 100,
    };

    set((current) => ({
      inventory: [product, ...current.inventory],
      auditLogs: addAudit(current, 'Created product', 'Inventory', `${product.name} added to catalog.`, { entityType: 'InventoryProduct', entityId: product.id }),
      lastNotice: `${product.name} added to inventory.`,
    }));
    void createProductInBackend(product).catch(() => undefined);

    // Auto-generate supplier bill when stock > 0, supplier is specified, and generateBill is not false
    const billSupplierName = (input.billSupplier || input.supplier).trim();
    if (input.stock > 0 && billSupplierName && input.generateBill !== false) {
      const purchaseId = makeId('PUR');
      const billNo = `PB-${Date.now().toString().slice(-6)}`;
      const todayStr = today();
      const lineTotal = input.stock * input.costPrice;
      const foundSupplier = state.suppliers.find((s) => s.name.toLowerCase() === billSupplierName.toLowerCase());

      const items: PurchaseLineItem[] = [{
        productId: product.id,
        productName: product.name,
        quantity: input.stock,
        unit: input.unit || 'pcs',
        unitCost: input.costPrice,
        discount: 0,
        tax: 0,
        lineTotal,
      }];

      const purchase: Purchase = {
        id: purchaseId,
        supplierId: foundSupplier?.id ?? '',
        supplierName: billSupplierName,
        billNo,
        date: todayStr,
        dueDate: todayStr,
        items,
        subtotal: lineTotal,
        discountTotal: 0,
        taxTotal: 0,
        amount: lineTotal,
        payment: 'Credit',
        status: 'Received',
        notes: `Auto-generated bill for initial stock of ${product.name}`,
        attachmentIds: [],
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
      };

      const movement: InventoryMovement = {
        id: makeId('MOV'),
        productId: product.id,
        productName: product.name,
        delta: input.stock,
        reason: 'Purchase',
        note: purchase.billNo,
        user: state.currentUser.name,
        createdAt: nowStamp(),
        referenceId: purchase.id,
      };

      set((current) => ({
        purchases: [purchase, ...current.purchases],
        inventoryMovements: [movement, ...current.inventoryMovements],
        journalEntries: [journalFromPurchase(purchase), ...current.journalEntries],
        suppliers: foundSupplier
          ? current.suppliers.map((s) =>
              s.id === foundSupplier.id
                ? { ...s, payableBalance: s.payableBalance + lineTotal }
                : s
            )
          : current.suppliers,
        auditLogs: addAudit(current, 'Auto-generated supplier bill', 'Purchases', `${purchase.billNo} for ${purchase.supplierName}.`, { amount: purchase.amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchase.id }),
        lastNotice: `${product.name} added to inventory. Supplier bill ${purchase.billNo} generated.`,
      }));
      void createPurchaseInBackend(purchase).catch(() => undefined);
    }

    return true;
  },

  updateInventoryProduct: (productId, patch, generateBill, billSupplier) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit products.' });
      return;
    }
    const product = state.inventory.find((item) => item.id === productId);
    if (!product) return;
    const nextPatch = {
      ...patch,
      status: getStockStatus(patch.stock ?? product.stock, patch.reorderLevel ?? product.reorderLevel),
    };
    set((current) => ({
      inventory: current.inventory.map((item) => (
        item.id === productId ? { ...item, ...nextPatch } : item
      )),
      auditLogs: addAudit(current, 'Updated product', 'Inventory', `${product.name} edited.`, { entityType: 'InventoryProduct', entityId: productId }),
      lastNotice: `${product.name} updated.`,
    }));
    void patchProductInBackend(productId, nextPatch)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
      }))
      .catch(() => undefined);

    // Auto-generate supplier bill when stock is increased, supplier is specified, and generateBill is not false
    const oldStock = product.stock;
    const newStock = patch.stock ?? oldStock;
    const stockDelta = newStock - oldStock;
    const defaultSupplier = (patch.supplier ?? product.supplier).trim();
    const effectiveSupplier = (billSupplier || defaultSupplier).trim();
    if (stockDelta > 0 && effectiveSupplier && generateBill !== false) {
      const purchaseId = makeId('PUR');
      const billNo = `PB-${Date.now().toString().slice(-6)}`;
      const todayStr = today();
      const unitCost = patch.costPrice ?? product.costPrice;
      const lineTotal = stockDelta * unitCost;
      const foundSupplier = state.suppliers.find((s) => s.name.toLowerCase() === effectiveSupplier.toLowerCase());

      const items: PurchaseLineItem[] = [{
        productId,
        productName: product.name,
        quantity: stockDelta,
        unit: product.unit || 'pcs',
        unitCost,
        discount: 0,
        tax: 0,
        lineTotal,
      }];

      const purchase: Purchase = {
        id: purchaseId,
        supplierId: foundSupplier?.id ?? '',
        supplierName: effectiveSupplier,
        billNo,
        date: todayStr,
        dueDate: todayStr,
        items,
        subtotal: lineTotal,
        discountTotal: 0,
        taxTotal: 0,
        amount: lineTotal,
        payment: 'Credit',
        status: 'Received',
        notes: `Auto-generated bill for stock increase of ${product.name}\,`,
        attachmentIds: [],
        createdBy: state.currentUser.name,
        createdAt: nowStamp(),
      };

      const movement: InventoryMovement = {
        id: makeId('MOV'),
        productId,
        productName: product.name,
        delta: stockDelta,
        reason: 'Purchase',
        note: purchase.billNo,
        user: state.currentUser.name,
        createdAt: nowStamp(),
        referenceId: purchase.id,
      };

      set((current) => ({
        purchases: [purchase, ...current.purchases],
        inventoryMovements: [movement, ...current.inventoryMovements],
        journalEntries: [journalFromPurchase(purchase), ...current.journalEntries],
        suppliers: foundSupplier
          ? current.suppliers.map((s) =>
              s.id === foundSupplier.id
                ? { ...s, payableBalance: s.payableBalance + lineTotal }
                : s
            )
          : current.suppliers,
        auditLogs: addAudit(current, 'Auto-generated supplier bill', 'Purchases', `${purchase.billNo} for ${purchase.supplierName}.`, { amount: purchase.amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchase.id }),
        lastNotice: `${product.name} updated. Supplier bill ${purchase.billNo} generated.`,
      }));
      void createPurchaseInBackend(purchase).catch(() => undefined);
    }
  },

  deleteInventoryProduct: (productId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to delete products.' });
      return false;
    }
    const product = state.inventory.find((item) => item.id === productId);
    if (!product) return false;
    set((current) => ({
      inventory: current.inventory.filter((item) => item.id !== productId),
      inventoryMovements: current.inventoryMovements.filter((movement) => movement.productId !== productId),
      auditLogs: addAudit(current, 'Deleted product', 'Inventory', `${product.name} deleted.`, { entityType: 'InventoryProduct', entityId: productId }),
      lastNotice: `${product.name} deleted from inventory.`,
    }));
    void deleteProductInBackend(productId)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
      }))
      .catch(() => undefined);
    return true;
  },

  addInventoryCategory: (name) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit categories.' });
      return false;
    }
    const cleanName = name.trim();
    if (!cleanName) {
      set({ lastNotice: 'Category name is required.' });
      return false;
    }
    const categories = inventoryCategoriesFrom(state.inventoryCategories, state.inventory);
    if (categories.some((category) => category.toLowerCase() === cleanName.toLowerCase())) {
      set({ lastNotice: 'That category already exists.' });
      return false;
    }
    set((current) => ({
      inventoryCategories: inventoryCategoriesFrom([...current.inventoryCategories, cleanName], current.inventory),
      auditLogs: addAudit(current, 'Created category', 'Inventory', `${cleanName} category added.`),
      lastNotice: `${cleanName} category added.`,
    }));
    void createInventoryCategoryInBackend(cleanName)
      .then((response) => set((current) => ({
        inventoryCategories: inventoryCategoriesFrom([...current.inventoryCategories, ...response.categories], current.inventory),
      })))
      .catch(() => undefined);
    return true;
  },

  renameInventoryCategory: (oldName, newName) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit categories.' });
      return false;
    }
    const cleanOldName = oldName.trim();
    const cleanNewName = newName.trim();
    if (!cleanOldName || !cleanNewName) {
      set({ lastNotice: 'Category name is required.' });
      return false;
    }
    if (cleanOldName.toLowerCase() !== cleanNewName.toLowerCase()) {
      const categories = inventoryCategoriesFrom(state.inventoryCategories, state.inventory);
      if (categories.some((category) => category.toLowerCase() === cleanNewName.toLowerCase())) {
        set({ lastNotice: 'That category already exists.' });
        return false;
      }
    }
    const updatedInventory = state.inventory.map((product) => (
      product.category.toLowerCase() === cleanOldName.toLowerCase()
        ? { ...product, category: cleanNewName }
        : product
    ));
    const renamedProducts = updatedInventory.filter((product) => product.category === cleanNewName);

    set((current) => ({
      inventory: updatedInventory,
      inventoryCategories: inventoryCategoriesFrom(
        current.inventoryCategories.map((category) => (
          category.toLowerCase() === cleanOldName.toLowerCase() ? cleanNewName : category
        )),
        updatedInventory
      ),
      auditLogs: addAudit(current, 'Renamed category', 'Inventory', `${cleanOldName} changed to ${cleanNewName}.`),
      lastNotice: `${cleanOldName} changed to ${cleanNewName}.`,
    }));
    void patchInventoryCategoryInBackend(cleanOldName, cleanNewName)
      .then((response) => set((current) => ({
        inventory: response.bootstrap.inventory,
        inventoryCategories: inventoryCategoriesFrom([...current.inventoryCategories, ...response.categories], response.bootstrap.inventory),
      })))
      .catch(() => {
        renamedProducts.forEach((product) => {
          void createProductInBackend(product).catch(() => undefined);
        });
      });
    return true;
  },

  deleteInventoryCategory: (name) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit categories.' });
      return false;
    }
    const cleanName = name.trim();
    const usedCount = state.inventory.filter((product) => product.category.toLowerCase() === cleanName.toLowerCase()).length;
    if (usedCount) {
      set({ lastNotice: 'Move products to another category before deleting this category.' });
      return false;
    }
    set((current) => ({
      inventoryCategories: inventoryCategoriesFrom(
        current.inventoryCategories.filter((category) => category.toLowerCase() !== cleanName.toLowerCase()),
        current.inventory
      ),
      auditLogs: addAudit(current, 'Deleted category', 'Inventory', `${cleanName} category deleted.`),
      lastNotice: `${cleanName} category deleted.`,
    }));
    void deleteInventoryCategoryInBackend(cleanName)
      .then((response) => set((current) => ({
        inventoryCategories: inventoryCategoriesFrom(response.categories, current.inventory),
      })))
      .catch(() => undefined);
    return true;
  },

  recordStockMovement: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to record stock movements.' });
      return false;
    }
    const product = state.inventory.find((item) => item.id === input.productId);
    if (!product) return false;

    const inventory = applyInventoryDelta(state.inventory, input.productId, input.delta);
    const movement: InventoryMovement = {
      id: makeId('MOV'),
      productId: product.id,
      productName: product.name,
      delta: input.delta,
      reason: input.reason,
      note: input.note,
      user: state.currentUser.name,
      createdAt: nowStamp(),
      supplier: input.supplier,
      costPerUnit: input.costPerUnit,
    };

    const journalEntry = journalFromStockMovement(movement, product, state.currentUser.name);

    set({
      inventory,
      inventoryMovements: [movement, ...state.inventoryMovements],
      journalEntries: journalEntry ? [journalEntry, ...state.journalEntries] : state.journalEntries,
      auditLogs: addAudit(state, 'Recorded stock movement', 'Inventory', `${product.name}: ${input.delta > 0 ? '+' : ''}${input.delta}.`, { entityType: 'InventoryMovement', entityId: movement.id }),
      lastNotice: 'Stock movement saved.',
    });
    void createMovementInBackend(movement)
      .then((response) => set({
        inventory: response.bootstrap.inventory,
        inventoryMovements: response.bootstrap.inventoryMovements,
        journalEntries: response.bootstrap.journalEntries ?? get().journalEntries,
      }))
      .catch(() => undefined);
    return true;
  },

  updateStockMovement: (movementId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to edit stock movements.' });
      return;
    }
    set((current) => ({
      inventoryMovements: current.inventoryMovements.map((movement) => (
        movement.id === movementId ? { ...movement, ...patch } : movement
      )),
      auditLogs: addAudit(current, 'Updated stock movement', 'Inventory', movementId, { entityType: 'InventoryMovement', entityId: movementId }),
      lastNotice: 'Stock movement updated.',
    }));
    void patchMovementInBackend(movementId, patch).catch(() => undefined);
  },

  deleteStockMovement: (movementId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'inventory.manage')) {
      set({ lastNotice: 'You need Manage inventory permission to delete stock movements.' });
      return false;
    }
    set((current) => ({
      inventoryMovements: current.inventoryMovements.filter((movement) => movement.id !== movementId),
      auditLogs: addAudit(current, 'Deleted stock movement', 'Inventory', movementId, { entityType: 'InventoryMovement', entityId: movementId }),
      lastNotice: 'Stock movement deleted.',
    }));
    void deleteMovementInBackend(movementId).catch(() => undefined);
    return true;
  },

  addGRN: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to add GRN.' });
      return false;
    }
    const grn: GRN = { ...input, createdAt: nowStamp() };
    const journalEntry = journalFromGRN(grn, state.inventory);
    set((current) => ({
      grns: [grn, ...current.grns],
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Added GRN', 'Inventory', grn.grnNo, { entityType: 'GRN', entityId: grn.id }),
      lastNotice: 'GRN saved.',
    }));
    void createGRNInBackend(grn).catch(() => undefined);
    return true;
  },

  deleteGRN: (grnId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to delete GRN.' });
      return false;
    }
    const grnJE = state.journalEntries.find((je) => je.memo.startsWith('GRN:') && je.sourceId === grnId);
    set((current) => ({
      grns: current.grns.filter((g) => g.id !== grnId),
      journalEntries: grnJE ? [reverseJournalEntry(grnJE, `GRN ${grnId} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted GRN', 'Inventory', grnId, { entityType: 'GRN', entityId: grnId }),
      lastNotice: 'GRN deleted.',
    }));
    void deleteGRNInBackend(grnId).catch(() => undefined);
    return true;
  },

  addGDN: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to add GDN.' });
      return false;
    }
    const gdn: GDN = { ...input, createdAt: nowStamp() };
    const journalEntry = journalFromGDN(gdn, state.inventory);
    set((current) => ({
      gdns: [gdn, ...current.gdns],
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Added GDN', 'Inventory', gdn.gdnNo, { entityType: 'GDN', entityId: gdn.id }),
      lastNotice: 'GDN saved.',
    }));
    void createGDNInBackend(gdn).catch(() => undefined);
    return true;
  },

  deleteGDN: (gdnId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to delete GDN.' });
      return false;
    }
    const gdnJE = state.journalEntries.find((je) => je.memo.startsWith('GDN:') && je.sourceId === gdnId);
    set((current) => ({
      gdns: current.gdns.filter((g) => g.id !== gdnId),
      journalEntries: gdnJE ? [reverseJournalEntry(gdnJE, `GDN ${gdnId} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted GDN', 'Inventory', gdnId, { entityType: 'GDN', entityId: gdnId }),
      lastNotice: 'GDN deleted.',
    }));
    void deleteGDNInBackend(gdnId).catch(() => undefined);
    return true;
  },

  addWorkOrder: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to add work orders.' });
      return false;
    }
    const wo: WorkOrder = { ...input, createdAt: nowStamp() };
    const journalEntry = wo.quantityProduced > 0 ? journalFromWorkOrder(wo, state.inventory, state.currentUser.name) : null;
    set((current) => ({
      workOrders: [wo, ...current.workOrders],
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Added Work Order', 'Manufacturing', wo.orderNo, { entityType: 'WorkOrder', entityId: wo.id }),
      lastNotice: 'Work order saved.',
    }));
    void createWorkOrderInBackend(wo).catch(() => undefined);
    return true;
  },

  updateWorkOrder: (woId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to update work orders.' });
      return;
    }
    const previous = state.workOrders.find((wo) => wo.id === woId);
    if (!previous) return;
    const updated: WorkOrder = { ...previous, ...patch };
    const producedChanged = updated.quantityProduced > 0 && previous.quantityProduced !== updated.quantityProduced;
    const journalEntry = producedChanged ? journalFromWorkOrder(updated, state.inventory, state.currentUser.name) : null;
    set((current) => ({
      workOrders: current.workOrders.map((wo) => wo.id === woId ? updated : wo),
      journalEntries: journalEntry ? [journalEntry, ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Updated Work Order', 'Manufacturing', updated.orderNo, { entityType: 'WorkOrder', entityId: woId }),
      lastNotice: 'Work order updated.',
    }));
  },

  deleteWorkOrder: (woId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.manage')) {
      set({ lastNotice: 'You need Manage manufacturing permission to delete work orders.' });
      return false;
    }
    const woJE = state.journalEntries.find((je) => je.source === 'Manufacturing' && je.sourceId === woId);
    set((current) => ({
      workOrders: current.workOrders.filter((wo) => wo.id !== woId),
      journalEntries: woJE ? [reverseJournalEntry(woJE, `Work Order ${woId} deleted`), ...current.journalEntries] : current.journalEntries,
      auditLogs: addAudit(current, 'Deleted Work Order', 'Manufacturing', woId, { entityType: 'WorkOrder', entityId: woId }),
      lastNotice: 'Work order deleted.',
    }));
    void deleteWorkOrderInBackend(woId).catch(() => undefined);
    return true;
  },

  generateReport: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reports.generate')) {
      set({ lastNotice: 'You need Generate reports permission to create reports.' });
      return false;
    }
    if (!isPaidPlan(state.plan)) {
      set({ lastNotice: 'PDF reports and scheduled exports are Pro features.' });
      return false;
    }

    const isScheduledOrPdf = input.scheduled || input.template !== 'Minimal';
    if (isScheduledOrPdf && !state.isFeatureEnabled('pf-advanced-reports')) {
      set({ lastNotice: 'Advanced reports and scheduled exports are disabled.' });
      return false;
    }

    const report: GeneratedReport = {
      id: makeId('RPT'),
      title: input.title.trim() || `${input.type} Report`,
      type: input.type,
      template: input.template,
      range: input.range,
      status: input.scheduled ? 'Scheduled' : 'Ready',
      createdAt: nowStamp(),
    };

    set({
      reports: [report, ...state.reports],
      auditLogs: addAudit(state, input.scheduled ? 'Scheduled report' : 'Generated report', 'Reports', `${report.title} is ${report.status.toLowerCase()}.`),
      lastNotice: `${report.title} ${report.status === 'Ready' ? 'generated' : 'scheduled'}.`,
    });
    void createReportInBackend(report).catch(() => undefined);
    return true;
  },

  updateReport: (reportId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reports.generate')) {
      set({ lastNotice: 'You need Generate reports permission to edit reports.' });
      return;
    }
    set((current) => ({
      reports: current.reports.map((report) => (
        report.id === reportId ? { ...report, ...patch } : report
      )),
      auditLogs: addAudit(current, 'Updated report', 'Reports', reportId),
      lastNotice: 'Report updated.',
    }));
    void patchReportInBackend(reportId, patch)
      .then((response) => set({
        reports: response.bootstrap.reports,
      }))
      .catch(() => undefined);
  },

  deleteReport: (reportId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'reports.generate')) {
      set({ lastNotice: 'You need Generate reports permission to delete reports.' });
      return false;
    }
    set((current) => ({
      reports: current.reports.filter((report) => report.id !== reportId),
      auditLogs: addAudit(current, 'Deleted report', 'Reports', reportId),
      lastNotice: 'Report deleted.',
    }));
    void deleteReportInBackend(reportId)
      .then((response) => set({
        reports: response.bootstrap.reports,
      }))
      .catch(() => undefined);
    return true;
  },

  upgradePlan: (gateway, cycle) => {
    const current = get();
    if (!roleCan(current.roleDefinitions, current.currentUser.role, 'billing.manage')) {
      set({ lastNotice: 'You need Manage billing permission to change plans.' });
      return;
    }
    const amount = cycle === 'annual' ? 14990 : 1499;
    const record: BillingRecord = {
      id: makeId('INV'),
      description: `Pro plan ${cycle} subscription`,
      gateway,
      amount,
      date: today(),
      status: 'Paid',
    };
    set((state) => ({
      plan: 'pro',
      billingCycle: cycle,
      billingHistory: [record, ...state.billingHistory],
      auditLogs: addAudit(state, 'Upgraded subscription', 'Billing', `Pro ${cycle} plan activated via ${gateway}.`),
      lastNotice: 'Pro plan activated. All premium features are unlocked.',
    }));
    void patchBillingPlanInBackend({ plan: 'pro', billingCycle: cycle, record })
      .then((response) => set({
        plan: response.bootstrap.plan,
        billingCycle: response.bootstrap.billingCycle,
        billingHistory: response.bootstrap.billingHistory,
      }))
      .catch(() => undefined);
  },

  downgradePlan: () => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'billing.manage')) {
      set({ lastNotice: 'You need Manage billing permission to change plans.' });
      return;
    }
    set((current) => ({
      plan: 'free',
      billingCycle: 'monthly',
      auditLogs: addAudit(current, 'Downgraded subscription', 'Billing', 'Account returned to Free plan.'),
      lastNotice: 'Account downgraded to Free plan.',
    }));
    void patchBillingPlanInBackend({ plan: 'free', billingCycle: 'monthly' })
      .then((response) => set({
        plan: response.bootstrap.plan,
        billingCycle: response.bootstrap.billingCycle,
        billingHistory: response.bootstrap.billingHistory,
      }))
      .catch(() => undefined);
  },

  inviteUser: (name, email, role) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'users.invite')) {
      set({ lastNotice: 'You need Invite users permission to add team members.' });
      return false;
    }
    const activeSeats = state.teamMembers.filter((member) => member.status === 'Active' || member.status === 'Invited').length;
    if (!isPaidPlan(state.plan) && activeSeats >= planLimits[state.plan].teamSeats) {
      set({ lastNotice: 'Team access is available on Pro. Free plan includes one owner seat.' });
      return false;
    }
    const roleDefinition = state.roleDefinitions.find((item) => item.name === role);
    const member: TeamMember = {
      id: makeId('USR'),
      name: name.trim(),
      email: email.trim(),
      role,
      roleId: roleDefinition?.id,
      permissions: roleDefinition?.permissions,
      status: 'Invited',
      lastActive: 'Pending invite',
    };

    set((current) => ({
      teamMembers: [
        ...current.teamMembers,
        member,
      ],
      auditLogs: addAudit(current, 'Invited user', 'Team', `${email} invited as ${role}.`),
      lastNotice: `${email} invited.`,
    }));
    void inviteUserInBackend(member).catch(() => undefined);
    return true;
  },

  updateUserRole: (userId, role) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'users.manage')) {
      set({ lastNotice: 'You need Manage users permission to change roles.' });
      return;
    }
    const roleDefinition = state.roleDefinitions.find((item) => item.name === role);
    set((current) => ({
      teamMembers: current.teamMembers.map((member) => (
        member.id === userId ? { ...member, role, roleId: roleDefinition?.id, permissions: roleDefinition?.permissions } : member
      )),
      auditLogs: addAudit(current, 'Changed user role', 'Team', `${userId} changed to ${role}.`),
      lastNotice: 'Role updated.',
    }));
    void patchUserRoleInBackend(userId, role).catch(() => undefined);
  },

  removeUser: (userId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'users.manage')) {
      set({ lastNotice: 'You need Manage users permission to remove team members.' });
      return;
    }
    set((current) => ({
      teamMembers: current.teamMembers.filter((member) => member.id !== userId || member.role === 'Owner'),
      auditLogs: addAudit(current, 'Removed user', 'Team', `${userId} removed from team.`),
      lastNotice: 'Team member removed.',
    }));
  },

  createRole: (input) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'roles.manage')) {
      set({ lastNotice: 'You need Manage roles permission to create roles.' });
      return false;
    }
    const name = input.name.trim();
    if (!name || !input.permissions.length) {
      set({ lastNotice: 'Role needs a name and at least one permission.' });
      return false;
    }
    if (state.roleDefinitions.some((role) => role.name.toLowerCase() === name.toLowerCase())) {
      set({ lastNotice: 'A role with that name already exists.' });
      return false;
    }
    const role: WorkspaceRole = {
      id: makeId('ROLE'),
      name,
      description: input.description.trim() || `${name} workspace access.`,
      permissions: input.permissions,
      systemRole: false,
      createdAt: nowStamp(),
    };
    set((current) => ({
      roleDefinitions: [...current.roleDefinitions, role],
      auditLogs: addAudit(current, 'Created role', 'Team', `${role.name} role created with ${role.permissions.length} permissions.`),
      lastNotice: `${role.name} role created.`,
    }));
    void createRoleInBackend(role).catch(() => undefined);
    return true;
  },

  updateRole: (roleId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'roles.manage')) {
      set({ lastNotice: 'You need Manage roles permission to edit roles.' });
      return;
    }
    const existing = state.roleDefinitions.find((role) => role.id === roleId);
    if (!existing || existing.name === 'Owner') {
      set({ lastNotice: 'Owner role cannot be edited here.' });
      return;
    }
    set((current) => ({
      roleDefinitions: current.roleDefinitions.map((role) => (
        role.id === roleId ? { ...role, ...patch, name: role.systemRole ? role.name : patch.name ?? role.name } : role
      )),
      teamMembers: patch.name
        ? current.teamMembers.map((member) => (
            member.role === existing.name ? { ...member, role: patch.name as string } : member
          ))
        : current.teamMembers,
      auditLogs: addAudit(current, 'Updated role', 'Team', `${existing.name} role permissions changed.`),
      lastNotice: `${existing.name} role updated.`,
    }));
    void patchRoleInBackend(roleId, patch).catch(() => undefined);
  },

  deleteRole: (roleId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'roles.manage')) {
      set({ lastNotice: 'You need Manage roles permission to delete roles.' });
      return false;
    }
    const role = state.roleDefinitions.find((item) => item.id === roleId);
    if (!role || role.systemRole) {
      set({ lastNotice: 'System roles cannot be deleted.' });
      return false;
    }
    set((current) => ({
      roleDefinitions: current.roleDefinitions.filter((item) => item.id !== roleId),
      teamMembers: current.teamMembers.map((member) => (
        member.role === role.name ? { ...member, role: 'Staff', roleId: 'role-staff', permissions: permissionsForRole(current.roleDefinitions, 'Staff') } : member
      )),
      auditLogs: addAudit(current, 'Deleted role', 'Team', `${role.name} role deleted. Users moved to Staff.`),
      lastNotice: `${role.name} role deleted.`,
    }));
    void deleteRoleInBackend(roleId).catch(() => undefined);
    return true;
  },

  updateSettings: (patch) => {
    const current = get();
    if (!roleCan(current.roleDefinitions, current.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'You need Manage settings permission to update settings.' });
      return;
    }
    set((state) => ({
      settings: { ...state.settings, ...patch },
      auditLogs: addAudit(state, 'Updated settings', 'Settings', 'Business settings changed.'),
      lastNotice: 'Settings saved.',
    }));
    void patchSettingsInBackend(patch).catch(() => undefined);
  },

  addInvoiceTemplate: (template) => {
    const newTemplate: InvoiceTemplate = { id: makeId('TPL'), ...template };
    set((state) => ({ invoiceTemplates: [...state.invoiceTemplates, newTemplate] }));
    return newTemplate;
  },

  updateInvoiceTemplate: (templateId, patch) => set((state) => ({
    invoiceTemplates: state.invoiceTemplates.map((t) => t.id === templateId ? { ...t, ...patch } : t),
  })),

  deleteInvoiceTemplate: (templateId) => set((state) => ({
    invoiceTemplates: state.invoiceTemplates.filter((t) => t.id !== templateId),
  })),

  addPriceLevel: (level) => {
    const newLevel: PriceLevel = { id: makeId('PL'), createdAt: nowStamp(), ...level };
    set((state) => ({ priceLevels: [...state.priceLevels, newLevel] }));
    return newLevel;
  },

  updatePriceLevel: (levelId, patch) => set((state) => ({
    priceLevels: state.priceLevels.map((p) => p.id === levelId ? { ...p, ...patch } : p),
  })),

  deletePriceLevel: (levelId) => set((state) => ({
    priceLevels: state.priceLevels.filter((p) => p.id !== levelId),
  })),

  addExchangeRate: (rate) => {
    const newRate: ExchangeRate = { id: makeId('ER'), ...rate };
    set((state) => ({ exchangeRates: [...state.exchangeRates, newRate] }));
    return newRate;
  },

  updateExchangeRate: (rateId, patch) => set((state) => ({
    exchangeRates: state.exchangeRates.map((r) => r.id === rateId ? { ...r, ...patch } : r),
  })),

  deleteExchangeRate: (rateId) => set((state) => ({
    exchangeRates: state.exchangeRates.filter((r) => r.id !== rateId),
  })),

  addCustomerAddress: (customerId, address) => {
    const newAddress: Address = { id: makeId('ADDR'), ...address };
    set((state) => ({
      customers: state.customers.map((c) => {
        if (c.id !== customerId) return c;
        const newAddresses = [...(c.addresses ?? []), newAddress];
        const update: Partial<Customer> = { addresses: newAddresses };
        if (address.isDefault) {
          update.billingAddress = address.type === 'Shipping' ? c.billingAddress : newAddress;
          update.shippingAddress = address.type === 'Billing' ? c.shippingAddress : newAddress;
          if (address.type === 'Both') { update.billingAddress = newAddress; update.shippingAddress = newAddress; }
        }
        return { ...c, ...update };
      }),
    }));
    return newAddress;
  },

  updateCustomerAddress: (customerId, addressId, patch) => set((state) => ({
    customers: state.customers.map((c) => {
      if (c.id !== customerId) return c;
      const updatedAddrs = (c.addresses ?? []).map((a) => a.id === addressId ? { ...a, ...patch } : a);
      const updatedAddr = updatedAddrs.find((a) => a.id === addressId);
      const update: Partial<Customer> = { addresses: updatedAddrs };
      if (updatedAddr?.isDefault) {
        if (updatedAddr.type === 'Billing' || updatedAddr.type === 'Both') update.billingAddress = updatedAddr;
        if (updatedAddr.type === 'Shipping' || updatedAddr.type === 'Both') update.shippingAddress = updatedAddr;
      }
      return { ...c, ...update };
    }),
  })),

  deleteCustomerAddress: (customerId, addressId) => set((state) => ({
    customers: state.customers.map((c) => {
      if (c.id !== customerId) return c;
      const remaining = (c.addresses ?? []).filter((a) => a.id !== addressId);
      const deletedAddr = (c.addresses ?? []).find((a) => a.id === addressId);
      const update: Partial<Customer> = { addresses: remaining };
      if (deletedAddr?.isDefault) {
        if (deletedAddr.type === 'Billing' || deletedAddr.type === 'Both') update.billingAddress = undefined;
        if (deletedAddr.type === 'Shipping' || deletedAddr.type === 'Both') update.shippingAddress = undefined;
      }
      return { ...c, ...update };
    }),
  })),

  addInvoiceNumberSeries: (series) => {
    const newSeries: InvoiceNumberSeries = { id: makeId('SER'), ...series };
    set((state) => ({ invoiceNumberSeries: [...state.invoiceNumberSeries, newSeries] }));
    return newSeries;
  },

  updateInvoiceNumberSeries: (seriesId, patch) => set((state) => ({
    invoiceNumberSeries: state.invoiceNumberSeries.map((s) => s.id === seriesId ? { ...s, ...patch } : s),
  })),

  deleteInvoiceNumberSeries: (seriesId) => set((state) => ({
    invoiceNumberSeries: state.invoiceNumberSeries.filter((s) => s.id !== seriesId),
  })),

  convertCurrency: (amount, from, to, date) => {
    const state = get();
    if (from === to) return amount;
    const rateEntry = state.exchangeRates.find((r) => {
      const dateMatch = date ? r.date === date : true;
      return r.from === from && r.to === to && dateMatch;
    }) ?? state.exchangeRates.find((r) => r.from === from && r.to === to);
    if (rateEntry) return Math.round(amount * rateEntry.rate * 100) / 100;
    const inverseRate = state.exchangeRates.find((r) => r.from === to && r.to === from);
    if (inverseRate) return Math.round((amount / inverseRate.rate) * 100) / 100;
    return amount;
  },

  setLanguage: (language) => set((state) => ({
    settings: { ...state.settings, language },
  })),

  recordCreditNote: (saleId, amount, reason) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create') && !roleCan(state.roleDefinitions, state.currentUser.role, 'sales.update')) {
      set({ lastNotice: 'You need Sales create/manage permission to issue credit notes.' });
      return false;
    }
    const sale = state.sales.find((s) => s.id === saleId);
    if (!sale || amount <= 0) return false;
    const entries = journalFromCreditNoteFull(sale, amount, reason, state.currentUser.name, state.inventory);
    if (entries.length === 0) {
      set({ lastNotice: 'Could not create credit note entries.' });
      return false;
    }
    set((current) => ({
      journalEntries: [...entries, ...current.journalEntries],
      auditLogs: addAudit(current, 'Issued credit note with inventory return', 'Sales', `${sale.invoiceNo ?? saleId}: ${amount} credited.`, { amount, referenceNo: sale.invoiceNo, entityType: 'Sale', entityId: saleId }),
      lastNotice: `Credit note issued for ${sale.invoiceNo ?? saleId}.`,
    }));
    return true;
  },

  recordDebitNote: (purchaseId, amount, reason) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission to issue debit notes.' });
      return false;
    }
    const purchase = state.purchases.find((p) => p.id === purchaseId);
    if (!purchase || amount <= 0) return false;
    const entries = journalFromDebitNoteFull(purchase, amount, reason, state.currentUser.name, state.inventory);
    if (entries.length === 0) {
      set({ lastNotice: 'Could not create debit note entries.' });
      return false;
    }
    set((current) => ({
      journalEntries: [...entries, ...current.journalEntries],
      auditLogs: addAudit(current, 'Issued debit note with inventory return', 'Purchases', `${purchase.billNo ?? purchaseId}: ${amount} debited.`, { amount, referenceNo: purchase.billNo, entityType: 'Purchase', entityId: purchaseId }),
      lastNotice: `Debit note issued for ${purchase.billNo ?? purchaseId}.`,
    }));
    return true;
  },

  postDepreciation: (amount, date, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'You need accounting access to post depreciation.' });
      return false;
    }
    if (amount <= 0) return false;
    const depJE: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Adjustment',
      sourceId: `dep-${date}`,
      memo: `Depreciation: ${note || 'Fixed asset depreciation'} — ${amount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-depreciation', accountName: 'Depreciation Expense', debit: amount, credit: 0 },
        { accountId: 'acct-accum-depr', accountName: 'Accumulated Depreciation', debit: 0, credit: amount },
      ],
    };
    set((current) => ({
      journalEntries: [depJE, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted depreciation', 'Accounting', `${date}: ${amount} depreciation.`, { amount, entityType: 'JournalEntry', entityId: depJE.id }),
      lastNotice: `Depreciation of ${amount} posted for ${date}.`,
    }));
    return true;
  },

  closePeriod: async (periodEndDate) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'You need accounting access to close a period.' });
      return false;
    }
    try {
      const response = await closePeriodInBackend(periodEndDate);
      const closingJE = response.journalEntry as unknown as JournalEntry;
      set((current) => ({
        journalEntries: closingJE ? [closingJE, ...current.journalEntries] : current.journalEntries,
        auditLogs: addAudit(current, 'Closed period', 'Accounting', `Period closed at ${periodEndDate}.`, { entityType: 'JournalEntry', entityId: closingJE?.id }),
        lastNotice: `Period closed successfully through ${periodEndDate}.`,
      }));
      return true;
    } catch (e: unknown) {
      set({ lastNotice: e instanceof Error ? e.message : 'Failed to close period.' });
      return false;
    }
  },

  recordSalaryPayment: (employeeName, amount, date, note) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'You need accounting access to record salary payments.' });
      return false;
    }
    if (amount <= 0 || !employeeName.trim()) return false;
    const salaryId = makeId('SAL');
    const accrual: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Adjustment',
      sourceId: salaryId,
      memo: `Salary accrued: ${employeeName} — ${amount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-salary-expense', accountName: 'Salary Expense', debit: amount, credit: 0 },
        { accountId: 'acct-salary-payable', accountName: 'Salary Payable', debit: 0, credit: amount },
      ],
    };
    const payment: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Payment',
      sourceId: salaryId,
      memo: `Salary paid: ${employeeName} — ${amount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-salary-payable', accountName: 'Salary Payable', debit: amount, credit: 0 },
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: amount },
      ],
    };
    set((current) => ({
      journalEntries: [accrual, payment, ...current.journalEntries],
      auditLogs: addAudit(current, 'Recorded salary', 'Accounting', `${employeeName}: ${amount} paid.`, { amount, entityType: 'JournalEntry', entityId: salaryId }),
      lastNotice: `Salary recorded for ${employeeName}.`,
    }));
    return true;
  },

  postManufacturingConsumption: (workOrderId, items, date) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view') && !roleCan(state.roleDefinitions, state.currentUser.role, 'manufacturing.view')) {
      set({ lastNotice: 'Insufficient permissions to post manufacturing consumption.' });
      return false;
    }
    if (items.length === 0) return false;
    const totalCost = items.reduce((s, i) => s + (i.costPrice * i.quantity), 0);
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: workOrderId,
      memo: `Material consumed for Work Order ${workOrderId} — ${totalCost}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-wip', accountName: 'Work in Progress', debit: totalCost, credit: 0 },
        { accountId: 'acct-inventory', accountName: 'Inventory', debit: 0, credit: totalCost },
      ],
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted material consumption', 'Manufacturing', `WO ${workOrderId}: ${items.length} items consumed.`, { entityType: 'WorkOrder', entityId: workOrderId, amount: totalCost }),
      lastNotice: `Material consumption posted for Work Order ${workOrderId}.`,
    }));
    return true;
  },

  postScrapEntry: (workOrderId, scrapAmount, date, note) => {
    const state = get();
    if (scrapAmount <= 0) return false;
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: workOrderId,
      memo: `Scrap: ${note || 'Work Order scrap'} — ${scrapAmount}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-cogs', accountName: 'Cost of Goods Sold', debit: scrapAmount, credit: 0 },
        { accountId: 'acct-wip', accountName: 'Work in Progress', debit: 0, credit: scrapAmount },
      ],
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted scrap loss', 'Manufacturing', `WO ${workOrderId}: ${scrapAmount} scrap.`, { entityType: 'WorkOrder', entityId: workOrderId, amount: scrapAmount }),
      lastNotice: `Scrap entry posted for Work Order ${workOrderId}.`,
    }));
    return true;
  },

  postByproductCredit: (workOrderId, byproductValue, date, note) => {
    const state = get();
    if (byproductValue <= 0) return false;
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: workOrderId,
      memo: `Byproduct: ${note || 'Byproduct recovery'} — ${byproductValue}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-wip', accountName: 'Work in Progress', debit: 0, credit: byproductValue },
        { accountId: 'acct-inventory', accountName: 'Inventory', debit: byproductValue, credit: 0 },
      ],
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted byproduct credit', 'Manufacturing', `WO ${workOrderId}: ${byproductValue} byproduct.`, { entityType: 'WorkOrder', entityId: workOrderId, amount: byproductValue }),
      lastNotice: `Byproduct credit posted for Work Order ${workOrderId}.`,
    }));
    return true;
  },

  postFinishedGoods: (batchRecordId, productName, quantity, actualCost, standardCost, date, note) => {
    const state = get();
    if (quantity <= 0 || actualCost <= 0) return false;
    const variance = standardCost > 0 ? actualCost - standardCost : 0;
    const varianceAbs = Math.abs(variance);
    const lines: JournalLine[] = [
      { accountId: 'acct-finished-goods', accountName: 'Finished Goods', debit: quantity > 0 ? actualCost : 0, credit: 0 },
      { accountId: 'acct-wip', accountName: 'Work in Progress', debit: 0, credit: actualCost },
    ];
    if (variance !== 0 && varianceAbs > 0.01) {
      lines.push({
        accountId: variance > 0 ? 'acct-cogs' : 'acct-inv-adjustment',
        accountName: variance > 0 ? 'Cost of Goods Sold' : 'Inventory Adjustments',
        debit: variance > 0 ? varianceAbs : 0,
        credit: variance < 0 ? varianceAbs : 0,
      });
    }
    const je: JournalEntry = {
      id: makeId('JRN'),
      date,
      source: 'Manufacturing',
      sourceId: batchRecordId,
      memo: `Finished goods: ${note || productName} x${quantity} — actual ${actualCost}${variance !== 0 ? `, variance ${variance > 0 ? '+' : ''}${variance}` : ''}`,
      locked: false,
      createdBy: state.currentUser.name,
      createdAt: nowStamp(),
      lines,
    };
    set((current) => ({
      journalEntries: [je, ...current.journalEntries],
      auditLogs: addAudit(current, 'Posted finished goods', 'Manufacturing', `Batch ${batchRecordId}: ${productName} x${quantity}.`, { entityType: 'BatchRecord', entityId: batchRecordId, amount: actualCost }),
      lastNotice: `Finished goods posted for ${productName}.`,
    }));
    return true;
  },

  generateSampleData: () => {
    const state = get();
    const today = new Date();
    const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    const d = (daysAgo: number) => {
      const dt = new Date(today);
      dt.setDate(dt.getDate() - daysAgo);
      return dt.toISOString().slice(0, 10);
    };

    const sampleCustomers: Customer[] = [
      { id: makeId('CUST'), name: 'Hari Bahadur Thapa', email: 'hari@email.com', phone: '9851123456', address: 'Kathmandu', tags: ['VIP'], segment: 'VIP', birthday: '1985-06-15', source: 'Referral', totalSpent: 0, orders: 0, lastOrder: d(3), balance: 0, preferredLanguage: 'ne', notes: '', createdAt: d(60), priceLevelId: 'pl-retail' },
      { id: makeId('CUST'), name: 'Sita Devi Sharma', email: 'sita@email.com', phone: '9842123456', address: 'Lalitpur', tags: ['Regular'], segment: 'Regular', birthday: '1990-03-22', source: 'Walk-in', totalSpent: 0, orders: 0, lastOrder: d(10), balance: 0, preferredLanguage: 'en', notes: '', createdAt: d(45), priceLevelId: 'pl-retail' },
      { id: makeId('CUST'), name: 'Ram Krishna Adhikari', email: 'ram@email.com', phone: '9863123456', address: 'Bhaktapur', tags: ['Wholesale'], segment: 'Regular', birthday: '1978-11-08', source: 'Social Media', totalSpent: 0, orders: 0, lastOrder: d(7), balance: 0, preferredLanguage: 'ne', notes: '', createdAt: d(30), priceLevelId: 'pl-wholesale' },
      { id: makeId('CUST'), name: 'Gita Kumari Poudel', email: 'gita@email.com', phone: '9855123456', address: 'Patan', tags: ['Occasional'], segment: 'Occasional', birthday: '1995-09-12', source: 'Friend', totalSpent: 0, orders: 0, lastOrder: d(20), balance: 0, preferredLanguage: 'ne', notes: '', createdAt: d(20) },
      { id: makeId('CUST'), name: 'Krishna Prasad Neupane', email: 'krishna@email.com', phone: '9844123456', address: 'Kirtipur', tags: ['At-Risk'], segment: 'At-Risk', birthday: '1982-01-30', source: 'Website', totalSpent: 0, orders: 0, lastOrder: d(45), balance: 0, preferredLanguage: 'en', notes: '', createdAt: d(90) },
    ];

    const sampleSuppliers: Supplier[] = [
      { id: makeId('SUP'), name: 'Nepal Steel Mills', phone: '01-4412345', email: 'info@nepalsteel.com', address: 'Naxal, Kathmandu', pan: '302345678', contactPerson: 'Rajesh Shrestha', payableBalance: 0, notes: '', createdAt: d(90) },
      { id: makeId('SUP'), name: 'Himalayan Traders', phone: '01-4423456', email: 'info@himalayantraders.com', address: 'New Road, Kathmandu', pan: '303456789', contactPerson: 'Anil Tamang', payableBalance: 0, notes: '', createdAt: d(80) },
      { id: makeId('SUP'), name: 'Kathmandu Hardware Supply', phone: '01-4434567', email: 'info@kathmanduhardware.com', address: 'Kalimati, Kathmandu', pan: '304567890', contactPerson: 'Sagar KC', payableBalance: 0, notes: '', createdAt: d(70) },
    ];

    const sampleProducts: InventoryProduct[] = [
      { id: makeId('PRD'), name: 'Cement (OPC) 50kg', sku: 'CEM-001', category: 'Building Materials', stock: 200, reorderLevel: 50, price: 850, costPrice: 720, supplier: 'Nepal Steel Mills', status: 'In Stock', brand: 'Shivam', unit: 'bags', barcode: '8901234567891', location: 'Aisle 1', taxRate: 13, createdAt: d(60), updatedAt: d(10), active: true },
      { id: makeId('PRD'), name: 'TMT Rod 16mm', sku: 'TMT-016', category: 'Steel', stock: 150, reorderLevel: 30, price: 1200, costPrice: 980, supplier: 'Nepal Steel Mills', status: 'In Stock', brand: 'Jagdamba', unit: 'pcs', barcode: '8901234567892', location: 'Aisle 2', taxRate: 13, createdAt: d(55), updatedAt: d(8), active: true },
      { id: makeId('PRD'), name: 'GI Pipe 2 inch', sku: 'PIP-002', category: 'Plumbing', stock: 80, reorderLevel: 20, price: 650, costPrice: 520, supplier: 'Himalayan Traders', status: 'In Stock', brand: 'Nepal Pipe', unit: 'pcs', barcode: '8901234567893', location: 'Aisle 3', taxRate: 13, createdAt: d(50), updatedAt: d(5), active: true },
      { id: makeId('PRD'), name: 'Paint White 10L', sku: 'PNT-001', category: 'Paint', stock: 40, reorderLevel: 10, price: 3200, costPrice: 2600, supplier: 'Himalayan Traders', status: 'In Stock', brand: 'Asian', unit: 'pails', barcode: '8901234567894', location: 'Aisle 4', taxRate: 13, createdAt: d(45), updatedAt: d(3), active: true },
      { id: makeId('PRD'), name: 'PVC Pipe 4 inch', sku: 'PIP-004', category: 'Plumbing', stock: 120, reorderLevel: 25, price: 450, costPrice: 350, supplier: 'Kathmandu Hardware Supply', status: 'In Stock', brand: 'Nepal Pipe', unit: 'pcs', barcode: '8901234567895', location: 'Aisle 3', taxRate: 13, createdAt: d(40), updatedAt: d(2), active: true },
      { id: makeId('PRD'), name: 'Electrical Wire 2.5mm', sku: 'ELW-001', category: 'Electrical', stock: 60, reorderLevel: 15, price: 1800, costPrice: 1450, supplier: 'Kathmandu Hardware Supply', status: 'In Stock', brand: 'Parmax', unit: 'rolls', barcode: '8901234567896', location: 'Aisle 5', taxRate: 13, createdAt: d(35), updatedAt: d(1), active: true },
    ];

    const sampleSales: Sale[] = [];
    const sampleJEs: JournalEntry[] = [];
    for (let i = 0; i < 10; i++) {
      const product = sampleProducts[i % sampleProducts.length];
      const customer = sampleCustomers[i % sampleCustomers.length];
      const qty = randInt(1, 10);
      const unitPrice = product.price;
      const lineTotal = unitPrice * qty;
      const tax = Math.round(lineTotal * 0.13);
      const total = lineTotal + tax;
      const saleId = makeId('SAL');
      const daysAgo = randInt(0, 28);
      const sale: Sale = {
        id: saleId, customerId: customer.id, customer: customer.name,
        products: `Sample sale #${1000 + i}`, date: d(daysAgo), payment: i % 3 === 0 ? 'Credit' as const : 'Cash' as const,
        amount: total, taxTotal: tax, taxableAmount: lineTotal,
        status: i < 8 ? 'Completed' as const : 'Pending' as const,
        invoiceType: i % 3 === 0 ? 'Tax Invoice' as const : 'Normal Bill' as const,
        items: [{ productId: product.id, productName: product.name, quantity: qty, unitPrice, discount: 0, tax, sku: product.sku, unit: product.unit, costPrice: product.costPrice, lineTotal }],
        createdAt: d(daysAgo), auditTrail: [],
        currency: 'NPR', exchangeRate: 1, priceLevelId: 'pl-retail',
        createdBy: state.currentUser.name, creditDueDate: i % 3 === 0 ? d(daysAgo - 15) : undefined,
      };
      sampleSales.push(sale);

      sampleJEs.push({
        id: makeId('JRN'), date: d(daysAgo), source: 'Sale', sourceId: saleId,
        memo: `Sale ${sale.id}: ${customer.name} — ${total}`,
        locked: false, createdBy: state.currentUser.name, createdAt: d(daysAgo),
        lines: [
          { accountId: sale.payment === 'Credit' ? 'acct-ar' : 'acct-cash', accountName: sale.payment === 'Credit' ? 'Accounts Receivable' : 'Cash / Bank', debit: total, credit: 0 },
          { accountId: 'acct-sales', accountName: 'Sales Revenue', debit: 0, credit: lineTotal },
          { accountId: 'acct-vat', accountName: 'VAT Output', debit: 0, credit: tax },
        ],
      });

      sampleJEs.push({
        id: makeId('JRN'), date: d(daysAgo), source: 'Adjustment', sourceId: saleId,
        memo: `COGS for ${sale.id}`,
        locked: false, createdBy: state.currentUser.name, createdAt: d(daysAgo),
        lines: [
          { accountId: 'acct-cogs', accountName: 'Cost of Goods Sold', debit: product.costPrice * qty, credit: 0 },
          { accountId: 'acct-inventory', accountName: 'Inventory', debit: 0, credit: product.costPrice * qty },
        ],
      });
    }

    const samplePurchases: Purchase[] = [];
    for (let i = 0; i < 5; i++) {
      const product = sampleProducts[(i + 2) % sampleProducts.length];
      const supplier = sampleSuppliers[i % sampleSuppliers.length];
      const qty = randInt(20, 70);
      const unitCost = product.costPrice;
      const lineTotal = unitCost * qty;
      const tax = Math.round(lineTotal * 0.13);
      const total = lineTotal + tax;
      const purchaseId = makeId('PUR');
      const daysAgo = randInt(5, 25);
      samplePurchases.push({
        id: purchaseId, supplierId: supplier.id, supplierName: supplier.name,
        billNo: `PO-${2000 + i}`, date: d(daysAgo), dueDate: d(daysAgo - 15),
        payment: i === 0 ? 'Credit' as const : 'Cash' as const,
        amount: total, taxTotal: tax, subtotal: lineTotal, discountTotal: 0,
        status: i < 4 ? 'Received' as const : 'Pending' as const,
        items: [{ productId: product.id, productName: product.name, quantity: qty, unit: product.unit || 'pcs', unitCost, discount: 0, tax, lineTotal }],
        notes: '', attachmentIds: [], createdBy: state.currentUser.name, createdAt: d(daysAgo),
      });

      sampleJEs.push({
        id: makeId('JRN'), date: d(daysAgo), source: 'Purchase', sourceId: purchaseId,
        memo: `Purchase ${supplier.name} — ${total}`,
        locked: false, createdBy: state.currentUser.name, createdAt: d(daysAgo),
        lines: [
          { accountId: 'acct-inventory', accountName: 'Inventory', debit: lineTotal, credit: 0 },
          { accountId: 'acct-vat', accountName: 'VAT Input', debit: tax, credit: 0 },
          { accountId: i === 0 ? 'acct-ap' : 'acct-cash', accountName: i === 0 ? 'Accounts Payable' : 'Cash / Bank', debit: 0, credit: total },
        ],
      });
    }

    const sampleExpenses: Expense[] = [];
    for (let i = 0; i < 3; i++) {
      const expId = makeId('EXP');
      const categories = ['Rent', 'Utilities', 'Office Supplies'];
      const amounts = [25000, 4500, 3200];
      const daysAgo = randInt(2, 15);
      sampleExpenses.push({
        id: expId, date: d(daysAgo), amount: amounts[i], category: categories[i],
        vendor: 'Sample Vendor', paymentAccountId: 'acct-cash', paymentMethod: 'Cash' as const,
        taxAmount: Math.round(amounts[i] * 0.13), recurring: false,
        note: `Sample ${categories[i]} expense`, attachmentIds: [],
        createdBy: state.currentUser.name, createdAt: d(daysAgo),
      });

      sampleJEs.push({
        id: makeId('JRN'), date: d(daysAgo), source: 'Expense', sourceId: expId,
        memo: `Expense: ${categories[i]} — ${amounts[i]}`,
        locked: false, createdBy: state.currentUser.name, createdAt: d(daysAgo),
        lines: [
          { accountId: 'acct-expenses', accountName: 'Expenses', debit: amounts[i], credit: 0 },
          { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: amounts[i] },
        ],
      });
    }

    const sampleCash: CashBankAccount[] = [
      { id: 'acct-cash', name: 'Cash in Hand', type: 'Cash' as const, institution: '', accountNumber: '', balance: 350000, openingBalance: 500000, active: true, createdAt: d(365) },
      { id: makeId('ACB'), name: 'Nabil Bank - Current', type: 'Bank' as const, institution: 'Nabil Bank', accountNumber: '00123456789', balance: 1200000, openingBalance: 1000000, active: true, createdAt: d(365) },
    ];

    set({
      customers: sampleCustomers,
      suppliers: sampleSuppliers,
      inventory: sampleProducts,
      sales: sampleSales,
      purchases: samplePurchases,
      expenses: sampleExpenses,
      cashBankAccounts: sampleCash,
      journalEntries: sampleJEs,
      lastNotice: `Sample data generated: ${sampleCustomers.length} customers, ${sampleSuppliers.length} suppliers, ${sampleProducts.length} products, ${sampleSales.length} sales, ${samplePurchases.length} purchases, ${sampleExpenses.length} expenses, ${sampleJEs.length} journal entries.`,
    });
  },

  bulkDeleteSales: (saleIds) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.delete')) {
      set({ lastNotice: 'You need Delete sales permission.' });
      return false;
    }
    let deleted = 0;
    set((current) => {
      const remaining = current.sales.filter((s) => {
        if (saleIds.includes(s.id)) {
          deleted++;
          return false;
        }
        return true;
      });
      return {
        sales: remaining,
        journalEntries: current.journalEntries.filter((je) => !saleIds.includes(je.sourceId) || (je.source !== 'Sale' && je.source !== 'Adjustment')),
        auditLogs: addAudit(current, 'Bulk deleted sales', 'Sales', `${deleted} sales removed.`),
        lastNotice: `${deleted} sale(s) deleted.`,
      };
    });
    return true;
  },

  bulkDeletePurchases: (purchaseIds) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'You need Manage purchases permission.' });
      return false;
    }
    let deleted = 0;
    set((current) => {
      const remaining = current.purchases.filter((p) => {
        if (purchaseIds.includes(p.id)) {
          deleted++;
          return false;
        }
        return true;
      });
      return {
        purchases: remaining,
        journalEntries: current.journalEntries.filter((je) => !purchaseIds.includes(je.sourceId) || je.source !== 'Purchase'),
        auditLogs: addAudit(current, 'Bulk deleted purchases', 'Purchases', `${deleted} purchases removed.`),
        lastNotice: `${deleted} purchase(s) deleted.`,
      };
    });
    return true;
  },
  recordCreditExpense: (expenseId: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const expense = state.expenses.find(e => e.id === expenseId);
    if (!expense) {
      set({ lastNotice: 'Expense not found' });
      return false;
    }
    const vendor = state.parties.find(p => p.id === expense.vendor)?.name ?? 'Unknown';
    const je = journalFromCreditExpense(expense, vendor, state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'Credit expense journal recorded',
    });
    return true;
  },

  recordFixedAssetPurchase: (assetName: string, amount: number, isCredit: boolean) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'expenses.manage')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromFixedAsset(assetName, amount, new Date().toISOString().slice(0, 10), state.currentUser?.name ?? 'system', isCredit);
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'Fixed asset purchase recorded: ' + assetName,
    });
    return true;
  },

  recordFullCreditNote: (saleId: string, amount: number, reason: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'sales.create')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const sale = state.sales.find(s => s.id === saleId);
    if (!sale) {
      set({ lastNotice: 'Sale not found' });
      return false;
    }
    const entries = journalFromCreditNoteFull(sale, amount, reason, state.currentUser?.name ?? 'system', state.inventory);
    if (entries.length === 0) {
      set({ lastNotice: 'Could not create credit note entries' });
      return false;
    }
    set({
      journalEntries: [...state.journalEntries, ...entries],
      lastNotice: 'Credit note recorded: ' + reason,
    });
    return true;
  },

  recordFullDebitNote: (purchaseId: string, amount: number, reason: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'purchases.manage')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const purchase = state.purchases.find(p => p.id === purchaseId);
    if (!purchase) {
      set({ lastNotice: 'Purchase not found' });
      return false;
    }
    const entries = journalFromDebitNoteFull(purchase, amount, reason, state.currentUser?.name ?? 'system', state.inventory);
    if (entries.length === 0) {
      set({ lastNotice: 'Could not create debit note entries' });
      return false;
    }
    set({
      journalEntries: [...state.journalEntries, ...entries],
      lastNotice: 'Debit note recorded: ' + reason,
    });
    return true;
  },

  recordCapitalIntroduction: (amount: number, source: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromCapitalIntro(amount, source, new Date().toISOString().slice(0, 10), state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'Capital introduction recorded: ' + source,
    });
    return true;
  },

  recordOwnerDrawings: (amount: number, purpose: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromDrawings(amount, purpose, new Date().toISOString().slice(0, 10), state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'Owner drawings recorded: ' + purpose,
    });
    return true;
  },

  postInterestAccrual: (amount: number, note: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromInterestAccrual(amount, note, new Date().toISOString().slice(0, 10), state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'Interest accrual posted: ' + note,
    });
    return true;
  },

  postGeneralAccrual: (amount: number, expenseCategory: string, note: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromGeneralAccrual(expenseCategory, amount, new Date().toISOString().slice(0, 10), state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'General accrual posted: ' + note,
    });
    return true;
  },

  recordLoanReceived: (lender: string, amount: number, date: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromLoan(lender, amount, date, state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'Loan received: ' + lender + ' - ' + amount,
    });
    return true;
  },

  recordLoanPayment: (amount: number, principal: number, interest: number, date: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromLoanRepayment(amount, principal, interest, date, state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, ...je],
      lastNotice: 'Loan payment recorded: principal ' + principal + ', interest ' + interest,
    });
    return true;
  },

  recordBadDebt: (amount: number, debtorName: string) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const je = journalFromBadDebt(amount, debtorName, new Date().toISOString().slice(0, 10), state.currentUser?.name ?? 'system');
    set({
      journalEntries: [...state.journalEntries, je],
      lastNotice: 'Bad debt written off: ' + debtorName + ' - ' + amount,
    });
    return true;
  },

  addLoan: (loanData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const loan: Loan = { ...loanData, id: makeId('LN'), createdBy: user, createdAt: nowStamp() };
    set({ loans: [loan, ...state.loans], lastNotice: 'Loan added: ' + loan.lender });
    return loan;
  },

  updateLoan: (loanId, patch) => {
    const state = get();
    set({
      loans: state.loans.map(l => l.id === loanId ? { ...l, ...patch, updatedAt: nowStamp() } : l),
      lastNotice: 'Loan updated',
    });
  },

  recordLoanPaymentSchedule: (loanId, installmentNo, amount, interest, principal) => {
    const state = get();
    const schedule: LoanRepaymentSchedule = {
      id: makeId('LNSCH'),
      loanId, installmentNo, dueDate: today(), principal, interest, total: amount, status: 'Paid', paidDate: today(),
    };
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) { set({ lastNotice: 'Loan not found' }); return false; }
    set({
      loanSchedules: [...state.loanSchedules, schedule],
      loans: state.loans.map(l =>
        l.id === loanId ? { ...l, outstanding: Math.max(0, l.outstanding - principal), paidEMIs: l.paidEMIs + 1 } : l
      ),
      lastNotice: 'Loan payment recorded for ' + loan.lender,
    });
    return true;
  },

  addFiscalPeriod: (periodData) => {
    const state = get();
    const period: FiscalPeriod = { ...periodData, id: makeId('FP') };
    set({ fiscalPeriods: [...state.fiscalPeriods, period], lastNotice: 'Period added: ' + period.label });
    return period;
  },

  closeFiscalPeriod: (periodId) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    set({
      fiscalPeriods: state.fiscalPeriods.map(p =>
        p.id === periodId ? { ...p, status: 'Closed' as PeriodStatus, closedAt: nowStamp(), closedBy: user } : p
      ),
      lastNotice: 'Period closed',
    });
    return true;
  },

  openFiscalPeriod: (periodId) => {
    const state = get();
    set({
      fiscalPeriods: state.fiscalPeriods.map(p =>
        p.id === periodId ? { ...p, status: 'Open' as PeriodStatus, closedAt: undefined, closedBy: undefined } : p
      ),
      lastNotice: 'Period reopened',
    });
    return true;
  },

  deleteFiscalPeriod: (periodId) => {
    const state = get();
    set({ fiscalPeriods: state.fiscalPeriods.filter(p => p.id !== periodId), lastNotice: 'Period deleted' });
    return true;
  },

  addQuote: (quoteData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const items = quoteData.items || [];
    const subtotal = quoteData.subtotal ?? items.reduce((s: number, i: QuoteItem) => s + i.amount, 0);
    const quote: Quote = {
      ...quoteData, id: makeId('QT'), subtotal, createdBy: user, createdAt: nowStamp(),
      status: quoteData.status || 'Draft',
      quoteNo: quoteData.quoteNo || 'QT-' + Date.now().toString().slice(-6),
    };
    set({ quotes: [...state.quotes, quote], lastNotice: 'Quote created: ' + quote.quoteNo });
    return quote;
  },

  updateQuote: (quoteId, patch) => {
    const state = get();
    set({
      quotes: state.quotes.map(q => q.id === quoteId ? { ...q, ...patch, updatedAt: nowStamp() } : q),
      lastNotice: 'Quote updated',
    });
  },

  deleteQuote: (quoteId) => {
    const state = get();
    set({ quotes: state.quotes.filter(q => q.id !== quoteId), lastNotice: 'Quote deleted' });
    return true;
  },

  convertQuoteToSO: (quoteId) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const quote = state.quotes.find(q => q.id === quoteId);
    if (!quote) { set({ lastNotice: 'Quote not found' }); return null; }
    const so: SalesOrderRecord = {
      id: makeId('SO'), orderNo: 'SO-' + Date.now().toString().slice(-6), quoteId: quote.id,
      customerName: quote.customerName, customerContact: quote.customerContact,
      orderDate: today(), deliveryDate: '', status: 'Draft',
      items: quote.items.map(i => ({ ...i, deliveredQty: 0 })),
      subtotal: quote.subtotal, discountTotal: 0, taxTotal: 0, total: quote.total,
      notes: 'Converted from Quote ' + quote.quoteNo, createdBy: user, createdAt: nowStamp(),
    };
    set({
      salesOrders: [...state.salesOrders, so],
      quotes: state.quotes.map(q => q.id === quoteId ? { ...q, status: 'Converted' as QuoteStatus, convertedToSO: so.id } : q),
      lastNotice: 'Quote converted to Sales Order: ' + so.orderNo,
    });
    return so.id;
  },

  addSalesOrder: (soData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const so: SalesOrderRecord = {
      ...soData, id: makeId('SO'), createdBy: user, createdAt: nowStamp(),
      orderNo: soData.orderNo || 'SO-' + Date.now().toString().slice(-6),
    };
    set({ salesOrders: [...state.salesOrders, so], lastNotice: 'Sales Order created: ' + so.orderNo });
    return so;
  },

  updateSalesOrder: (soId, patch) => {
    const state = get();
    set({
      salesOrders: state.salesOrders.map(s => s.id === soId ? { ...s, ...patch, updatedAt: nowStamp() } : s),
      lastNotice: 'Sales Order updated',
    });
  },

  deleteSalesOrder: (soId) => {
    const state = get();
    set({ salesOrders: state.salesOrders.filter(s => s.id !== soId), lastNotice: 'Sales Order deleted' });
    return true;
  },

  convertSOToInvoice: (soId) => {
    const state = get();
    const so = state.salesOrders.find(s => s.id === soId);
    if (!so) { set({ lastNotice: 'Sales Order not found' }); return null; }
    const invoiceNo = 'INV-' + Date.now().toString().slice(-6);
    const sale = {
      id: makeId('SALE'), customerId: so.customerName, customer: so.customerName,
      customerContact: so.customerContact, products: '', items: so.items.map(i => ({
        productId: i.productId, productName: i.productName, quantity: i.quantity,
        unitPrice: i.rate, discount: 0, tax: 0,
      })), amount: so.total, payment: 'Credit' as const, status: 'Pending' as const,
      date: today(), createdBy: state.currentUser?.name ?? 'system', auditTrail: [],
      invoiceNo, deletedAt: undefined,
      businessId: undefined, currency: undefined, exchangeRate: undefined,
      priceLevelId: undefined, priceLevelName: undefined, subtotal: so.subtotal,
      discountTotal: 0, taxTotal: 0, taxableAmount: 0, vatAmount: 0,
      invoiceType: 'Tax Invoice' as const, buyerPan: undefined,
      billingAddressId: undefined, shippingAddressId: undefined, creditDueDate: undefined,
      creditClearedAt: undefined, notes: 'From SO: ' + so.orderNo, createdAt: nowStamp(),
      updatedAt: undefined,
    };
    set({
      sales: [...state.sales, sale],
      salesOrders: state.salesOrders.map(s => s.id === soId ? { ...s, status: 'Invoiced' as SalesOrderStatus, invoiceId: sale.id } : s),
      lastNotice: 'Sales Order converted to Invoice: ' + invoiceNo,
    });
    return sale.id;
  },

  addDeliveryNote: (dnData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const dn: DeliveryNote = {
      ...dnData, id: makeId('DN'), createdBy: user, createdAt: nowStamp(),
      dnNo: dnData.dnNo || 'DN-' + Date.now().toString().slice(-6),
    };
    set({ deliveryNotes: [...state.deliveryNotes, dn], lastNotice: 'Delivery Note created: ' + dn.dnNo });
    return dn;
  },

  updateDeliveryNote: (dnId, patch) => {
    const state = get();
    set({
      deliveryNotes: state.deliveryNotes.map(d => d.id === dnId ? { ...d, ...patch, updatedAt: nowStamp() } : d),
      lastNotice: 'Delivery Note updated',
    });
  },

  deleteDeliveryNote: (dnId) => {
    const state = get();
    set({ deliveryNotes: state.deliveryNotes.filter(d => d.id !== dnId), lastNotice: 'Delivery Note deleted' });
    return true;
  },

  addPurchaseOrder: (poData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const po: PurchaseOrderRecord = {
      ...poData, id: makeId('PO'), createdBy: user, createdAt: nowStamp(),
      poNo: poData.poNo || 'PO-' + Date.now().toString().slice(-6),
    };
    set({ purchaseOrders: [...state.purchaseOrders, po], lastNotice: 'PO created: ' + po.poNo });
    return po;
  },

  updatePurchaseOrder: (poId, patch) => {
    const state = get();
    set({
      purchaseOrders: state.purchaseOrders.map(p => p.id === poId ? { ...p, ...patch, updatedAt: nowStamp() } : p),
      lastNotice: 'Purchase Order updated',
    });
  },

  deletePurchaseOrder: (poId) => {
    const state = get();
    set({ purchaseOrders: state.purchaseOrders.filter(p => p.id !== poId), lastNotice: 'PO deleted' });
    return true;
  },

  receivePurchaseOrder: (poId, receivedItems) => {
    const state = get();
    const po = state.purchaseOrders.find(p => p.id === poId);
    if (!po) { set({ lastNotice: 'PO not found' }); return false; }
    const updatedItems = po.items.map(item => {
      const received = receivedItems.find(r => r.productId === item.productId);
      return received ? { ...item, receivedQty: (item.receivedQty || 0) + received.receivedQty } : item;
    });
    const allReceived = updatedItems.every(i => i.receivedQty >= i.quantity);
    const partiallyReceived = updatedItems.some(i => i.receivedQty > 0);
    const status: POStatus = allReceived ? 'Received' : partiallyReceived ? 'Partially Received' : 'Sent';
    set({
      purchaseOrders: state.purchaseOrders.map(p => p.id === poId ? { ...p, items: updatedItems, status } : p),
      lastNotice: 'PO updated: ' + po.poNo + ' (' + status + ')',
    });
    return true;
  },

  addPurchaseRequisition: (prData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const pr: PurchaseRequisitionRecord = {
      ...prData, id: makeId('PR'), createdBy: user, createdAt: nowStamp(),
      prNo: prData.prNo || 'PR-' + Date.now().toString().slice(-6),
    };
    set({ purchaseRequisitions: [...state.purchaseRequisitions, pr], lastNotice: 'PR created: ' + pr.prNo });
    return pr;
  },

  updatePurchaseRequisition: (prId, patch) => {
    const state = get();
    set({
      purchaseRequisitions: state.purchaseRequisitions.map(p => p.id === prId ? { ...p, ...patch, updatedAt: nowStamp() } : p),
      lastNotice: 'PR updated',
    });
  },

  deletePurchaseRequisition: (prId) => {
    const state = get();
    set({ purchaseRequisitions: state.purchaseRequisitions.filter(p => p.id !== prId), lastNotice: 'PR deleted' });
    return true;
  },

  convertPRToPO: (prId) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const pr = state.purchaseRequisitions.find(p => p.id === prId);
    if (!pr) { set({ lastNotice: 'PR not found' }); return null; }
    const po: PurchaseOrderRecord = {
      id: makeId('PO'), poNo: 'PO-' + Date.now().toString().slice(-6), supplierName: '',
      supplierContact: '', orderDate: today(), expectedDate: '',
      items: pr.items.map(i => ({
        productId: i.productId, productName: i.productName, quantity: i.quantity,
        unit: i.unit, rate: i.estimatedCost, amount: i.quantity * i.estimatedCost, receivedQty: 0,
      })),
      subtotal: pr.totalEstimated, discountTotal: 0, taxTotal: 0, total: pr.totalEstimated,
      status: 'Draft', notes: 'From PR: ' + pr.prNo, createdBy: user, createdAt: nowStamp(),
    };
    set({
      purchaseOrders: [...state.purchaseOrders, po],
      purchaseRequisitions: state.purchaseRequisitions.map(p =>
        p.id === prId ? { ...p, status: 'Converted' as const, convertedToPO: po.id } : p
      ),
      lastNotice: 'PR converted to PO: ' + po.poNo,
    });
    return po.id;
  },

  addBranch: (branchData) => {
    const state = get();
    const branch: Branch = { ...branchData, id: makeId('BR'), createdAt: nowStamp() };
    set({ branches: [...state.branches, branch], lastNotice: 'Branch added: ' + branch.name });
    return branch;
  },

  updateBranch: (branchId, patch) => {
    const state = get();
    set({ branches: state.branches.map(b => b.id === branchId ? { ...b, ...patch } : b), lastNotice: 'Branch updated' });
  },

  deleteBranch: (branchId) => {
    const state = get();
    set({ branches: state.branches.filter(b => b.id !== branchId), lastNotice: 'Branch deleted' });
    return true;
  },

  addDepartment: (deptData) => {
    const state = get();
    const dept: Department = { ...deptData, id: makeId('DEPT'), createdAt: nowStamp() };
    set({ departments: [...state.departments, dept], lastNotice: 'Department added: ' + dept.name });
    return dept;
  },

  updateDepartment: (deptId, patch) => {
    const state = get();
    set({ departments: state.departments.map(d => d.id === deptId ? { ...d, ...patch } : d), lastNotice: 'Department updated' });
  },

  deleteDepartment: (deptId) => {
    const state = get();
    set({ departments: state.departments.filter(d => d.id !== deptId), lastNotice: 'Department deleted' });
    return true;
  },

  addCostCenterRecord: (ccData) => {
    const state = get();
    const cc: CostCenterRecord = { ...ccData, id: makeId('CC'), createdAt: nowStamp() };
    set({ costCenterRecords: [...state.costCenterRecords, cc], lastNotice: 'Cost Center added: ' + cc.name });
    return cc;
  },

  updateCostCenterRecord: (ccId, patch) => {
    const state = get();
    set({ costCenterRecords: state.costCenterRecords.map(c => c.id === ccId ? { ...c, ...patch } : c), lastNotice: 'Cost Center updated' });
  },

  deleteCostCenterRecord: (ccId) => {
    const state = get();
    set({ costCenterRecords: state.costCenterRecords.filter(c => c.id !== ccId), lastNotice: 'Cost Center deleted' });
    return true;
  },

  addEmployee: (emp) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return null as any;
    }
    const employee: Employee = {
      ...emp,
      id: makeId('EMP'),
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
    };
    set({
      employees: [employee, ...state.employees],
      lastNotice: 'Employee added: ' + employee.name,
    });
    return employee;
  },

  updateEmployee: (employeeId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
      return;
    }
    set({
      employees: state.employees.map(e =>
        e.id === employeeId ? { ...e, ...patch, updatedAt: nowStamp() } : e
      ),
      lastNotice: 'Employee updated',
    });
  },

  deleteEmployee: (employeeId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    set({
      employees: state.employees.filter(e => e.id !== employeeId),
      lastNotice: 'Employee deleted',
    });
    return true;
  },

  addSalaryStructure: (structure) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return null as any;
    }
    const record: SalaryStructure = {
      ...structure,
      id: makeId('SALSTR'),
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
    };
    set({
      salaryStructures: [...state.salaryStructures, record],
      lastNotice: 'Salary structure saved',
    });
    return record;
  },

  createPayrollRun: (periodStart, periodEnd, paymentDate) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return null as any;
    }
    const activeEmployees = state.employees.filter(e => e.status === 'Active' || e.status === 'On Leave');
    if (activeEmployees.length === 0) {
      set({ lastNotice: 'No active employees to run payroll' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return null as any;
    }
    const entries: PayrollEntry[] = activeEmployees.map((e, i) => {
      const grossPay = e.basicSalary + e.allowances;
      const tdsAmount = e.taxRegime === 'With TDS' ? Math.round(grossPay * e.tdsRate / 100) : 0;
      const netPay = Math.max(0, grossPay - e.deductions - tdsAmount);
      return {
        id: makeId('PE'),
        employeeId: e.id,
        employeeName: e.name,
        employeeCode: e.code,
        department: e.department,
        designation: e.designation,
        bankName: e.bankName,
        bankAccount: e.bankAccount,
        pan: e.pan,
        basicSalary: e.basicSalary,
        allowances: e.allowances,
        deductions: e.deductions,
        tdsDeduction: tdsAmount,
        grossPay,
        netPay,
        workingDays: 26,
        absentDays: 0,
        overtimeHours: 0,
        overtimeAmount: 0,
        notes: '',
      };
    });
    const totalGross = entries.reduce((s, e) => s + e.grossPay, 0);
    const totalDed = entries.reduce((s, e) => s + e.deductions, 0);
    const totalTds = entries.reduce((s, e) => s + e.tdsDeduction, 0);
    const totalNet = entries.reduce((s, e) => s + e.netPay, 0);
    const run: PayrollRun = {
      id: makeId('PR'),
      period: periodStart + ' to ' + periodEnd,
      periodStart,
      periodEnd,
      paymentDate: paymentDate || periodEnd,
      status: 'Draft',
      totalGrossPay: totalGross,
      totalDeductions: totalDed,
      totalTds: totalTds,
      totalNetPay: totalNet,
      employeeCount: entries.length,
      entries,
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
    };
    set({
      payrollRuns: [run, ...state.payrollRuns],
      lastNotice: 'Payroll run created: ' + run.period,
    });
    return run;
  },

  approvePayrollRun: (runId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    set({
      payrollRuns: state.payrollRuns.map(r =>
        r.id === runId
          ? { ...r, status: 'Approved' as PayrollStatus, approvedBy: state.currentUser?.name ?? 'system', approvedAt: nowStamp() }
          : r
      ),
      lastNotice: 'Payroll run approved',
    });
    return true;
  },

  markPayrollPaid: (runId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const run = state.payrollRuns.find(r => r.id === runId);
    if (!run) { set({ lastNotice: 'Payroll run not found' }); return false; }
    const salaryJE: JournalEntry = {
      id: makeId('JRN'),
      date: run.paymentDate,
      source: 'Payment',
      sourceId: run.id,
      memo: 'Salary accrued: ' + run.period,
      locked: false,
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-salary-expense', accountName: 'Salary Expense', debit: run.totalGrossPay, credit: 0 },
        { accountId: 'acct-salary-payable', accountName: 'Salary Payable', debit: 0, credit: run.totalGrossPay },
      ],
    };
    const paymentJE: JournalEntry = {
      id: makeId('JRN'),
      date: run.paymentDate,
      source: 'Payment',
      sourceId: run.id,
      memo: 'Salary paid: ' + run.period,
      locked: false,
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-salary-payable', accountName: 'Salary Payable', debit: run.totalNetPay, credit: 0 },
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: run.totalNetPay },
      ],
    };
    set({
      payrollRuns: state.payrollRuns.map(r =>
        r.id === runId ? { ...r, status: 'Paid' as PayrollStatus } : r
      ),
      journalEntries: [...state.journalEntries, salaryJE, paymentJE],
      lastNotice: 'Payroll marked as paid: ' + run.period,
    });
    return true;
  },

  deletePayrollRun: (runId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    set({
      payrollRuns: state.payrollRuns.filter(r => r.id !== runId),
      lastNotice: 'Payroll run deleted',
    });
    return true;
  },

});