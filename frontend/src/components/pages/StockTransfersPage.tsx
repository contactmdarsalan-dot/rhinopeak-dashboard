'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { sp, br, fs, th } from '@/lib/layout';
import { Badge, Field, Modal, Panel, PanelHeader, StatTile, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { type StockTransfer } from '@/lib/domain';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { listStockTransfersInBackend, createStockTransferInBackend, deleteStockTransferInBackend } from '@/lib/api';

const statusTones: Record<string, 'warning' | 'success' | 'info'> = {
  Draft: 'warning',
  Transferred: 'info',
  Received: 'success',
};

export function StockTransfersPage() {
  const { settings, hasPermission, inventory } = useAppStore();
  const tx = (value: string) => uiText(settings.language, value);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [fromGodown, setFromGodown] = useState('');
  const [toGodown, setToGodown] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [transferQty, setTransferQty] = useState(1);

  const canManage = hasPermission('inventory.manage');

  const loadTransfers = async () => {
    setLoading(true);
    try {
      const r = await listStockTransfersInBackend();
      setTransfers(r.transfers || []);
    } catch {} finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadTransfers(); }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let result = transfers;
    if (statusFilter !== 'All') result = result.filter((t) => t.status === statusFilter);
    if (q) result = result.filter((t) => t.referenceNo.toLowerCase().includes(q) || t.fromGodown.toLowerCase().includes(q) || t.toGodown.toLowerCase().includes(q));
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [transfers, search, statusFilter]);

  const summary = useMemo(() => ({
    total: transfers.length,
    inTransit: transfers.filter((t) => t.status === 'Transferred').length,
    completed: transfers.filter((t) => t.status === 'Received').length,
  }), [transfers]);

  const submitTransfer = async (event: FormEvent) => {
    event.preventDefault();
    if (!fromGodown || !toGodown || !selectedProductId || transferQty <= 0) return;
    const payload: Partial<StockTransfer> = {
      fromGodown,
      toGodown,
      items: [{ productId: selectedProductId, productName: inventory.find((p) => p.id === selectedProductId)?.name || '', quantity: transferQty, unit: 'pcs' }],
      totalItems: transferQty,
      status: 'Draft',
      notes: transferNotes,
    };
    try {
      const r = await createStockTransferInBackend(payload);
      if (r.transfer) {
        setTransfers((prev) => [r.transfer, ...prev]);
        setShowModal(false);
        setFromGodown('');
        setToGodown('');
        setSelectedProductId('');
        setTransferQty(1);
        setTransferNotes('');
      }
    } catch {}
  };

  const handleDelete = async (transferId: string) => {
    try {
      await deleteStockTransferInBackend(transferId);
      setTransfers((prev) => prev.filter((t) => t.transferId !== transferId));
    } catch {}
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', flex: '1 1 auto' }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md, padding: '8px 12px' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search transfers...')} style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 13, width: '100%' }} />
          </label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...controlStyle, width: 140 }}>
            <option value="All">{tx('All')}</option>
            <option value="Draft">{tx('Draft')}</option>
            <option value="Transferred">{tx('In Transit')}</option>
            <option value="Received">{tx('Completed')}</option>
          </select>
          {(search || statusFilter !== 'All') && (
            <button onClick={() => { setSearch(''); setStatusFilter('All'); }} style={{ ...controlStyle, minHeight: 36, padding: '8px 12px', cursor: 'pointer', color: 'var(--danger)', fontWeight: 600, fontSize: 13, border: '1px solid var(--border)', background: 'var(--bg-card)', borderRadius: 10, whiteSpace: 'nowrap' }}>{tx('Clear')}</button>
          )}
        </div>
        <Button disabled={!canManage} onClick={() => setShowModal(true)}>
          <Plus size={14} /> {tx('New Transfer')}
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Total Transfers')} value={summary.total} />
        <StatTile label={tx('In Transit')} value={summary.inTransit} tone="warning" />
        <StatTile label={tx('Completed')} value={summary.completed} tone="success" />
      </div>

      <Panel>
        <PanelHeader title={tx('Stock Transfers')} subtitle={tx('Warehouse-to-warehouse inventory transfers')} />
        {loading && <div style={{ padding: sp.xl, textAlign: 'center', color: 'var(--text-muted)' }}>{tx('Loading...')}</div>}
        <div style={{ overflowX: 'auto' }}>
          <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Transfer#', 'From', 'To', 'Product', 'Qty', 'Date', 'Status', 'Actions'].map((header) => (
                  <th key={header} style={{ ...th }}>{tx(header)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((transfer, index) => (
                <tr key={transfer.transferId} style={{ borderBottom: index < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <td data-label={tx('Transfer#')} data-card-primary="true" style={{ padding: '11px 14px', color: 'var(--accent)', fontSize: 12, fontWeight: 700 }}>{transfer.referenceNo || transfer.transferId}</td>
                  <td data-label={tx('From')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontSize: 13 }}>{tx(transfer.fromGodown)}</td>
                  <td data-label={tx('To')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontSize: 13 }}>{tx(transfer.toGodown)}</td>
                  <td data-label={tx('Product')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>{transfer.items.map((i) => i.productName).join(', ')}</td>
                  <td data-label={tx('Qty')} style={{ padding: '11px 14px', color: 'var(--text-primary)', fontWeight: 600, fontSize: 13 }}>{transfer.totalItems}</td>
                  <td data-label={tx('Date')} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: 12 }}>{transfer.createdAt?.slice(0, 10)}</td>
                  <td data-label={tx('Status')} style={{ padding: '11px 14px' }}><Badge tone={statusTones[transfer.status] || 'info'}>{tx(transfer.status)}</Badge></td>
                  <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px' }}>
                    <Button variant="destructive" disabled={!canManage} onClick={() => handleDelete(transfer.transferId)}>
                      <Trash2 size={14} /> {tx('Delete')}
                    </Button>
                  </td>
                </tr>
              ))}
              {!filtered.length && !loading && (
                <tr><td colSpan={8} style={{ padding: sp.xl + 2, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>{tx('No stock transfers found.')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      {showModal && (
        <Modal title={tx('New Stock Transfer')} subtitle={tx('Transfer inventory between warehouses')} onClose={() => setShowModal(false)}>
          <form onSubmit={submitTransfer} style={{ display: 'grid', gap: 13 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('From Warehouse')}>
                <input value={fromGodown} onChange={(e) => setFromGodown(e.target.value)} style={controlStyle} placeholder={tx('e.g. Main Store')} required />
              </Field>
              <Field label={tx('To Warehouse')}>
                <input value={toGodown} onChange={(e) => setToGodown(e.target.value)} style={controlStyle} placeholder={tx('e.g. Branch Store')} required />
              </Field>
            </div>
            <Field label={tx('Product')}>
              <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)} style={controlStyle} required>
                <option value="">{tx('Select product')}</option>
                {inventory.map((p) => <option key={p.id} value={p.id}>{tx(p.name)} (Stock: {p.stock})</option>)}
              </select>
            </Field>
            <Field label={tx('Quantity')}>
              <input type="number" min={1} step={1} inputMode="numeric" value={transferQty} onChange={(e) => setTransferQty(Number(e.target.value))} style={controlStyle} required />
            </Field>
            <Field label={tx('Notes')}>
              <textarea value={transferNotes} onChange={(e) => setTransferNotes(e.target.value)} style={{ ...controlStyle, minHeight: 70, resize: 'vertical' }} />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md + 2 }}>
              <Button variant="secondary" onClick={() => setShowModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{tx('Create Transfer')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
