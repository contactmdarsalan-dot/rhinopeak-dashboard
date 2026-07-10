// Shared helper functions extracted from dataSlice.ts
import { defaultExpenseCategories } from './uiSlice';
export { defaultExpenseCategories };
import type { InventoryProduct, Expense, StockStatus, PlanType, WorkspaceRole, UserRole, PermissionKey, SaleLineItem, SaleStatus, CustomerSegment, Customer, Sale, CreditLedgerEntry, PartyLedgerEntry, Party, CashBankAccount, MoneyMovement, JournalEntry, Purchase, GRN, GDN, WorkOrder, AuditLog, InventoryMovement } from '@/lib/domain';
import type { AppState } from '../index';
import { daysBetween } from '@/lib/utils';
import { isPaidPlan } from '@/lib/domain';



export const defaultInventoryCategories = ['General'];

export const seedAccounts = [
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

export function inventoryCategoriesFrom(categories: string[], inventory: InventoryProduct[] = []) {
  const names = [...defaultInventoryCategories, ...categories, ...inventory.map((product) => product.category)]
    .map((name) => name.trim())
    .filter(Boolean);
  return Array.from(new Map(names.map((name) => [name.toLowerCase(), name])).values())
    .sort((a, b) => a.localeCompare(b));
}

export function expenseCategoriesFrom(categories: string[], expenses: Expense[] = []) {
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

export function nowStamp() {
  return new Date().toLocaleString('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

export function saleTotal(items: SaleLineItem[], status: SaleStatus) {
  if (status === 'Refunded') return 0;
  return items.reduce((sum, item) => {
    return sum + item.quantity * item.unitPrice - item.discount + item.tax;
  }, 0);
}

export function addAudit(state: AppState, action: string, module: string, detail: string, meta?: { amount?: number; referenceNo?: string; entityType?: string; entityId?: string }): AuditLog[] {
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

export function segmentCustomer(totalSpent: number, orders: number, lastOrder: string): CustomerSegment {
  if (totalSpent >= 200000 || orders >= 6) return 'VIP';
  if (daysBetween(lastOrder, today()) > 21) return 'At-Risk';
  if (orders >= 3) return 'Regular';
  return 'Occasional';
}

export function recalculateCustomers(customers: Customer[], sales: Sale[]): Customer[] {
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

export function creditBalanceFor(customerId: string, ledger: CreditLedgerEntry[]) {
  return ledger
    .filter((entry) => entry.customerId === customerId)
    .reduce((sum, entry) => {
      if (entry.type === 'Payment Received') return sum - entry.amount;
      return sum + entry.amount;
    }, 0);
}

export function applyCreditBalances(customers: Customer[], ledger: CreditLedgerEntry[]): Customer[] {
  return customers.map((customer) => ({
    ...customer,
    balance: Math.max(0, creditBalanceFor(customer.id, ledger)),
  }));
}

export function partyBalanceFor(partyId: string, ledger: PartyLedgerEntry[]) {
  return ledger
    .filter((entry) => entry.partyId === partyId)
    .reduce((sum, entry) => {
      const signed = entry.type === 'Payment Received' || entry.type === 'Payment Paid'
        ? -entry.amount
        : entry.amount;
      return sum + signed;
    }, 0);
}

export function applyPartyBalances(parties: Party[], ledger: PartyLedgerEntry[]): Party[] {
  return parties.map((party) => ({
    ...party,
    balance: Math.max(0, party.openingBalance + partyBalanceFor(party.id, ledger)),
  }));
}

export function applyCashBankBalance(accounts: CashBankAccount[], movement: MoneyMovement): CashBankAccount[] {
  return accounts.map((account) => {
    if (account.id !== movement.accountId) return account;
    const positive = movement.type === 'Receipt' || movement.type === 'Deposit';
    const negative = movement.type === 'Payment' || movement.type === 'Withdrawal';
    const delta = positive ? movement.amount : negative ? -movement.amount : 0;
    return { ...account, balance: Math.max(0, account.balance + delta), updatedAt: nowStamp() };
  });
}

export function journalFromSale(sale: Sale): JournalEntry {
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

export function journalFromPurchase(purchase: Purchase): JournalEntry {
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

export function journalFromSaleCOGS(sale: Sale): JournalEntry | null {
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

export function journalFromMoneyMovement(movement: MoneyMovement): JournalEntry | null {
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

export function journalFromContra(movement: MoneyMovement, fromAccount: CashBankAccount, toAccount: CashBankAccount): JournalEntry {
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

export function journalFromExpense(expense: Expense): JournalEntry {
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

export function journalFromStockMovement(movement: InventoryMovement, product: InventoryProduct, user: string): JournalEntry | null {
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

export function journalFromGRN(grn: GRN, inventory: InventoryProduct[]): JournalEntry | null {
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

export function journalFromGDN(gdn: GDN, inventory: InventoryProduct[]): JournalEntry | null {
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

export function journalFromWorkOrder(wo: WorkOrder, inventory: InventoryProduct[], createdBy: string): JournalEntry | null {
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

export function applyInventoryDelta(inventory: InventoryProduct[], productId: string, delta: number): InventoryProduct[] {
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

export function activeMonthSalesCount(sales: Sale[]) {
  const month = today().slice(0, 7);
  return sales.filter((sale) => !sale.deletedAt && sale.date.startsWith(month)).length;
}

