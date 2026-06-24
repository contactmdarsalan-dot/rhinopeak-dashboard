'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sp, br, fs } from '@/lib/layout';
import {
  AlertCircle, BookOpen, Calculator, Calendar, CheckCircle2, ChevronDown,
  ChevronRight, FileText, Filter, Hash, LayoutDashboard, Loader2,
  Lock, MinusCircle, Plus, PlusCircle, Receipt, RefreshCw, Trash2,
  ArrowRight, ArrowLeft, ArrowLeftRight,
} from 'lucide-react';
import { Badge, Button, Field, Panel, PanelHeader, StatTile } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';
import {
  type AccountGroup,
  type AccountingValidationResponse,
  type AccountLedgerResponse,
  type BalanceSheetResponse,
  type ProfitLossResponse,
  type TrialBalanceResponse,
  type VoucherTypeMeta,
  type VoucherType,
  type CashFlowResponse,
  type RatioAnalysisResponse,
  type RatioItem,
  type AgeingAnalysisResponse,
  type BudgetVarianceReport,
  type ReconciliationSummary,
} from '@/lib/domain';
import {
  seedAccountsInBackend,
  listAccountsInBackend,
  listAccountGroupsInBackend,
  createAccountInBackend,
  deleteAccountInBackend,
  createJournalEntryInBackend,
  listJournalEntriesInBackend,
  deleteJournalEntryInBackend,
  getTrialBalanceInBackend,
  getProfitLossInBackend,
  getBalanceSheetInBackend,
  getAccountLedgerInBackend,
  closePeriodInBackend,
  listVoucherTypesInBackend,
  createVoucherInBackend,
  listVouchersInBackend,
  deleteVoucherInBackend,
  validateAccountingEquationInBackend,
  getCashFlowInBackend,
  getFundFlowInBackend,
  getRatioAnalysisInBackend,
  getAgeingAnalysisInBackend,
  getComparativeBalanceSheetInBackend,
  listCostCentersInBackend,
  listBudgetsInBackend,
  getCostCenterReportInBackend,
  getBudgetVarianceInBackend,
  listBankStatementsInBackend,
  importBankStatementInBackend,
  getReconciliationSummaryInBackend,
  reconcileStatementInBackend,
} from '@/lib/api';

type AccountingTab = 'overview' | 'coa' | 'journal' | 'vouchers' | 'trial-balance' | 'profit-loss' | 'balance-sheet' | 'ledger' | 'vat' | 'bank-rec' | 'advanced';

const TABS: { id: AccountingTab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'coa', label: 'Chart of Accounts', icon: BookOpen },
  { id: 'vouchers', label: 'Vouchers', icon: Receipt },
  { id: 'journal', label: 'Journal', icon: FileText },
  { id: 'trial-balance', label: 'Trial Balance', icon: Calculator },
  { id: 'profit-loss', label: 'P&L', icon: Hash },
  { id: 'balance-sheet', label: 'Balance Sheet', icon: FileText },
  { id: 'ledger', label: 'Account Ledger', icon: ChevronRight },
  { id: 'vat', label: 'VAT Reports', icon: FileText },
  { id: 'bank-rec', label: 'Bank Rec', icon: ArrowLeftRight },
  { id: 'advanced', label: 'Advanced', icon: LayoutDashboard },
];

// ─── Helpers ──────────────────────────────────────────────────────────

function cg(value: number): string {
  return formatCurrency(value);
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function sumBy<T>(items: T[], fn: (item: T) => number): number {
  return items.reduce((s, i) => s + fn(i), 0);
}

// ─── Tab Content Components ───────────────────────────────────────────

function OverviewTab() {
  const tx = useCallback((v: string) => uiText(useAppStore.getState().settings.language, v), []);
  const { sales, customers, suppliers, purchases, expenses, cashBankAccounts } = useAppStore();

  // Period-end closing state
  const [closeDate, setCloseDate] = useState(todayStr());
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [closeLoading, setCloseLoading] = useState(false);
  const [closeError, setCloseError] = useState('');
  const [closeSuccess, setCloseSuccess] = useState('');

  // Equation validation state
  const [eqValid, setEqValid] = useState<AccountingValidationResponse | null>(null);
  const [eqLoading, setEqLoading] = useState(false);

  const checkEquation = useCallback(async () => {
    setEqLoading(true);
    try {
      const res = await validateAccountingEquationInBackend();
      setEqValid(res);
    } catch {
      setEqValid(null);
    } finally {
      setEqLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    validateAccountingEquationInBackend()
      .then((res) => { if (!cancelled) setEqValid(res); })
      .catch(() => { if (!cancelled) setEqValid(null); })
      .finally(() => { if (!cancelled) setEqLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleClosePeriod = async () => {
    setCloseLoading(true);
    setCloseError('');
    setCloseSuccess('');
    try {
      await closePeriodInBackend(closeDate);
      setCloseSuccess(tx('Period closed successfully!'));
      setShowCloseConfirm(false);
    } catch (e: unknown) {
      setCloseError(e instanceof Error ? e.message : tx('Failed to close period'));
    } finally {
      setCloseLoading(false);
    }
  };

  const metrics = useMemo(() => {
    const activeSales = sales.filter((s) => !s.deletedAt && s.status !== 'Refunded');
    return {
      cashSales: sumBy(activeSales.filter((s) => s.payment !== 'Credit'), (s) => s.amount),
      creditSales: sumBy(activeSales.filter((s) => s.payment === 'Credit'), (s) => s.amount),
      outputVat: sumBy(activeSales, (s) => s.vatAmount ?? s.taxTotal ?? 0),
      creditDue: sumBy(customers, (c) => c.balance ?? 0),
      supplierPayable: sumBy(suppliers, (s) => s.payableBalance),
      purchaseTotal: sumBy(purchases, (p) => p.amount),
      expenseTotal: sumBy(expenses, (e) => e.amount),
      cashBalance: sumBy(cashBankAccounts, (a) => a.balance),
    };
  }, [sales, customers, suppliers, purchases, expenses, cashBankAccounts]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl + 2 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Taxable sales (est.)')} value={cg(metrics.cashSales + metrics.creditSales)} detail={tx('Before VAT')} tone="accent" />
        <StatTile label={tx('VAT collected')} value={cg(metrics.outputVat)} detail={tx('Output VAT at sale')} tone="warning" />
        <StatTile label={tx('Customer credit')} value={cg(metrics.creditDue)} detail={tx('Receivable')} tone={metrics.creditDue ? 'warning' : 'success'} />
        <StatTile label={tx('Supplier payable')} value={cg(metrics.supplierPayable)} detail={tx('Payable')} tone={metrics.supplierPayable ? 'warning' : 'success'} />
        <StatTile label={tx('Purchases')} value={cg(metrics.purchaseTotal)} detail={tx('Supplier bills')} />
        <StatTile label={tx('Expenses')} value={cg(metrics.expenseTotal)} detail={tx('Money out')} tone="warning" />
        <StatTile label={tx('Cash & Bank')} value={cg(metrics.cashBalance)} detail={tx('Account balances')} tone="success" />
      </div>

      <Panel>
        <PanelHeader title={tx('Quick summary')} subtitle={tx('Cash vs credit collections')} />
        <div style={{ padding: sp.xl, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 750, textTransform: 'uppercase' }}>{tx('Cash collections')}</p>
            <p style={{ color: 'var(--text-primary)', fontSize: fs["5xl"], fontWeight: 800 }}>{cg(metrics.cashSales)}</p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 750, textTransform: 'uppercase' }}>{tx('Credit sales')}</p>
            <p style={{ color: 'var(--text-primary)', fontSize: fs["5xl"], fontWeight: 800 }}>{cg(metrics.creditSales)}</p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 750, textTransform: 'uppercase' }}>{tx('Net revenue')}</p>
            <p style={{ color: 'var(--accent)', fontSize: fs["5xl"], fontWeight: 800 }}>{cg(metrics.cashSales + metrics.creditSales - metrics.outputVat)}</p>
          </div>
        </div>
      </Panel>

      {/* Accounting Equation Validation */}
      <Panel>
        <PanelHeader title={tx('Accounting Equation')} subtitle={tx('Assets - Contra Assets = Liabilities + Equity + Net Profit')} />
        <div style={{ padding: sp.xl }}>
          {eqLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, color: 'var(--text-muted)', fontSize: fs.lg }}>
              <Loader2 size={15} className="animate-spin" /> {tx('Validating...')}
            </div>
          ) : eqValid ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: sp.md + 2 }}>
                {eqValid.valid ? (
                  <Badge tone="success">{tx('✓ Balanced')}</Badge>
                ) : (
                  <Badge tone="danger">{tx('✗ Out of Balance')}</Badge>
                )}
                <UIButton variant="ghost" size="sm" onClick={checkEquation}>
                  <RefreshCw size={12} /> {tx('Refresh')}
                </UIButton>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: sp.md + 2 }}>
                <div style={{ padding: '10px 12px', borderRadius: br.lg, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Assets')}</div>
                  <div style={{ fontSize: fs["3xl"], fontWeight: 800, color: 'var(--success)' }}>{cg(eqValid.equation.assets)}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: br.lg, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Contra Assets')}</div>
                  <div style={{ fontSize: fs["3xl"], fontWeight: 800, color: 'var(--warning)' }}>{cg(eqValid.equation.contraAssets)}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: br.lg, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Net Assets')}</div>
                  <div style={{ fontSize: fs["3xl"], fontWeight: 800, color: 'var(--accent)' }}>{cg(eqValid.equation.netAssets)}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: br.lg, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Liabilities')}</div>
                  <div style={{ fontSize: fs["3xl"], fontWeight: 800, color: 'var(--text-primary)' }}>{cg(eqValid.equation.liabilities)}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: br.lg, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Equity')}</div>
                  <div style={{ fontSize: fs["3xl"], fontWeight: 800, color: 'var(--text-primary)' }}>{cg(eqValid.equation.equity)}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: br.lg, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Net Profit')}</div>
                  <div style={{ fontSize: fs["3xl"], fontWeight: 800, color: eqValid.equation.netProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>{cg(eqValid.equation.netProfit)}</div>
                </div>
              </div>
              {eqValid.unbalancedCount > 0 && (
                <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.md }}>
                  {tx(`${eqValid.unbalancedCount} unbalanced journal entries found`)}
                </div>
              )}
              {eqValid.errors.length > 0 && eqValid.errors.map((err, i) => (
                <div key={i} style={{ padding: '8px 12px', borderRadius: br.md, background: 'color-mix(in srgb, var(--danger) 8%, transparent)', color: 'var(--danger)', fontSize: fs.md }}>
                  {err}
                </div>
              ))}
              <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', textAlign: 'right' }}>
                {tx('As of')} {eqValid.asAt}
              </div>
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: fs.lg }}>{tx('Could not validate equation')}</div>
          )}
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={tx('Compliance checklist')} subtitle={tx('For Nepal-style bills and VAT records')} />
        <div style={{ padding: '14px 16px', display: 'grid', gap: 8 }}>
          {[
            'Business PAN/VAT number added in settings',
            'Sequential invoice number on every bill',
            'Buyer PAN captured when needed',
            'Taxable amount and VAT shown separately',
            'Credit sales tracked under receivable',
            'Supplier payable tracked separately',
          ].map((item) => (
            <div key={item} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.md + 2 }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: fs.lg }}>{tx(item)}</span>
              <Badge tone="info">{tx('Ready')}</Badge>
            </div>
          ))}
        </div>
      </Panel>

      {/* Period-End Closing */}
      <Panel>
        <PanelHeader
          title={tx('Period-End Closing')}
          subtitle={tx('Close income & expense accounts to Retained Earnings')}
        />
        <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
          {closeError && (
            <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={15} /> {closeError}
            </div>
          )}
          {closeSuccess && (
            <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--success) 10%, transparent)', color: 'var(--success)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={15} /> {closeSuccess}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: sp.lg, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: sp.sm }}>
              <label style={{ fontSize: fs.sm, fontWeight: 650, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {tx('Period end date')}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '6px 12px' }}>
                <Calendar size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  type="date"
                  value={closeDate}
                  onChange={(e) => { setCloseDate(e.target.value); setCloseSuccess(''); }}
                  style={{
                    background: 'transparent', border: 'none', color: 'var(--text-primary)',
                    fontSize: fs.lg, outline: 'none', width: '100%', padding: 0,
                  }}
                />
              </div>
            </div>
            <UIButton
              variant="default"
              onClick={() => setShowCloseConfirm(true)}
              disabled={closeLoading}
              style={{ background: 'var(--warning)', color: 'var(--text-primary)', border: 'none' }}
            >
              {closeLoading ? (
                <><Loader2 size={15} className="animate-spin" /> {tx('Closing...')}</>
              ) : (
                <><Lock size={15} /> {tx('Close Period')}</>
              )}
            </UIButton>
          </div>

          <div style={{ fontSize: fs.md, color: 'var(--text-muted)', lineHeight: 1.5, padding: '8px 12px', borderRadius: br.md, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
            <strong style={{ color: 'var(--text-secondary)' }}>{tx('What this does:')}</strong>{' '}
            {tx('Creates a closing entry that debits all income accounts and credits all expense accounts, transferring the net profit/loss to Retained Earnings. This ensures the complete accounting chain: Inventory → COGS → Profit → Retained Earnings.')}
          </div>

          <div style={{ fontSize: fs.sm, color: 'var(--warning)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.sm + 2 }}>
            <AlertCircle size={13} />
            {tx('This action cannot be undone automatically. The period can only be closed once per date.')}
          </div>
        </div>
      </Panel>

      {/* Confirmation Dialog */}
      <AnimatePresence>
        {showCloseConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 1000,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'color-mix(in srgb, var(--text-primary) 50%, transparent)', backdropFilter: 'blur(4px)',
              padding: sp.xl,
            }}
            onClick={() => setShowCloseConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'var(--bg-card)', borderRadius: br["3xl"],
                padding: sp["3xl"], maxWidth: 460, width: '100%',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                display: 'flex', flexDirection: 'column', gap: sp.xl,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'color-mix(in srgb, var(--warning) 15%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Lock size={22} style={{ color: 'var(--warning)' }} />
                </div>
                <div>
                  <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 16 }}>{tx('Close Period')}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: fs.lg }}>{tx('This will create a period-end closing journal entry.')}</p>
                </div>
              </div>

              <div style={{ padding: '12px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--warning) 8%, transparent)', fontSize: fs.lg, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <p style={{ fontWeight: 700, color: 'var(--warning)', marginBottom: 4 }}>{tx('What will happen:')}</p>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: sp.sm }}>
                  <li>{tx('All income accounts will be debited to zero')}</li>
                  <li>{tx('All expense accounts will be credited to zero')}</li>
                  <li>{tx('Net profit/loss transfers to Retained Earnings')}</li>
                </ul>
              </div>

              <div style={{ display: 'flex', gap: sp.md + 2, justifyContent: 'flex-end' }}>
                <UIButton variant="ghost" onClick={() => setShowCloseConfirm(false)}>
                  {tx('Cancel')}
                </UIButton>
                <UIButton
                  variant="default"
                  onClick={handleClosePeriod}
                  disabled={closeLoading}
