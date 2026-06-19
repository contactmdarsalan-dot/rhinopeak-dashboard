'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle, BookOpen, Calculator, ChevronDown,
  ChevronRight, FileText, Filter, Hash, LayoutDashboard, Loader2,
  MinusCircle, Plus, PlusCircle, RefreshCw, Trash2,
} from 'lucide-react';
import { Badge, Button, Field, Panel, PanelHeader, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';
import {
  type AccountGroup,
  type AccountLedgerResponse,
  type BalanceSheetResponse,
  type ProfitLossResponse,
  type TrialBalanceResponse,
} from '@/lib/domain';
import {
  seedAccountsInBackend,
  listAccountsInBackend,
  listAccountGroupsInBackend,
  createAccountInBackend,
  updateAccountInBackend,
  deleteAccountInBackend,
  createJournalEntryInBackend,
  listJournalEntriesInBackend,
  getJournalEntryInBackend,
  deleteJournalEntryInBackend,
  getTrialBalanceInBackend,
  getProfitLossInBackend,
  getBalanceSheetInBackend,
  getAccountLedgerInBackend,
} from '@/lib/api';

type AccountingTab = 'overview' | 'coa' | 'journal' | 'trial-balance' | 'profit-loss' | 'balance-sheet' | 'ledger';

const TABS: { id: AccountingTab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'coa', label: 'Chart of Accounts', icon: BookOpen },
  { id: 'journal', label: 'Journal Voucher', icon: FileText },
  { id: 'trial-balance', label: 'Trial Balance', icon: Calculator },
  { id: 'profit-loss', label: 'P&L', icon: Hash },
  { id: 'balance-sheet', label: 'Balance Sheet', icon: FileText },
  { id: 'ledger', label: 'Account Ledger', icon: ChevronRight },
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
  const { sales, customers, suppliers, purchases, expenses, cashBankAccounts, settings } = useAppStore();
  const language = settings.language;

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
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
        <div style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 750, textTransform: 'uppercase' }}>{tx('Cash collections')}</p>
            <p style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 800 }}>{cg(metrics.cashSales)}</p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 750, textTransform: 'uppercase' }}>{tx('Credit sales')}</p>
            <p style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 800 }}>{cg(metrics.creditSales)}</p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 750, textTransform: 'uppercase' }}>{tx('Net revenue')}</p>
            <p style={{ color: 'var(--accent)', fontSize: 24, fontWeight: 800 }}>{cg(metrics.cashSales + metrics.creditSales - metrics.outputVat)}</p>
          </div>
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
            <div key={item} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{tx(item)}</span>
              <Badge tone="info">{tx('Ready')}</Badge>
            </div>
          ))}
        </div>
      </Panel>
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

  useEffect(() => { fetchData(); }, [fetchData]);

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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 10 }}>
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>{tx('Loading accounts...')}</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
            <Panel style={{ padding: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <Field label={tx('Account name')}>
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={tx('e.g. Rent Expense')}
                    style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
                </Field>
                <Field label={tx('Account group')}>
                  <select value={newGroup} onChange={(e) => setNewGroup(e.target.value)}
                    style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }}>
                    <option value="">{tx('Select group...')}</option>
                    {groups.map((g) => (
                      <option key={g.slug} value={g.slug}>{g.name} ({g.nature})</option>
                    ))}
                  </select>
                </Field>
                <Field label={tx('Opening balance')}>
                  <input type="number" value={newBalance} onChange={(e) => setNewBalance(e.target.value)} placeholder="0"
                    style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
                </Field>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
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
        <div style={{ padding: 4 }}>
          {groups.length === 0 && accounts.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              {tx('No accounts yet. Click "Seed default accounts" to get started.')}
            </div>
          ) : (
            groupedAccounts.map(([slug, accs]) => {
              const grp = groups.find((g) => g.slug === slug);
              const isExpanded = expandedGroups.has(slug);
              const balance = sumBy(accs, (a) => parseFloat(String(a.currentBalance ?? a.openingBalance ?? 0)));
              return (
                <div key={slug} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <button onClick={() => toggleGroup(slug)}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 13, fontWeight: 650, transition: 'background 0.15s' }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span style={{ flex: 1, textAlign: 'left' }}>{grp?.name ?? slug} ({grp?.nature ?? ''})</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{accs.length} {tx('accounts')}</span>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{cg(balance)}</span>
                  </button>
                  {isExpanded && accs.map((a) => {
                    const aid = String(a.accountId ?? a.id ?? '');
                    const bal = parseFloat(String(a.currentBalance ?? a.openingBalance ?? 0));
                    return (
                      <div key={aid} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px 7px 38px', borderTop: '1px solid var(--border-subtle)' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'monospace', minWidth: 50 }}>{String(a.code ?? '')}</span>
                        <span style={{ flex: 1, color: 'var(--text-primary)', fontSize: 13 }}>{String(a.name ?? '')}</span>
                        {!!a.system && <Badge tone="neutral">{tx('System')}</Badge>}
                        <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 650, minWidth: 100, textAlign: 'right' }}>{cg(bal)}</span>
                        {!a.system && (
                          <button onClick={() => handleDelete(aid)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4, borderRadius: 6 }}
                            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                            title={tx('Delete account')}
                          >
                            <Trash2 size={13} />
                          </button>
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
    fetchEntries();
    listAccountsInBackend().then((r) => setAccounts(r.accounts)).catch(() => {});
  }, [fetchEntries]);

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
            <Panel style={{ padding: 16 }}>
              <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 14, marginBottom: 14 }}>{tx('New Journal Voucher')}</p>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                  <Field label={tx('Date')}>
                    <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
                  </Field>
                  <Field label={tx('Narration / Memo')}>
                    <input value={entryMemo} onChange={(e) => setEntryMemo(e.target.value)} placeholder={tx('Description of this entry...')}
                      style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
                  </Field>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Debit')}</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Credit')}</th>
                        <th style={{ width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {entryLines.map((line, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '6px 8px' }}>
                            <select value={line.accountId} onChange={(e) => updateLine(idx, 'accountId', e.target.value)}
                              style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '6px 8px', color: 'var(--text-primary)', fontSize: 12, outline: 'none' }}>
                              <option value="">{tx('Select account...')}</option>
                              {accountOptions.map((a) => (
                                <option key={a.id} value={a.id}>{a.label}</option>
                              ))}
                            </select>
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            <input type="number" value={line.debit} onChange={(e) => updateLine(idx, 'debit', e.target.value)} placeholder="0"
                              style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '6px 8px', color: 'var(--text-primary)', fontSize: 12, outline: 'none', textAlign: 'right' }} />
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            <input type="number" value={line.credit} onChange={(e) => updateLine(idx, 'credit', e.target.value)} placeholder="0"
                              style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '6px 8px', color: 'var(--text-primary)', fontSize: 12, outline: 'none', textAlign: 'right' }} />
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            {entryLines.length > 1 && (
                              <button onClick={() => removeLine(idx)}
                                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>
                                <MinusCircle size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td style={{ padding: '8px 10px' }}>
                          <button onClick={addLine} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Plus size={12} /> {tx('Add line')}
                          </button>
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', fontSize: 13 }}>{cg(totalDebit)}</td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', fontSize: 13 }}>{cg(totalCredit)}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {!isBalanced && totalDebit + totalCredit > 0 && (
                  <div style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(245,158,11,0.1)', color: 'var(--warning)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertCircle size={13} /> {tx('Total debit must equal total credit.')}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, gap: 8 }}>
            <Loader2 size={18} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{tx('Loading...')}</span>
          </div>
        ) : entries.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            {tx('No journal entries yet. Create a new voucher to get started.')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[tx('Date'), tx('Memo'), tx('Debit'), tx('Credit'), tx('Actions')].map((h) => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{h}</th>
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
                      <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontSize: 12 }}>{date}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-primary)', fontWeight: 600 }}>{tx(memo) || '-'}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-primary)', fontWeight: 650 }}>{cg(debitTotal)}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 650 }}>{cg(creditTotal)}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <button onClick={() => handleDeleteEntry(eid)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4, borderRadius: 6 }}
                          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {pagination.totalPages > 1 && (
              <div style={{ padding: '10px 12px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'center', gap: 8 }}>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button key={p} onClick={() => fetchEntries(p)}
                    style={{
                      width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer',
                      background: pagination.page === p ? 'var(--accent)' : 'var(--bg-card)',
                      color: pagination.page === p ? '#fff' : 'var(--text-secondary)',
                      fontSize: 12, fontWeight: 700,
                    }}
                  >{p}</button>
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

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 10 }}>
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>{tx('Computing trial balance...')}</span>
      </div>
    );
  }

  const rows = data?.rows ?? [];
  const isBalanced = data ? Math.abs(data.totalDebit - data.totalCredit) < 0.01 : true;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Badge tone={isBalanced ? 'success' : 'danger'}>
            {isBalanced ? tx('Balanced') : tx('Unbalanced')}
          </Badge>
        </div>
        <Button variant="ghost" onClick={fetchData}><RefreshCw size={15} /> {tx('Refresh')}</Button>
      </div>

      <Panel>
        <PanelHeader title={tx('Trial Balance')} subtitle={data ? `${tx('As at')} ${String(data.asAt ?? '').slice(0, 10)}` : ''} />
        {rows.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            {tx('No accounts found. Seed or create accounts first.')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Code')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Group')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Debit')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Credit')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 12px', color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: 12 }}>{row.code}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-primary)', fontWeight: 600 }}>{row.name}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-secondary)', fontSize: 12 }}>{row.groupName}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650, fontSize: 13 }}>{row.debit > 0 ? cg(row.debit) : ''}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 650, fontSize: 13 }}>{row.credit > 0 ? cg(row.credit) : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td colSpan={3} style={{ padding: '10px 12px', fontWeight: 800, color: 'var(--text-primary)', fontSize: 14 }}>{tx('Total')}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--text-primary)', fontSize: 14 }}>{data ? cg(data.totalDebit) : ''}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--text-primary)', fontSize: 14 }}>{data ? cg(data.totalCredit) : ''}</td>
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

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Field label={tx('From date')}>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
        </Field>
        <Field label={tx('To date')}>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
        </Field>
        <Button variant="ghost" onClick={fetchData}><RefreshCw size={15} /> {tx('Run')}</Button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 10 }}>
          <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
          <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>{tx('Computing profit & loss...')}</span>
        </div>
      ) : !data ? null : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {/* Income */}
            <Panel>
              <PanelHeader title={tx('Income')} subtitle={`${data.income.rows.length} ${tx('accounts')}`} />
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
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

            {/* Expense */}
            <Panel>
              <PanelHeader title={tx('Expenses')} subtitle={`${data.expense.rows.length} ${tx('accounts')}`} />
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expense.rows.map((row, idx) => (
                      <tr key={row.accountId ?? idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{row.name}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--danger)', fontWeight: 650 }}>{cg(row.amount)}</td>
                      </tr>
                    ))}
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
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>
                {tx('Gross Profit')}
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: data.grossProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {cg(data.grossProfit)}
              </div>
              <div style={{ height: 1, width: 120, background: 'var(--border)', margin: '4px 0' }} />
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase' }}>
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

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 10 }}>
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>{tx('Computing balance sheet...')}</span>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <Badge tone={data.isBalanced ? 'success' : 'danger'}>
          {data.isBalanced ? tx('Balanced') : tx('Unbalanced')}
        </Badge>
        <Button variant="ghost" onClick={fetchData}><RefreshCw size={15} /> {tx('Refresh')}</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Assets */}
        <Panel>
          <PanelHeader title={tx('Assets')} subtitle={`${data.assets.rows.length} ${tx('accounts')}`} />
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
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

        {/* Liabilities & Equity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Panel>
            <PanelHeader title={tx('Liabilities')} subtitle={`${data.liabilities.rows.length} ${tx('accounts')}`} />
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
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
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Amount')}</th>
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
        <div style={{ padding: 16, display: 'flex', justifyContent: 'center', gap: 40, flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase', marginBottom: 4 }}>{tx('Total Assets')}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--success)' }}>{cg(data.totalAssets)}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}>=</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 650, textTransform: 'uppercase', marginBottom: 4 }}>{tx('Liabilities + Equity')}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>{cg(data.totalLiabilitiesEquity)}</div>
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

  useEffect(() => { fetchLedger(); }, [fetchLedger]);

  const selectedAccount = accounts.find((a) => String(a.accountId ?? a.id ?? '') === selectedId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Field label={tx('Account')}>
          <select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setPage(1); }}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none', minWidth: 220 }}>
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
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
        </Field>
        <Field label={tx('To')}>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
        </Field>
        <Button variant="ghost" onClick={() => { setPage(1); fetchLedger(); }} disabled={!selectedId}>
          <Filter size={15} /> {tx('View')}
        </Button>
      </div>

      {selectedAccount && data && (
        <Panel style={{ padding: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Account')}</p>
              <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 16 }}>{String(selectedAccount.name ?? '')}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                {String(selectedAccount.code ?? '')} · {String(data.account.groupName ?? '')}
              </p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Opening Balance')}</p>
              <p style={{ color: 'var(--text-secondary)', fontWeight: 700, fontSize: 18 }}>{cg(data.account.openingBalance)}</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Current Balance')}</p>
              <p style={{ color: data.account.currentBalance >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 700, fontSize: 18 }}>{cg(data.account.currentBalance)}</p>
            </div>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader title={tx('Account Ledger')} subtitle={data ? `${data.pagination.total} ${tx('transactions')}` : ''} />
        {!selectedId ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            {tx('Select an account to view its ledger.')}
          </div>
        ) : loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, gap: 8 }}>
            <Loader2 size={18} className="animate-spin" style={{ color: 'var(--text-muted)' }} />
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{tx('Loading ledger...')}</span>
          </div>
        ) : !data || data.transactions.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            {tx('No transactions found for this account.')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Date')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Memo')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Source')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Debit')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Credit')}</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>{tx('Balance')}</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((txn, idx) => (
                  <tr key={`${txn.journalId}-${idx}`} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 12px', color: 'var(--text-muted)', fontSize: 12 }}>{String(txn.date ?? '').slice(0, 10)}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{tx(txn.memo || '')}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-secondary)', fontSize: 12 }}>{txn.source}</td>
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
                  <button key={p} onClick={() => setPage(p)}
                    style={{
                      width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer',
                      background: page === p ? 'var(--accent)' : 'var(--bg-card)',
                      color: page === p ? '#fff' : 'var(--text-secondary)',
                      fontSize: 12, fontWeight: 700,
                    }}
                  >{p}</button>
                ))}
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────

const TAB_COMPONENTS: Record<AccountingTab, React.ElementType> = {
  overview: OverviewTab,
  coa: COATab,
  journal: JournalTab,
  'trial-balance': TrialBalanceTab,
  'profit-loss': ProfitLossTab,
  'balance-sheet': BalanceSheetTab,
  ledger: LedgerTab,
};

export function AccountingPage() {
  const [activeTab, setActiveTab] = useState<AccountingTab>('overview');
  const { settings } = useAppStore();
  const language = settings.language;
  const tx = useCallback((v: string) => uiText(language, v), [language]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const ActiveComponent = TAB_COMPONENTS[activeTab];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Tab bar */}
      <div
        ref={scrollRef}
        style={{
          display: 'flex',
          gap: 4,
          overflowX: 'auto',
          paddingBottom: 4,
          borderBottom: '1px solid var(--border)',
          scrollbarWidth: 'thin',
        }}
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: '8px 8px 0 0',
                border: 'none',
                cursor: 'pointer',
                background: isActive ? 'var(--accent-glow)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: 12,
                fontWeight: isActive ? 700 : 500,
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
                position: 'relative',
                borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                marginBottom: -1,
              }}
              onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.color = 'var(--text-secondary)'; }}
              onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
              <Icon size={15} strokeWidth={isActive ? 2.5 : 1.5} />
              <span>{tx(label)}</span>
            </button>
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
