
'use client';
import { useMemo, useState } from 'react';
import {
  Search, Download, Calendar, Filter, ScrollText, Ban,
  ArrowUpDown, DollarSign, FileSpreadsheet,
  Receipt, ShoppingBag, Wallet, Users, Package, Building2, Settings, LogIn, LogOut, ShieldAlert,
} from 'lucide-react';
import { Badge, Panel, PanelHeader } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';
import { formatCurrency, downloadCsv } from '@/lib/utils';

type AuditView = 'all' | 'financial' | 'platform';
type ActionCategory = 'create' | 'update' | 'delete' | 'auth' | 'payment' | 'other';

const FINANCIAL_MODULES = new Set(['Sales', 'Purchases', 'Expenses', 'Parties', 'Cash & Bank', 'Customers']);

const ACTION_ICONS: Record<string, typeof LogIn> = {
  'Created sale': Receipt,
  'Updated sale': Receipt,
  'Soft-deleted sale': Ban,
  'Imported sales': FileSpreadsheet,
  'Created purchase': ShoppingBag,
  'Updated purchase': ShoppingBag,
  'Deleted purchase': ShoppingBag,
  'Paid supplier': DollarSign,
  'Created expense': Wallet,
  'Updated expense': Wallet,
  'Deleted expense': Wallet,
  'Recorded party ledger': Users,
  'Created party': Users,
  'Updated party': Users,
  'Deleted party': Users,
  'Created product': Package,
  'Updated product': Package,
  'Deleted product': Package,
  'Recorded money movement': ArrowUpDown,
  'Created cash/bank account': Building2,
  'Logged in': LogIn,
  'Logged out': LogOut,
  'Updated settings': Settings,
  'Updated sale status': ArrowUpDown,
  'Cleared credit': DollarSign,
};

function actionCategory(action: string): ActionCategory {
  if (action.startsWith('Created') || action.startsWith('Recorded') || action.startsWith('Uploaded') || action.startsWith('Generated') || action.startsWith('Scheduled')) return 'create';
  if (action.startsWith('Updated') || action.startsWith('Renamed')) return 'update';
  if (action.startsWith('Deleted') || action.startsWith('Soft-deleted')) return 'delete';
  if (action.startsWith('Logged') || action === 'Invited user' || action === 'Changed user role' || action === 'Removed user') return 'auth';
  if (action.startsWith('Paid') || action.startsWith('Cleared')) return 'payment';
  return 'other';
}

const MODULE_ORDER = ['Sales', 'Purchases', 'Expenses', 'Parties', 'Cash & Bank', 'Customers', 'Inventory', 'Auth', 'Settings', 'Team', 'Reports', 'AI Assistant', 'Documents', 'Reminders', 'Billing', 'Sync', 'Smart Bill Scanner'];

