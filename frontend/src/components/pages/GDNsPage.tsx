'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2, ChevronLeft, ChevronRight, Truck, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface GDNItem { itemId: string; itemName: string; quantity: number; unit: string; batchNo: string; }
interface GDN {
  id: string; gdnNo: string; referenceNo: string; dispatchType: string;
  customerId: string; customerName: string; workOrderRef: string;
  dispatchDate: string; dispatchedBy: string; status: string;
  items: GDNItem[]; notes: string; createdAt?: string; updatedAt?: string;
}

const dispatchTypes = ['To Customer','To Production','Return to Supplier','Inter-warehouse Transfer'];
const statuses = ['Draft','Dispatched','Delivered','Cancelled'];

const emptyItem = (): GDNItem => ({ itemId: '', itemName: '', quantity: 0, unit: 'pcs', batchNo: '' });
const emptyGDN = (): GDN => ({
  id: '', gdnNo: '', referenceNo: '', dispatchType: 'To Customer', customerId: '', customerName: '',
  workOrderRef: '', dispatchDate: new Date().toISOString().split('T')[0], dispatchedBy: '', status: 'Draft', items: [], notes: ''
});

const presetGDNs: GDN[] = [
  { id:'GDN-P1', gdnNo:'GDN-2026-001', referenceNo:'SO-2026-001', dispatchType:'To Customer', customerId:'CUS-001', customerName:'Hari Cafe', workOrderRef:'', dispatchDate:'2026-01-15', dispatchedBy:'Ram Sharma', status:'Delivered', items:[{ itemId:'ITM-001', itemName:'Steel Plate 6mm', quantity:100, unit:'pcs', batchNo:'BATCH-001' }], notes:'Delivered to warehouse' },
  { id:'GDN-P2', gdnNo:'GDN-2026-002', referenceNo:'WO-2026-001', dispatchType:'To Production', customerId:'', customerName:'', workOrderRef:'WO-2026-001', dispatchDate:'2026-01-20', dispatchedBy:'Sita Rai', status:'Dispatched', items:[{ itemId:'ITM-001', itemName:'Steel Plate 6mm', quantity:200, unit:'pcs', batchNo:'BATCH-002' },{ itemId:'ITM-002', itemName:'Motor Unit 2HP', quantity:10, unit:'pcs', batchNo:'BATCH-003' }], notes:'Material issued for Assembly A production' },
  { id:'GDN-P3', gdnNo:'GDN-2026-003', referenceNo:'RMA-001', dispatchType:'Return to Supplier', customerId:'SUP-004', customerName:'FastenerPro', workOrderRef:'', dispatchDate:'2026-02-05', dispatchedBy:'Hari Gurung', status:'Delivered', items:[{ itemId:'ITM-004', itemName:'Bolt M10x30', quantity:500, unit:'pcs', batchNo:'BATCH-004' }], notes:'Defective items returned' },
  { id:'GDN-P4', gdnNo:'GDN-2026-004', referenceNo:'SO-2026-002', dispatchType:'To Customer', customerId:'CUS-002', customerName:'Maya Store', workOrderRef:'', dispatchDate:'2026-02-10', dispatchedBy:'Anita Thapa', status:'Draft', items:[{ itemId:'ITM-005', itemName:'Electronic Module X1', quantity:25, unit:'pcs', batchNo:'' }], notes:'Pending dispatch approval' },
];

