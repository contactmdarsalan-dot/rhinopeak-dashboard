'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  ShoppingCart, Star, BarChart3, Plus, Filter, Eye, X, Loader2, RefreshCw, Trash2,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle, Badge, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import {
  listPurchaseOrdersInBackend,
  createPurchaseOrderInBackend,
  updatePurchaseOrderInBackend,
  deletePurchaseOrderInBackend,
} from '@/lib/api';
import type { PurchaseOrder, Supplier } from '@/lib/domain';

interface POItem { productName: string; quantity: number; unit: string; rate: number; amount: number }

type Tab = 'orders' | 'suppliers' | 'analytics';

const statusTone = (s: string): 'success' | 'warning' | 'accent' | 'neutral' | 'danger' => {
  if (s === 'Delivered' || s === 'Received') return 'success';
  if (s === 'Confirmed' || s === 'Approved') return 'accent';
  if (s === 'Pending' || s === 'Shipped') return 'warning';
  if (s === 'Cancelled') return 'danger';
  return 'neutral';
};

export function ProcurementPage() {
  const { settings, suppliers } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);

  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPO, setEditPO] = useState<PurchaseOrder | null>(null);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');

  const [createForm, setCreateForm] = useState({ supplierName: '', expectedDate: '', notes: '' });
  const [createItems, setCreateItems] = useState<POItem[]>([]);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPurchaseOrdersInBackend();
      setOrders(res.purchaseOrders);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void fetchOrders(); }, [fetchOrders]);

  const filteredOrders = orders.filter(o => statusFilter === 'All' || o.status === statusFilter);

  const analyticsMetrics = {
    totalOrders: orders.length,
    supplierCount: suppliers.length,
    openOrders: orders.filter(o => o.status === 'Pending' || o.status === 'Confirmed').length,
    totalAmount: orders.reduce((s, o) => s + o.totalAmount, 0),
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.supplierName.trim() || !createForm.expectedDate) return;
    setSaving(true);
    try {
      const payload: Partial<PurchaseOrder> = {
        supplierName: createForm.supplierName.trim(),
        orderDate: new Date().toISOString().slice(0, 10),
        expectedDate: createForm.expectedDate,
        notes: createForm.notes,
        items: createItems.map((item) => ({
          productId: '',
          productName: item.productName,
          quantity: item.quantity,
          unit: item.unit,
          rate: item.rate,
          amount: item.amount,
        })),
        totalAmount: createItems.reduce((s, i) => s + i.amount, 0),
        status: 'Draft',
      };
      await createPurchaseOrderInBackend(payload);
      setShowCreateModal(false);
      setCreateForm({ supplierName: '', expectedDate: '', notes: '' });
      setCreateItems([]);
      await fetchOrders();
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await updatePurchaseOrderInBackend(orderId, { status });
      await fetchOrders();
    } catch { /* ignore */ }
  };

  const handleDelete = async (orderId: string) => {
    try {
      await deletePurchaseOrderInBackend(orderId);
      await fetchOrders();
    } catch { /* ignore */ }
  };

  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding: `${sp.md}px ${sp.xl}px`, fontSize: fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius: br.md, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: sp.sm, transition: 'all .15s',
  });

  const tabHeader = (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, marginBottom: sp.xl, flexWrap: 'wrap', background: 'var(--bg-table)', padding: sp.sm, borderRadius: br.xl, border: '1px solid var(--border)', width: 'fit-content' }}>
      <button style={tabStyle('orders')} onClick={() => setActiveTab('orders')}><ShoppingCart size={14} /> {t('Purchase Orders')}</button>
      <button style={tabStyle('suppliers')} onClick={() => setActiveTab('suppliers')}><Star size={14} /> {t('Supplier Evaluation')}</button>
      <button style={tabStyle('analytics')} onClick={() => setActiveTab('analytics')}><BarChart3 size={14} /> {t('Procurement Analytics')}</button>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('Procurement')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Purchase orders, supplier management, and procurement analytics')}</p>
        </div>
        <div style={{ display: 'flex', gap: sp.md }}>
          {activeTab === 'orders' && <Button onClick={() => setShowCreateModal(true)}><Plus size={14} /> {t('Create Purchase Order')}</Button>}
          <Button variant="ghost" onClick={() => void fetchOrders()}><RefreshCw size={14} /> {t('Refresh')}</Button>
        </div>
      </div>

      {tabHeader}

      {activeTab === 'orders' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Filter size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...controlStyle, paddingLeft: 32, width: 160 }}>
                <option value="All">{t('All')}</option>
                <option value="Draft">{t('Draft')}</option>
                <option value="Pending">{t('Pending')}</option>
                <option value="Confirmed">{t('Confirmed')}</option>
                <option value="Approved">{t('Approved')}</option>
                <option value="Shipped">{t('Shipped')}</option>
                <option value="Delivered">{t('Delivered')}</option>
                <option value="Received">{t('Received')}</option>
                <option value="Cancelled">{t('Cancelled')}</option>
              </select>
            </div>
          </div>
          <Panel>
            {loading ? <div style={{ display:'flex', justifyContent:'center', padding:40 }}><Loader2 className="animate-spin" style={{ color:'var(--text-muted)' }}/></div>
            : <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Order No'), t('Supplier'), t('Items'), t('Total Amount'), t('Expected Date'), t('Status'), ''].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No purchase orders yet')}</td></tr>
                  ) : filteredOrders.map(po => (
                    <tr key={po.orderId} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{po.orderNo}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{po.supplierName}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm }}>{po.items.length} {t('Items')}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{t('NPR')} {po.totalAmount.toLocaleString()}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{po.expectedDate}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(po.status)}>{t(po.status)}</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, display:'flex', gap:6 }}>
                        <Eye size={14} style={{ color: 'var(--text-muted)', cursor: 'pointer' }}
                          onClick={() => { setEditPO(po); setShowEditModal(true); }} />
                        <Trash2 size={14} style={{ color: 'var(--danger)', cursor: 'pointer' }}
                          onClick={() => handleDelete(po.orderId)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
          </Panel>
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <Panel>
            {suppliers.length === 0 ? <div style={{ padding:40, textAlign:'center', color:'var(--text-muted)' }}>{t('No suppliers registered yet')}</div>
            : <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Supplier'), t('Contact'), t('Phone'), t('Email'), t('Payable Balance')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map(su => (
                    <tr key={su.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{su.name}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.contactPerson || '-'}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.phone || '-'}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.email || '-'}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{t('NPR')} {su.payableBalance.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
          </Panel>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
            <StatTile label={t('Total Orders')} value={analyticsMetrics.totalOrders} detail={t('Total purchase orders')} />
            <StatTile label={t('Supplier Count')} value={analyticsMetrics.supplierCount} detail={t('Active suppliers')} />
            <StatTile label={t('Open Orders')} value={analyticsMetrics.openOrders} detail={t('Pending/Confirmed')} />
            <StatTile label={t('Total Amount')} value={`${t('NPR')} ${analyticsMetrics.totalAmount.toLocaleString()}`} detail={t('All PO amounts')} />
          </div>
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <BarChart3 size={16} style={{ color: 'var(--accent)' }} />
              {t('Supplier List')}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Supplier'), t('Contact'), t('Phone'), t('Payable Balance')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map(su => (
                    <tr key={su.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{su.name}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.contactPerson || '-'}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.phone || '-'}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{t('NPR')} {su.payableBalance.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* Create PO Modal */}
      {showCreateModal && (
        <Modal title={t('Create Purchase Order')} onClose={() => setShowCreateModal(false)}>
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Supplier')}>
                <input value={createForm.supplierName} onChange={e => setCreateForm(p => ({ ...p, supplierName: e.target.value }))} required placeholder={t('Supplier name')} style={{ ...controlStyle }} />
              </Field>
              <Field label={t('Expected Date')}><input type="date" value={createForm.expectedDate} onChange={e => setCreateForm(p => ({ ...p, expectedDate: e.target.value }))} required style={{ ...controlStyle }} /></Field>
            </div>
            <Field label={t('Order Items')}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
                {createItems.map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: sp.md, alignItems: 'center' }}>
                    <input placeholder={t('Item')} value={item.productName} onChange={e => {
                      const items = [...createItems];
                      items[i] = { ...items[i], productName: e.target.value };
                      setCreateItems(items);
                    }} style={{ ...controlStyle, flex: 2 }} />
                    <input type="number" placeholder={t('Qty')} value={item.quantity || ''} onChange={e => {
                      const items = [...createItems];
                      items[i] = { ...items[i], quantity: Number(e.target.value), amount: Number(e.target.value) * item.rate };
                      setCreateItems(items);
                    }} style={{ ...controlStyle, flex: 1 }} />
                    <input type="number" placeholder={t('Rate')} value={item.rate || ''} onChange={e => {
                      const items = [...createItems];
                      items[i] = { ...items[i], rate: Number(e.target.value), amount: item.quantity * Number(e.target.value) };
                      setCreateItems(items);
                    }} style={{ ...controlStyle, flex: 1 }} />
                    <Button variant="ghost" onClick={() => setCreateItems(prev => prev.filter((_, j) => j !== i))}>
                      <X size={14} />
                    </Button>
                  </div>
                ))}
                <Button variant="secondary" onClick={() => setCreateItems(prev => [...prev, { productName: '', quantity: 1, unit: 'pcs', rate: 0, amount: 0 }])}>
                  <Plus size={14} /> {t('Add Item')}
                </Button>
              </div>
            </Field>
            <Field label={t('Notes')}><textarea value={createForm.notes} onChange={e => setCreateForm(p => ({ ...p, notes: e.target.value }))} rows={2} style={{ ...controlStyle, width: '100%', resize: 'vertical' }} /></Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => setShowCreateModal(false)}>{t('Cancel')}</Button>
              <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Create')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit PO Modal */}
      {showEditModal && editPO && (
        <Modal title={t('Edit Purchase Order')} onClose={() => { setShowEditModal(false); setEditPO(null); }}>
          <form onSubmit={(e) => {
            e.preventDefault();
            void handleUpdateStatus(editPO.orderId, editPO.status);
            setShowEditModal(false);
            setEditPO(null);
          }} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Order No')}><span style={{ ...controlStyle, display: 'flex', alignItems: 'center' }}>{editPO.orderNo}</span></Field>
              <Field label={t('Status')}>
                <select value={editPO.status} onChange={e => setEditPO({ ...editPO, status: e.target.value as PurchaseOrder['status'] })} style={{ ...controlStyle }}>
                  <option value="Draft">{t('Draft')}</option>
                  <option value="Pending">{t('Pending')}</option>
                  <option value="Confirmed">{t('Confirmed')}</option>
                  <option value="Approved">{t('Approved')}</option>
                  <option value="Shipped">{t('Shipped')}</option>
                  <option value="Delivered">{t('Delivered')}</option>
                  <option value="Received">{t('Received')}</option>
                  <option value="Cancelled">{t('Cancelled')}</option>
                </select>
              </Field>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowEditModal(false); setEditPO(null); }}>{t('Cancel')}</Button>
              <Button type="submit">{t('Update Status')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