style={{ background: 'var(--warning)', color: 'var(--text-primary)', border: 'none' }}
                  >
                    {closeLoading ? (
                      <><Loader2 size={15} className="animate-spin" /> {tx('Closing...')}</>
                    ) : (
                      <><Lock size={15} /> {tx('Confirm Close Period')}</>
                    )}
                </UIButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function COATab() {
  const language = useAppStore((s) => s.settings.language);
  const [accounts, setAccounts] = useState<Record<string, unknown>[]>([]);
  const [groups, setGroups] = useState<AccountGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('');
  const [newBalance, setNewBalance] = useState('');
  const [saving, setSaving] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const tx = useCallback((v: string) => uiText(language, v), [language]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [accRes, grpRes] = await Promise.all([
        listAccountsInBackend(),
        listAccountGroupsInBackend(),
      ]);
      setAccounts(accRes.accounts);
      setGroups(grpRes.groups);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load accounts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listAccountsInBackend(),
      listAccountGroupsInBackend(),
    ])
      .then(([accRes, grpRes]) => { if (!cancelled) { setAccounts(accRes.accounts); setGroups(grpRes.groups); } })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load accounts'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const groupedAccounts = useMemo(() => {
    const map = new Map<string, Record<string, unknown>[]>();
    for (const g of groups) map.set(g.slug, []);
    for (const a of accounts) {
      const slug = (a.groupSlug as string) || 'current_assets';
      if (!map.has(slug)) map.set(slug, []);
      map.get(slug)!.push(a);
    }
    return Array.from(map.entries());
  }, [accounts, groups]);

  const toggleGroup = (slug: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const handleCreate = async () => {
    if (!newName.trim() || !newGroup) return;
    setSaving(true);
    try {
      await createAccountInBackend({
        name: newName.trim(),
        groupSlug: newGroup,
        openingBalance: parseFloat(newBalance) || 0,
      });
      setShowNew(false);
      setNewName('');
      setNewBalance('');
      await fetchData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create account');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (accountId: string) => {
    try {
      await deleteAccountInBackend(accountId);
      await fetchData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete account');
    }
  };

  const handleSeed = async () => {
    setLoading(true);
    try {
      await seedAccountsInBackend();
      await fetchData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to seed accounts');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: sp.md + 2 }}>
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: fs.xl }}>{tx('Loading accounts...')}</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <Button onClick={() => setShowNew(!showNew)}>
          <PlusCircle size={15} /> {tx('New Account')}
        </Button>
        <Button variant="ghost" onClick={handleSeed}>
          <RefreshCw size={15} /> {tx('Seed default accounts')}
        </Button>
        <Button variant="ghost" onClick={fetchData}>
          <RefreshCw size={15} /> {tx('Refresh')}
        </Button>
      </div>

      <AnimatePresence>
        {showNew && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            <Panel style={{ padding: sp.xl }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
                <Field label={tx('Account name')}>
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={tx('e.g. Rent Expense')}
                    style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
                </Field>
                <Field label={tx('Account group')}>
                  <select value={newGroup} onChange={(e) => setNewGroup(e.target.value)}
                    style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }}>
                    <option value="">{tx('Select group...')}</option>
                    {groups.map((g) => (
                      <option key={g.slug} value={g.slug}>{g.name} ({g.nature})</option>
                    ))}
                  </select>
                </Field>
                <Field label={tx('Opening balance')}>
                  <input type="number" value={newBalance} onChange={(e) => setNewBalance(e.target.value)} placeholder="0"
                    style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
                </Field>
              </div>
              <div style={{ display: 'flex', gap: sp.md, marginTop: 14 }}>
                <Button onClick={handleCreate} disabled={!newName.trim() || !newGroup || saving}>
                  {saving ? tx('Saving...') : tx('Create Account')}
                </Button>
                <Button variant="ghost" onClick={() => setShowNew(false)}>{tx('Cancel')}</Button>
              </div>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      <Panel>
        <PanelHeader title={tx('Chart of Accounts')} subtitle={`${accounts.length} ${tx('accounts')}`} />
        <div style={{ padding: sp.sm }}>
          {groups.length === 0 && accounts.length === 0 ? (
            <div style={{ padding: sp["3xl"], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.lg }}>
              {tx('No accounts yet. Click "Seed default accounts" to get started.')}
            </div>
          ) : (
            groupedAccounts.map(([slug, accs]) => {
              const grp = groups.find((g) => g.slug === slug);
              const isExpanded = expandedGroups.has(slug);
              const balance = sumBy(accs, (a) => parseFloat(String(a.currentBalance ?? a.openingBalance ?? 0)));
              return (
                <div key={slug} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <UIButton variant="ghost" onClick={() => toggleGroup(slug)}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: sp.md, padding: '10px 14px', color: 'var(--text-primary)', fontSize: fs.lg, fontWeight: 650, borderRadius: 0, justifyContent: 'flex-start' }}
                  >
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span style={{ flex: 1, textAlign: 'left' }}>{grp?.name ?? slug} ({grp?.nature ?? ''})</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: fs.md }}>{accs.length} {tx('accounts')}</span>
                    <span style={{ fontWeight: 700, fontSize: fs.lg }}>{cg(balance)}</span>
                  </UIButton>
                    {isExpanded && accs.map((a) => {
                    const aid = String(a.accountId ?? a.id ?? '');
                    const bal = parseFloat(String(a.currentBalance ?? a.openingBalance ?? 0));
                    const normalBal = String(a.normalBalance ?? (a.nature === 'Asset' || a.nature === 'Expense' ? 'D' : 'C'));
                    return (
                      <div key={aid} style={{ display: 'flex', alignItems: 'center', gap: sp.md, padding: '7px 14px 7px 38px', borderTop: '1px solid var(--border-subtle)' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontFamily: 'monospace', minWidth: 50 }}>{String(a.code ?? '')}</span>
                        <span style={{ flex: 1, color: 'var(--text-primary)', fontSize: fs.lg }}>{String(a.name ?? '')}</span>
                        <span style={{ display: 'inline-flex', padding: '2px 6px', borderRadius: br.sm, fontSize: fs.xs, fontWeight: 700, background: normalBal === 'D' ? 'color-mix(in srgb, var(--voucher-sales) 15%, transparent)' : 'color-mix(in srgb, var(--voucher-contra) 15%, transparent)', color: normalBal === 'D' ? 'var(--voucher-sales)' : 'var(--voucher-contra)' }}>{normalBal}</span>
                        {!!a.system && <Badge tone="neutral">{tx('System')}</Badge>}
                        <span style={{ color: 'var(--text-secondary)', fontSize: fs.lg, fontWeight: 650, minWidth: 100, textAlign: 'right' }}>{cg(bal)}</span>
                        {!a.system && (
                          <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(aid)} title={tx('Delete account')}>
                            <Trash2 size={13} />
                          </UIButton>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </Panel>
    </div>
  );
}

function JournalTab() {
  const language = useAppStore((s) => s.settings.language);
  const [entries, setEntries] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNew, setShowNew] = useState(false);

  // New entry form
  const [entryDate, setEntryDate] = useState(todayStr);
  const [entryMemo, setEntryMemo] = useState('');
  const [entryLines, setEntryLines] = useState<Array<{ accountId: string; debit: string; credit: string }>>([
    { accountId: '', debit: '', credit: '' },
    { accountId: '', debit: '', credit: '' },
  ]);
  const [saving, setSaving] = useState(false);

  const [accounts, setAccounts] = useState<Record<string, unknown>[]>([]);
  const tx = useCallback((v: string) => uiText(language, v), [language]);

  const fetchEntries = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await listJournalEntriesInBackend({ page, pageSize: 25 });
      setEntries(res.entries);
      setPagination((prev) => ({
        ...prev,
        ...res.pagination,
        page,
      }));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load journal entries');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listJournalEntriesInBackend({ page: 1, pageSize: 25 })
      .then((res) => { if (!cancelled) { setEntries(res.entries); setPagination(prev => ({ ...prev, ...res.pagination, page: 1 })); } })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load journal entries'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    listAccountsInBackend().then((r) => { if (!cancelled) setAccounts(r.accounts); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const addLine = () => setEntryLines((prev) => [...prev, { accountId: '', debit: '', credit: '' }]);
  const removeLine = (idx: number) => setEntryLines((prev) => prev.filter((_, i) => i !== idx));
  const updateLine = (idx: number, field: 'accountId' | 'debit' | 'credit', value: string) => {
    setEntryLines((prev) => prev.map((line, i) => i === idx ? { ...line, [field]: value } : line));
  };

  const totalDebit = sumBy(entryLines, (l) => parseFloat(l.debit) || 0);
  const totalCredit = sumBy(entryLines, (l) => parseFloat(l.credit) || 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  const handleCreateEntry = async () => {
    if (!entryMemo.trim() || !isBalanced) return;
    setSaving(true);
    try {
      await createJournalEntryInBackend({
        date: entryDate,
        memo: entryMemo.trim(),
        lines: entryLines
          .filter((l) => l.accountId && (parseFloat(l.debit) || parseFloat(l.credit)))
          .map((l) => ({
            accountId: l.accountId,
            debit: parseFloat(l.debit) || 0,
            credit: parseFloat(l.credit) || 0,
          })),
      });
      setShowNew(false);
      resetForm();
      await fetchEntries(1);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create journal entry');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEntryDate(todayStr());
    setEntryMemo('');
    setEntryLines([{ accountId: '', debit: '', credit: '' }, { accountId: '', debit: '', credit: '' }]);
  };

  const handleDeleteEntry = async (journalId: string) => {
    try {
      await deleteJournalEntryInBackend(journalId);
      await fetchEntries(pagination.page);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete entry');
    }
  };

  const accountOptions = useMemo(() => {
    return accounts
      .filter((a) => a.active !== false)
      .sort((a, b) => String(a.code ?? '').localeCompare(String(b.code ?? '')))
      .map((a) => ({
        id: String(a.accountId ?? a.id ?? ''),
        label: `${String(a.code ?? '')} - ${String(a.name ?? '')}`,
      }));
  }, [accounts]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <Button onClick={() => { setShowNew(!showNew); resetForm(); }}>
          <PlusCircle size={15} /> {tx('New Voucher Entry')}
        </Button>
        <Button variant="ghost" onClick={() => fetchEntries(1)}>
          <RefreshCw size={15} /> {tx('Refresh')}
        </Button>
      </div>

      <AnimatePresence>
        {showNew && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            <Panel style={{ padding: sp.xl }}>
              <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs.xl, marginBottom: 14 }}>{tx('New Journal Voucher')}</p>
              <div style={{ display: 'grid', gap: sp.lg }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: sp.lg }}>
                  <Field label={tx('Date')}>
                    <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
                  </Field>
                  <Field label={tx('Narration / Memo')}>
                    <input value={entryMemo} onChange={(e) => setEntryMemo(e.target.value)} placeholder={tx('Description of this entry...')}
                      style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
                  </Field>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Debit')}</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Credit')}</th>
                        <th style={{ width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {entryLines.map((line, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '6px 8px' }}>
                            <select value={line.accountId} onChange={(e) => updateLine(idx, 'accountId', e.target.value)}
                              style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: br.md, padding: '6px 8px', color: 'var(--text-primary)', fontSize: fs.md, outline: 'none' }}>
                              <option value="">{tx('Select account...')}</option>
                              {accountOptions.map((a) => (
                                <option key={a.id} value={a.id}>{a.label}</option>
                              ))}
                            </select>
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            <input type="number" value={line.debit} onChange={(e) => updateLine(idx, 'debit', e.target.value)} placeholder="0"
                              style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: br.md, padding: '6px 8px', color: 'var(--text-primary)', fontSize: fs.md, outline: 'none', textAlign: 'right' }} />
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            <input type="number" value={line.credit} onChange={(e) => updateLine(idx, 'credit', e.target.value)} placeholder="0"
                              style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: br.md, padding: '6px 8px', color: 'var(--text-primary)', fontSize: fs.md, outline: 'none', textAlign: 'right' }} />
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            {entryLines.length > 1 && (
                              <UIButton variant="ghost" size="icon-sm" onClick={() => removeLine(idx)}>
                                <MinusCircle size={14} />
                              </UIButton>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td style={{ padding: '8px 10px' }}>
                          <UIButton variant="ghost" size="sm" onClick={addLine}>
                            <Plus size={12} /> {tx('Add line')}
                          </UIButton>
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', fontSize: fs.lg }}>{cg(totalDebit)}</td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', fontSize: fs.lg }}>{cg(totalCredit)}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {!isBalanced && totalDebit + totalCredit > 0 && (
                  <div style={{ padding: '8px 12px', borderRadius: br.md, background: 'color-mix(in srgb, var(--warning) 10%, transparent)', color: 'var(--warning)', fontSize: fs.md, display: 'flex', alignItems: 'center', gap: sp.sm + 2 }}>
                    <AlertCircle size={13} /> {tx('Total debit must equal total credit.')}
                  </div>
                )}

                <div style={{ display: 'flex', gap: sp.md, marginTop: 4 }}>
                  <Button onClick={handleCreateEntry} disabled={!entryMemo.trim() || !isBalanced || totalDebit === 0 || saving}>
                    {saving ? tx('Posting...') : tx('Post Entry')}
                  </Button>
                  <Button variant="ghost" onClick={() => setShowNew(false)}>{tx('Cancel')}</Button>
                </div>
              </div>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      <Panel>
        <PanelHeader
          title={tx('Journal Entries')}
          subtitle={`${pagination.total} ${tx('entries')}`}
        />
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: sp["5xl"], gap: sp.md }}>
            <Loader2 size={18} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
            <span style={{ color: 'var(--text-muted)', fontSize: fs.lg }}>{tx('Loading...')}</span>
          </div>
        ) : entries.length === 0 ? (
          <div style={{ padding: sp["3xl"], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.lg }}>
            {tx('No journal entries yet. Create a new voucher to get started.')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[tx('Date'), tx('Memo'), tx('Debit'), tx('Credit'), tx('Actions')].map((h) => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const eid = String(entry.id ?? entry.journalId ?? '');
                  const lines = (entry.lines as Array<Record<string, unknown>>) ?? [];
                  const debitTotal = sumBy(lines, (l) => parseFloat(String(l.debit)) || 0);
                  const creditTotal = sumBy(lines, (l) => parseFloat(String(l.credit)) || 0);
                  const memo = String(entry.memo ?? '');
                  const date = String(entry.date ?? '').slice(0, 10);
                  return (
                    <tr key={eid} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontSize: fs.md }}>{date}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-primary)', fontWeight: 600 }}>{tx(memo) || '-'}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-primary)', fontWeight: 650 }}>{cg(debitTotal)}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 650 }}>{cg(creditTotal)}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => handleDeleteEntry(eid)}>
                          <Trash2 size={13} />
                        </UIButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {pagination.totalPages > 1 && (
              <div style={{ padding: '10px 12px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'center', gap: 8 }}>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <UIButton key={p} variant={pagination.page === p ? 'default' : 'ghost'} size="sm" onClick={() => fetchEntries(p)}
                    style={{ width: 32, height: 32, padding: 0, borderRadius: br.md, fontSize: fs.md, fontWeight: 700 }}>
                    {p}
                  </UIButton>
                ))}
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

function TrialBalanceTab() {
  const language = useAppStore((s) => s.settings.language);
  const [data, setData] = useState<TrialBalanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tx = useCallback((v: string) => uiText(language, v), [language]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTrialBalanceInBackend();
      setData(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load trial balance');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getTrialBalanceInBackend()
      .then((res) => { if (!cancelled) setData(res); })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load trial balance'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: sp.md + 2 }}>
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: fs.xl }}>{tx('Computing trial balance...')}</span>
      </div>
    );
  }

  const rows = data?.rows ?? [];
  const isBalanced = data ? Math.abs(data.totalDebit - data.totalCredit) < 0.01 : true;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: sp.md + 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.md + 2 }}>
          <Badge tone={isBalanced ? 'success' : 'danger'}>
            {isBalanced ? tx('Balanced') : tx('Unbalanced')}
          </Badge>
        </div>
        <Button variant="ghost" onClick={fetchData}><RefreshCw size={15} /> {tx('Refresh')}</Button>
      </div>

      <Panel>
        <PanelHeader title={tx('Trial Balance')} subtitle={data ? `${tx('As at')} ${String(data.asAt ?? '').slice(0, 10)}` : ''} />
        {rows.length === 0 ? (
          <div style={{ padding: sp["3xl"], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.lg }}>
            {tx('No accounts found. Seed or create accounts first.')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Code')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Group')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Debit')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Credit')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 12px', color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: fs.md }}>{row.code}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-primary)', fontWeight: 600 }}>{row.name}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-secondary)', fontSize: fs.md }}>{row.groupName}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650, fontSize: fs.lg }}>{row.debit > 0 ? cg(row.debit) : ''}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650, fontSize: fs.lg }}>{row.credit > 0 ? cg(row.credit) : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td colSpan={3} style={{ padding: '10px 12px', fontWeight: 800, color: 'var(--text-primary)', fontSize: fs.xl }}>{tx('Total')}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--text-primary)', fontSize: fs.xl }}>{data ? cg(data.totalDebit) : ''}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--text-primary)', fontSize: fs.xl }}>{data ? cg(data.totalCredit) : ''}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

