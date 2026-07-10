/**
 * accountingEngine.ts - Pure frontend accounting engine
 * Computes Trial Balance, P&L, Balance Sheet, Cash Flow from journal entries locally
 */

import type { Account, AccountType, JournalEntry } from './domain';

export function getAccountType(accountId: string): AccountType {
  if (['acct-cash','acct-bank','acct-ar','acct-inventory','acct-wip','acct-finished-goods','acct-fixed-assets','acct-accum-depr'].includes(accountId)) return 'Asset';
  if (['acct-ap','acct-vat','acct-salary-payable','acct-grn-clearing'].includes(accountId)) return 'Liability';
  if (accountId === 'acct-capital') return 'Equity';
  if (accountId === 'acct-sales') return 'Income';
  return 'Expense';
}

function isContra(accountId: string): boolean { return accountId === 'acct-accum-depr'; }

function buildBalanceMap(journalEntries: JournalEntry[]): Map<string, { debit: number; credit: number }> {
  const m = new Map<string, { debit: number; credit: number }>();
  for (const je of journalEntries) {
    for (const line of je.lines) {
      const cur = m.get(line.accountId) ?? { debit: 0, credit: 0 };
      m.set(line.accountId, { debit: cur.debit + (line.debit||0), credit: cur.credit + (line.credit||0) });
    }
  }
  return m;
}

function fmt(n: number): number { return Math.round(n * 100) / 100; }

// Trial Balance
export interface TBRow { accountId: string; accountName: string; type: AccountType; debit: number; credit: number; }
export interface TBR { rows: TBRow[]; totalDebit: number; totalCredit: number; isBalanced: boolean; }

export function computeTrialBalance(journalEntries: JournalEntry[], accounts: Account[]): TBR {
  const bm = buildBalanceMap(journalEntries);
  const rows: TBRow[] = []; let td = 0, tc = 0;
  for (const a of accounts) {
    const b = bm.get(a.id) ?? { debit: 0, credit: 0 };
    if (b.debit === 0 && b.credit === 0 && !a.system) continue;
    rows.push({ accountId: a.id, accountName: a.name, type: getAccountType(a.id), debit: fmt(b.debit), credit: fmt(b.credit) });
    td += b.debit; tc += b.credit;
  }
  return { rows, totalDebit: fmt(td), totalCredit: fmt(tc), isBalanced: Math.abs(td - tc) < 0.01 };
}

// Profit & Loss
export interface PLR { accountId: string; accountName: string; type: AccountType; amount: number; }
export interface PLResult { income: PLR[]; expense: PLR[]; grossIncome: number; grossExpense: number; netProfit: number; isProfit: boolean; }

export function computeProfitLoss(journalEntries: JournalEntry[], accounts: Account[]): PLResult {
  const bm = buildBalanceMap(journalEntries);
  const nm = new Map(accounts.map(a => [a.id, a.name]));
  const income: PLR[] = [], expense: PLR[] = []; let gi = 0, ge = 0;
  bm.forEach((b, id) => {
    const t = getAccountType(id);
    if (t === 'Income') { const a = fmt(b.credit - b.debit); if (Math.abs(a) > 0.01) { income.push({ accountId: id, accountName: nm.get(id) ?? id, type: t, amount: a }); gi += a; } }
    else if (t === 'Expense') { const a = fmt(b.debit - b.credit); if (Math.abs(a) > 0.01) { expense.push({ accountId: id, accountName: nm.get(id) ?? id, type: t, amount: a }); ge += a; } }
  })
  const np = fmt(gi - ge);
  return { income, expense, grossIncome: fmt(gi), grossExpense: fmt(ge), netProfit: np, isProfit: np >= 0 };
}

// Balance Sheet
export interface BSR { accountId: string; accountName: string; amount: number; }
export interface BSResult {
  assets: BSR[]; totalAssets: number; contraAssets: BSR[]; totalContraAssets: number; netAssets: number;
  liabilities: BSR[]; totalLiabilities: number; equity: BSR[]; totalEquity: number;
  retainedEarnings: number; totalLiabilitiesEquity: number; isBalanced: boolean;
}

