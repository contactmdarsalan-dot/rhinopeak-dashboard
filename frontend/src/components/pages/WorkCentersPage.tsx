'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Plus, Search, Factory, Edit3, Trash2, ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface WorkCenter {
  id: string; code: string; name: string; department: string;
  location: string; description: string; capacityPerShift: number;
  capacityUnit: string; active: boolean; createdAt?: string; updatedAt?: string;
}

const presets: WorkCenter[] = [
  { id:'WC-001', code:'WC-INJ01', name:'Injection Molding Machine #1', department:'Molding', location:'Floor A', description:'Arburg 320C injection molding machine', capacityPerShift:240, capacityUnit:'cycles', active:true, createdAt:'' },
  { id:'WC-002', code:'WC-ASM01', name:'Assembly Line #1', department:'Assembly', location:'Floor B', description:'Main conveyor assembly line', capacityPerShift:8, capacityUnit:'hours', active:true, createdAt:'' },
  { id:'WC-003', code:'WC-PKG01', name:'Packaging Station #1', department:'Packaging', location:'Floor B', description:'Auto-packaging line with labeling', capacityPerShift:8, capacityUnit:'hours', active:true, createdAt:'' },
  { id:'WC-004', code:'WC-CNC01', name:'CNC Milling Machine #1', department:'Machining', location:'Floor A', description:'5-axis CNC milling center', capacityPerShift:120, capacityUnit:'units', active:true, createdAt:'' },
  { id:'WC-005', code:'WC-WLD01', name:'Welding Station #1', department:'Welding', location:'Floor C', description:'Robotic welding station', capacityPerShift:6, capacityUnit:'hours', active:true, createdAt:'' },
];

const capacityUnits = ['hours','cycles','units','kg','liters'];
const departments = ['Molding','Assembly','Packaging','Machining','Welding','Painting','Quality','Maintenance','Stores'];

