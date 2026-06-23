'use client';
import { useState } from 'react';
import {
  ShoppingCart, Star, BarChart3, Plus, Filter, Eye, X,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle, Badge, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface POItem { productName: string; quantity: number; unit: string; rate: number; amount: number }
interface PurchaseOrder { id: string; orderNo: string; supplier: string; expectedDate: string; totalAmount: number; status: string; items: POItem[]; notes: string }
interface SupplierEval { id: string; name: string; onTimeDelivery: number; quality: number; price: number; rating: number; totalOrders: number }

const presetPOs: PurchaseOrder[] = [
  { id: 'PO-001', orderNo: 'PO-001', supplier: 'Nepal Steel Ltd', expectedDate: '2026-07-15', totalAmount: 485000, status: 'Confirmed', items: [{ productName: 'H-Beam 200', quantity: 50, unit: 'pcs', rate: 8500, amount: 425000 }, { productName: 'GI Pipe 2"', quantity: 100, unit: 'pcs', rate: 600, amount: 60000 }], notes: '' },
  { id: 'PO-002', orderNo: 'PO-002', supplier: 'Himalayan Aluminum', expectedDate: '2026-07-20', totalAmount: 320000, status: 'Pending', items: [{ productName: 'Aluminum Sheet 2mm', quantity: 200, unit: 'sheets', rate: 1600, amount: 320000 }], notes: 'Urgent delivery requested' },
  { id: 'PO-003', orderNo: 'PO-003', supplier: 'Kathmandu Hardware', expectedDate: '2026-07-10', totalAmount: 156000, status: 'Delivered', items: [{ productName: 'TMT Rod 16mm', quantity: 30, unit: 'pcs', rate: 5200, amount: 156000 }], notes: '' },
  { id: 'PO-004', orderNo: 'PO-004', supplier: 'Nepal Steel Ltd', expectedDate: '2026-08-01', totalAmount: 720000, status: 'Draft', items: [{ productName: 'Steel Beam H-Beam 300', quantity: 60, unit: 'pcs', rate: 12000, amount: 720000 }], notes: '' },
];

const presetSuppliers: SupplierEval[] = [
  { id: 'S-001', name: 'Nepal Steel Ltd', onTimeDelivery: 92, quality: 88, price: 78, rating: 86, totalOrders: 24 },
  { id: 'S-002', name: 'Himalayan Aluminum', onTimeDelivery: 85, quality: 90, price: 82, rating: 86, totalOrders: 18 },
  { id: 'S-003', name: 'Kathmandu Hardware', onTimeDelivery: 78, quality: 75, price: 85, rating: 79, totalOrders: 12 },
  { id: 'S-004', name: 'Birgunj Steel Mills', onTimeDelivery: 65, quality: 70, price: 88, rating: 74, totalOrders: 8 },
];

type Tab = 'orders' | 'suppliers' | 'analytics';

const statusTone = (s: string): 'success' | 'warning' | 'accent' | 'neutral' | 'danger' => {
  if (s === 'Delivered' || s === 'Received') return 'success';
  if (s === 'Confirmed' || s === 'Approved') return 'accent';
  if (s === 'Pending' || s === 'Shipped') return 'warning';
  if (s === 'Cancelled') return 'danger';
  return 'neutral';
};

export function ProcurementPage() {
  const { settings } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);

  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPO, setEditPO] = useState<PurchaseOrder | null>(null);
  const [orders, setOrders] = useState(presetPOs);
  const [statusFilter, setStatusFilter] = useState('All');

  const [createForm, setCreateForm] = useState({ supplier: '', expectedDate: '', notes: '' });
  const [createItems, setCreateItems] = useState<POItem[]>([]);

  const filteredOrders = orders.filter(o => statusFilter === 'All' || o.status === statusFilter);

  const analyticsMetrics = {
    totalOrders: orders.length,
    onTimeDelivery: 85,
    supplierCount: presetSuppliers.length,
    openOrders: orders.filter(o => o.status === 'Pending' || o.status === 'Confirmed').length,
    totalAmount: orders.reduce((s, o) => s + o.totalAmount, 0),
    avgRating: Math.round(presetSuppliers.reduce((s, su) => s + su.rating, 0) / presetSuppliers.length),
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
                <option value="Shipped">{t('Shipped')}</option>
                <option value="Delivered">{t('Delivered')}</option>
                <option value="Cancelled">{t('Cancelled')}</option>
              </select>
            </div>
          </div>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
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
                    <tr key={po.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{po.orderNo}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{po.supplier}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm }}>{po.items.length} {t('Items')}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{t('NPR')} {po.totalAmount.toLocaleString()}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{po.expectedDate}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(po.status)}>{t(po.status)}</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                        <Eye size={14} style={{ color: 'var(--text-muted)', cursor: 'pointer' }}
                          onClick={() => { setEditPO(po); setShowEditModal(true); }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Supplier'), t('On-Time Delivery Rate'), t('Quality'), t('Price'), t('Supplier Rating'), t('Total Orders')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {presetSuppliers.map(su => (
                    <tr key={su.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{su.name}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={su.onTimeDelivery >= 85 ? 'success' : su.onTimeDelivery >= 70 ? 'warning' : 'danger'}>{su.onTimeDelivery}%</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.quality}%</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.price}%</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}><Star size={12} style={{ display: 'inline', color: 'var(--accent)', marginRight: sp.sm }} />{su.rating}%</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.totalOrders}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
            <StatTile label={t('Total Orders')} value={analyticsMetrics.totalOrders} detail={t('Total purchase orders')} />
            <StatTile label={t('On-Time Delivery Rate')} value={`${analyticsMetrics.onTimeDelivery}%`} detail={t('Delivery performance')} />
            <StatTile label={t('Supplier Count')} value={analyticsMetrics.supplierCount} detail={t('Active suppliers')} />
            <StatTile label={t('Open Orders')} value={analyticsMetrics.openOrders} detail={t('Pending/Confirmed')} />
            <StatTile label={t('Total Amount')} value={`${t('NPR')} ${analyticsMetrics.totalAmount.toLocaleString()}`} detail={t('All PO amounts')} />
            <StatTile label={t('Supplier Rating')} value={`${analyticsMetrics.avgRating}%`} detail={t('Average across suppliers')} />
          </div>
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <BarChart3 size={16} style={{ color: 'var(--accent)' }} />
              {t('Procurement Analytics')}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Supplier'), t('Total Orders'), t('On-Time Delivery Rate'), t('Quality'), t('Supplier Rating')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {presetSuppliers.map(su => (
                    <tr key={su.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{su.name}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.totalOrders}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.onTimeDelivery}%</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{su.quality}%</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{su.rating}%</td>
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
          <form onSubmit={(e) => {
            e.preventDefault();
            const newPO: PurchaseOrder = {
              id: 'PO-' + String(orders.length + 1).padStart(3, '0'),
              orderNo: 'PO-' + String(orders.length + 1).padStart(3, '0'),
              supplier: createForm.supplier,
              expectedDate: createForm.expectedDate,
              totalAmount: createItems.reduce((s, i) => s + i.amount, 0),
              status: 'Draft',
              items: createItems,
              notes: createForm.notes,
            };
            setOrders(prev => [newPO, ...prev]);
            setShowCreateModal(false);
            setCreateForm({ supplier: '', expectedDate: '', notes: '' });
            setCreateItems([]);
          }} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Supplier')}><input value={createForm.supplier} onChange={e => setCreateForm(p => ({ ...p, supplier: e.target.value }))} required style={{ ...controlStyle }} /></Field>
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
                    <input type="number" placeholder={t('Quantity')} value={item.quantity || ''} onChange={e => {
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
              <Button type="submit">{t('Save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit PO Modal */}
      {showEditModal && editPO && (
        <Modal title={t('Edit Purchase Order')} onClose={() => { setShowEditModal(false); setEditPO(null); }}>
          <form onSubmit={(e) => {
            e.preventDefault();
            setOrders(prev => prev.map(o => o.id === editPO.id ? editPO : o));
            setShowEditModal(false);
            setEditPO(null);
          }} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Order No')}><span style={{ ...controlStyle, display: 'flex', alignItems: 'center' }}>{editPO.orderNo}</span></Field>
              <Field label={t('Status')}>
                <select value={editPO.status} onChange={e => setEditPO({ ...editPO, status: e.target.value })} style={{ ...controlStyle }}>
                  <option value="Draft">{t('Draft')}</option>
                  <option value="Pending">{t('Pending')}</option>
                  <option value="Confirmed">{t('Confirmed')}</option>
                  <option value="Approved">{t('Approved')}</option>
                  <option value="Shipped">{t('Shipped')}</option>
                  <option value="Delivered">{t('Delivered')}</option>
                  <option value="Cancelled">{t('Cancelled')}</option>
                </select>
              </Field>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowEditModal(false); setEditPO(null); }}>{t('Cancel')}</Button>
              <Button type="submit">{t('Save')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
