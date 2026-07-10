import type { StateCreator } from 'zustand';
import type { BackendBootstrap } from '@/lib/api';
import {
  isPaidPlan,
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
  type PurchaseStatus,
  type ReminderLog,
  type ReminderTemplate,
  type ReportTemplate,
  type Sale,
  type SaleStatus,
  type SupportTicket,
  type Supplier,
  type SyncOperation,
  type TeamMember,
  type UserRole,
  type WorkspaceRole,
  type Employee,
  type SalaryStructure,
  type PayrollRun,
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
} from '@/lib/domain';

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

import {
  roleCan, nowStamp, makeId, addAudit,
  expenseCategoriesFrom, inventoryCategoriesFrom,
  applyCreditBalances, applyPartyBalances,
} from './dataHelpers';
import { getDefaultInventoryCategories } from '@/lib/industryCategories';
import type { IndustryDTO, PluginDefinitionDTO, InstalledPluginDTO } from '@/lib/api';

export { getStockStatus, canUseProFeature, permissionsForRole, roleCan, reverseJournalEntry, defaultExpenseCategories } from './dataHelpers';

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
  industries: IndustryDTO[];
  availablePlugins: PluginDefinitionDTO[];
  installedPlugins: InstalledPluginDTO[];
  industryModules: string[];
  industryCategories: string[];
  refreshInstalledPlugins: () => Promise<void>;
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

import { createSalesSlice } from './salesSlice';
import { createPurchasesSlice } from './purchasesSlice';
import { createInventorySlice } from './inventorySlice';
import { createAccountingSlice } from './accountingSlice';
import { createPartiesSlice } from './partiesSlice';
import { createCommunicationsSlice } from './communicationsSlice';
import { createSettingsSlice } from './settingsSlice';
import { createHrSlice } from './hrSlice';
import { createAdminSlice } from './adminSlice';

export const createDataSlice: StateCreator<AppState, [], [], DataSlice> = (set, get) => ({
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
  industries: [],
  availablePlugins: [],
  installedPlugins: [],
  industryModules: [],
  industryCategories: [],
  refreshInstalledPlugins: async () => {
    try {
      const { fetchInstalledPlugins } = await import('@/lib/api');
      const plugins = await fetchInstalledPlugins();
      set({ installedPlugins: plugins });
    } catch {
      // Silently fail — plugins just won't refresh
    }
  },
  hydrateFromBackend: (payload) => set((state) => {
    const syncedMember = payload.teamMembers.find((member) => member.email.toLowerCase() === state.currentUser.email.toLowerCase());
    return {
      plan: payload.plan ?? state.plan,
      billingCycle: payload.billingCycle ?? state.billingCycle,
      trialEndsAt: payload.trialEndsAt ?? state.trialEndsAt,
      businesses: payload.businesses,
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
      inventoryCategories: (() => {
        const bizCategory = payload.businesses?.[0]?.category;
        const incoming = [...(state.inventoryCategories ?? []), ...(payload.inventoryCategories ?? [])];
        const merged = inventoryCategoriesFrom(incoming, payload.inventory);
        if (merged.length <= 1 && bizCategory) {
          return getDefaultInventoryCategories(bizCategory);
        }
        return merged;
      })(),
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
      industries: payload.industries ?? state.industries,
      availablePlugins: payload.pluginDefinitions ?? state.availablePlugins,
      installedPlugins: payload.installedPlugins ?? state.installedPlugins,
      industryModules: payload.industryModules ?? state.industryModules,
      industryCategories: payload.industryCategories ?? state.industryCategories,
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
      auditLogs: addAudit(state, 'Added business', 'Settings', name + ' was added to the account.'),
      lastNotice: name + ' added.',
    }));
    return true;
  },

  // Domain slices
  ...createSalesSlice(set, get),
  ...createPurchasesSlice(set, get),
  ...createInventorySlice(set, get),
  ...createAccountingSlice(set, get),
  ...createPartiesSlice(set, get),
  ...createCommunicationsSlice(set, get),
  ...createSettingsSlice(set, get),
  ...createHrSlice(set, get),
  ...createAdminSlice(set, get),
} as DataSlice);
