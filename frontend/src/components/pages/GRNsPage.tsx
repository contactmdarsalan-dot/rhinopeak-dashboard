'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2, ChevronLeft, ChevronRight, PackageOpen, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface GRNItem { itemId: string; itemName: string; orderedQty: number; receivedQty: number; acceptedQty: number; rejectedQty: number; unit: string; }
interface GRN {
  id: string; grnNo: string; poReference: string; supplierId: string; supplierName: string;
  receivedDate: string; receivedBy: string; status: string;
  inspectionStatus: string; items: GRNItem[]; notes: string;
  createdAt?: string; updatedAt?: string;
}

const statuses = ['Pending','Completed','Cancelled'];
const inspStatuses = ['Pending','Passed','Partial','Failed'];

const emptyItem = (): GRNItem => ({ itemId: '', itemName: '', orderedQty: 0, receivedQty: 0, acceptedQty: 0, rejectedQty: 0, unit: 'pcs' });
const emptyGRN = (): GRN => ({
  id: '', grnNo: '', poReference: '', supplierId: '', supplierName: '',
  receivedDate: new Date().toISOString().split('T')[0],
  receivedBy: '', status: 'Pending', inspectionStatus: 'Pending', items: [], notes: ''
});

const presetGRNs: GRN[] = [
  { id:'GRN-P1', grnNo:'GRN-2026-001', poReference:'PO-2026-001', supplierId:'SUP-001', supplierName:'SteelCo Ltd', receivedDate:'2026-01-12', receivedBy:'Ram Sharma', status:'Completed', inspectionStatus:'Passed', items:[{ itemId:'ITM-001', itemName:'Steel Plate 6mm', orderedQty:500, receivedQty:500, acceptedQty:495, rejectedQty:5, unit:'pcs' }], notes:'All items in good condition' },
  { id:'GRN-P2', grnNo:'GRN-2026-002', poReference:'PO-2026-002', supplierId:'SUP-002', supplierName:'MotorWorks Inc', receivedDate:'2026-01-18', receivedBy:'Sita Rai', status:'Completed', inspectionStatus:'Partial', items:[{ itemId:'ITM-002', itemName:'Motor Unit 2HP', orderedQty:50, receivedQty:48, acceptedQty:45, rejectedQty:3, unit:'pcs' }], notes:'3 units had cosmetic defects' },
  { id:'GRN-P3', grnNo:'GRN-2026-003', poReference:'PO-2026-003', supplierId:'SUP-003', supplierName:'RubberTech', receivedDate:'2026-01-22', receivedBy:'Hari Gurung', status:'Pending', inspectionStatus:'Pending', items:[{ itemId:'ITM-003', itemName:'Rubber Gasket', orderedQty:1000, receivedQty:1000, acceptedQty:0, rejectedQty:0, unit:'pcs' }], notes:'Awaiting inspection' },
  { id:'GRN-P4', grnNo:'GRN-2026-004', poReference:'PO-2026-004', supplierId:'SUP-004', supplierName:'FastenerPro', receivedDate:'2026-02-03', receivedBy:'Ram Sharma', status:'Completed', inspectionStatus:'Failed', items:[{ itemId:'ITM-004', itemName:'Bolt M10x30', orderedQty:2000, receivedQty:2000, acceptedQty:1500, rejectedQty:500, unit:'pcs' }], notes:'Thread mismatch on 500 units — returned to supplier' },
  { id:'GRN-P5', grnNo:'GRN-2026-005', poReference:'PO-2026-006', supplierId:'SUP-006', supplierName:'ChipSource', receivedDate:'2026-02-17', receivedBy:'Anita Thapa', status:'Completed', inspectionStatus:'Passed', items:[{ itemId:'ITM-005', itemName:'Electronic Module X1', orderedQty:100, receivedQty:100, acceptedQty:100, rejectedQty:0, unit:'pcs' }], notes:'' },
];

