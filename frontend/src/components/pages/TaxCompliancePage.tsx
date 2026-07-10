'use client';
import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FileText, Loader2, PlusCircle, RefreshCw, Trash2, FileSpreadsheet, Building2, BookOpen } from 'lucide-react';
import { Badge, Button, Field, Panel, PanelHeader, StatTile } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCompactCurrency, formatCurrency } from '@/lib/utils';
import type { VATSummary, VATFilingReport, TDSRecord, TDSSummary, TaxLiabilityResponse, TDSStatus, Annex5Response, Annex6Response } from '@/lib/domain';
import { 
  getVATSummaryInBackend, 
  getVATFilingReportInBackend, 
  listTDSEntriesInBackend, 
  createTDSEntryInBackend, 
  updateTDSEntryInBackend, 
  deleteTDSEntryInBackend, 
  getTDSSummaryInBackend, 
  getTaxLiabilityInBackend,
  getAnnex5InBackend,
  getAnnex6InBackend,
} from '@/lib/api';

const NEPALI_MONTHS = [
  { value: 1, label: 'Baisakh' }, { value: 2, label: 'Jestha' }, { value: 3, label: 'Ashad' },
  { value: 4, label: 'Shrawan' }, { value: 5, label: 'Bhadra' }, { value: 6, label: 'Ashwin' },
  { value: 7, label: 'Kartik' }, { value: 8, label: 'Mangsir' }, { value: 9, label: 'Poush' },
  { value: 10, label: 'Magh' }, { value: 11, label: 'Falgun' }, { value: 12, label: 'Chaitra' },
];

const cg = (v: number) => formatCurrency(v);
const todayStr = () => new Date().toISOString().slice(0, 10);