export function computeBalanceSheet(journalEntries: JournalEntry[], accounts: Account[], netProfit: number): BSResult {
  const bm = buildBalanceMap(journalEntries);
  const nm = new Map(accounts.map(a => [a.id, a.name]));
  const assets: BSR[] = [], ca: BSR[] = [], liabilities: BSR[] = [], equity: BSR[] = [];
  let ta = 0, tca = 0, tl = 0, te = 0;
  bm.forEach((b, id) => {
    const t = getAccountType(id); const n = nm.get(id) ?? id;
    if (t === 'Asset') {
      const a = fmt(b.debit - b.credit);
      if (isContra(id)) { ca.push({ accountId: id, accountName: n, amount: a }); tca += a; }
      else { assets.push({ accountId: id, accountName: n, amount: a }); ta += a; }
    } else if (t === 'Liability') { const a = fmt(b.credit - b.debit); if (Math.abs(a) > 0.01) { liabilities.push({ accountId: id, accountName: n, amount: a }); tl += a; } }
    else if (t === 'Equity') { const a = fmt(b.credit - b.debit); equity.push({ accountId: id, accountName: n, amount: a }); te += a; }
  })
  const re = fmt(netProfit);
  equity.push({ accountId: 'retained-earnings', accountName: 'Retained Earnings', amount: re });
  te = fmt(te + re); ta = fmt(ta); tca = fmt(tca); tl = fmt(tl);
  const na = fmt(ta - tca); const tle = fmt(tl + te);
  return { assets, totalAssets: ta, contraAssets: ca, totalContraAssets: tca, netAssets: na, liabilities, totalLiabilities: tl, equity, totalEquity: te, retainedEarnings: re, totalLiabilitiesEquity: tle, isBalanced: Math.abs(na - tle) < 0.01 };
}

// Accounting Equation Validation
export interface AER { assets: number; liabilities: number; equity: number; netProfit: number; rightSide: number; difference: number; isBalanced: boolean; unbalancedJournals: { id: string; date: string; difference: number }[]; }

export function validateAccountingEquation(journalEntries: JournalEntry[], accounts: Account[]): AER {
  const pl = computeProfitLoss(journalEntries, accounts);
  const bs = computeBalanceSheet(journalEntries, accounts, pl.netProfit);
  const uj = journalEntries.map(je => {
    const d = je.lines.reduce((s, l) => s + (l.debit||0), 0);
    const c = je.lines.reduce((s, l) => s + (l.credit||0), 0);
    return { id: je.id, date: je.date, difference: fmt(d - c) };
  }).filter(j => Math.abs(j.difference) > 0.01);
  return { assets: bs.netAssets, liabilities: bs.totalLiabilities, equity: bs.totalEquity, netProfit: pl.netProfit, rightSide: fmt(bs.totalLiabilities + bs.totalEquity), difference: fmt(bs.netAssets - (bs.totalLiabilities + bs.totalEquity)), isBalanced: bs.isBalanced, unbalancedJournals: uj };
}

// Cash Flow (Indirect Method)
export interface CFR { netProfit: number; depreciation: number; changesInReceivables: number; changesInPayables: number; changesInInventory: number; netCashFromOperations: number; netCashFromInvesting: number; netCashFromFinancing: number; netCashChange: number; openingCash: number; closingCash: number; }

export function computeCashFlow(journalEntries: JournalEntry[], accounts: Account[], openingCash: number = 0): CFR {
  const bm = buildBalanceMap(journalEntries);
  const pl = computeProfitLoss(journalEntries, accounts);
  const dep = (bm.get('acct-depreciation') ?? { debit: 0, credit: 0 }).debit - (bm.get('acct-depreciation') ?? { debit: 0, credit: 0 }).credit;
  const ar = (bm.get('acct-ar') ?? { debit: 0, credit: 0 }).debit - (bm.get('acct-ar') ?? { debit: 0, credit: 0 }).credit;
  const ap = (bm.get('acct-ap') ?? { debit: 0, credit: 0 }).credit - (bm.get('acct-ap') ?? { debit: 0, credit: 0 }).debit;
  const inv = (bm.get('acct-inventory') ?? { debit: 0, credit: 0 }).debit - (bm.get('acct-inventory') ?? { debit: 0, credit: 0 }).credit;
  const nco = fmt(pl.netProfit + dep - ar + ap - inv);
  const fa = (bm.get('acct-fixed-assets') ?? { debit: 0, credit: 0 }).debit - (bm.get('acct-fixed-assets') ?? { debit: 0, credit: 0 }).credit;
  const nci = fmt(-fa);
  const cap = (bm.get('acct-capital') ?? { debit: 0, credit: 0 }).credit - (bm.get('acct-capital') ?? { debit: 0, credit: 0 }).debit;
  const ncf = fmt(cap);
  const ncc = fmt(nco + nci + ncf);
  const cash = (bm.get('acct-cash') ?? { debit: 0, credit: 0 }).debit - (bm.get('acct-cash') ?? { debit: 0, credit: 0 }).credit;
  const bank = (bm.get('acct-bank') ?? { debit: 0, credit: 0 }).debit - (bm.get('acct-bank') ?? { debit: 0, credit: 0 }).credit;

  const cc = fmt(openingCash + cash + bank);
  return { netProfit: pl.netProfit, depreciation: fmt(dep), changesInReceivables: fmt(ar), changesInPayables: fmt(ap), changesInInventory: fmt(inv), netCashFromOperations: nco, netCashFromInvesting: nci, netCashFromFinancing: ncf, netCashChange: ncc, openingCash: openingCash, closingCash: cc };
}
