// @ts-nocheck
import { addAudit, nowStamp, makeId, roleCan, seedAccounts, expenseCategoriesFrom, journalFromExpense, journalFromMoneyMovement, journalFromContra, applyCashBankBalance, reverseJournalEntry, defaultExpenseCategories } from './dataHelpers';
import { createExpenseInBackend, patchExpenseInBackend, deleteExpenseInBackend, createExpenseCategoryInBackend, patchExpenseCategoryInBackend, deleteExpenseCategoryInBackend, createCashBankAccountInBackend, patchCashBankAccountInBackend, deleteCashBankAccountInBackend, createMoneyMovementInBackend, patchMoneyMovementInBackend, deleteMoneyMovementInBackend, createReportInBackend, patchReportInBackend, deleteReportInBackend, closePeriodInBackend } from '@/lib/api';
import { journalFromCreditExpense, journalFromFixedAsset, journalFromCreditNoteFull, journalFromDebitNoteFull, journalFromCapitalIntro, journalFromDrawings, journalFromInterestAccrual, journalFromGeneralAccrual, journalFromLoan, journalFromLoanRepayment, journalFromBadDebt } from '@/lib/accountingTransactions';
import { isPaidPlan } from '@/lib/domain';
import type { Sale, Purchase, Customer, Supplier, Expense, CashBankAccount, MoneyMovement, InventoryProduct, GeneratedReport, FiscalPeriod, JournalEntry } from '@/lib/domain';

export const createAccountingSlice = (set: SetFn, get: GetFn) => ({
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
  reports: [],
  auditLogs: [],
  loans: [],
  loanSchedules: [],
  fiscalPeriods: [],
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
  recordSalaryPayment: (employeeName, amount, date) => {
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
});