function ProfitLossTab() {
  const language = useAppStore((s) => s.settings.language);
  const [data, setData] = useState<ProfitLossResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(todayStr());
  const tx = useCallback((v: string) => uiText(language, v), [language]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getProfitLossInBackend(fromDate || undefined, toDate);
      setData(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load P&L');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getProfitLossInBackend(fromDate || undefined, toDate);
        if (!cancelled) setData(res);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load P&L');
      }
      if (!cancelled) setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [fromDate, toDate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Field label={tx('From date')}>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
        </Field>
        <Field label={tx('To date')}>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
        </Field>
        <Button variant="ghost" onClick={fetchData}><RefreshCw size={15} /> {tx('Run')}</Button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: sp.md + 2 }}>
          <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
          <span style={{ color: 'var(--text-muted)', fontSize: fs.xl }}>{tx('Computing profit & loss...')}</span>
        </div>
      ) : !data ? null : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: sp.lg + 2 }}>
            {/* Income */}
            <Panel>
              <PanelHeader title={tx('Income')} subtitle={`${data.income.rows.length} ${tx('accounts')}`} />
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.income.rows.map((row, idx) => (
                      <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--success)', fontWeight: 650 }}>{cg(row.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ borderTop: '2px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx('Total Income')}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--success)' }}>{cg(data.income.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Panel>

            {/* Cost of Sales (affects gross profit) */}
            <Panel>
              <PanelHeader title={tx('Cost of Sales')} subtitle={tx('Direct costs tied to revenue')} />
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expense.rows.filter((r) => r.affectsGrossProfit).map((row, idx) => (
                      <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--danger)', fontWeight: 650 }}>{cg(row.amount)}</td>
                      </tr>
                    ))}
                    {data.expense.rows.filter((r) => r.affectsGrossProfit).length === 0 && (
                      <tr><td colSpan={2} style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>{tx('No cost of sales recorded')}</td></tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr style={{ borderTop: '2px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx('Total Cost of Sales')}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--danger)' }}>{cg(data.expense.rows.filter((r) => r.affectsGrossProfit).reduce((s, r) => s + r.amount, 0))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Panel>

            {/* Operating Expenses */}
            <Panel>
              <PanelHeader title={tx('Operating Expenses')} subtitle={`${data.expense.rows.filter((r) => !r.affectsGrossProfit).length} ${tx('accounts')}`} />
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expense.rows.filter((r) => !r.affectsGrossProfit).map((row, idx) => (
                      <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--danger)', fontWeight: 650 }}>{cg(row.amount)}</td>
                      </tr>
                    ))}
                    {data.expense.rows.filter((r) => !r.affectsGrossProfit).length === 0 && (
                      <tr><td colSpan={2} style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>{tx('No operating expenses recorded')}</td></tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr style={{ borderTop: '2px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx('Total Expenses')}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--danger)' }}>{cg(data.expense.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Panel>
          </div>

          {/* Net Profit / Loss */}
          <Panel>
            <PanelHeader title={tx('Net Result')} />
            <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>
                {tx('Gross Profit')}
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: data.grossProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {cg(data.grossProfit)}
              </div>
              <div style={{ height: 1, width: 120, background: 'var(--border)', margin: '4px 0' }} />
              <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>
                {tx(data.isProfit ? 'Net Profit' : 'Net Loss')}
              </div>
              <div style={{ fontSize: 34, fontWeight: 800, color: data.isProfit ? 'var(--success)' : 'var(--danger)' }}>
                {data.isProfit ? '' : '-'}{cg(data.netProfit)}
              </div>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

function BalanceSheetTab() {
  const language = useAppStore((s) => s.settings.language);
  const [data, setData] = useState<BalanceSheetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tx = useCallback((v: string) => uiText(language, v), [language]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getBalanceSheetInBackend();
      setData(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load balance sheet');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getBalanceSheetInBackend()
      .then((res) => { if (!cancelled) setData(res); })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load balance sheet'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: sp.md + 2 }}>
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: fs.xl }}>{tx('Computing balance sheet...')}</span>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: sp.md + 2 }}>
        <Badge tone={data.isBalanced ? 'success' : 'danger'}>
          {data.isBalanced ? tx('Balanced') : tx('Unbalanced')}
        </Badge>
        <Button variant="ghost" onClick={fetchData}><RefreshCw size={15} /> {tx('Refresh')}</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg + 2 }}>
        {/* Assets */}
        <Panel>
          <PanelHeader title={tx('Assets')} subtitle={`${data.assets.rows.length} ${tx('accounts')}`} />
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                </tr>
              </thead>
              <tbody>
                {data.assets.rows.map((row, idx) => (
                  <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: row.isNegative ? 'var(--danger)' : 'var(--text-primary)', fontWeight: 650 }}>{cg(row.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx('Total Assets')}</td>
                  <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--success)' }}>{cg(data.assets.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Panel>

        {/* Contra Assets */}
        {data.contraAssets && data.contraAssets.rows.length > 0 && (
          <Panel>
            <PanelHeader title={tx('Less: Contra Assets')} subtitle={`${data.contraAssets.rows.length} ${tx('accounts')}`} />
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.contraAssets.rows.map((row, idx) => (
                    <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--danger)', fontWeight: 650 }}>({cg(row.amount)})</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '2px solid var(--border)' }}>
                    <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx('Total Contra Assets')}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--danger)' }}>({cg(data.contraAssets.total)})</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Panel>
        )}

        {/* Liabilities & Equity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
          <Panel>
            <PanelHeader title={tx('Liabilities')} subtitle={`${data.liabilities.rows.length} ${tx('accounts')}`} />
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.liabilities.rows.map((row, idx) => (
                    <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650 }}>{cg(row.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '2px solid var(--border)' }}>
                    <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx('Total Liabilities')}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--text-primary)' }}>{cg(data.liabilities.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={tx('Equity')} subtitle={`${data.equity.rows.length} ${tx('accounts')}`} />
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.equity.rows.map((row, idx) => (
                    <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650 }}>{cg(row.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '2px solid var(--border)' }}>
                    <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx('Total Equity')}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--text-primary)' }}>{cg(data.equity.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Panel>
        </div>
      </div>

      <Panel>
        <PanelHeader title={tx('Balance Sheet Summary')} />
        <div style={{ padding: sp.xl, display: 'flex', justifyContent: 'center', gap: sp["4xl"], flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase', marginBottom: 4 }}>{tx('Gross Assets')}</div>
            <div style={{ fontSize: fs["4xl"], fontWeight: 700, color: 'var(--text-muted)' }}>{cg(data.assets.total)}</div>
          </div>
          {data.contraAssets && data.contraAssets.rows.length > 0 && (
            <>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase', marginBottom: 4 }}>{tx('Contra')}</div>
                <div style={{ fontSize: fs["4xl"], fontWeight: 700, color: 'var(--danger)' }}>(-{cg(data.contraAssets.total)})</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', fontSize: fs["4xl"] }}>=</div>
            </>
          )}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase', marginBottom: 4 }}>{tx('Net Assets')}</div>
            <div style={{ fontSize: fs["5xl"], fontWeight: 800, color: 'var(--success)' }}>{cg(data.netAssets ?? data.totalAssets)}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', fontSize: fs["4xl"] }}>=</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase', marginBottom: 4 }}>{tx('Liabilities + Equity')}</div>
            <div style={{ fontSize: fs["5xl"], fontWeight: 800, color: 'var(--accent)' }}>{cg(data.totalLiabilitiesEquity)}</div>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function LedgerTab() {
  const language = useAppStore((s) => s.settings.language);
  const [accounts, setAccounts] = useState<Record<string, unknown>[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [data, setData] = useState<AccountLedgerResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const tx = useCallback((v: string) => uiText(language, v), [language]);

  useEffect(() => {
    listAccountsInBackend().then((r) => setAccounts(r.accounts)).catch(() => {});
  }, []);

  const fetchLedger = useCallback(async () => {
    if (!selectedId) return;
    setLoading(true);
    setError('');
    try {
      const res = await getAccountLedgerInBackend(selectedId, { fromDate: fromDate || undefined, toDate: toDate || undefined, page, pageSize: 30 });
      setData(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load ledger');
    } finally {
      setLoading(false);
    }
  }, [selectedId, fromDate, toDate, page]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getAccountLedgerInBackend(selectedId, { fromDate: fromDate || undefined, toDate: toDate || undefined, page, pageSize: 30 });
        if (!cancelled) setData(res);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load ledger');
      }
      if (!cancelled) setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [selectedId, fromDate, toDate, page]);

  const selectedAccount = accounts.find((a) => String(a.accountId ?? a.id ?? '') === selectedId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: br.lg, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Field label={tx('Account')}>
          <select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setPage(1); }}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none', minWidth: 220 }}>
            <option value="">{tx('Select account...')}</option>
            {accounts
              .filter((a) => a.active !== false)
              .sort((a, b) => String(a.code ?? '').localeCompare(String(b.code ?? '')))
              .map((a) => {
                const aid = String(a.accountId ?? a.id ?? '');
                return (
                  <option key={aid} value={aid}>{String(a.code ?? '')} - {String(a.name ?? '')}</option>
                );
              })}
          </select>
        </Field>
        <Field label={tx('From')}>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
        </Field>
        <Field label={tx('To')}>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
        </Field>
        <Button variant="ghost" onClick={() => { setPage(1); fetchLedger(); }} disabled={!selectedId}>
          <Filter size={15} /> {tx('View')}
        </Button>
      </div>

      {selectedAccount && data && (
        <Panel style={{ padding: sp.xl }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: sp.lg }}>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</p>
              <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 16 }}>{String(selectedAccount.name ?? '')}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.md }}>
                {String(selectedAccount.code ?? '')} · {String(data.account.groupName ?? '')}
              </p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Opening Balance')}</p>
              <p style={{ color: 'var(--text-secondary)', fontWeight: 700, fontSize: fs["3xl"] }}>{cg(data.account.openingBalance)}</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Current Balance')}</p>
              <p style={{ color: data.account.currentBalance >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 700, fontSize: fs["3xl"] }}>{cg(data.account.currentBalance)}</p>
            </div>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader title={tx('Account Ledger')} subtitle={data ? `${data.pagination.total} ${tx('transactions')}` : ''} />
        {!selectedId ? (
          <div style={{ padding: sp["3xl"], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.lg }}>
            {tx('Select an account to view its ledger.')}
          </div>
        ) : loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: sp["5xl"], gap: sp.md }}>
            <Loader2 size={18} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
            <span style={{ color: 'var(--text-muted)', fontSize: fs.lg }}>{tx('Loading ledger...')}</span>
          </div>
        ) : !data || data.transactions.length === 0 ? (
          <div style={{ padding: sp["3xl"], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.lg }}>
            {tx('No transactions found for this account.')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Date')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Memo')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Source')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Debit')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Credit')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Balance')}</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((txn, idx) => (
                  <tr key={`${txn.journalId}-${idx}`} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 12px', color: 'var(--text-muted)', fontSize: fs.md }}>{String(txn.date ?? '').slice(0, 10)}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{tx(txn.memo || '')}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-secondary)', fontSize: fs.md }}>{txn.source}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650 }}>{txn.debit > 0 ? cg(txn.debit) : ''}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650 }}>{txn.credit > 0 ? cg(txn.credit) : ''}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: txn.balance >= 0 ? 'var(--text-primary)' : 'var(--danger)', fontWeight: 750, fontFamily: 'monospace' }}>{cg(txn.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.pagination.totalPages > 1 && (
              <div style={{ padding: '10px 12px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'center', gap: 8 }}>
                {Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1).slice(0, 10).map((p) => (
                  <UIButton key={p} variant={page === p ? 'default' : 'ghost'} size="sm" onClick={() => setPage(p)}
                    style={{ width: 32, height: 32, padding: 0, borderRadius: br.md, fontSize: fs.md, fontWeight: 700 }}>
                    {p}
                  </UIButton>
                ))}
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

// ─── Vouchers Tab ────────────────────────────────────────────────────

const VOUCHER_TYPE_ICONS: Record<string, React.ReactNode> = {
  payment: <ArrowRight size={18} />, receipt: <ArrowLeft size={18} />, contra: <ArrowLeftRight size={18} />,
  credit_note: 'CN', debit_note: 'DN', sales: 'S', purchase: 'P', journal: 'J',
  deferred_revenue: 'DR', dividend: 'DIV', inventory_writeoff: 'IWO',
};

function voucherBg(color: string, pct: number): string {
  return `color-mix(in srgb, ${color} ${pct}%, transparent)`;
}

const VOUCHER_COLORS: Record<string, string> = {
  payment: 'var(--voucher-payment)', receipt: 'var(--voucher-receipt)', contra: 'var(--voucher-contra)',
  credit_note: 'var(--voucher-credit-note)', debit_note: 'var(--voucher-debit-note)', sales: 'var(--voucher-sales)',
  purchase: 'var(--voucher-purchase)', journal: 'var(--voucher-journal)',
  deferred_revenue: 'var(--voucher-deferred-revenue)', dividend: 'var(--voucher-dividend)', inventory_writeoff: 'var(--voucher-inventory-writeoff)',
};

function VouchersTab() {
  const language = useAppStore((s) => s.settings.language);
  const tx = useCallback((v: string) => uiText(language, v), [language]);
  const [types, setTypes] = useState<VoucherTypeMeta[]>([]);
  const [accounts, setAccounts] = useState<Record<string, unknown>[]>([]);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'create'|'list'>('list');

  // Form state
  const [selType, setSelType] = useState<VoucherType|''>('');
  const [fDate, setFDate] = useState(todayStr());
  const [fMemo, setFMemo] = useState('');
  const [fAmt, setFAmt] = useState('');
  const [fFrom, setFFrom] = useState('');
  const [fTo, setFTo] = useState('');
  const [fDebit, setFDebit] = useState('');
  const [fCredit, setFCredit] = useState('');
  const [fSales, setFSales] = useState('');
  const [fPurchase, setFPurchase] = useState('');
  const [fSalesRet, setFSalesRet] = useState('');
  const [fPurchaseRet, setFPurchaseRet] = useState('');
  const [fReceivable, setFReceivable] = useState('');
  const [fPayable, setFPayable] = useState('');
  const [fVat, setFVat] = useState('');
  const [fTax, setFTax] = useState('');
  const [fPartyName, setFPartyName] = useState('');
  const [fPmtMethod, setFPmtMethod] = useState('');
  const [saving, setSaving] = useState(false);

  // List state
  const [vouchers, setVouchers] = useState<Record<string, unknown>[]>([]);
  const [pg, setPg] = useState({ page: 1, totalPages: 1, total: 0 });
  const [listLoading, setListLoading] = useState(false);
  const [lType, setLType] = useState('');
  const [lFrom, setLFrom] = useState('');
  const [lTo, setLTo] = useState('');

  // Load types and accounts on mount
  useEffect(() => {
    listVoucherTypesInBackend().then(r => setTypes(r.types)).catch(() => {});
    listAccountsInBackend().then(r => setAccounts(r.accounts)).catch(() => {});
  }, []);

  const fetchList = useCallback(async (page = 1) => {
    setListLoading(true); setError('');
    try {
      const res = await listVouchersInBackend({ page, pageSize: 25, fromDate: lFrom || undefined, toDate: lTo || undefined, voucherType: lType || undefined });
      setVouchers(res.entries);
      setPg(prev => ({ ...prev, ...res.pagination, page }));
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setListLoading(false); }
  }, [lFrom, lTo, lType]);

  useEffect(() => {
    if (mode !== 'list') return;
    let cancelled = false;
    const load = async () => {
      setListLoading(true);
      setError('');
      try {
        const res = await listVouchersInBackend({ page: 1, pageSize: 25, fromDate: lFrom || undefined, toDate: lTo || undefined, voucherType: lType || undefined });
        if (!cancelled) { setVouchers(res.entries); setPg(prev => ({ ...prev, ...res.pagination, page: 1 })); }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed');
      }
      if (!cancelled) setListLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [mode, lFrom, lTo, lType]);

  const reset = () => { setSelType(''); setFDate(todayStr()); setFMemo(''); setFAmt(''); setFFrom(''); setFTo(''); setFDebit(''); setFCredit(''); setFSales(''); setFPurchase(''); setFSalesRet(''); setFPurchaseRet(''); setFReceivable(''); setFPayable(''); setFVat(''); setFTax(''); setFPartyName(''); setFPmtMethod(''); };

  const handleCreate = async () => {
    if (!selType) return;
    setSaving(true); setError('');
    try {
      const p: Record<string,unknown> = { voucherType: selType, date: fDate, memo: fMemo, amount: parseFloat(fAmt)||0, fromAccountId: fFrom, toAccountId: fTo, debitAccountId: fDebit, creditAccountId: fCredit, salesAccountId: fSales, purchaseAccountId: fPurchase, salesReturnAccountId: fSalesRet, purchaseReturnAccountId: fPurchaseRet, receivableAccountId: fReceivable, payableAccountId: fPayable, vatAccountId: fVat, taxAmount: parseFloat(fTax)||0, partyName: fPartyName, paymentMethod: fPmtMethod };
      Object.keys(p).forEach(k => { if (!p[k] || p[k] === 0) delete p[k]; });
      await createVoucherInBackend(p);
      reset(); setMode('list'); fetchList();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (vid: string) => {
    try { await deleteVoucherInBackend(vid); fetchList(pg.page); } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  };

  const accOpts = useMemo(() => accounts.filter(a => a.active !== false).sort((a,b) => String(a.code??'').localeCompare(String(b.code??''))).map(a => ({ id: String(a.accountId??a.id??''), label: `${a.code??''} - ${a.name??''}` })), [accounts]);

  const sel = (v: string, onChange: (v:string)=>void, label: string) => (
    <Field label={tx(label)}>
      <select value={v} onChange={e => onChange(e.target.value)}
        style={{ width:'100%', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, padding:'8px 12px', color:'var(--text-primary)', fontSize:13, outline:'none' }}>
        <option value="">{tx('Select...')}</option>
        {accOpts.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
      </select>
    </Field>
  );

  const inp = (v: string, onChange: (v:string)=>void, label: string, type = 'text', ph = '') => (
    <Field label={tx(label)}>
      <input type={type} value={v} onChange={e => onChange(e.target.value)} placeholder={ph || tx(label)}
        style={{ width:'100%', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, padding:'8px 12px', color:'var(--text-primary)', fontSize:13, outline:'none' }} />
    </Field>
  );

  if (mode === 'create') {
    return (
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        {error && <div style={{ padding:'10px 14px', borderRadius:10, background:'color-mix(in srgb, var(--danger) 10%, transparent)', color:'var(--danger)', fontSize:13, display:'flex', alignItems:'center', gap:8 }}><AlertCircle size={15} /> {error}</div>}

        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <Button onClick={() => { reset(); setMode('list'); }} variant="ghost"><ChevronRight size={15} /> {tx('Back to list')}</Button>
        </div>

        {!selType ? (
          <Panel>
            <PanelHeader title={tx('Select Voucher Type')} subtitle={tx('Choose the type of transaction to record')} />
            <div style={{ padding:16, display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(140px,1fr))', gap:10 }}>
              {(types.length > 0 ? types : [
                { slug:'payment', name:'Payment', prefix:'PMT', description:'Outgoing payments' },
                { slug:'receipt', name:'Receipt', prefix:'RCT', description:'Incoming payments' },
                { slug:'contra', name:'Contra', prefix:'CTR', description:'Cash/bank transfer' },
                { slug:'credit_note', name:'Credit Note', prefix:'CN', description:'Sales return' },
                { slug:'debit_note', name:'Debit Note', prefix:'DN', description:'Purchase return' },
                { slug:'sales', name:'Sales', prefix:'SAL', description:'Goods/services sold' },
                { slug:'purchase', name:'Purchase', prefix:'PUR', description:'Goods/services bought' },
                { slug:'journal', name:'Journal', prefix:'JRN', description:'Adjustment entries' },
                { slug:'deferred_revenue', name:'Deferred Revenue', prefix:'DEF', description:'Advance from customer' },
                { slug:'dividend', name:'Dividend', prefix:'DIV', description:'Dividend to owners' },
                { slug:'inventory_writeoff', name:'Inventory Write-Off', prefix:'IWO', description:'Loss / theft write-off' },
              ]).map(t => {
                const isSel = selType === t.slug;
                const color = VOUCHER_COLORS[t.slug] || 'var(--accent)';
                return (
                  <UIButton key={t.slug} variant="ghost" onClick={() => setSelType(t.slug as VoucherType)}
                    style={{
                      display:'flex', flexDirection:'column', alignItems:'center', gap:6,
                      padding:'14px 10px', borderRadius:12, height:'auto',
                      background: isSel ? voucherBg(color, 10) : 'var(--bg-card)',
                      border: isSel ? `2px solid ${color}` : '1px solid var(--border)',
                      color: 'var(--text-primary)', fontSize:12, fontWeight:600,
                    }}
                  >
                    <div style={{ width:36, height:36, borderRadius:'50%', background:voucherBg(color, 13), color, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:14 }}>
                      {VOUCHER_TYPE_ICONS[t.slug] || t.slug[0].toUpperCase()}
                    </div>
                    <span>{tx(t.name)}</span>
                    <span style={{ color:'var(--text-muted)', fontSize:10, fontWeight:400, textAlign:'center', lineHeight:1.3 }}>{tx(t.description)}</span>
                  </UIButton>
                );
              })}
            </div>
          </Panel>
        ) : (
          <Panel style={{ padding:16 }}>
            <PanelHeader
              title={`${tx('New')}: ${tx(types.find(t => t.slug === selType)?.name || selType)} ${tx('Voucher')}`}
              subtitle={tx('Fill in the details below')}
            />
            <div style={{ display:'grid', gap:12, marginTop:12 }}>
              {/* Common fields */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                {inp(fDate, setFDate, 'Date', 'date')}
                {inp(fPartyName, setFPartyName, 'Party name')}
              </div>
              {inp(fMemo, setFMemo, 'Narration / Memo', 'text', 'Description of transaction')}

              {/* Amount (shown for all except journal) */}
              {selType !== 'journal' && inp(fAmt, setFAmt, 'Amount', 'number', '0')}

              {/* Tax amount (sales/purchase only) */}
              {(selType === 'sales' || selType === 'purchase') && (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  {inp(fTax, setFTax, 'Tax Amount', 'number', '0')}
                  {sel(fVat, setFVat, 'VAT Account')}
                </div>
              )}

              {/* Payment method (sales/purchase only) */}
              {(selType === 'sales' || selType === 'purchase') && (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  {inp(fPmtMethod, setFPmtMethod, 'Payment method', 'text', 'Cash/Card/Bank')}
                  <div />
                </div>
              )}

              {/* Type-specific account fields */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                {selType === 'payment' && <>{sel(fFrom, setFFrom, 'Cash/Bank Account')}{sel(fTo, setFTo, 'Expense Account')}</>}
                {selType === 'receipt' && <>{sel(fFrom, setFFrom, 'Income Account')}{sel(fTo, setFTo, 'Cash/Bank Account')}</>}
                {selType === 'contra' && <>{sel(fFrom, setFFrom, 'From Account')}{sel(fTo, setFTo, 'To Account')}</>}
                {selType === 'credit_note' && <>{sel(fSalesRet, setFSalesRet, 'Sales Return Account')}{sel(fReceivable, setFReceivable, 'Receivable Account')}</>}
                {selType === 'debit_note' && <>{sel(fPayable, setFPayable, 'Payable Account')}{sel(fPurchaseRet, setFPurchaseRet, 'Purchase Return Account')}</>}
                {selType === 'sales' && <>{sel(fDebit, setFDebit, 'Debit / Receivable Account')}{sel(fSales, setFSales, 'Sales Account')}</>}
                {selType === 'purchase' && <>{sel(fPurchase, setFPurchase, 'Purchase Account')}{sel(fCredit, setFCredit, 'Credit / Payable Account')}</>}
                {selType === 'deferred_revenue' && <>{sel(fFrom, setFFrom, 'Cash/Bank Account')}{sel(fTo, setFTo, 'Unearned Revenue Account')}</>}
                {selType === 'dividend' && <>{sel(fDebit, setFDebit, 'Retained Earnings')}{sel(fCredit, setFCredit, 'Cash/Bank Account')}</>}
                {selType === 'inventory_writeoff' && <>{sel(fDebit, setFDebit, 'Inventory Loss Expense')}{sel(fCredit, setFCredit, 'Inventory Account')}</>}
                {selType === 'journal' && <>
                  <Field label={tx('Debit Account')}>{sel(fDebit, setFDebit, '')}</Field>
                  <Field label={tx('Credit Account')}>{sel(fCredit, setFCredit, '')}</Field>
                </>}
              </div>

              <div style={{ display:'flex', gap:8, marginTop:4 }}>
                <Button onClick={handleCreate} disabled={saving || (!fAmt && selType !== 'journal') || (selType === 'journal' && (!fDebit || !fCredit))}>
                  {saving ? tx('Posting...') : tx('Post Voucher')}
                </Button>
                <Button variant="ghost" onClick={() => { setSelType(''); }}>{tx('Change type')}</Button>
                <Button variant="ghost" onClick={() => { reset(); setMode('list'); }}>{tx('Cancel')}</Button>
              </div>
            </div>
          </Panel>
        )}
      </div>
    );
  }

  // ── List mode ────────────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      {error && <div style={{ padding:'10px 14px', borderRadius:10, background:'color-mix(in srgb, var(--danger) 10%, transparent)', color:'var(--danger)', fontSize:13, display:'flex', alignItems:'center', gap:8 }}><AlertCircle size={15} /> {error}</div>}

      <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'flex-end' }}>
        <Button onClick={() => { reset(); setMode('create'); }}><PlusCircle size={15} /> {tx('New Voucher')}</Button>

        <div style={{ flex:1, display:'flex', gap:10, justifyContent:'flex-end', flexWrap:'wrap' }}>
          <select value={lType} onChange={e => setLType(e.target.value)}
            style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, padding:'7px 12px', color:'var(--text-primary)', fontSize:12, outline:'none' }}>
            <option value="">{tx('All types')}</option>
            {(types.length > 0 ? types : []).map(t => <option key={t.slug} value={t.slug}>{tx(t.name)}</option>)}
          </select>
          <input type="date" value={lFrom} onChange={e => setLFrom(e.target.value)} placeholder={tx('From')}
            style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, padding:'7px 12px', color:'var(--text-primary)', fontSize:12, outline:'none', maxWidth:140 }} />
          <input type="date" value={lTo} onChange={e => setLTo(e.target.value)} placeholder={tx('To')}
            style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, padding:'7px 12px', color:'var(--text-primary)', fontSize:12, outline:'none', maxWidth:140 }} />
          <Button variant="ghost" onClick={() => fetchList(1)}><Filter size={14} /> {tx('Filter')}</Button>
        </div>
      </div>

      <Panel>
        <PanelHeader title={tx('Voucher Entries')} subtitle={`${pg.total} ${tx('entries')}`} />
        {listLoading ? (
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:40, gap:8 }}>
            <Loader2 size={18} className="animate-spin" style={{ color:'var(--text-muted)' }} />
            <span style={{ color:'var(--text-muted)', fontSize:13 }}>{tx('Loading...')}</span>
          </div>
        ) : vouchers.length === 0 ? (
          <div style={{ padding:24, textAlign:'center', color:'var(--text-muted)', fontSize:13 }}>{tx('No vouchers found. Create one to get started.')}</div>
        ) : (
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
              <thead>
                <tr style={{ borderBottom:'1px solid var(--border)' }}>
                  <th style={{ padding:'10px 12px', textAlign:'left', color:'var(--text-muted)', fontSize:11, fontWeight:650, textTransform:'uppercase' }}>{tx('Type')}</th>
                  <th style={{ padding:'10px 12px', textAlign:'left', color:'var(--text-muted)', fontSize:11, fontWeight:650, textTransform:'uppercase' }}>{tx('Date')}</th>
                  <th style={{ padding:'10px 12px', textAlign:'left', color:'var(--text-muted)', fontSize:11, fontWeight:650, textTransform:'uppercase' }}>{tx('Memo')}</th>
                  <th style={{ padding:'10px 12px', textAlign:'right', color:'var(--text-muted)', fontSize:11, fontWeight:650, textTransform:'uppercase' }}>{tx('Amount')}</th>
                  <th style={{ padding:'10px 12px', textAlign:'center', color:'var(--text-muted)', fontSize:11, fontWeight:650, textTransform:'uppercase' }}>{tx('Status')}</th>
                  <th style={{ padding:'10px 12px', textAlign:'center', width:50 }}></th>
                </tr>
              </thead>
              <tbody>
                {vouchers.map((v) => {
                  const vid = String(v.journalId ?? v.id ?? '');
                  const vt = String(v.voucherType ?? '');
                  const color = VOUCHER_COLORS[vt] || 'var(--accent)';
                  const balanced = Math.abs((v.totalDebit as number||0) - (v.totalCredit as number||0)) < 0.01;
                  return (
                    <tr key={vid} style={{ borderBottom:'1px solid var(--border-subtle)' }}>
                      <td style={{ padding:'8px 12px' }}>
                        <span style={{
                          display:'inline-flex', alignItems:'center', gap:4,
                          padding:'2px 8px', borderRadius:6, fontSize:11, fontWeight:700,
                          background: color+'15', color,
                        }}>
                          {vt.replace('_',' ').toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding:'8px 12px', color:'var(--text-muted)', fontSize:12 }}>{(v.date as string||'').slice(0,10)}</td>
                      <td style={{ padding:'8px 12px', color:'var(--text-primary)', fontWeight:600, maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{String(v.memo ?? '')}</td>
                      <td style={{ padding:'8px 12px', textAlign:'right', fontWeight:700, color:'var(--text-primary)', fontFamily:'monospace', fontSize:13 }}>{cg(v.totalDebit as number||0)}</td>
                      <td style={{ padding:'8px 12px', textAlign:'center' }}>
                        <Badge tone={balanced ? 'success' : 'danger'}>{balanced ? tx('OK') : tx('Unbalanced')}</Badge>
                      </td>
                      <td style={{ padding:'8px 12px', textAlign:'center' }}>
                        {!v.locked && (
                          <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(vid)}>
                            <Trash2 size={13} />
                          </UIButton>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {pg.totalPages > 1 && (
              <div style={{ padding:'10px 12px', borderTop:'1px solid var(--border)', display:'flex', justifyContent:'center', gap:8 }}>
                {Array.from({ length: pg.totalPages }, (_, i) => i + 1).map(p => (
                  <UIButton key={p} variant={pg.page === p ? 'default' : 'ghost'} size="sm" onClick={() => fetchList(p)}
                    style={{ width:32, height:32, padding:0, borderRadius:8, fontSize:12, fontWeight:700 }}>
                    {p}
                  </UIButton>
                ))}
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

// ─── VAT Reports Tab ──────────────────────────────────────────────────

function VATTab() {
  const language = useAppStore((s) => s.settings.language);
  const { journalEntries, sales, purchases } = useAppStore();
  const tx = useCallback((v: string) => uiText(language, v), [language]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(todayStr());

  const vatData = useMemo(() => {
    const from = fromDate || '2000-01-01';
    const to = toDate || '2099-12-31';

    const outputVAT = journalEntries
      .filter((je) => je.date >= from && je.date <= to && je.source === 'Sale')
      .reduce((sum, je) => sum + je.lines.filter((l) => l.accountId === 'acct-vat' && l.credit > 0).reduce((s, l) => s + l.credit, 0), 0);

    const inputVAT = journalEntries
      .filter((je) => je.date >= from && je.date <= to && (je.source === 'Purchase' || je.source === 'Expense'))
      .reduce((sum, je) => sum + je.lines.filter((l) => l.accountId === 'acct-vat' && l.debit > 0).reduce((s, l) => s + l.debit, 0), 0);

    const netVAT = outputVAT - inputVAT;

    // Monthly breakdown
    const months = new Map<string, { output: number; input: number }>();
    const allEntries = journalEntries.filter((je) => je.date >= from && je.date <= to && je.lines.some((l) => l.accountId === 'acct-vat'));
    for (const je of allEntries) {
      const month = je.date.slice(0, 7);
      if (!months.has(month)) months.set(month, { output: 0, input: 0 });
      const m = months.get(month)!;
      m.output += je.lines.filter((l) => l.accountId === 'acct-vat' && l.credit > 0).reduce((s, l) => s + l.credit, 0);
      m.input += je.lines.filter((l) => l.accountId === 'acct-vat' && l.debit > 0).reduce((s, l) => s + l.debit, 0);
    }

    return { outputVAT, inputVAT, netVAT, months: Array.from(months.entries()).sort(([a], [b]) => a.localeCompare(b)) };
  }, [journalEntries, fromDate, toDate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Field label={tx('From date')}>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
        </Field>
        <Field label={tx('To date')}>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '8px 12px', color: 'var(--text-primary)', fontSize: fs.lg, outline: 'none' }} />
        </Field>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: sp.lg }}>
        <Panel>
          <div style={{ padding: sp.xl, textAlign: 'center' }}>
            <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Output VAT')}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--danger)', marginTop: 8 }}>{cg(vatData.outputVAT)}</div>
          </div>
        </Panel>
        <Panel>
          <div style={{ padding: sp.xl, textAlign: 'center' }}>
            <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Input VAT')}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--success)', marginTop: 8 }}>{cg(vatData.inputVAT)}</div>
          </div>
        </Panel>
        <Panel>
          <div style={{ padding: sp.xl, textAlign: 'center' }}>
            <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>{tx('Net VAT')}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: vatData.netVAT >= 0 ? 'var(--danger)' : 'var(--success)', marginTop: 8 }}>
              {vatData.netVAT >= 0 ? '' : '-'}{cg(Math.abs(vatData.netVAT))}
            </div>
            <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', marginTop: 4 }}>
              {vatData.netVAT >= 0 ? tx('Payable to tax authority') : tx('Refundable from tax authority')}
            </div>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title={tx('Monthly VAT Breakdown')} subtitle={`${vatData.months.length} ${tx('months')}`} />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Month')}</th>
                <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Output VAT')}</th>
                <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Input VAT')}</th>
                <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Net VAT')}</th>
              </tr>
            </thead>
            <tbody>
              {vatData.months.map(([month, data]) => {
                const net = data.output - data.input;
                return (
                  <tr key={month} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 12px', color: 'var(--text-primary)', fontWeight: 600 }}>{month}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--danger)' }}>{cg(data.output)}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--success)' }}>{cg(data.input)}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: net >= 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>{cg(net)}</td>
                  </tr>
                );
              })}
              {vatData.months.length === 0 && (
                <tr><td colSpan={4} style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>{tx('No VAT transactions found in this period')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

// ─── Bank Reconciliation Tab ──────────────────────────────────────────

function BankReconTab() {
  const language = useAppStore((s) => s.settings.language);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const tx = useCallback((v: string) => uiText(language, v), [language]);
  const [summary, setSummary] = useState<ReconciliationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getReconciliationSummaryInBackend()
      .then((res) => { if (!cancelled) setSummary(res as unknown as ReconciliationSummary); })
      .catch(() => { if (!cancelled) setError('Failed to load summary'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (<div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:60, gap:8 }}>
      <Loader2 size={18} className="animate-spin" style={{ color:'var(--text-muted)' }} />
      <span style={{ color:'var(--text-muted)', fontSize:13 }}>{tx('Loading bank reconciliation...')}</span>
    </div>);
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      {error && <div style={{ padding:'10px 14px', borderRadius:10, background:'color-mix(in srgb, var(--danger) 10%, transparent)', color:'var(--danger)', fontSize:13, display:'flex', alignItems:'center', gap:8 }}><AlertCircle size={15} /> {error}</div>}
      {summary && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px, 1fr))', gap:12 }}>
          <StatTile label={tx('Total Statements')} value={summary.totalStatements} tone="accent"/>
          <StatTile label={tx('Reconciled')} value={summary.reconciled} tone="success"/>
          <StatTile label={tx('Partially Reconciled')} value={summary.partiallyReconciled} tone="warning"/>
          <StatTile label={tx('Pending')} value={summary.pending} tone="neutral"/>
        </div>
      )}
      <Panel>
        <PanelHeader title={tx('Bank Reconciliation')} subtitle={tx('Match bank statements with book entries')} />
        <div style={{ padding:24, textAlign:'center', color:'var(--text-muted)', fontSize:13 }}>
          <p style={{ marginBottom:16 }}>{tx('Full bank reconciliation with CSV/PDF import, auto-matching, and manual matching is available.')}</p>
          <Button onClick={() => setActivePage('bank-reconciliation')}>
            <ArrowLeftRight size={14} /> {tx('Go to Bank Reconciliation')}
          </Button>
        </div>
      </Panel>
      {summary && summary.recentStatements && summary.recentStatements.length > 0 && (
        <Panel>
          <PanelHeader title={tx('Recent Statements')} subtitle={`${summary.recentStatements.length} ${tx('imported')}`} />
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
              <thead>
                <tr style={{ borderBottom:'1px solid var(--border)', textAlign:'left' }}>
                  <th style={{ padding:'8px 12px', color:'var(--text-muted)' }}>{tx('Account')}</th>
                  <th style={{ padding:'8px 12px', color:'var(--text-muted)' }}>{tx('Period')}</th>
                  <th style={{ padding:'8px 12px', textAlign:'right', color:'var(--text-muted)' }}>{tx('Opening')}</th>
                  <th style={{ padding:'8px 12px', textAlign:'right', color:'var(--text-muted)' }}>{tx('Closing')}</th>
                  <th style={{ padding:'8px 12px', textAlign:'center', color:'var(--text-muted)' }}>{tx('Status')}</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentStatements.map((stmt) => (
                  <tr key={stmt.statementId} style={{ borderBottom:'1px solid var(--border-subtle)' }}>
                    <td style={{ padding:'8px 12px', fontWeight:600, color:'var(--text-primary)' }}>{stmt.bankAccountName}</td>
                    <td style={{ padding:'8px 12px', color:'var(--text-secondary)' }}>{stmt.statementPeriod}</td>
                    <td style={{ padding:'8px 12px', textAlign:'right', color:'var(--text-primary)' }}>{cg(stmt.openingBalance)}</td>
                    <td style={{ padding:'8px 12px', textAlign:'right', color:'var(--text-primary)' }}>{cg(stmt.closingBalance)}</td>
                    <td style={{ padding:'8px 12px', textAlign:'center' }}>
                      <Badge tone={stmt.status === 'Reconciled' ? 'success' : stmt.status === 'Partially Reconciled' ? 'warning' : 'neutral'}>
                        {tx(stmt.status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}

// ─── Advanced Reports Tab ─────────────────────────────────────────────

function renderCashFlow(data: CashFlowResponse | null, tx: (v: string) => string) {
  if (!data) return <div style={{padding:40,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No data available')}</div>;
  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12}}>
        <StatTile label={tx('Opening Cash')} value={cg(data.openingCash)} tone="accent"/>
        <StatTile label={tx('Closing Cash')} value={cg(data.closingCash)} tone="success"/>
        <StatTile label={tx('Net Cash Change')} value={cg(data.netCashChange)} tone={data.netCashChange>=0?'success':'danger'}/>
      </div>
      <Panel>
        <PanelHeader title={tx('Operating Activities')} subtitle={tx('Indirect Method')}/>
        <div style={{padding:16,display:'flex',flexDirection:'column',gap:8,fontSize:13}}>
          <div style={{display:'flex',justifyContent:'space-between'}}><span>Net Profit</span><strong>{cg(data.operatingActivities.netProfit)}</strong></div>
          <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Depreciation Adjustment</span><span>{cg(data.operatingActivities.adjustments.depreciation)}</span></div>
          <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Changes in Receivables</span><span>{cg(data.operatingActivities.adjustments.changesInReceivables)}</span></div>
          <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Changes in Payables</span><span>{cg(data.operatingActivities.adjustments.changesInPayables)}</span></div>
          <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Changes in Inventory</span><span>{cg(data.operatingActivities.adjustments.changesInInventory)}</span></div>
          <div style={{display:'flex',justifyContent:'space-between',fontWeight:700,borderTop:'1px solid var(--border)',paddingTop:8,marginTop:4}}><span>Net Cash from Operating Activities</span><span>{cg(data.operatingActivities.netCashFromOperations)}</span></div>
        </div>
      </Panel>
      <Panel>
        <PanelHeader title={tx('Investing & Financing Activities')}/>
        <div style={{padding:16,display:'flex',flexDirection:'column',gap:8,fontSize:13}}>
          <div style={{display:'flex',justifyContent:'space-between'}}><span>Net Cash from Investing Activities</span><strong>{cg(data.investingActivities.netCashFromInvesting)}</strong></div>
          <div style={{display:'flex',justifyContent:'space-between'}}><span>Net Cash from Financing Activities</span><strong>{cg(data.financingActivities.netCashFromFinancing)}</strong></div>
        </div>
      </Panel>
    </div>
  );
}

function renderRatios(data: RatioAnalysisResponse | null) {
  if (!data) return <div style={{padding:40,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>No data available</div>;
  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {Object.entries(data.ratios).map(([category, ratios]: [string, Record<string, RatioItem>]) => (
        <Panel key={category} style={{padding:0}}>
          <PanelHeader title={category.toUpperCase() + ' RATIOS'}/>
          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
              <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
                <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>Ratio</th>
                <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>Formula</th>
                <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>Benchmark</th>
                <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>Value</th>
              </tr></thead>
              <tbody>
                {Object.entries(ratios).map(([name, r]: [string, RatioItem]) => (
                  <tr key={name} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                    <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{name.replace(/([A-Z])/g, ' $1')}</td>
                    <td style={{padding:'8px 12px',color:'var(--text-secondary)'}}>{r.formula}</td>
                    <td style={{padding:'8px 12px',color:'var(--text-muted)'}}>{r.benchmark}</td>
                    <td style={{padding:'8px 12px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ))}
    </div>
  );
}

function renderAging(data: AgeingAnalysisResponse | null, tx: (v: string) => string) {
  if (!data) return <div style={{padding:40,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No data available')}</div>;
  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <StatTile label={tx('Total Outstanding')} value={cg(data.totalAmount)} tone="warning"/>
      <Panel>
        <PanelHeader title={tx('Ageing Buckets')} subtitle={tx('Outstanding time distribution')}/>
        <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
            <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Time Range')}</th>
            <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Invoices')}</th>
            <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Amount')}</th>
          </tr></thead>
          <tbody>
            {data.buckets.map((b, idx) => (
              <tr key={idx} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{b.label}</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-secondary)'}}>{b.count}</td>
                <td style={{padding:'8px 12px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{cg(b.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Panel>
    </div>
  );
}

function renderCostCenters(data: Record<string, unknown>[] | null, tx: (v: string) => string) {
  if (!data || data.length === 0) return <div style={{padding:40,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No cost center data available')}</div>;
  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {data.map((cc, idx) => (
        <Panel key={idx}>
          <PanelHeader title={(cc.name as string) || (cc.costCenterId as string)} subtitle={tx('Cost Center Report')}/>
          <div style={{padding:16}}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(130px, 1fr))',gap:16,marginBottom:16}}>
              <StatTile label="Budget Amount" value={cg(cc.budgetAmount as number)} tone="neutral"/>
              <StatTile label="Actual Amount" value={cg(cc.actualAmount as number)} tone="accent"/>
              <StatTile label="Variance" value={cg(cc.variance as number)} tone={(cc.variance as number)>=0?'success':'danger'}/>
            </div>
          </div>
        </Panel>
      ))}
    </div>
  );
}

function renderBudgets(data: BudgetVarianceReport | null, tx: (v: string) => string) {
  if (!data) return <div style={{padding:40,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No budget data available')}</div>;
  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
        <StatTile label={tx('Total Budgeted')} value={cg(data.totalBudgeted)} tone="accent"/>
        <StatTile label={tx('Total Actual')} value={cg(data.totalActual)} tone="neutral"/>
        <StatTile label={tx('Total Variance')} value={cg(data.totalVariance)} tone={data.totalVariance>=0?'success':'danger'}/>
      </div>
      <Panel>
        <PanelHeader title={tx('Budget Variance Report')}/>
        <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
            <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Budget')}</th>
            <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Category')}</th>
            <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Budgeted')}</th>
            <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Actual')}</th>
            <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Variance')}</th>
            <th style={{padding:'8px 12px',textAlign:'center',color:'var(--text-muted)'}}>{tx('Status')}</th>
          </tr></thead>
          <tbody>
            {data.budgets?.map((b) => (
              <tr key={b.budgetId} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{b.name}</td>
                <td style={{padding:'8px 12px',color:'var(--text-secondary)'}}>{b.category}</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(b.budgetedAmount)}</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(b.actualAmount)}</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:b.variance>=0?'var(--success)':'var(--danger)'}}>{cg(b.variance)} ({b.variancePercent}%)</td>
                <td style={{padding:'8px 12px',textAlign:'center'}}>
                  <Badge tone={b.status==='Under Budget'?'success':b.status==='On Track'?'info':'warning'}>{tx(b.status)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Panel>
    </div>
  );
}

function AdvancedTab() {
  const language = useAppStore((s) => s.settings.language);
  const tx = useCallback((v: string) => uiText(language, v), [language]);
  const [activeSub, setActiveSub] = useState<'cashflow'|'ratios'|'ageing'|'costcenters'|'budgets'>('cashflow');
  const [cfData, setCfData] = useState<CashFlowResponse | null>(null);
  const [ratioData, setRatioData] = useState<RatioAnalysisResponse | null>(null);
  const [agingData, setAgingData] = useState<AgeingAnalysisResponse | null>(null);
  const [ccData, setCcData] = useState<Record<string, unknown>[] | null>(null);
  const [budgetData, setBudgetData] = useState<BudgetVarianceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (sub: string) => {
    setLoading(true); setError('');
    try {
      if (sub === 'cashflow') setCfData(await getCashFlowInBackend() as CashFlowResponse);
      else if (sub === 'ratios') setRatioData(await getRatioAnalysisInBackend() as RatioAnalysisResponse);
      else if (sub === 'ageing') setAgingData(await getAgeingAnalysisInBackend('Receivables') as AgeingAnalysisResponse);
      else if (sub === 'costcenters') setCcData((await getCostCenterReportInBackend()).report as unknown as Record<string, unknown>[]);
      else if (sub === 'budgets') setBudgetData((await getBudgetVarianceInBackend()).report as BudgetVarianceReport);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to load'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(activeSub); }, [activeSub, load]);

  const subs = [
    { id: 'cashflow' as const, label: 'Cash Flow' },
    { id: 'ratios' as const, label: 'Ratios' },
    { id: 'ageing' as const, label: 'Aging' },
    { id: 'costcenters' as const, label: 'Cost Centers' },
    { id: 'budgets' as const, label: 'Budgets' },
  ];

  const renderData = () => {
    if (loading) return <div style={{display:'flex',justifyContent:'center',padding:40}}><Loader2 className="animate-spin" style={{color:'var(--text-muted)'}}/></div>;
    if (error) return <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><AlertCircle size={15}/>{error}</div>;

    switch (activeSub) {
      case 'cashflow': return renderCashFlow(cfData, tx);
      case 'ratios': return renderRatios(ratioData);
      case 'ageing': return renderAging(agingData, tx);
      case 'costcenters': return renderCostCenters(ccData, tx);
      case 'budgets': return renderBudgets(budgetData, tx);
      default: return null;
    }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        {subs.map((s) => (
          <UIButton key={s.id} variant={activeSub === s.id ? 'default' : 'ghost'} size="sm" onClick={() => setActiveSub(s.id)}>
            {tx(s.label)}
          </UIButton>
        ))}
      </div>
      <Panel>
        <PanelHeader title={tx(subs.find((s) => s.id === activeSub)?.label ?? '')} />
        {renderData()}
      </Panel>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────

const TAB_COMPONENTS: Record<AccountingTab, React.ElementType> = {
  overview: OverviewTab,
  coa: COATab,
  vouchers: VouchersTab,
  journal: JournalTab,
  'trial-balance': TrialBalanceTab,
  'profit-loss': ProfitLossTab,
  'balance-sheet': BalanceSheetTab,
  ledger: LedgerTab,
  vat: VATTab,
  'bank-rec': BankReconTab,
  advanced: AdvancedTab,
};

export function AccountingPage() {
  const [activeTab, setActiveTab] = useState<AccountingTab>('overview');
  const { settings } = useAppStore();
  const language = settings.language;
  const tx = useCallback((v: string) => uiText(language, v), [language]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const ActiveComponent = TAB_COMPONENTS[activeTab];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
      {/* Tab bar */}
      <div
        ref={scrollRef}
        style={{
          display: 'flex',
          gap: sp.sm,
          overflowX: 'auto',
          paddingBottom: 4,
          borderBottom: '1px solid var(--border)',
          scrollbarWidth: 'thin',
          justifyContent: 'flex-start',
        }}
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <UIButton
              key={id}
              variant="ghost"
              onClick={() => setActiveTab(id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: sp.sm + 2,
                padding: '8px 14px',
                borderRadius: '8px 8px 0 0',
                background: isActive ? 'var(--accent-glow)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: fs.md,
                fontWeight: isActive ? 700 : 500,
                whiteSpace: 'nowrap',
                position: 'relative',
                borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                marginBottom: -1,
                height: 'auto',
              }}
            >
              <Icon size={15} strokeWidth={isActive ? 2.5 : 1.5} />
              <span>{tx(label)}</span>
            </UIButton>
          );
        })}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >
          <ActiveComponent />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
