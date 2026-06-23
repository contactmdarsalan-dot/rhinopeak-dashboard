'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Plus, Search, ArrowUpDown, Edit3, Trash2, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface RoutingOp { operationNo: number; operationName: string; workCenterId: string; workCenterName: string; setupTime: number; runTime: number; queueTime: number; }
interface Routing {
  id: string; name: string; productId: string; productName: string;
  operations: RoutingOp[]; active: boolean; version: string;
  totalSetupTime: number; totalRunTime: number; createdAt?: string; updatedAt?: string;
}

const presets: Routing[] = [
  { id:'ROUT-001', name:'Assembly Routing A', productId:'P001', productName:'Assembly A', operations:[{operationNo:10,operationName:'Pre-assembly',workCenterId:'WC-ASM01',workCenterName:'Assembly Line #1',setupTime:15,runTime:120,queueTime:30},{operationNo:20,operationName:'Final Assembly',workCenterId:'WC-ASM01',workCenterName:'Assembly Line #1',setupTime:10,runTime:180,queueTime:15}], active:true, version:'1.0', totalSetupTime:25, totalRunTime:300, createdAt:'' },
  { id:'ROUT-002', name:'Milling Route', productId:'P003', productName:'Engine Block', operations:[{operationNo:10,operationName:'Rough Cut',workCenterId:'WC-MIL01',workCenterName:'CNC Milling #1',setupTime:30,runTime:45,queueTime:10},{operationNo:20,operationName:'Fine Finish',workCenterId:'WC-MIL02',workCenterName:'CNC Milling #2',setupTime:20,runTime:60,queueTime:10}], active:true, version:'2.0', totalSetupTime:50, totalRunTime:105, createdAt:'' },
  { id:'ROUT-003', name:'Packaging Route', productId:'P004', productName:'Finished Good C', operations:[{operationNo:10,operationName:'Labeling',workCenterId:'WC-PKG01',workCenterName:'Packaging Station #1',setupTime:5,runTime:30,queueTime:5}], active:true, version:'1.0', totalSetupTime:5, totalRunTime:30, createdAt:'' },
];