export function WorkCentersPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [records, setRecords] = useState<WorkCenter[]>(presets as WorkCenter[]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fName, setFName] = useState('');
  const [fCode, setFCode] = useState('');
  const [fDept, setFDept] = useState(departments[0]);
  const [fLoc, setFLoc] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fCap, setFCap] = useState(8);
  const [fCapU, setFCapU] = useState('hours');
  const [fActive, setFActive] = useState(true);
  const itemsPerPage = 10;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter((r) => {
      if (deptFilter !== 'All' && r.department !== deptFilter) return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q);
    });
  }, [records, search, deptFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  }, [filtered, currentPage]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const deptList = useMemo(() => Array.from(new Set(records.map((r) => r.department))), [records]);

  const reset = () => {
    setEditingId(null); setFName(''); setFCode(''); setFDept(departments[0]);
    setFLoc(''); setFDesc(''); setFCap(8); setFCapU('hours'); setFActive(true);
  };

  const openModal = (wc?: WorkCenter) => {
    if (wc) {
      setEditingId(wc.id); setFName(wc.name); setFCode(wc.code); setFDept(wc.department);
      setFLoc(wc.location); setFDesc(wc.description); setFCap(wc.capacityPerShift); setFCapU(wc.capacityUnit); setFActive(wc.active);
    } else reset();
    setShowModal(true);
  };

  const applyPreset = (p: WorkCenter) => {
    setFName(p.name); setFCode(p.code); setFDept(p.department);
    setFLoc(p.location); setFDesc(p.description); setFCap(p.capacityPerShift); setFCapU(p.capacityUnit); setFActive(true);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const record: WorkCenter = {
      id: editingId || 'WC-'+Date.now().toString(36),
      code: fCode || 'WC-'+Math.random().toString(36).slice(2,8).toUpperCase(),
      name: fName, department: fDept, location: fLoc, description: fDesc,
      capacityPerShift: fCap, capacityUnit: fCapU, active: fActive, createdAt: now, updatedAt: now,
    };
    if (editingId) setRecords((prev) => prev.map((r) => r.id === editingId ? { ...r, ...record } : r));
    else setRecords((prev) => [record, ...prev]);
    setShowModal(false); reset();
  };

  const handleDelete = (id: string) => setRecords((prev) => prev.filter((r) => r.id !== id));

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:sp['2xl'] }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:sp.xl, flexWrap:'wrap' }}>
        <div>
          <h1 style={{ color:'var(--text-primary)', fontSize:fs['4xl'], fontWeight:700, margin:0 }}>{t('Work Centers')}</h1>
          <p style={{ color:'var(--text-secondary)', fontSize:fs.lg, margin:`${sp.sm}px 0 0` }}>{t('Manage machines, workstations, and production lines')}</p>
        </div>
        <Button onClick={() => openModal()} disabled={!canManage}><Plus size={14} /> {t('Add Work Center')}</Button>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:sp.xl }}>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp['2xl']+'px', display:'flex', alignItems:'center', gap:sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'var(--accent-glow)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><Factory size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Total Work Centers')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{records.length}</span></div>
        </div>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp['2xl']+'px', display:'flex', alignItems:'center', gap:sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--success) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--success)' }}><Settings size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Departments')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{deptList.length}</span></div>
        </div>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:sp.lg, flexWrap:'wrap', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp.xl }}>
        <div style={{ position:'relative', flex:'1 1 240px' }}>
          <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', display:'flex' }}><Search size={15} /></span>
          <input value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} placeholder={t('Search work centers...')} style={{ ...controlStyle, paddingLeft:36 }} />
        </div>
        <select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setCurrentPage(1); }} style={{ ...controlStyle, width:160 }}>
          <option value="All">{t('All Departments')}</option>
          {deptList.map((d) => <option key={d} value={d}>{t(d)}</option>)}
        </select>
      </div>

      <Panel>
        <div style={{ overflowX:'auto' }}>
          <table className="responsive-card-table" style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead>
              <tr style={{ borderBottom:'1px solid var(--border)' }}>
                {['Code','Name','Department','Location','Capacity','Status',''].map((h) => (
                  <th key={h} style={{ ...th, padding:`${sp.lg}px ${sp.xl}px` }}>{t(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign:'center', padding:sp['5xl'], color:'var(--text-muted)' }}>{t('No work centers found')}</td></tr>
              ) : paginated.map((record) => (
                <tr key={record.id} style={{ borderBottom:'1px solid var(--border)', transition:'background .15s' }}
                    onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.background='var(--hover)'}
                    onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.background='transparent'}>
                  <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontWeight:600, fontFamily:'var(--font-mono)', fontSize:fs.sm }}>{record.code}</td>
                  <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>{record.name}</td>
                  <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>{record.department}</td>
                  <td style={{ padding:`${sp.lg}px ${sp.xl}px`, color:'var(--text-secondary)' }}>{record.location}</td>
                  <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>{record.capacityPerShift} {record.capacityUnit}</td>
                  <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>
                    <span style={{ background:'color-mix(in srgb, '+(record.active?'var(--success)':'var(--text-muted)')+' 12%, transparent)', color:record.active?'var(--success)':'var(--text-muted)', fontSize:fs.xs, fontWeight:700, padding:`${sp.xs}px ${sp.md}px`, borderRadius:br.sm }}>{t(record.active?'Active':'Inactive')}</span>
                  </td>
                  <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>
                    <div style={{ display:'flex', gap:sp.sm }}>
                      <UIButton variant="ghost" size="icon-sm" onClick={() => openModal(record)} disabled={!canManage}><Edit3 size={14} /></UIButton>
                      <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(record.id)} disabled={!canManage} style={{ color:'var(--danger)' }}><Trash2 size={14} /></UIButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:sp.lg, padding:`${sp.xl}px 0`, borderTop:'1px solid var(--border)', marginTop:sp.md }}>
            <UIButton variant="ghost" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p-1)}><ChevronLeft size={16} /> {t('Prev')}</UIButton>
            <span style={{ color:'var(--text-secondary)', fontSize:fs.sm }}>{t('Page')} {currentPage} {t('of')} {totalPages}</span>
            <UIButton variant="ghost" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p+1)}>{t('Next')} <ChevronRight size={16} /></UIButton>
          </div>
        )}
      </Panel>

      {showModal && (
        <Modal title={editingId ? t('Edit Work Center') : t('Add Work Center')} onClose={() => { setShowModal(false); reset(); }}>
          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:sp.xl }}>
            {!editingId && (
              <div>
                <label style={{ fontSize:fs.sm, fontWeight:600, color:'var(--text-muted)', marginBottom:sp.md, display:'block' }}>{t('Quick preset')}</label>
                <div style={{ display:'flex', gap:sp.md, flexWrap:'wrap' }}>
                  {presets.map((p, i) => (
                    <span key={i} onClick={() => applyPreset(p)}
                      style={{ background:'var(--bg-table)', border:'1px solid var(--border)', borderRadius:br.md, padding:`${sp.sm}px 10px`, fontSize:fs.sm, cursor:'pointer', color:'var(--accent)' }}>{p.code}</span>
                  ))}
                </div>
              </div>
            )}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:sp.lg }}>
              <div><Field label={t('Name')}><input value={fName} onChange={e => setFName(e.target.value)} required placeholder="e.g. Injection Molding Machine #1" style={{ ...controlStyle, width:'100%' }} /></Field></div>
              <div><Field label={t('Code')}><input value={fCode} onChange={e => setFCode(e.target.value)} placeholder="e.g. WC-INJ01" style={{ ...controlStyle, width:'100%' }} /></Field></div>
              <div><Field label={t('Department')}><select value={fDept} onChange={e => setFDept(e.target.value)} style={{ ...controlStyle, width:'100%' }}>{departments.map(d => <option key={d} value={d}>{d}</option>)}</select></Field></div>
              <div><Field label={t('Location')}><input value={fLoc} onChange={e => setFLoc(e.target.value)} placeholder="e.g. Floor A" style={{ ...controlStyle, width:'100%' }} /></Field></div>
              <div><Field label={t('Capacity')}><input type="number" value={fCap} onChange={e => setFCap(Number(e.target.value))} min={0} style={{ ...controlStyle, width:'100%' }} /></Field></div>
              <div><Field label={t('Capacity Unit')}><select value={fCapU} onChange={e => setFCapU(e.target.value)} style={{ ...controlStyle, width:'100%' }}>{capacityUnits.map(u => <option key={u} value={u}>{u}</option>)}</select></Field></div>
            </div>
            <div><Field label={t('Description')}><textarea value={fDesc} onChange={e => setFDesc(e.target.value)} rows={2} style={{ ...controlStyle, width:'100%', resize:'vertical' }} /></Field></div>
            <label style={{ display:'flex', alignItems:'center', gap:sp.md, fontSize:fs.sm, color:'var(--text-secondary)' }}>
              <input type="checkbox" checked={fActive} onChange={e => setFActive(e.target.checked)} /> {t('Active')}
            </label>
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