export function AuditTrailPage() {
  const { auditLogs } = useAppStore();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [view, setView] = useState<AuditView>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const modules = useMemo(() => {
    const set = new Set(auditLogs.map(l => l.module));
    return MODULE_ORDER.filter(m => set.has(m)).concat(
      [...set].filter(m => !MODULE_ORDER.includes(m)).sort()
    );
  }, [auditLogs]);

  const filtered = useMemo(() => auditLogs.filter(l => {
    if (view === 'financial' && !FINANCIAL_MODULES.has(l.module)) return false;
    if (view === 'platform' && FINANCIAL_MODULES.has(l.module)) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!l.action.toLowerCase().includes(q) && !l.detail.toLowerCase().includes(q) && !l.user.toLowerCase().includes(q)) return false;
    }
    if (moduleFilter && l.module !== moduleFilter) return false;
    if (dateFrom && l.createdAt?.slice(0, 10) < dateFrom) return false;
    if (dateTo && l.createdAt?.slice(0, 10) > dateTo) return false;
    return true;
  }), [auditLogs, search, moduleFilter, view, dateFrom, dateTo]);

  const summary = useMemo(() => {
    const financial = filtered.filter(l => FINANCIAL_MODULES.has(l.module));
    const totalAmount = financial.reduce((sum, l) => sum + (l.amount ?? 0), 0);
    const salesAmount = financial.filter(l => l.module === 'Sales').reduce((s, l) => s + (l.amount ?? 0), 0);
    const expenseAmount = financial.filter(l => l.module === 'Expenses').reduce((s, l) => s + (l.amount ?? 0), 0);
    const purchaseAmount = financial.filter(l => l.module === 'Purchases').reduce((s, l) => s + (l.amount ?? 0), 0);
    const cashMovement = financial.filter(l => l.module === 'Cash & Bank').reduce((s, l) => s + (l.amount ?? 0), 0);
    return { totalAmount, salesAmount, expenseAmount, purchaseAmount, cashMovement, financialCount: financial.length };
  }, [filtered]);

  function handleExport() {
    const rows = filtered.map(l => ({
      Date: l.createdAt?.slice(0, 16) ?? '',
      User: l.user,
      Action: l.action,
      Module: l.module,
      Amount: l.amount ?? '',
      Reference: l.referenceNo ?? '',
      Detail: l.detail,
    }));
    downloadCsv('audit-trail.csv', rows);
  }

  function toneForCategory(cat: ActionCategory) {
    switch (cat) {
      case 'create': return 'success' as const;
      case 'delete': return 'danger' as const;
      case 'auth': return 'info' as const;
      case 'payment': return 'success' as const;
      default: return 'neutral' as const;
    }
  }

  function ActionIcon({ action }: { action: string }) {
    const Icon = ACTION_ICONS[action] ?? ScrollText;
    return <Icon size={13} style={{ opacity: 0.6 }} />;
  }

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
      <h2 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 800, margin: 0 }}>Audit Trail</h2>
      <button onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--accent)', border: 'none', borderRadius: 8, padding: '7px 14px', color: 'var(--accent-contrast)', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
        <Download size={14} /> Export CSV
      </button>
    </div>

    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', borderRadius: 10, padding: 3, border: '1px solid var(--border)' }}>
        {(['all', 'financial', 'platform'] as const).map(v => (
          <button key={v} onClick={() => setView(v)} style={{
            background: view === v ? 'var(--accent)' : 'transparent',
            color: view === v ? 'var(--accent-contrast)' : 'var(--text-muted)',
            border: 'none', borderRadius: 8, padding: '5px 12px', fontSize: 11, fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            {v === 'all' ? <><Filter size={12} /> All</> : v === 'financial' ? <><DollarSign size={12} /> Financial</> : <><ShieldAlert size={12} /> Platform</>}
          </button>
        ))}
      </div>

      <label style={{ flex: '1 1 200px', display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '7px 11px' }}>
        <Search size={13} color="var(--text-muted)" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search action, detail, user..." style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 12, width: '100%' }} />
      </label>

      <select value={moduleFilter} onChange={e => setModuleFilter(e.target.value)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '7px 11px', color: 'var(--text-primary)', fontSize: 12, outline: 'none', maxWidth: 160 }}>
        <option value="">All Modules</option>
        {modules.map(m => <option key={m} value={m}>{m}</option>)}
      </select>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Calendar size={12} color="var(--text-muted)" />
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 8px', color: 'var(--text-primary)', fontSize: 11, outline: 'none', width: 120 }} />
        <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>–</span>
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 8px', color: 'var(--text-primary)', fontSize: 11, outline: 'none', width: 120 }} />
      </div>

      <span style={{ color: 'var(--text-muted)', fontSize: 11, whiteSpace: 'nowrap' }}>{filtered.length} of {auditLogs.length} entries</span>
    </div>

    {view === 'financial' && summary.financialCount > 0 && (
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ background: 'var(--bg-card)', borderRadius: 10, padding: '10px 14px', border: '1px solid var(--border-subtle)', flex: '1 1 140px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', margin: 0 }}>Total transacted</p>
          <p style={{ color: 'var(--accent)', fontSize: 15, fontWeight: 800, margin: '2px 0 0' }}>{formatCurrency(summary.totalAmount)}</p>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 10, padding: '10px 14px', border: '1px solid var(--border-subtle)', flex: '1 1 110px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', margin: 0 }}>Sales</p>
          <p style={{ color: 'var(--success)', fontSize: 15, fontWeight: 800, margin: '2px 0 0' }}>{formatCurrency(summary.salesAmount)}</p>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 10, padding: '10px 14px', border: '1px solid var(--border-subtle)', flex: '1 1 110px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', margin: 0 }}>Expenses</p>
          <p style={{ color: 'var(--warning)', fontSize: 15, fontWeight: 800, margin: '2px 0 0' }}>{formatCurrency(summary.expenseAmount)}</p>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 10, padding: '10px 14px', border: '1px solid var(--border-subtle)', flex: '1 1 110px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', margin: 0 }}>Purchases</p>
          <p style={{ color: 'var(--text-primary)', fontSize: 15, fontWeight: 800, margin: '2px 0 0' }}>{formatCurrency(summary.purchaseAmount)}</p>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 10, padding: '10px 14px', border: '1px solid var(--border-subtle)', flex: '1 1 110px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', margin: 0 }}>Cash Movement</p>
          <p style={{ color: 'var(--text-primary)', fontSize: 15, fontWeight: 800, margin: '2px 0 0' }}>{formatCurrency(summary.cashMovement)}</p>
        </div>
      </div>
    )}

    <Panel><PanelHeader title="Audit Trail" subtitle="Complete activity history" />
      {filtered.length === 0 ? <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No audit records found.</div> :
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Date</th>
            <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>User</th>
            <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>Action</th>
            <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>Module</th>
            <th style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Amount</th>
            <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>Reference</th>
            <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 650, textTransform: 'uppercase' }}>Detail</th>
          </tr></thead>
          <tbody>{filtered.map(log => {
            const cat = actionCategory(log.action);
            const tone = toneForCategory(cat);
            return <tr key={log.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontSize: 12, whiteSpace: 'nowrap' }}>{log.createdAt?.slice(0, 16)}</td>
              <td style={{ padding: '10px 12px', color: 'var(--text-primary)', fontWeight: 600, whiteSpace: 'nowrap' }}>{log.user}</td>
              <td style={{ padding: '10px 12px', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ActionIcon action={log.action} />
                  {log.action}
                </span>
              </td>
              <td style={{ padding: '10px 12px' }}><Badge tone={tone}>{log.module}</Badge></td>
              <td style={{ padding: '10px 12px', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: log.amount ? 700 : 400, color: log.amount && log.amount > 0 && log.module === 'Sales' ? 'var(--success)' : log.amount && log.amount > 0 && log.module === 'Expenses' ? 'var(--warning)' : 'var(--text-secondary)' }}>
                {log.amount != null ? formatCurrency(log.amount) : <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>—</span>}
              </td>
              <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: 12, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                {log.referenceNo || <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>—</span>}
              </td>
              <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: 12, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.detail}>{log.detail}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </Panel>
  </div>;
}