export function GDNsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [records, setRecords] = useState<GDN[]>(presetGDNs);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<GDN | null>(null);
  const [form, setForm] = useState<GDN>(emptyGDN());
  const [itemForm, setItemForm] = useState<GDNItem>(emptyItem());
  const [itemIdx, setItemIdx] = useState(-1);
  const pageSize = 10;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => r.gdnNo.toLowerCase().includes(q) || r.customerName.toLowerCase().includes(q) || r.referenceNo.toLowerCase().includes(q));
  }, [records, search]);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const openCreate = () => { setEditing(null); setForm(emptyGDN()); setItemForm(emptyItem()); setItemIdx(-1); setShowForm(true); };
  const openEdit = (r: GDN) => { setEditing(r); setForm({ ...r }); setItemForm(emptyItem()); setItemIdx(-1); setShowForm(true); };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const gdn = { ...form, updatedAt: new Date().toISOString() };
    if (editing) {
      setRecords(prev => prev.map(r => r.id === editing.id ? { ...gdn, id: editing.id } : r));
    } else {
      setRecords(prev => [...prev, { ...gdn, id: 'GDN-' + Date.now(), createdAt: new Date().toISOString() }]);
    }
    setShowForm(false); setEditing(null);
  };

  const handleDelete = (id: string) => setRecords(prev => prev.filter(r => r.id !== id));
  const addItem = () => { if (!itemForm.itemName.trim()) return; setForm({ ...form, items: [...form.items, { ...itemForm }] }); setItemForm(emptyItem()); setItemIdx(-1); };
  const editItem = (idx: number) => { setItemForm({ ...form.items[idx] }); setItemIdx(idx); };
  const updateItem = () => { if (itemIdx < 0) { addItem(); return; } const items = [...form.items]; items[itemIdx] = { ...itemForm }; setForm({ ...form, items }); setItemForm(emptyItem()); setItemIdx(-1); };
  const deleteItem = (idx: number) => { setForm({ ...form, items: form.items.filter((_, i) => i !== idx) }); if (itemIdx === idx) { setItemForm(emptyItem()); setItemIdx(-1); } };

  const kpi = useMemo(() => {
    const totalQty = records.reduce((a, r) => a + r.items.reduce((s, i) => s + i.quantity, 0), 0);
    const dispatched = records.filter(r => r.status === 'Dispatched' || r.status === 'Delivered').length;
    const draft = records.filter(r => r.status === 'Draft').length;
    return { totalQty, dispatched, draft };
  }, [records]);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap: sp['2xl'] }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap: sp.xl, flexWrap:'wrap' }}>
        <h1 style={{ color:'var(--text-primary)', fontSize:fs['4xl'], fontWeight:700, margin:0 }}>{t('Goods Dispatch Notes')}</h1>
        <Button onClick={openCreate} disabled={!canManage}><Plus size={14} /> {t('New GDN')}</Button></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: sp.lg }}>
        <div style={{ padding: `${sp.lg}px ${sp.xl}px`, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.md }}>
            <Truck size={14} /> {t('Total Dispatched')}
          </div>
          <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.xs }}>{kpi.totalQty.toLocaleString()}</div>
        </div>
        <div style={{ padding: `${sp.lg}px ${sp.xl}px`, background: 'color-mix(in srgb, var(--success) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--success) 20%, transparent)', borderRadius: br.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.md }}>
            <CheckCircle size={14} /> {t('Completed')}
          </div>
          <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--success)', marginTop: sp.xs }}>{kpi.dispatched}</div>
        </div>
        <div style={{ padding: `${sp.lg}px ${sp.xl}px`, background: kpi.draft > 0 ? 'color-mix(in srgb, var(--warning) 8%, transparent)' : 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
          <div style={{ fontSize: fs.xs, color: kpi.draft > 0 ? 'var(--warning)' : 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.md }}>
            <Clock size={14} /> {t('Pending Dispatch')}
          </div>
          <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: kpi.draft > 0 ? 'var(--warning)' : 'var(--text-primary)', marginTop: sp.xs }}>{kpi.draft}</div>
        </div>
      </div>
      <div style={{ position: 'relative', maxWidth: 320 }}>
        <Search size={16} style={{ position: 'absolute', left: 10, top: 10, opacity: 0.4 }} />
        <input style={{ ...controlStyle, paddingLeft: sp['4xl'] }} placeholder={t('Search GDNs...')} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
          <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th style={th}>{t('GDN No.')}</th><th style={th}>{t('Reference No.')}</th><th style={th}>{t('Dispatch Type')}</th><th style={th}>{t('Customer / Ref')}</th><th style={th}>{t('Dispatch Date')}</th><th style={th}>{t('Status')}</th><th style={th}>{t('Items')}</th><th style={{ width: 60 }}></th>
          </tr></thead>
          <tbody>
            {paginated.map(r => (
              <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ fontWeight: 500 }}>{r.gdnNo}</td>
                <td>{r.referenceNo}</td>
                <td><GDNTypeBadge type={r.dispatchType} /></td>
                <td>{r.dispatchType === 'To Production' ? r.workOrderRef : r.customerName}</td>
                <td>{r.dispatchDate}</td>
                <td><GDNStatusBadge status={r.status} /></td>
                <td>{r.items.length}</td>
                <td><div style={{ display: 'flex', gap: sp.sm }}>
                  <UIButton variant="ghost" size="icon-sm" onClick={() => openEdit(r)}><Edit3 size={14}/></UIButton>
                  <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(r.id)}><Trash2 size={14}/></UIButton>
                </div></td>
              </tr>
            ))}
            {paginated.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: sp['4xl'], opacity: 0.4 }}>{t('No GDNs yet')}</td></tr>}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap: sp.md }}>
          <UIButton variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16}/></UIButton>
          <span style={{ fontSize: fs.lg }}>{t('Page')} {page} {t('of')} {totalPages}</span>
          <UIButton variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={16}/></UIButton>
        </div>
      )}
      {showForm && <Modal onClose={() => setShowForm(false)} title={editing ? t('Edit GDN') : t('New Goods Dispatch Note')} width={900}>
        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: sp.lg, marginBottom: sp.xl }}>
            <Field label={t('GDN No.')}><input style={controlStyle} value={form.gdnNo} onChange={e => setForm({ ...form, gdnNo: e.target.value })} required /></Field>
            <Field label={t('Reference No.')}><input style={controlStyle} value={form.referenceNo} onChange={e => setForm({ ...form, referenceNo: e.target.value })} /></Field>
            <Field label={t('Dispatch Type')}><select style={controlStyle} value={form.dispatchType} onChange={e => setForm({ ...form, dispatchType: e.target.value })}>{dispatchTypes.map(d => <option key={d} value={d}>{d}</option>)}</select></Field>
            <Field label={t('Customer Name')}><input style={controlStyle} value={form.customerName} onChange={e => setForm({ ...form, customerName: e.target.value })} /></Field>
            <Field label={t('Customer ID')}><input style={controlStyle} value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })} /></Field>
            <Field label={t('Work Order Ref')}><input style={controlStyle} value={form.workOrderRef} onChange={e => setForm({ ...form, workOrderRef: e.target.value })} /></Field>
            <Field label={t('Dispatch Date')}><input type="date" style={controlStyle} value={form.dispatchDate} onChange={e => setForm({ ...form, dispatchDate: e.target.value })} /></Field>
            <Field label={t('Dispatched By')}><input style={controlStyle} value={form.dispatchedBy} onChange={e => setForm({ ...form, dispatchedBy: e.target.value })} /></Field>
            <Field label={t('Status')}><select style={controlStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></Field>
          </div>
          <div style={{ background: 'var(--bg-card)', borderRadius: br.md, padding: sp.lg, marginBottom: sp.xl }}>
            <h4 style={{ margin: `0 0 ${sp.md}px`, fontSize: fs.lg, fontWeight: 600 }}>{t('Dispatched Items')}</h4>
            <div style={{ display:'flex', alignItems:'flex-end', gap: sp.md }}>
              <div style={{ flex: 2 }}><Field label={t('Item Name')}><input style={controlStyle} value={itemForm.itemName} onChange={e => setItemForm({ ...itemForm, itemName: e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Quantity')}><input type="number" style={controlStyle} value={itemForm.quantity || ''} onChange={e => setItemForm({ ...itemForm, quantity: +e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Unit')}><input style={controlStyle} value={itemForm.unit} onChange={e => setItemForm({ ...itemForm, unit: e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Batch No.')}><input style={controlStyle} value={itemForm.batchNo} onChange={e => setItemForm({ ...itemForm, batchNo: e.target.value })} /></Field></div>
              <div><div style={{ height: sp['3xl'] }} /><Button type="button" onClick={itemIdx >= 0 ? updateItem : addItem}>{itemIdx >= 0 ? t('Update') : t('Add')}</Button></div>
            </div>
            {form.items.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md, marginTop: sp.lg }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}><th style={th}>{t('Item Name')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Quantity')}</th><th style={th}>{t('Unit')}</th><th style={th}>{t('Batch No.')}</th><th style={{ width: 60 }}></th></tr></thead>
                <tbody>{form.items.map((item, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{item.itemName}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right' }}>{item.quantity}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{item.unit}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{item.batchNo || '-'}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px` }}><div style={{ display: 'flex', gap: sp.sm }}>
                      <UIButton variant="ghost" size="icon-sm" onClick={() => editItem(i)}><Edit3 size={12}/></UIButton>
                      <UIButton variant="ghost" size="icon-sm" onClick={() => deleteItem(i)}><Trash2 size={12}/></UIButton>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
          <Field label={t('Notes')}><textarea style={{ ...controlStyle, minHeight: 60 }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></Field>
          <div style={{ display:'flex', justifyContent:'flex-end', alignItems:'center', gap: sp.md, marginTop: sp.xl }}>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>{t('Cancel')}</Button>
            <Button type="submit">{t('Save GDN')}</Button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}

function GDNStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { Draft: 'var(--text-muted)', Dispatched: 'var(--info)', Delivered: 'var(--success)', Cancelled: 'var(--danger)' };
  return <span style={{ fontSize: fs.sm, fontWeight: 600, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm, background: (colors[status] || 'var(--accent)') + '20', color: colors[status] || 'var(--accent)' }}>{status}</span>;
}

function GDNTypeBadge({ type }: { type: string }) {
  const colors: Record<string, string> = { 'To Customer': 'var(--info)', 'To Production': 'var(--accent)', 'Return to Supplier': 'var(--warning)', 'Inter-warehouse Transfer': 'var(--accent-cyan)' };
  return <span style={{ fontSize: fs.sm, fontWeight: 600, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm, background: (colors[type] || 'var(--accent)') + '20', color: colors[type] || 'var(--accent)' }}>{type}</span>;
}
