'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { sp, br, fs, th } from '@/lib/layout';
import { Badge, Field, Modal, Panel, PanelHeader, StatTile, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { type Purchase, type PurchaseStatus } from '@/lib/domain';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export function PurchaseReturnsPage() {
  const { purchases, suppliers, recordDebitNote, plan, hasPermission, settings } = useAppStore();
  const tx = (value: string) => uiText(settings.language, value);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PurchaseStatus>('All');
  const [showModal, setShowModal] = useState(false);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState('');
  const [returnAmount, setReturnAmount] = useState(0);
  const [returnReason, setReturnReason] = useState('');

  const canManage = hasPermission('purchases.manage');

  const returned = useMemo(() => purchases.filter((p) => p.status === 'Returned' || p.status === 'Pending'), [purchases]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return returned
      .filter((p) => statusFilter === 'All' || p.status === statusFilter)
      .filter((p) => p.supplierName.toLowerCase().includes(q) || p.billNo.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [returned, search, statusFilter]);

  const summary = useMemo(() => {
    let total = 0;
    let pending = 0;
    for (const p of returned) {
      if (p.status === 'Returned') total += p.amount;
      if (p.status === 'Pending') pending++;
    }
    return { total, pending, refundAmount: total };
  }, [returned]);

  const submitReturn = (event: FormEvent) => {
    event.preventDefault();
    const ok = recordDebitNote(selectedPurchaseId, returnAmount, returnReason);
    if (ok) {
      setShowModal(false);
      setSelectedPurchaseId('');
      setReturnAmount(0);
      setReturnReason('');
    }
  };

  const openReturnModal = (purchase: Purchase) => {
    setSelectedPurchaseId(purchase.id);
    setReturnAmount(purchase.amount);
    setReturnReason('');
    setShowModal(true);
  };

  function statusTone(status: PurchaseStatus) {
    if (status === 'Returned') return 'danger';
    if (status === 'Pending') return 'warning';
    return 'success';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', flex: '1 1 auto' }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md, padding: '8px 12px' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search by supplier or bill no...')} style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 13, width: '100%' }} />
          </label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'All' | PurchaseStatus)} style={{ ...controlStyle, width: 150 }}>
            <option value="All">{tx('All')}</option>
            <option value="Returned">{tx('Returned')}</option>
            <option value="Pending">{tx('Pending')}</option>
          </select>
          {(search || statusFilter !== 'All') && (
            <button onClick={() => { setSearch(''); setStatusFilter('All'); }} style={{ ...controlStyle, minHeight: 36, padding: '8px 12px', cursor: 'pointer', color: 'var(--danger)', fontWeight: 600, fontSize: 13, border: '1px solid var(--border)', background: 'var(--bg-card)', borderRadius: 10, whiteSpace: 'nowrap' }}>{tx('Clear')}</button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Total Returns')} value={returned.length} />
        <StatTile label={tx('Pending Returns')} value={summary.pending} tone="warning" />
        <StatTile label={tx('Total Refund Amount')} value={formatCurrency(summary.refundAmount)} tone="danger" />
      </div>

      <Panel>
        <PanelHeader title={tx('Purchase Returns')} subtitle={tx('Returned and pending return purchases')} />
        <div style={{ overflowX: 'auto' }}>
          <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Return No', 'Purchase Bill', 'Supplier', 'Date', 'Amount', 'Status', 'Actions'].map((header) => (
                  <th key={header} style={{ ...th, textAlign: header === 'Amount' ? 'right' : 'left' }}>{tx(header)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((purchase, index) => (
                <tr key={purchase.id} style={{ borderBottom: index < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <td data-label={tx('Return No')} data-card-primary="true" style={{ padding: '11px 14px', color: 'var(--accent)', fontSize: 12, fontWeight: 700 }}>{purchase.id}</td>
                  <td data-label={tx('Purchase Bill')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontSize: 13 }}>{purchase.billNo || purchase.id}</td>
                  <td data-label={tx('Supplier')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontSize: 13 }}>{tx(purchase.supplierName)}</td>
                  <td data-label={tx('Date')} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: 12 }}>{purchase.date}</td>
                  <td data-label={tx('Amount')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontWeight: 700, fontSize: 13, textAlign: 'right' }}>{formatCurrency(purchase.amount)}</td>
                  <td data-label={tx('Status')} style={{ padding: '11px 14px' }}><Badge tone={statusTone(purchase.status)}>{tx(purchase.status)}</Badge></td>
                  <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px' }}>
                    {purchase.status === 'Returned' ? (
                      <Button variant="secondary" disabled={!canManage} onClick={() => openReturnModal(purchase)}>
                        <Plus size={14} /> {tx('Debit Note')}
                      </Button>
                    ) : (
                      <Button disabled={!canManage} onClick={() => openReturnModal(purchase)}>
                        <Plus size={14} /> {tx('Process Return')}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr><td colSpan={7} style={{ padding: sp.xl + 2, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>{tx('No purchase returns found.')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      {showModal && (
        <Modal title={tx('Record Debit Note')} subtitle={tx('Issue a debit note against this purchase return')} onClose={() => setShowModal(false)}>
          <form onSubmit={submitReturn} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Purchase')}>
              <select value={selectedPurchaseId} onChange={(e) => {
                const p = purchases.find((item) => item.id === e.target.value);
                setSelectedPurchaseId(e.target.value);
                setReturnAmount(p?.amount ?? 0);
              }} style={controlStyle}>
                {purchases.filter((p) => p.status === 'Returned' || p.status === 'Pending').map((p) => (
                  <option key={p.id} value={p.id}>{p.billNo || p.id} - {tx(p.supplierName)} - {formatCurrency(p.amount)}</option>
                ))}
              </select>
            </Field>
            <Field label={tx('Return Amount')}>
              <input type="number" min={0} inputMode="decimal" value={returnAmount} onChange={(e) => setReturnAmount(Number(e.target.value))} style={controlStyle} />
            </Field>
            <Field label={tx('Reason')}>
              <textarea value={returnReason} onChange={(e) => setReturnReason(e.target.value)} style={{ ...controlStyle, minHeight: 80, resize: 'vertical' }} required />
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