export function GRNsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [records, setRecords] = useState<GRN[]>(presetGRNs);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<GRN | null>(null);
  const [form, setForm] = useState<GRN>(emptyGRN());
  const [itemForm, setItemForm] = useState<GRNItem>(emptyItem());
  const [itemIdx, setItemIdx] = useState(-1);
  const pageSize = 10;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => r.grnNo.toLowerCase().includes(q) || r.supplierName.toLowerCase().includes(q) || r.poReference.toLowerCase().includes(q));
  }, [records, search]);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const openCreate = () => { setEditing(null); setForm(emptyGRN()); setItemForm(emptyItem()); setItemIdx(-1); setShowForm(true); };
  const openEdit = (r: GRN) => { setEditing(r); setForm({ ...r }); setItemForm(emptyItem()); setItemIdx(-1); setShowForm(true); };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const grn = { ...form, updatedAt: new Date().toISOString() };
    if (editing) {
      setRecords(prev => prev.map(r => r.id === editing.id ? { ...grn, id: editing.id } : r));
    } else {
      setRecords(prev => [...prev, { ...grn, id: 'GRN-' + Date.now(), createdAt: new Date().toISOString() }]);
    }
    setShowForm(false); setEditing(null);
  };

  const handleDelete = (id: string) => setRecords(prev => prev.filter(r => r.id !== id));
  const addItem = () => { if (!itemForm.itemName.trim()) return; setForm({ ...form, items: [...form.items, { ...itemForm }] }); setItemForm(emptyItem()); setItemIdx(-1); };
  const editItem = (idx: number) => { setItemForm({ ...form.items[idx] }); setItemIdx(idx); };
  const updateItem = () => { if (itemIdx < 0) { addItem(); return; } const items = [...form.items]; items[itemIdx] = { ...itemForm }; setForm({ ...form, items }); setItemForm(emptyItem()); setItemIdx(-1); };
  const deleteItem = (idx: number) => { setForm({ ...form, items: form.items.filter((_, i) => i !== idx) }); if (itemIdx === idx) { setItemForm(emptyItem()); setItemIdx(-1); } };

  const kpi = useMemo(() => {
    const totalItems = records.reduce((a, r) => a + r.items.reduce((s, i) => s + i.receivedQty, 0), 0);
    const totalAccepted = records.reduce((a, r) => a + r.items.reduce((s, i) => s + i.acceptedQty, 0), 0);
    const totalRejected = records.reduce((a, r) => a + r.items.reduce((s, i) => s + i.rejectedQty, 0), 0);
    const pending = records.filter(r => r.status === 'Pending').length;
    return { totalItems, totalAccepted, totalRejected, pending };
  }, [records]);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap: sp['2xl'] }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap: sp.xl, flexWrap:'wrap' }}>
        <h1 style={{ color:'var(--text-primary)', fontSize:fs['4xl'], fontWeight:700, margin:0 }}>{t('Goods Received Notes')}</h1>
        <Button onClick={openCreate} disabled={!canManage}><Plus size={14} /> {t('New GRN')}</Button></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: sp.lg }}>
        <div style={{ padding: `${sp.lg}px ${sp.xl}px`, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.md }}>
            <PackageOpen size={14} /> {t('Total Items Received')}
          </div>
          <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.xs }}>{kpi.totalItems.toLocaleString()}</div>
        </div>
        <div style={{ padding: `${sp.lg}px ${sp.xl}px`, background: 'color-mix(in srgb, var(--success) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--success) 20%, transparent)', borderRadius: br.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.md }}>
            <CheckCircle size={14} /> {t('Accepted')}
          </div>
          <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--success)', marginTop: sp.xs }}>{kpi.totalAccepted.toLocaleString()}</div>
        </div>
        <div style={{ padding: `${sp.lg}px ${sp.xl}px`, background: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)', borderRadius: br.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--danger)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.md }}>
            <XCircle size={14} /> {t('Rejected')}
          </div>
          <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--danger)', marginTop: sp.xs }}>{kpi.totalRejected.toLocaleString()}</div>
        </div>
        <div style={{ padding: `${sp.lg}px ${sp.xl}px`, background: kpi.pending > 0 ? 'color-mix(in srgb, var(--warning) 8%, transparent)' : 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
          <div style={{ fontSize: fs.xs, color: kpi.pending > 0 ? 'var(--warning)' : 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: sp.md }}>
            <AlertTriangle size={14} /> {t('Pending Inspection')}
          </div>
          <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: kpi.pending > 0 ? 'var(--warning)' : 'var(--text-primary)', marginTop: sp.xs }}>{kpi.pending}</div>
        </div>
      </div>
      <div style={{ position: 'relative', maxWidth: 320 }}>
        <Search size={16} style={{ position: 'absolute', left: 10, top: 10, opacity: 0.4 }} />
        <input style={{ ...controlStyle, paddingLeft: sp['4xl'] }} placeholder={t('Search GRNs...')} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
          <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th style={th}>{t('GRN No.')}</th><th style={th}>{t('PO Reference')}</th><th style={th}>{t('Supplier Name')}</th><th style={th}>{t('Received Date')}</th><th style={th}>{t('Status')}</th><th style={th}>{t('Inspection Status')}</th><th style={th}>{t('Items')}</th><th style={{ width: 60 }}></th>
          </tr></thead>
          <tbody>
            {paginated.map(r => (
              <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ fontWeight: 500 }}>{r.grnNo}</td>
                <td>{r.poReference}</td>
                <td>{r.supplierName}</td>
                <td>{r.receivedDate}</td>
                <td><GRNStatusBadge status={r.status} /></td>
                <td><InspBadge status={r.inspectionStatus} /></td>
                <td>{r.items.length}</td>
                <td><div style={{ display: 'flex', gap: sp.sm }}>
                  <UIButton variant="ghost" size="icon-sm" onClick={() => openEdit(r)}><Edit3 size={14}/></UIButton>
                  <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(r.id)}><Trash2 size={14}/></UIButton>
                </div></td>
              </tr>
            ))}
            {paginated.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: sp['4xl'], opacity: 0.4 }}>{t('No GRNs yet')}</td></tr>}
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
      {showForm && <Modal onClose={() => setShowForm(false)} title={editing ? t('Edit GRN') : t('New Goods Received Note')} width={900}>
        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: sp.lg, marginBottom: sp.xl }}>
            <Field label={t('GRN No.')}><input style={controlStyle} value={form.grnNo} onChange={e => setForm({ ...form, grnNo: e.target.value })} required /></Field>
            <Field label={t('PO Reference')}><input style={controlStyle} value={form.poReference} onChange={e => setForm({ ...form, poReference: e.target.value })} /></Field>
            <Field label={t('Supplier Name')}><input style={controlStyle} value={form.supplierName} onChange={e => setForm({ ...form, supplierName: e.target.value })} required /></Field>
            <Field label={t('Supplier ID')}><input style={controlStyle} value={form.supplierId} onChange={e => setForm({ ...form, supplierId: e.target.value })} /></Field>
            <Field label={t('Received Date')}><input type="date" style={controlStyle} value={form.receivedDate} onChange={e => setForm({ ...form, receivedDate: e.target.value })} /></Field>
            <Field label={t('Received By')}><input style={controlStyle} value={form.receivedBy} onChange={e => setForm({ ...form, receivedBy: e.target.value })} /></Field>
            <Field label={t('Status')}><select style={controlStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></Field>
            <Field label={t('Inspection Status')}><select style={controlStyle} value={form.inspectionStatus} onChange={e => setForm({ ...form, inspectionStatus: e.target.value })}>{inspStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select></Field>
          </div>
          <div style={{ background: 'var(--bg-card)', borderRadius: br.md, padding: sp.lg, marginBottom: sp.xl }}>
            <h4 style={{ margin: `0 0 ${sp.md}px`, fontSize: fs.lg, fontWeight: 600 }}>{t('Line Items')}</h4>
            <div style={{ display:'flex', alignItems:'flex-end', gap: sp.md }}>
              <div style={{ flex: 2 }}><Field label={t('Item Name')}><input style={controlStyle} value={itemForm.itemName} onChange={e => setItemForm({ ...itemForm, itemName: e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Ordered')}><input type="number" style={controlStyle} value={itemForm.orderedQty || ''} onChange={e => setItemForm({ ...itemForm, orderedQty: +e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Received')}><input type="number" style={controlStyle} value={itemForm.receivedQty || ''} onChange={e => setItemForm({ ...itemForm, receivedQty: +e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Accepted')}><input type="number" style={controlStyle} value={itemForm.acceptedQty || ''} onChange={e => setItemForm({ ...itemForm, acceptedQty: +e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Rejected')}><input type="number" style={controlStyle} value={itemForm.rejectedQty || ''} onChange={e => setItemForm({ ...itemForm, rejectedQty: +e.target.value })} /></Field></div>
              <div style={{ flex: 1 }}><Field label={t('Unit')}><input style={controlStyle} value={itemForm.unit} onChange={e => setItemForm({ ...itemForm, unit: e.target.value })} /></Field></div>
              <div><div style={{ height: sp['3xl'] }} /><Button type="button" onClick={itemIdx >= 0 ? updateItem : addItem}>{itemIdx >= 0 ? t('Update') : t('Add')}</Button></div>
            </div>
            {form.items.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md, marginTop: sp.lg }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}><th style={th}>{t('Item Name')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Ordered')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Received')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Accepted')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Rejected')}</th><th style={th}>{t('Unit')}</th><th style={{ width: 60 }}></th></tr></thead>
                <tbody>{form.items.map((item, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{item.itemName}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right' }}>{item.orderedQty}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right' }}>{item.receivedQty}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: 'var(--success)' }}>{item.acceptedQty}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: 'var(--danger)' }}>{item.rejectedQty}</td>
                    <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{item.unit}</td>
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
            <Button type="submit">{t('Save GRN')}</Button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}

function GRNStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { Pending: 'var(--warning)', Completed: 'var(--success)', Cancelled: 'var(--danger)' };
  return <span style={{ fontSize: fs.sm, fontWeight: 600, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm, background: (colors[status] || 'var(--accent)') + '20', color: colors[status] || 'var(--accent)' }}>{status}</span>;
}

function InspBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { Pending: 'var(--warning)', Passed: 'var(--success)', Partial: 'var(--warning)', Failed: 'var(--danger)' };
  return <span style={{ fontSize: fs.sm, fontWeight: 600, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm, background: (colors[status] || 'var(--accent)') + '20', color: colors[status] || 'var(--accent)' }}>{status}</span>;
}