export function RoutingsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [records, setRecords] = useState<Routing[]>(presets as Routing[]);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fName, setFName] = useState('');
  const [fProdId, setFProdId] = useState('');
  const [fProdName, setFProdName] = useState('');
  const [fVersion, setFVersion] = useState('1.0');
  const [fActive, setFActive] = useState(true);
  const [fOps, setFOps] = useState<RoutingOp[]>([{operationNo:10,operationName:'',workCenterId:'',workCenterName:'',setupTime:0,runTime:0,queueTime:0}]);
  const itemsPerPage = 10;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => !q || r.name.toLowerCase().includes(q) || r.productName.toLowerCase().includes(q));
  }, [records, search]);

  const paginated = useMemo(() => { const s = (currentPage-1)*itemsPerPage; return filtered.slice(s, s+itemsPerPage); }, [filtered, currentPage]);
  const totalPages = Math.ceil(filtered.length/itemsPerPage) || 1;

  const reset = () => {
    setEditingId(null); setFName(''); setFProdId(''); setFProdName(''); setFVersion('1.0'); setFActive(true);
    setFOps([{operationNo:10,operationName:'',workCenterId:'',workCenterName:'',setupTime:0,runTime:0,queueTime:0}]);
  };

  const openModal = (r?: Routing) => {
    if (r) {
      setEditingId(r.id); setFName(r.name); setFProdId(r.productId); setFProdName(r.productName);
      setFVersion(r.version); setFActive(r.active); setFOps(r.operations.map(o => ({...o})));
    } else reset();
    setShowModal(true);
  };

  const addOp = () => setFOps(prev => [...prev, {operationNo:(prev.length+1)*10,operationName:'',workCenterId:'',workCenterName:'',setupTime:0,runTime:0,queueTime:0}]);
  const removeOp = (idx: number) => setFOps(prev => prev.filter((_,i) => i !== idx));
  const updateOp = (idx: number, field: keyof RoutingOp, value: string|number) => setFOps(prev => prev.map((op,i) => i === idx ? {...op, [field]: value} : op));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const setupTotal = fOps.reduce((s,o) => s+Number(o.setupTime||0), 0);
    const runTotal = fOps.reduce((s,o) => s+Number(o.runTime||0), 0);
    const record: Routing = {
      id: editingId || 'ROUTING-'+Date.now().toString(36), name: fName,
      productId: fProdId, productName: fProdName, operations: fOps,
      active: fActive, version: fVersion, totalSetupTime: setupTotal, totalRunTime: runTotal,
      createdAt: now, updatedAt: now,
    };
    if (editingId) setRecords(prev => prev.map(r => r.id === editingId ? {...r, ...record} : r));
    else setRecords(prev => [record, ...prev]);
    setShowModal(false); reset();
  };

  const handleDelete = (id: string) => setRecords(prev => prev.filter(r => r.id !== id));

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:sp['2xl'] }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:sp.xl, flexWrap:'wrap' }}>
        <div><h1 style={{ color:'var(--text-primary)', fontSize:fs['4xl'], fontWeight:700, margin:0 }}>{t('Routings')}</h1><p style={{ color:'var(--text-secondary)', fontSize:fs.lg, margin:`${sp.sm}px 0 0` }}>{t('Define sequenced operations with setup, run, and queue times')}</p></div>
        <Button onClick={() => openModal()} disabled={!canManage}><Plus size={14} /> {t('Add Routing')}</Button>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:sp.xl }}>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp['2xl']+'px', display:'flex', alignItems:'center', gap:sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--warning) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--warning)' }}><ArrowUpDown size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Total Routings')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{records.length}</span></div>
        </div>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp['2xl']+'px', display:'flex', alignItems:'center', gap:sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--accent) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><Clock size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Total Run Time')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{records.reduce((s,r) => s+r.totalRunTime, 0)} min</span></div>
        </div>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:sp.lg, background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp.xl }}>
        <div style={{ position:'relative', flex:'1 1 240px' }}><span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', display:'flex' }}><Search size={15} /></span><input value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} placeholder={t('Search routings...')} style={{ ...controlStyle, paddingLeft:36 }} /></div>
      </div>

      <Panel><div style={{ overflowX:'auto' }}><table className="responsive-card-table" style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead><tr style={{ borderBottom:'1px solid var(--border)' }}>{['Name','Product','Version','Operations','Total Setup','Total Run','Active',''].map(h => <th key={h} style={{...th, padding:`${sp.lg}px ${sp.xl}px`}}>{t(h)}</th>)}</tr></thead>
        <tbody>{paginated.length === 0 ? (
          <tr><td colSpan={8} style={{ textAlign:'center', padding:sp['5xl'], color:'var(--text-muted)' }}>{t('No routings found')}</td></tr>
        ) : paginated.map(record => (
          <tr key={record.id} style={{ borderBottom:'1px solid var(--border)', transition:'background .15s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='var(--hover)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontWeight:600 }}>{record.name}</td>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><strong>{record.productName}</strong><br /><span style={{ fontSize:fs.sm, color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>{record.productId}</span></td>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontFamily:'var(--font-mono)', fontSize:fs.sm }}>{record.version}</td>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontWeight:600 }}>{record.operations.length}</td>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>{record.totalSetupTime} min</td>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>{record.totalRunTime} min</td>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><span style={{ background:'color-mix(in srgb, '+(record.active?'var(--success)':'var(--text-muted)')+' 12%, transparent)', color:record.active?'var(--success)':'var(--text-muted)', fontSize:fs.xs, fontWeight:700, padding:`${sp.xs}px ${sp.md}px`, borderRadius:br.sm }}>{t(record.active?'Yes':'No')}</span></td>
            <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><div style={{ display:'flex', gap:sp.sm }}>
              <UIButton variant="ghost" size="icon-sm" onClick={() => openModal(record)} disabled={!canManage}><Edit3 size={14} /></UIButton>
              <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(record.id)} disabled={!canManage} style={{ color:'var(--danger)' }}><Trash2 size={14} /></UIButton>
            </div></td>
          </tr>
        ))}</tbody>
      </table></div>
        {totalPages > 1 && (
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:sp.lg, padding:`${sp.xl}px 0`, borderTop:'1px solid var(--border)', marginTop:sp.md }}>
            <UIButton variant="ghost" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p-1)}><ChevronLeft size={16} /> {t('Prev')}</UIButton>
            <span style={{ color:'var(--text-secondary)', fontSize:fs.sm }}>{t('Page')} {currentPage} {t('of')} {totalPages}</span>
            <UIButton variant="ghost" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p+1)}>{t('Next')} <ChevronRight size={16} /></UIButton>
          </div>
        )}
      </Panel>

      {showModal && (
        <Modal title={editingId ? t('Edit Routing') : t('Add Routing')} onClose={() => { setShowModal(false); reset(); }}>
          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:sp.xl }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:sp.lg }}>
              <div><Field label={t('Name')}><input value={fName} onChange={e => setFName(e.target.value)} required placeholder="Assembly Route" style={{...controlStyle, width:'100%'}} /></Field></div>
              <div><Field label={t('Product ID')}><input value={fProdId} onChange={e => setFProdId(e.target.value)} required placeholder="P001" style={{...controlStyle, width:'100%'}} /></Field></div>
              <div><Field label={t('Product Name')}><input value={fProdName} onChange={e => setFProdName(e.target.value)} placeholder="Assembly A" style={{...controlStyle, width:'100%'}} /></Field></div>
              <div><Field label={t('Version')}><input value={fVersion} onChange={e => setFVersion(e.target.value)} placeholder="1.0" style={{...controlStyle, width:'100%'}} /></Field></div>
            </div>
            <label style={{ display:'flex', alignItems:'center', gap:sp.md, fontSize:fs.sm, color:'var(--text-secondary)' }}><input type="checkbox" checked={fActive} onChange={e => setFActive(e.target.checked)} /> {t('Active')}</label>

            <div>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:sp.md }}>
                <label style={{ fontSize:fs.sm, fontWeight:600, color:'var(--text-muted)' }}>{t('Operations')}</label>
                <UIButton variant="ghost" size="sm" onClick={addOp}><Plus size={13} /> {t('Add Operation')}</UIButton>
              </div>
              {fOps.map((op, idx) => (
                <div key={idx} style={{ border:'1px solid var(--border)', borderRadius:br.md, padding:sp.lg, marginBottom:sp.md }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                    <span style={{ fontSize:fs.sm, fontWeight:600, color:'var(--text-muted)' }}>{t('Operation')} #{op.operationNo}</span>
                    {fOps.length > 1 && <UIButton variant="ghost" size="icon-sm" onClick={() => removeOp(idx)} style={{ color:'var(--danger)' }}><Trash2 size={13} /></UIButton>}
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:sp.md }}>
                    <input value={op.operationName} onChange={e => updateOp(idx,'operationName',e.target.value)} placeholder={t('Operation name')} style={{...controlStyle}} />
                    <input value={op.workCenterName} onChange={e => updateOp(idx,'workCenterName',e.target.value)} placeholder={t('Work center')} style={{...controlStyle}} />
                    <input type="number" value={op.setupTime} onChange={e => updateOp(idx,'setupTime',Number(e.target.value))} min={0} placeholder={t('Setup (min)')} style={{...controlStyle}} />
                    <input type="number" value={op.runTime} onChange={e => updateOp(idx,'runTime',Number(e.target.value))} min={0} placeholder={t('Run (min)')} style={{...controlStyle}} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display:'flex', justifyContent:'flex-end', gap:sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowModal(false); reset(); }}>{t('Cancel')}</Button>
              <Button type="submit">{editingId ? t('Update') : t('Create')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
