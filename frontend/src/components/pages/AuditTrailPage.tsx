
'use client';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge, Panel, PanelHeader } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';

export function AuditTrailPage() {
  const { auditLogs, settings } = useAppStore();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const modules = useMemo(() => [...new Set(auditLogs.map(l => l.module))].sort(), [auditLogs]);
  const filtered = useMemo(() => auditLogs.filter(l => {
    if (search && !l.action.toLowerCase().includes(search.toLowerCase())) return false;
    if (moduleFilter && l.module !== moduleFilter) return false;
    return true;
  }), [auditLogs, search, moduleFilter]);
  return <div style={{display:'flex',flexDirection:'column',gap:14}}>
    <h2 style={{color:'var(--text-primary)',fontSize:18,fontWeight:800,margin:0}}>Audit Trail</h2>
    <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
      <label style={{flex:'1 1 260px',display:'flex',alignItems:'center',gap:8,background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'9px 12px'}}>
        <Search size={14} color="var(--text-muted)" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search audit log..." style={{background:'transparent',border:'none',outline:'none',color:'var(--text-primary)',fontSize:13,width:'100%'}} />
      </label>
      <select value={moduleFilter} onChange={e => setModuleFilter(e.target.value)} style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'9px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}>
        <option value="">All Modules</option>
        {modules.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <span style={{color:'var(--text-muted)',fontSize:12}}>{filtered.length} of {auditLogs.length} entries</span>
    </div>
    <Panel><PanelHeader title="Audit Trail" subtitle="Complete activity history" />
      {filtered.length === 0 ? <div style={{padding:40,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>No audit records found.</div> :
      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
            <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>Date</th>
            <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>User</th>
            <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>Action</th>
            <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>Module</th>
            <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>Detail</th>
          </tr></thead>
          <tbody>{filtered.map(log => <tr key={log.id} style={{borderBottom:'1px solid var(--border-subtle)'}}>
            <td style={{padding:'10px 12px',color:'var(--text-muted)',fontSize:12}}>{log.createdAt?.slice(0,16)}</td>
            <td style={{padding:'10px 12px',color:'var(--text-primary)',fontWeight:600}}>{log.user}</td>
            <td style={{padding:'10px 12px',color:'var(--text-primary)'}}>{log.action}</td>
            <td style={{padding:'10px 12px'}}><Badge tone="info">{log.module}</Badge></td>
            <td style={{padding:'10px 12px',color:'var(--text-secondary)',fontSize:12}}>{log.detail}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </Panel>
  </div>;
}
