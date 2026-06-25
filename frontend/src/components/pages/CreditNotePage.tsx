'use client';
import { FormEvent, useMemo, useState } from 'react';
import { CheckCircle, Plus, Search, XCircle } from 'lucide-react';
import { sp, br, fs, th } from '@/lib/layout';
import { Badge, Field, Modal, Panel, PanelHeader, StatTile, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { type Sale, type JournalEntry } from '@/lib/domain';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export function CreditNotePage() {
  const { sales, journalEntries, customers, recordCreditNote, hasPermission, settings } = useAppStore();
  const tx = (value: string) => uiText(settings.language, value);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved'>('All');
  const [showModal, setShowModal] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState('');
  const [creditAmount, setCreditAmount] = useState(0);
  const [creditReason, setCreditReason] = useState('');

  const canCreate = hasPermission('sales.create');

  const creditJournals = useMemo(() => journalEntries.filter((je) => je.memo.toLowerCase().includes('credit note')), [journalEntries]);

  const creditSales = useMemo(() => {
    const creditSaleIds = new Set(creditJournals.map((je) => je.sourceId));
    return sales.filter((s) => !s.deletedAt && (s.status === 'Refunded' || creditSaleIds.has(s.id)));
  }, [sales, creditJournals]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return creditSales.filter((s) =>
      s.customer.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.invoiceNo?.toLowerCase().includes(q)
    ).sort((a, b) => b.date.localeCompare(a.date));
  }, [creditSales, search]);

  const summary = useMemo(() => {
    let total = 0;
    for (const s of creditSales) total += s.amount;
    return { total, count: creditSales.length, pending: sales.filter((s) => s.status === 'Pending').length };
  }, [creditSales, sales]);

  const submitCreditNote = (event: FormEvent) => {
    event.preventDefault();
    const ok = recordCreditNote(selectedSaleId, creditAmount, creditReason);
    if (ok) {
      setShowModal(false);
      setSelectedSaleId('');
      setCreditAmount(0);
      setCreditReason('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', flex: '1 1 auto' }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md, padding: '8px 12px' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search by customer, invoice...')} style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 13, width: '100%' }} />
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
        <Button disabled={!canCreate} onClick={() => setShowModal(true)}>
          <Plus size={14} /> {tx('New Credit Note')}
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Total Credit Notes')} value={summary.count} />
        <StatTile label={tx('Pending')} value={summary.pending} tone="warning" />
        <StatTile label={tx('Total Amount')} value={formatCurrency(summary.total)} tone="accent" />
      </div>

      <Panel>
        <PanelHeader title={tx('Credit Notes')} subtitle={tx('Customer credit notes and refunds')} />
        <div style={{ overflowX: 'auto' }}>
          <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Credit Note#', 'Customer', 'Date', 'Amount', 'Reason', 'Status', 'Actions'].map((header) => (
                  <th key={header} style={{ ...th, textAlign: header === 'Amount' ? 'right' : 'left' }}>{tx(header)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((sale, index) => {
                const je = creditJournals.find((j) => j.sourceId === sale.id);
                return (
                  <tr key={sale.id} style={{ borderBottom: index < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                    <td data-label={tx('Credit Note#')} data-card-primary="true" style={{ padding: '11px 14px', color: 'var(--accent)', fontSize: 12, fontWeight: 700 }}>{je?.id || sale.id}</td>
                    <td data-label={tx('Customer')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontSize: 13 }}>{tx(sale.customer)}</td>
                    <td data-label={tx('Date')} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: 12 }}>{sale.date}</td>
                    <td data-label={tx('Amount')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontWeight: 700, fontSize: 13, textAlign: 'right' }}>{formatCurrency(sale.amount)}</td>
                    <td data-label={tx('Reason')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{je?.memo?.replace('Issued credit note: ', '') || tx('Sale refund')}</td>
                    <td data-label={tx('Status')} style={{ padding: '11px 14px' }}><Badge tone={sale.status === 'Refunded' ? 'danger' : 'success'}>{tx(sale.status === 'Refunded' ? 'Approved' : 'Pending')}</Badge></td>
                    <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px' }}>
                      {!je && (
                        <Button disabled={!canCreate} onClick={() => { setSelectedSaleId(sale.id); setCreditAmount(sale.amount); setCreditReason(''); setShowModal(true); }}>
                          <Plus size={14} /> {tx('Issue Credit')}
                        </Button>
                      )}
                      {je && <Badge tone="success"><CheckCircle size={12} /> {tx('Issued')}</Badge>}
                    </td>
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr><td colSpan={7} style={{ padding: sp.xl + 2, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>{tx('No credit notes found.')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      {showModal && (
        <Modal title={tx('Issue Credit Note')} subtitle={tx('Credit note against a customer sale')} onClose={() => setShowModal(false)}>
          <form onSubmit={submitCreditNote} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Sale')}>
              <select value={selectedSaleId} onChange={(e) => {
                const s = sales.find((item) => item.id === e.target.value);
                setSelectedSaleId(e.target.value);
                setCreditAmount(s?.amount ?? 0);
              }} style={controlStyle}>
                <option value="">{tx('Select a sale')}</option>
                {sales.filter((s) => !s.deletedAt).map((s) => (
                  <option key={s.id} value={s.id}>{s.invoiceNo || s.id} - {tx(s.customer)} - {formatCurrency(s.amount)}</option>
                ))}
              </select>
            </Field>
            <Field label={tx('Amount')}>
              <input type="number" min={0} inputMode="decimal" value={creditAmount} onChange={(e) => setCreditAmount(Number(e.target.value))} style={controlStyle} />
            </Field>
            <Field label={tx('Reason')}>
              <textarea value={creditReason} onChange={(e) => setCreditReason(e.target.value)} style={{ ...controlStyle, minHeight: 80, resize: 'vertical' }} required />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md + 2 }}>
              <Button variant="secondary" onClick={() => setShowModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{tx('Issue Credit Note')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