function VATTab({ tx }: { tx: (v: string) => string }) {
  const [summary, setSummary] = useState<VATSummary | null>(null);
  const [filing, setFiling] = useState<VATFilingReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(todayStr());
  const [period, setPeriod] = useState('');
  const [showFiling, setShowFiling] = useState(false);

  const refresh = useCallback(() => {
    setLoading(true);
    setError('');
    return getVATSummaryInBackend(fromDate || undefined, toDate)
      .then(r => setSummary(r))
      .catch(e => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [fromDate, toDate]);

  useEffect(() => {
    let cancelled = false;
    getVATSummaryInBackend(fromDate || undefined, toDate)
      .then(r => { if (!cancelled) setSummary(r); })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [fromDate, toDate]);

  const handleFiling = async () => {
    if (!period.trim()) return;
    setLoading(true);
    try {
      const r = await getVATFilingReportInBackend(period.trim(), fromDate || todayStr(), toDate);
      setFiling(r);
      setShowFiling(true);
    } catch (e: unknown) { 
      setError(e instanceof Error ? e.message : String(e)); 
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><AlertCircle size={15}/>{error}</div>}

      <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'flex-end',justifyContent:'center'}}>
        <Field label={tx('From')}><input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
        <Field label={tx('To')}><input type="date" value={toDate} onChange={e=>setToDate(e.target.value)} style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
        <Button variant="ghost" onClick={refresh}><RefreshCw size={15}/>{tx('Refresh')}</Button>
      </div>

      {loading ? <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:60,gap:10}}><Loader2 size={20} className="animate-spin" style={{color:'var(--text-muted)'}}/><span style={{color:'var(--text-muted)',fontSize:14}}>{tx('Loading VAT data...')}</span></div>
      : summary && (
        <>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12}}>
            <StatTile label={tx('Output VAT')} value={cg(summary.outputVAT)} detail={tx('On sales')} tone="warning"/>
            <StatTile label={tx('Input VAT')} value={cg(summary.inputVAT)} detail={tx('On purchases')} tone="accent"/>
            <StatTile label={tx('Net VAT Payable')} value={cg(summary.netVATPayable)} detail={tx('Output - Input')} tone={summary.netVATPayable>0?'danger':'success'}/>
            <StatTile label={tx('Taxable Sales')} value={cg(summary.taxableSales)} tone="accent"/>
            <StatTile label={tx('Taxable Purchases')} value={cg(summary.taxablePurchases)} tone="accent"/>
            <StatTile label={tx('VAT Rate')} value={summary.vatRate+'%'} tone="neutral"/>
          </div>

          <Panel style={{padding:'20px 24px'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
              <div>
                <p style={{color:'var(--text-primary)',fontWeight:650,fontSize:14}}>{tx('VAT Breakdown')}</p>
                <p style={{color:'var(--text-muted)',fontSize:12}}>{tx('Output, Input & Net VAT')}</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={[
                { name: tx('Output VAT'), value: summary.outputVAT, fill: '#f59e0b' },
                { name: tx('Input VAT'), value: summary.inputVAT, fill: '#0B7C66' },
                { name: tx('Net VAT'), value: Math.abs(summary.netVATPayable), fill: summary.netVATPayable > 0 ? '#ef4444' : '#10b981' },
              ]} margin={{top:8,right:8,left:-10,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232333" vertical={false}/>
                <XAxis dataKey="name" tick={{fill:'#777794',fontSize:11}} tickLine={false} axisLine={false}/>
                <YAxis tick={{fill:'#777794',fontSize:10}} tickLine={false} axisLine={false} tickFormatter={v=>formatCompactCurrency(v).replace('NPR ','')}/>
                <Tooltip contentStyle={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,fontSize:12}} formatter={v=>[formatCurrency(Number(v??0)),'']} labelStyle={{color:'var(--text-muted)'}}/>
                <Bar dataKey="value" radius={[6,6,0,0]} maxBarSize={120}>
                  {[
                    { name: tx('Output VAT'), value: summary.outputVAT, fill: '#f59e0b' },
                    { name: tx('Input VAT'), value: summary.inputVAT, fill: '#0B7C66' },
                    { name: tx('Net VAT'), value: Math.abs(summary.netVATPayable), fill: summary.netVATPayable > 0 ? '#ef4444' : '#10b981' },
                  ].map((entry,idx)=><Cell key={idx} fill={entry.fill}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Panel>

          <Panel style={{padding:'20px 24px'}}>
            <div style={{marginBottom:16}}>
              <p style={{color:'var(--text-primary)',fontWeight:650,fontSize:14}}>{tx('Sales vs Purchases')}</p>
              <p style={{color:'var(--text-muted)',fontSize:12}}>{tx('Taxable comparison')}</p>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={[
                { name: tx('Taxable Sales'), value: summary.taxableSales, fill: '#0B7C66' },
                { name: tx('Taxable Purchases'), value: summary.taxablePurchases, fill: '#22d3ee' },
              ]} margin={{top:8,right:8,left:-10,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232333" vertical={false}/>
                <XAxis dataKey="name" tick={{fill:'#777794',fontSize:11}} tickLine={false} axisLine={false}/>
                <YAxis tick={{fill:'#777794',fontSize:10}} tickLine={false} axisLine={false} tickFormatter={v=>formatCompactCurrency(v).replace('NPR ','')}/>
                <Tooltip contentStyle={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,fontSize:12}} formatter={v=>[formatCurrency(Number(v??0)),'']} labelStyle={{color:'var(--text-muted)'}}/>
                <Bar dataKey="value" radius={[6,6,0,0]} maxBarSize={160}>
                  <Cell fill="#0B7C66"/>
                  <Cell fill="#22d3ee"/>
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Panel>

          <Panel><PanelHeader title={tx('VAT Summary')} subtitle={tx('Period summary')}/>
            <div style={{padding:16,display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
              <div>
                <p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:4}}>{tx('Sales Count')}</p>
                <p style={{color:'var(--text-primary)',fontSize:20,fontWeight:800}}>{summary.salesCount}</p>
              </div>
              <div>
                <p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:4}}>{tx('Purchase Count')}</p>
                <p style={{color:'var(--text-primary)',fontSize:20,fontWeight:800}}>{summary.purchaseCount}</p>
              </div>
            </div>
            <div style={{padding:'0 16px 16px',display:'flex',alignItems:'center',gap:8}}>
              <Badge tone={summary.complianceStatus==='Compliant'?'success':'warning'}>{summary.complianceStatus}</Badge>
            </div>
          </Panel>

          <div style={{display:'flex',gap:8,flexWrap:'wrap',justifyContent:'center',alignItems:'flex-end'}}>
            <Field label={tx('Period Name')}><input value={period} onChange={e=>setPeriod(e.target.value)} placeholder={tx('e.g. Poush 2081')} style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Button onClick={handleFiling} disabled={!period.trim()}><FileText size={15}/>{tx('Generate Filing Report')}</Button>
          </div>

          {filing && showFiling && (
            <Panel><PanelHeader title={tx('VAT Filing Report')} subtitle={`${filing.period}: ${filing.fromDate} to ${filing.toDate}`}/>
              <div style={{padding:16}}><Badge tone={filing.filingReady?'success':'warning'}>{filing.filingReady?tx('Filing Ready'):tx('Needs Review')}</Badge></div>
              <div style={{overflowX:'auto',marginTop:12}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
                  <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Date')}</th>
                  <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Memo')}</th>
                  <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Amount')}</th>
                  <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('VAT')}</th>
                </tr></thead>
                <tbody>
                  {filing.sales?.map((s,i) => (
                    <tr key={i} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                      <td style={{padding:'6px 10px',color:'var(--text-muted)',fontSize:12}}>{String(s.date).slice(0,10)}</td>
                      <td style={{padding:'6px 10px',color:'var(--text-primary)'}}>{s.memo}</td>
                      <td style={{padding:'6px 10px',textAlign:'right',color:'var(--text-primary)'}}>{cg(s.amount)}</td>
                      <td style={{padding:'6px 10px',textAlign:'right',color:'var(--warning)',fontWeight:650}}>{cg(s.vat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

function TDSTab({ tx }: { tx: (v: string) => string }) {
  const [entries, setEntries] = useState<TDSRecord[]>([]);
  const [summary, setSummary] = useState<TDSSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states
  const [fName, setFName] = useState('');
  const [fPan, setFPan] = useState('');
  const [fSection, setFSection] = useState('194A');
  const [fNature, setFNature] = useState('Interest');
  const [fAmt, setFAmt] = useState('');
  const [fRate, setFRate] = useState('10');
  const [fDueDate, setFDueDate] = useState('');
  const [fStatus, setFStatus] = useState<TDSStatus>('Pending');

  const refresh = useCallback(() => {
    setLoading(true);
    setError('');
    return Promise.all([listTDSEntriesInBackend(), getTDSSummaryInBackend()])
      .then(([r1, r2]) => { setEntries(r1.tdsEntries); setSummary(r2); })
      .catch(e => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listTDSEntriesInBackend(), getTDSSummaryInBackend()])
      .then(([r1, r2]) => { if (!cancelled) { setEntries(r1.tdsEntries); setSummary(r2); } })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleAdd = async () => {
    if (!fName.trim() || !fPan.trim() || !fAmt) return;
    setSaving(true);
    try {
      await createTDSEntryInBackend({
        partyName: fName.trim(),
        partyPan: fPan.trim(),
        section: fSection,
        nature: fNature,
        invoiceAmount: parseFloat(fAmt) || 0,
        tdsRate: parseFloat(fRate) || 0,
        dueDate: fDueDate || undefined,
        status: fStatus,
      });
      setShowAdd(false);
      setFName(''); setFPan(''); setFAmt(''); setFDueDate('');
      await refresh();
    } catch (e: unknown) { 
      setError(e instanceof Error ? e.message : String(e)); 
    } finally { 
      setSaving(false); 
    }
  };

  const handleStatusChange = async (id: string, newStatus: TDSStatus) => {
    try {
      await updateTDSEntryInBackend(id, { status: newStatus });
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTDSEntryInBackend(id);
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><AlertCircle size={15}/>{error}</div>}

      {summary && (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
          <StatTile label={tx('Total Entries')} value={String(summary.totalEntries)} tone="neutral"/>
          <StatTile label={tx('Total Deducted')} value={cg(summary.totalTDSDeducted)} tone="warning"/>
          <StatTile label={tx('Filed TDS')} value={cg(summary.totalTDSFiled)} tone="success"/>
          <StatTile label={tx('Pending TDS')} value={cg(summary.pendingTDS)} tone="danger"/>
        </div>
      )}

      <div style={{display:'flex',justifyContent:'center'}}>
        <Button onClick={()=>setShowAdd(!showAdd)}><PlusCircle size={15}/>{tx('Record TDS Entry')}</Button>
      </div>

      {showAdd && (
        <Panel style={{padding:16}}>
          <h3 style={{color:'var(--text-primary)',fontSize:14,fontWeight:700,marginBottom:12}}>{tx('New TDS Entry')}</h3>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
            <Field label={tx('Party Name')}><input value={fName} onChange={e=>setFName(e.target.value)} placeholder="ABC Traders" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Party PAN')}><input value={fPan} onChange={e=>setFPan(e.target.value)} placeholder="PAN Number" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Section')}><input value={fSection} onChange={e=>setFSection(e.target.value)} placeholder="194A" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Nature')}><input value={fNature} onChange={e=>setFNature(e.target.value)} placeholder="Interest" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Invoice Amount')}><input type="number" value={fAmt} onChange={e=>setFAmt(e.target.value)} placeholder="0" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('TDS Rate (%)')}><input type="number" value={fRate} onChange={e=>setFRate(e.target.value)} placeholder="10" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Due Date')}><input type="date" value={fDueDate} onChange={e=>setFDueDate(e.target.value)} style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Status')}><select value={fStatus} onChange={e=>setFStatus(e.target.value as TDSStatus)} style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}>
              <option value="Pending">Pending</option>
              <option value="Filed">Filed</option>
              <option value="Paid">Paid</option>
            </select></Field>
          </div>
          <div style={{display:'flex',gap:8,marginTop:14}}>
            <Button onClick={handleAdd} disabled={!fName.trim()||saving}>{saving?tx('Saving...'):tx('Record Entry')}</Button>
            <Button variant="ghost" onClick={()=>setShowAdd(false)}>{tx('Cancel')}</Button>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader title={tx('TDS Entries')} subtitle={`${entries.length} recorded`}/>
        {loading ? <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:40,gap:8}}><Loader2 size={18} className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
        : entries.length===0 ? <div style={{padding:24,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No TDS entries recorded yet.')}</div>
        : <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
            <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
              <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Party')}</th>
              <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Section')}</th>
              <th style={{padding:'10px 12px',textAlign:'right',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Invoice Amt')}</th>
              <th style={{padding:'10px 12px',textAlign:'right',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('TDS Rate')}</th>
              <th style={{padding:'10px 12px',textAlign:'right',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('TDS Amt')}</th>
              <th style={{padding:'10px 12px',textAlign:'center',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Status')}</th>
              <th style={{width:50}}></th>
            </tr></thead>
            <tbody>{entries.map((e) => (
              <tr key={e.tdsId} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                <td style={{padding:'8px 12px'}}>
                  <div style={{color:'var(--text-primary)',fontWeight:600}}>{e.partyName}</div>
                  <div style={{color:'var(--text-muted)',fontSize:11}}>PAN: {e.partyPan} | {e.date}</div>
                </td>
                <td style={{padding:'8px 12px',color:'var(--text-secondary)'}}>{e.section} ({e.nature})</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(e.invoiceAmount)}</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-secondary)'}}>{e.tdsRate}%</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--danger)',fontWeight:650}}>{cg(e.tdsAmount)}</td>
                <td style={{padding:'8px 12px',textAlign:'center'}}>
                  <select value={e.status} onChange={el=>handleStatusChange(e.tdsId, el.target.value as TDSStatus)} 
                    style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:6,padding:'4px 8px',fontSize:12,color:'var(--text-primary)',outline:'none'}}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Filed">Filed</option>
                    <option value="Paid">Paid</option>
                  </select>
                </td>
                <td style={{padding:'8px 12px',textAlign:'center'}}>
                  <Button variant="ghost" onClick={()=>handleDelete(e.tdsId)} style={{color:'var(--danger)',padding:4}}><Trash2 size={14}/></Button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>}
      </Panel>
    </div>
  );
}

function Annex5Tab({ tx }: { tx: (v: string) => string }) {
  const [fiscalYear, setFiscalYear] = useState('');
  const [month, setMonth] = useState(1);
  const [data, setData] = useState<Annex5Response | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!fiscalYear.trim()) return;
    setLoading(true); setError('');
    try {
      const r = await getAnnex5InBackend(fiscalYear.trim(), month);
      setData(r);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><AlertCircle size={15}/>{error}</div>}

      <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'flex-end',justifyContent:'center'}}>
        <Field label={tx('Fiscal Year')}>
          <input value={fiscalYear} onChange={e=>setFiscalYear(e.target.value)} placeholder="2081/82"
            style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none',width:120}}/>
        </Field>
        <Field label={tx('Month')}>
          <select value={month} onChange={e=>setMonth(Number(e.target.value))}
            style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}>
            {NEPALI_MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </Field>
        <Button onClick={handleGenerate} disabled={!fiscalYear.trim()||loading}>
          {loading ? <Loader2 size={15} className="animate-spin"/> : <FileSpreadsheet size={15}/>}
          {loading ? tx('Generating...') : tx('Generate Annex 5')}
        </Button>
      </div>

      {data && (
        <>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
            <div>
              <span style={{color:'var(--text-muted)',fontSize:12}}>{tx('PAN')}: </span>
              <span style={{color:'var(--text-primary)',fontWeight:600,fontSize:13}}>{data.pan}</span>
            </div>
            <div>
              <span style={{color:'var(--text-muted)',fontSize:12}}>{tx('Generated')}: </span>
              <span style={{color:'var(--text-primary)',fontSize:12}}>{data.generatedAt.slice(0,10)}</span>
            </div>
            <Badge tone={data.isBalanced ? 'success' : 'danger'}>{data.isBalanced ? tx('Balanced') : tx('Imbalanced')}</Badge>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}>
            <StatTile label={tx('Output VAT')} value={formatCurrency(data.summary.outputVAT)} tone="warning"/>
            <StatTile label={tx('Input VAT')} value={formatCurrency(data.summary.inputVAT)} tone="accent"/>
            <StatTile label={tx('Net VAT Payable')} value={formatCurrency(data.summary.netVATPayable)} tone={data.summary.netVATPayable>0?'danger':'success'}/>
            <StatTile label={tx('Total Sales')} value={formatCurrency(data.summary.totalSales)} tone="accent"/>
            <StatTile label={tx('Total Purchases')} value={formatCurrency(data.summary.totalPurchases)} tone="accent"/>
            <StatTile label={tx('VAT Ratio')} value={String(data.summary.vatRatio)} tone="neutral"/>
          </div>

          <Panel>
            <PanelHeader title={tx('Schedule A — Sales Invoice Details')} subtitle={`${data.scheduleA.count} entries | Total: ${formatCurrency(data.scheduleA.totalAmount)}`}/>
            {data.scheduleA.entries.length === 0
              ? <div style={{padding:20,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No sales invoices for this period.')}</div>
              : <div style={{overflowX:'auto'}}>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                    <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Invoice No')}</th>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Description')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Taxable')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('VAT')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Total')}</th>
                    </tr></thead>
                    <tbody>{data.scheduleA.entries.map((e,i) => (
                      <tr key={i} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                        <td style={{padding:'6px 10px',color:'var(--text-primary)',fontWeight:600}}>{e.invoiceNo}</td>
                        <td style={{padding:'6px 10px',color:'var(--text-secondary)'}}>{e.memo}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--text-primary)'}}>{formatCurrency(e.taxableAmount)}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--warning)',fontWeight:600}}>{formatCurrency(e.vatAmount)}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--text-primary)',fontWeight:600}}>{formatCurrency(e.totalAmount)}</td>
                      </tr>
                    ))}</tbody>
                    <tfoot><tr style={{borderTop:'2px solid var(--border)'}}>
                      <td colSpan={2} style={{padding:'8px 10px',fontWeight:700,color:'var(--text-primary)'}}>{tx('Totals')}</td>
                      <td style={{padding:'8px 10px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{formatCurrency(data.scheduleA.totalTaxable)}</td>
                      <td style={{padding:'8px 10px',textAlign:'right',fontWeight:700,color:'var(--warning)'}}>{formatCurrency(data.scheduleA.totalVAT)}</td>
                      <td style={{padding:'8px 10px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{formatCurrency(data.scheduleA.totalAmount)}</td>
                    </tr></tfoot>
                  </table>
                </div>}
          </Panel>

          <Panel>
            <PanelHeader title={tx('Schedule B — Purchase Invoice Details')} subtitle={`${data.scheduleB.count} entries | Total: ${formatCurrency(data.scheduleB.totalAmount)}`}/>
            {data.scheduleB.entries.length === 0
              ? <div style={{padding:20,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No purchase invoices for this period.')}</div>
              : <div style={{overflowX:'auto'}}>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                    <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Invoice No')}</th>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Description')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Taxable')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('VAT')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Total')}</th>
                    </tr></thead>
                    <tbody>{data.scheduleB.entries.map((e,i) => (
                      <tr key={i} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                        <td style={{padding:'6px 10px',color:'var(--text-primary)',fontWeight:600}}>{e.invoiceNo}</td>
                        <td style={{padding:'6px 10px',color:'var(--text-secondary)'}}>{e.memo}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--text-primary)'}}>{formatCurrency(e.taxableAmount)}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--accent)',fontWeight:600}}>{formatCurrency(e.vatAmount)}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--text-primary)',fontWeight:600}}>{formatCurrency(e.totalAmount)}</td>
                      </tr>
                    ))}</tbody>
                    <tfoot><tr style={{borderTop:'2px solid var(--border)'}}>
                      <td colSpan={2} style={{padding:'8px 10px',fontWeight:700,color:'var(--text-primary)'}}>{tx('Totals')}</td>
                      <td style={{padding:'8px 10px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{formatCurrency(data.scheduleB.totalTaxable)}</td>
                      <td style={{padding:'8px 10px',textAlign:'right',fontWeight:700,color:'var(--accent)'}}>{formatCurrency(data.scheduleB.totalVAT)}</td>
                      <td style={{padding:'8px 10px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{formatCurrency(data.scheduleB.totalAmount)}</td>
                    </tr></tfoot>
                  </table>
                </div>}
          </Panel>
        </>
      )}
    </div>
  );
}

function Annex6Tab({ tx }: { tx: (v: string) => string }) {
  const [fiscalYear, setFiscalYear] = useState('');
  const [data, setData] = useState<Annex6Response | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!fiscalYear.trim()) return;
    setLoading(true); setError('');
    try {
      const r = await getAnnex6InBackend(fiscalYear.trim());
      setData(r);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><AlertCircle size={15}/>{error}</div>}

      <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'flex-end',justifyContent:'center'}}>
        <Field label={tx('Fiscal Year')}>
          <input value={fiscalYear} onChange={e=>setFiscalYear(e.target.value)} placeholder="2081/82"
            style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none',width:120}}/>
        </Field>
        <Button onClick={handleGenerate} disabled={!fiscalYear.trim()||loading}>
          {loading ? <Loader2 size={15} className="animate-spin"/> : <BookOpen size={15}/>}
          {loading ? tx('Generating...') : tx('Generate Annex 6')}
        </Button>
      </div>

      {data && (
        <>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
            <div>
              <span style={{color:'var(--text-muted)',fontSize:12}}>{tx('PAN')}: </span>
              <span style={{color:'var(--text-primary)',fontWeight:600,fontSize:13}}>{data.pan}</span>
              <span style={{color:'var(--text-muted)',fontSize:12,marginLeft:16}}>{tx('Fiscal Year')}: </span>
              <span style={{color:'var(--text-primary)',fontWeight:600,fontSize:13}}>{data.nepaliFiscalYear}</span>
            </div>
            <Badge tone="neutral">{data.totalTransactions} {tx('transactions')}</Badge>
          </div>

          <Panel>
            <PanelHeader title={tx('Part 1: Business Details')} icon={<Building2 size={16}/>}/>
            <div style={{padding:16,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
              <div><p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:2}}>{tx('Name')}</p><p style={{color:'var(--text-primary)',fontWeight:600}}>{data.part1.businessName}</p></div>
              <div><p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:2}}>{tx('PAN')}</p><p style={{color:'var(--text-primary)'}}>{data.part1.pan}</p></div>
              <div><p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:2}}>{tx('VAT Reg No')}</p><p style={{color:'var(--text-primary)'}}>{data.part1.vatRegNo}</p></div>
              <div><p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:2}}>{tx('Address')}</p><p style={{color:'var(--text-primary)'}}>{data.part1.address}</p></div>
              <div><p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:2}}>{tx('Business Type')}</p><p style={{color:'var(--text-primary)'}}>{data.part1.businessType}</p></div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={tx('Part 2: Annual Financial Summary')}/>
            <div style={{padding:16,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}>
              <StatTile label={tx('Revenue')} value={formatCurrency(data.part2.totalRevenue)} tone="accent"/>
              <StatTile label={tx('Expenses')} value={formatCurrency(data.part2.totalExpenses)} tone="warning"/>
              <StatTile label={tx('Gross Profit')} value={formatCurrency(data.part2.grossProfit)} tone={data.part2.grossProfit>=0?'success':'danger'}/>
              <StatTile label={tx('Net Profit')} value={formatCurrency(data.part2.netProfit)} tone={data.part2.netProfit>=0?'success':'danger'}/>
              <StatTile label={tx('Total Assets')} value={formatCurrency(data.part2.totalAssets)} tone="accent"/>
              <StatTile label={tx('Total Liabilities')} value={formatCurrency(data.part2.totalLiabilities)} tone="neutral"/>
              <StatTile label={tx('Equity')} value={formatCurrency(data.part2.totalEquity)} tone="accent"/>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={tx('Part 3: Transaction Summary by Category')} subtitle={`${data.part3.length} categories`}/>
            {data.part3.length === 0
              ? <div style={{padding:20,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No transactions for this fiscal year.')}</div>
              : <div style={{overflowX:'auto'}}>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                    <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Category')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Count')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Total Debit')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Total Credit')}</th>
                    </tr></thead>
                    <tbody>{data.part3.map((e,i) => (
                      <tr key={i} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                        <td style={{padding:'6px 10px',color:'var(--text-primary)',fontWeight:600}}>{e.category}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--text-primary)'}}>{e.count}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--danger)'}}>{formatCurrency(e.totalDebit)}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--success)'}}>{formatCurrency(e.totalCredit)}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>}
          </Panel>

          <Panel>
            <PanelHeader title={tx('Part 4: Related Party Transactions')} subtitle={tx('Above threshold')}/>
            {data.part4.length === 0
              ? <div style={{padding:20,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No related party transactions above threshold.')}</div>
              : <div style={{overflowX:'auto'}}>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                    <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Party Name')}</th>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('PAN')}</th>
                      <th style={{padding:'8px 10px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Total Amount')}</th>
                      <th style={{padding:'8px 10px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Relationship')}</th>
                    </tr></thead>
                    <tbody>{data.part4.map((e,i) => (
                      <tr key={i} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                        <td style={{padding:'6px 10px',color:'var(--text-primary)',fontWeight:600}}>{e.partyName}</td>
                        <td style={{padding:'6px 10px',color:'var(--text-secondary)'}}>{e.pan}</td>
                        <td style={{padding:'6px 10px',textAlign:'right',color:'var(--text-primary)',fontWeight:600}}>{formatCurrency(e.totalTransactionAmount)}</td>
                        <td style={{padding:'6px 10px',color:'var(--text-secondary)'}}>{e.relationship}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>}
          </Panel>

          <Panel>
            <PanelHeader title={tx('Part 5: Tax Computation')}/>
            <div style={{padding:16,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
              <StatTile label={tx('Total Revenue')} value={formatCurrency(data.part5.totalRevenue)} tone="accent"/>
              <StatTile label={tx('Taxable Income')} value={formatCurrency(data.part5.taxableIncome)} tone="warning"/>
              <StatTile label={tx('Tax Rate')} value={`${(data.part5.applicableTaxRate * 100)}%`} tone="neutral"/>
              <StatTile label={tx('Estimated Tax Liability')} value={formatCurrency(data.part5.estimatedTaxLiability)} tone="danger"/>
            </div>
            <div style={{padding:'0 16px 16px'}}>
              <p style={{color:'var(--text-muted)',fontSize:11,fontStyle:'italic'}}>{data.part5.notes}</p>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

function TaxLiabilityTab({ tx }: { tx: (v: string) => string }) {
  const [data, setData] = useState<TaxLiabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getTaxLiabilityInBackend()
      .then(r => { if (!cancelled) setData(r); })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13}}><AlertCircle size={15}/>{error}</div>}

      {loading ? <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:60}}><Loader2 size={20} className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
            <StatTile label={tx('VAT Payable')} value={cg(data.vatPayable)} tone="warning"/>
            <StatTile label={tx('TDS Payable')} value={cg(data.tdsPayable)} tone="accent"/>
            <StatTile label={tx('Total Tax Liability')} value={cg(data.totalTaxLiability)} tone="danger"/>
          </div>

          <Panel>
            <PanelHeader title={tx('Compliance Status')} subtitle={`As at ${data.asAt}`}/>
            <div style={{padding:16,display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
              <div>
                <p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:4}}>{tx('VAT Compliance')}</p>
                <Badge tone={data.vatCompliance==='Compliant'?'success':'warning'}>{tx(data.vatCompliance)}</Badge>
              </div>
              <div>
                <p style={{color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase',marginBottom:4}}>{tx('TDS Compliance')}</p>
                <Badge tone={data.tdsCompliance==='Compliant'?'success':'warning'}>{tx(data.tdsCompliance)}</Badge>
              </div>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

export function TaxCompliancePage() {
  const [activeTab, setActiveTab] = useState('vat');
  const { settings } = useAppStore();
  const lang = settings.language;
  const tx = useCallback((v: string) => uiText(lang, v), [lang]);

  const tabs = [
    { key: 'vat', label: 'VAT / GST' },
    { key: 'tds', label: 'TDS' },
    { key: 'liability', label: 'Tax Liability' },
    { key: 'annex5', label: 'Annex 5' },
    { key: 'annex6', label: 'Annex 6' },
  ];

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',gap:4,borderBottom:'1px solid var(--border)',paddingBottom:4,justifyContent:'center',flexWrap:'wrap'}}>
        {tabs.map(t => (
          <UIButton key={t.key} variant="ghost" onClick={()=>setActiveTab(t.key)}
            style={{fontWeight:activeTab===t.key?700:500,color:activeTab===t.key?'var(--accent)':'var(--text-muted)',borderBottom:activeTab===t.key?'2px solid var(--accent)':'none',borderRadius:0,fontSize:12}}>
            {t.label}
          </UIButton>
        ))}
      </div>
      <div>
        {activeTab === 'vat' && <VATTab tx={tx}/>}
        {activeTab === 'tds' && <TDSRecordTab tx={tx}/>}
        {activeTab === 'liability' && <TaxLiabilityTab tx={tx}/>}
        {activeTab === 'annex5' && <Annex5Tab tx={tx}/>}
        {activeTab === 'annex6' && <Annex6Tab tx={tx}/>}
      </div>
    </div>
  );
}

// Map components correctly
const TDSRecordTab = TDSTab;
export default TaxCompliancePage;
