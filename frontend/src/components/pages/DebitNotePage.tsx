'use client';
import { FormEvent, useMemo, useState } from 'react';
import { CheckCircle, Plus, Search } from 'lucide-react';
import { sp, br, fs, th } from '@/lib/layout';
import { Badge, Field, Modal, Panel, PanelHeader, StatTile, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { type Purchase, type JournalEntry } from '@/lib/domain';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export function DebitNotePage() {
  const { purchases, suppliers, journalEntries, recordDebitNote, hasPermission, settings } = useAppStore();
  const tx = (value: string) => uiText(settings.language, value);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved'>('All');
  const [showModal, setShowModal] = useState(false);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState('');
  const [debitAmount, setDebitAmount] = useState(0);
  const [debitReason, setDebitReason] = useState('');

  const canManage = hasPermission('purchases.manage');

  const debitJournals = useMemo(() => journalEntries.filter((je) => je.memo.toLowerCase().includes('debit note')), [journalEntries]);

  const debitPurchases = useMemo(() => {
    const debitPurchaseIds = new Set(debitJournals.map((je) => je.sourceId));
    return purchases.filter((p) => p.status === 'Returned' || debitPurchaseIds.has(p.id));
  }, [purchases, debitJournals]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return debitPurchases.filter((p) =>
      p.supplierName.toLowerCase().includes(q) || p.billNo.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
    ).sort((a, b) => b.date.localeCompare(a.date));
  }, [debitPurchases, search]);

  const summary = useMemo(() => {
    let total = 0;
    for (const p of debitPurchases) total += p.amount;
    return { total, count: debitPurchases.length, pending: purchases.filter((p) => p.status === 'Pending').length };
  }, [debitPurchases, purchases]);

  const submitDebitNote = (event: FormEvent) => {
    event.preventDefault();
    const ok = recordDebitNote(selectedPurchaseId, debitAmount, debitReason);
    if (ok) {
      setShowModal(false);
      setSelectedPurchaseId('');
      setDebitAmount(0);
      setDebitReason('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', flex: '1 1 auto' }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md, padding: '8px 12px' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search by supplier, bill no...')} style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 13, width: '100%' }} />
          </label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Pending' | 'Approved')} style={{ ...controlStyle, width: 150 }}>
            <option value="All">{tx('All')}</option>
            <option value="Pending">{tx('Pending')}</option>
            <option value="Approved">{tx('Approved')}</option>
          </select>
          {(search || statusFilter !== 'All') && (
            <button onClick={() => { setSearch(''); setStatusFilter('All'); }} style={{ ...controlStyle, minHeight: 36, padding: '8px 12px', cursor: 'pointer', color: 'var(--danger)', fontWeight: 600, fontSize: 13, border: '1px solid var(--border)', background: 'var(--bg-card)', borderRadius: 10, whiteSpace: 'nowrap' }}>{tx('Clear')}</button>
          )}
        </div>
        <Button disabled={!canManage} onClick={() => setShowModal(true)}>
          <Plus size={14} /> {tx('New Debit Note')}
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Total Debit Notes')} value={summary.count} />
        <StatTile label={tx('Pending')} value={summary.pending} tone="warning" />
        <StatTile label={tx('Total Amount')} value={formatCurrency(summary.total)} tone="accent" />
      </div>

      <Panel>
        <PanelHeader title={tx('Debit Notes')} subtitle={tx('Supplier debit notes and purchase returns')} />
        <div style={{ overflowX: 'auto' }}>
          <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Debit Note#', 'Supplier', 'Date', 'Amount', 'Reason', 'Status', 'Actions'].map((header) => (
                  <th key={header} style={{ ...th, textAlign: header === 'Amount' ? 'right' : 'left' }}>{tx(header)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((purchase, index) => {
                const je = debitJournals.find((j) => j.sourceId === purchase.id);
                return (
                  <tr key={purchase.id} style={{ borderBottom: index < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                    <td data-label={tx('Debit Note#')} data-card-primary="true" style={{ padding: '11px 14px', color: 'var(--accent)', fontSize: 12, fontWeight: 700 }}>{je?.id || purchase.id}</td>
                    <td data-label={tx('Supplier')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontSize: 13 }}>{tx(purchase.supplierName)}</td>
                    <td data-label={tx('Date')} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: 12 }}>{purchase.date}</td>
                    <td data-label={tx('Amount')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontWeight: 700, fontSize: 13, textAlign: 'right' }}>{formatCurrency(purchase.amount)}</td>
                    <td data-label={tx('Reason')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{je?.memo?.replace('Issued debit note: ', '') || tx('Purchase return')}</td>
                    <td data-label={tx('Status')} style={{ padding: '11px 14px' }}><Badge tone={purchase.status === 'Returned' ? 'danger' : 'success'}>{tx(purchase.status === 'Returned' ? 'Approved' : 'Pending')}</Badge></td>
                    <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px' }}>
                      {!je && (
                        <Button disabled={!canManage} onClick={() => { setSelectedPurchaseId(purchase.id); setDebitAmount(purchase.amount); setDebitReason(''); setShowModal(true); }}>
                          <Plus size={14} /> {tx('Issue Debit')}
                        </Button>
                      )}
                      {je && <Badge tone="success"><CheckCircle size={12} /> {tx('Issued')}</Badge>}
                    </td>
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr><td colSpan={7} style={{ padding: sp.xl + 2, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>{tx('No debit notes found.')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      {showModal && (
        <Modal title={tx('Issue Debit Note')} subtitle={tx('Debit note against a supplier purchase')} onClose={() => setShowModal(false)}>
          <form onSubmit={submitDebitNote} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Purchase')}>
              <select value={selectedPurchaseId} onChange={(e) => {
                const p = purchases.find((item) => item.id === e.target.value);
                setSelectedPurchaseId(e.target.value);
                setDebitAmount(p?.amount ?? 0);
              }} style={controlStyle}>
                <option value="">{tx('Select a purchase')}</option>
                {purchases.map((p) => (
                  <option key={p.id} value={p.id}>{p.billNo || p.id} - {tx(p.supplierName)} - {formatCurrency(p.amount)}</option>
                ))}
              </select>
            </Field>
            <Field label={tx('Amount')}>
              <input type="number" min={0} inputMode="decimal" value={debitAmount} onChange={(e) => setDebitAmount(Number(e.target.value))} style={controlStyle} />
            </Field>
            <Field label={tx('Reason')}>
              <textarea value={debitReason} onChange={(e) => setDebitReason(e.target.value)} style={{ ...controlStyle, minHeight: 80, resize: 'vertical' }} required />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md + 2 }}>
              <Button variant="secondary" onClick={() => setShowModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{tx('Issue Debit Note')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
