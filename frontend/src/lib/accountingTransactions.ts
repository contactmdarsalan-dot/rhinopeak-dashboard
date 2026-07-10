/**
 * accountingTransactions.ts - Phase 2: Missing Transaction Types
 * Pure frontend functions that create JournalEntry objects for every
 * missing double-entry scenario from the 34-point accounting blueprint.
 */

import type { JournalEntry, Sale, Purchase, Expense, SaleLineItem, PurchaseLineItem } from './domain';

interface InventoryItem { id: string; costPrice: number; }
interface ReturnItem { productId: string; qty: number; costPrice: number; }

let _idCounter = Date.now();
function makeId(prefix: string) {
  _idCounter += 1;
  return prefix + '-' + String(_idCounter).slice(-6);
}

function nowStamp() {
  return new Date().toLocaleString('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

function today() {
  return new Date().toISOString().slice(0, 10);
}


// ──────────────────────────────────────────────
// 1. Credit Expense Purchase
//    Dr Expense, Dr VAT Input, Cr Accounts Payable
//    (Blueprint #2: Purchase of Expense on Credit)
// ──────────────────────────────────────────────

export function journalFromCreditExpense(
  expense: Expense,
  vendor: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date: expense.date,
    source: 'Expense',
    sourceId: expense.id,
    memo: 'Credit expense: ' + expense.category + ' - ' + vendor,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-expenses', accountName: 'Operating Expenses', debit: Math.max(0, expense.amount - expense.taxAmount), credit: 0 },
      { accountId: 'acct-vat', accountName: 'VAT Input', debit: expense.taxAmount, credit: 0 },
      { accountId: 'acct-ap', accountName: 'Accounts Payable', debit: 0, credit: expense.amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 2. Fixed Asset Purchase
//    Dr Fixed Assets, Cr Cash/AP
//    (Blueprint #3: Purchase of Fixed Asset on Credit)
// ──────────────────────────────────────────────

export function journalFromFixedAsset(
  assetName: string,
  amount: number,
  date: string,
  createdBy: string,
  isCredit: boolean,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'FA-' + Date.now(),
    memo: 'Fixed Asset Purchase: ' + assetName + ' - ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-fixed-assets', accountName: 'Fixed Assets', debit: amount, credit: 0 },
      { accountId: isCredit ? 'acct-ap' : 'acct-cash', accountName: isCredit ? 'Accounts Payable' : 'Cash / Bank', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 3. Full Credit Note with inventory return
//    Dr Sales Returns, Cr AR + Dr Inventory, Cr COGS
//    (Blueprint #23: Credit Notes)
// ──────────────────────────────────────────────

export function journalFromCreditNoteFull(
  sale: Sale,
  returnAmount: number,
  reason: string,
  createdBy: string,
  inventory: InventoryItem[],
): JournalEntry[] {
  const entries: JournalEntry[] = [];
  entries.push({
    id: makeId('JRN'),
    date: today(),
    source: 'Sale',
    sourceId: sale.id,
    memo: 'Credit Note: ' + (sale.invoiceNo ?? sale.id) + ' - ' + sale.customer + ' (' + returnAmount + ')',
    locked: false,
    createdBy: sale.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-sales-return', accountName: 'Sales Returns', debit: returnAmount, credit: 0 },
      { accountId: 'acct-ar', accountName: 'Accounts Receivable', debit: 0, credit: returnAmount },
    ],
  });
  const ratio = sale.amount > 0 ? returnAmount / sale.amount : 0;
  const returnItems: ReturnItem[] = (sale.items ?? []).map((item: SaleLineItem): ReturnItem => ({
    productId: item.productId,
    qty: Math.round((item.quantity || 0) * ratio * 100) / 100,
    costPrice: (inventory ?? []).find((p: InventoryItem) => p.id === item.productId)?.costPrice || 0,
  })).filter((item: ReturnItem) => item.qty > 0);
  const totalCOGS = returnItems.reduce(function(sum: number, item: ReturnItem) { return sum + item.qty * item.costPrice; }, 0);
  if (totalCOGS > 0) {
    entries.push({
      id: makeId('JRN'),
      date: today(),
      source: 'Sale',
      sourceId: sale.id,
      memo: 'COGS Reversal: Credit Note ' + (sale.invoiceNo ?? sale.id),
      locked: false,
      createdBy: sale.createdBy,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-inventory', accountName: 'Inventory', debit: 0, credit: totalCOGS },
        { accountId: 'acct-cogs', accountName: 'Cost of Sales', debit: 0, credit: totalCOGS },
      ],
    });
  }
  return entries;
}

// ──────────────────────────────────────────────
// 4. Full Debit Note with inventory return
//    Dr AP, Cr Purchase Returns + inventory adjustment
//    (Blueprint #24: Supplier Debit/Credit Notes)
// ──────────────────────────────────────────────

export function journalFromDebitNoteFull(
  purchase: Purchase,
  returnAmount: number,
  reason: string,
  createdBy: string,
  inventory: InventoryItem[],
): JournalEntry[] {
  const entries: JournalEntry[] = [];
  entries.push({
    id: makeId('JRN'),
    date: today(),
    source: 'Purchase',
    sourceId: purchase.id,
    memo: 'Debit Note: ' + purchase.billNo + ' - ' + purchase.supplierName + ' (' + returnAmount + ')',
    locked: false,
    createdBy: purchase.createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-ap', accountName: 'Accounts Payable', debit: returnAmount, credit: 0 },
      { accountId: 'acct-purchase-return', accountName: 'Purchase Returns', debit: 0, credit: returnAmount },
    ],
  });
  const ratio = purchase.amount > 0 ? returnAmount / purchase.amount : 0;
  const returnItems: ReturnItem[] = (purchase.items ?? []).map((item: PurchaseLineItem): ReturnItem => ({
    productId: item.productId,
    qty: Math.round((item.quantity || 0) * ratio * 100) / 100,
    costPrice: (inventory ?? []).find((p: InventoryItem) => p.id === item.productId)?.costPrice || 0,
  })).filter((item: ReturnItem) => item.qty > 0);
  const totalCOGS = returnItems.reduce(function(sum: number, item: ReturnItem) { return sum + item.qty * item.costPrice; }, 0);
  if (totalCOGS > 0) {
    entries.push({
      id: makeId('JRN'),
      date: today(),
      source: 'Purchase',
      sourceId: purchase.id,
      memo: 'Inventory Return: Debit Note ' + purchase.billNo,
      locked: false,
      createdBy: purchase.createdBy,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-ap', accountName: 'Accounts Payable', debit: totalCOGS, credit: 0 },
        { accountId: 'acct-inventory', accountName: 'Inventory', debit: totalCOGS, credit: 0 },
      ],
    });
  }
  return entries;
}

// ──────────────────────────────────────────────
// 5. Owner Capital Introduction
//    Dr Cash, Cr Capital Introduction
//    (Blueprint #18: Owner Capital Introduced)
// ──────────────────────────────────────────────

export function journalFromCapitalIntro(
  amount: number,
  source: string,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'CAP-' + Date.now(),
    memo: 'Capital Introduction: ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: amount, credit: 0 },
      { accountId: 'acct-capital-intro', accountName: 'Capital Introduction', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 6. Owner Drawings
//    Dr Drawings, Cr Cash
//    (Blueprint #19: Drawings)
// ──────────────────────────────────────────────

export function journalFromDrawings(
  amount: number,
  purpose: string,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Payment',
    sourceId: 'DRW-' + Date.now(),
    memo: 'Owner Drawings: ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-drawings', accountName: 'Drawings', debit: amount, credit: 0 },
      { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 7. Interest Accrual
//    Dr Interest Expense, Cr Interest Payable
//    (Blueprint #16: Interest Accrual)
// ──────────────────────────────────────────────

export function journalFromInterestAccrual(
  amount: number,
  note: string,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'INT-' + Date.now(),
    memo: 'Interest Accrual: ' + note + ' - ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-interest-expense', accountName: 'Interest Expense', debit: amount, credit: 0 },
      { accountId: 'acct-interest-payable', accountName: 'Interest Payable', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 8. General Accrual
//    Dr Expense, Cr Accrued Liabilities
//    (Blueprint #21: Accruals)
// ──────────────────────────────────────────────

export function journalFromGeneralAccrual(
  expenseName: string,
  amount: number,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'ACR-' + Date.now(),
    memo: 'Accrual: ' + expenseName + ' - ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-expenses', accountName: 'Operating Expenses', debit: amount, credit: 0 },
      { accountId: 'acct-accrued-liability', accountName: 'Accrued Liabilities', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 9. Loan Received
//    Dr Cash, Cr Loan Payable
//    (Blueprint #15: Loan Received)
// ──────────────────────────────────────────────

export function journalFromLoan(
  lender: string,
  amount: number,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'LOAN-' + Date.now(),
    memo: 'Loan Received: ' + lender + ' - ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: amount, credit: 0 },
      { accountId: 'acct-loan-payable', accountName: 'Loan Payable', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 10. Loan Repayment
//    Dr Loan Payable + Dr Interest Expense, Cr Cash
//    (Blueprint #17: Loan Repayment)
// ──────────────────────────────────────────────

export function journalFromLoanRepayment(
  amount: number,
  principal: number,
  interest: number,
  date: string,
  createdBy: string,
): JournalEntry[] {
  const lenderName = "Unknown Lender";
  const entries: JournalEntry[] = [];
  entries.push({
    id: makeId('JRN'),
    date,
    source: 'Payment',
    sourceId: 'LOAN-PMT-' + Date.now(),
    memo: 'Loan Repayment (Principal): ' + lenderName + ' - ' + principal,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-loan-payable', accountName: 'Loan Payable', debit: principal, credit: 0 },
      { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: principal },
    ],
  });
  if (interest > 0) {
    entries.push({
      id: makeId('JRN'),
      date,
      source: 'Payment',
      sourceId: 'LOAN-INT-' + Date.now(),
      memo: 'Loan Interest: ' + lenderName + ' - ' + interest,
      locked: false,
      createdBy,
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-interest-expense', accountName: 'Interest Expense', debit: interest, credit: 0 },
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: interest },
      ],
    });
  }
  return entries;
}

// ──────────────────────────────────────────────
// 11. Bad Debt Write-Off
//    Dr Bad Debt Expense, Cr ECL Provision
//    (Blueprint #12: Bad Debt)
// ──────────────────────────────────────────────

export function journalFromBadDebt(
  amount: number,
  customerName: string,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'BD-' + Date.now(),
    memo: 'Bad Debt Write-Off: ' + customerName + ' - ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-bad-debt', accountName: 'Bad Debt Expense', debit: amount, credit: 0 },
      { accountId: 'acct-ecl-provision', accountName: 'ECL Provision', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 12. Prepaid Expense
//    Dr Prepaid, Cr Cash
//    (Blueprint #20: Prepayments)
// ──────────────────────────────────────────────

export function journalFromPrepayment(
  expenseName: string,
  amount: number,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'PRE-' + Date.now(),
    memo: 'Prepaid Expense: ' + expenseName + ' - ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-expenses', accountName: 'Prepaid Expenses', debit: amount, credit: 0 },
      { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: amount },
    ],
  };
}

// ──────────────────────────────────────────────
// 13. Prepaid Amortization
//    Dr Expense, Cr Prepaid
//    (Blueprint #20 continued: Monthly amortization)
// ──────────────────────────────────────────────

export function journalFromPrepaidAmortization(
  expenseName: string,
  amount: number,
  date: string,
  createdBy: string,
): JournalEntry {
  return {
    id: makeId('JRN'),
    date,
    source: 'Adjustment',
    sourceId: 'PRA-' + Date.now(),
    memo: 'Prepaid Amortization: ' + expenseName + ' - ' + amount,
    locked: false,
    createdBy,
    createdAt: nowStamp(),
    lines: [
      { accountId: 'acct-expenses', accountName: 'Operating Expenses', debit: amount, credit: 0 },
      { accountId: 'acct-cash', accountName: 'Prepaid Expenses', debit: 0, credit: amount },
    ],
  };
}
