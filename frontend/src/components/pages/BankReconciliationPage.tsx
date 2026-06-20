'use client';
import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, Trash2, Upload, ArrowLeft, CheckCircle } from 'lucide-react';
import { Badge, Button, Field, Panel, PanelHeader, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';
import type { BankStatement, BankReconciliationResponse, ReconciliationSummary } from '@/lib/domain';
import { 
  listBankStatementsInBackend, 
  importBankStatementInBackend, 
  deleteBankStatementInBackend, 
  reconcileStatementInBackend, 
  manualMatchInBackend, 
  getReconciliationSummaryInBackend 
} from '@/lib/api';

const cg = (v: number) => formatCurrency(v);

function StatementsTab({ lang, tx, onSelect }: { lang: string; tx: (v: string) => string; onSelect: (s: BankStatement) => void }) {
  const [statements, setStatements] = useState<BankStatement[]>([]);
  const [summary, setSummary] = useState<ReconciliationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [fBank, setFBank] = useState('');
  const [fPeriod, setFPeriod] = useState('');
  const [fOpen, setFOpen] = useState('');
  const [fClose, setFClose] = useState('');
  const [fEntries, setFEntries] = useState('');
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setError('');
    try {
      const [r1, r2] = await Promise.all([listBankStatementsInBackend(), getReconciliationSummaryInBackend()]);
      setStatements(r1.statements); 
      setSummary(r2);
    } catch (e: unknown) { 
      setError(e instanceof Error ? e.message : String(e)); 
    } finally { 
      setLoading(false); 
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetch();
  }, [fetch]);

  const handleImport = async () => {
    if (!fBank.trim() || !fPeriod.trim()) return;
    setSaving(true);
    try {
      let entries = [];
      try { 
        entries = JSON.parse(fEntries || '[]'); 
      } catch { 
        entries = []; 
      }
      await importBankStatementInBackend({
        bankAccountId: fBank.toLowerCase().replace(/\s+/g, '-'),
        bankAccountName: fBank.trim(),
        statementPeriod: fPeriod.trim(),
        openingBalance: parseFloat(fOpen) || 0,
        closingBalance: parseFloat(fClose) || 0,
        entries,
      });
      setShowImport(false); 
      setFBank(''); 
      setFPeriod(''); 
      setFOpen(''); 
      setFClose(''); 
      setFEntries('');
      await fetch();
    } catch (e: unknown) { 
      setError(e instanceof Error ? e.message : String(e)); 
    } finally { 
      setSaving(false); 
    }
  };

  const handleDelete = async (id: string) => {
    try { 
      await deleteBankStatementInBackend(id); 
      await fetch(); 
    } catch (e: unknown) { 
      setError(e instanceof Error ? e.message : String(e)); 
    }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'rgba(239,68,68,0.1)',color:'var(--danger)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><AlertCircle size={15}/>{error}</div>}

      {summary && (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
          <StatTile label={tx('Total Statements')} value={String(summary.totalStatements)} tone="neutral"/>
          <StatTile label={tx('Reconciled')} value={String(summary.reconciled)} tone="success"/>
          <StatTile label={tx('Partial')} value={String(summary.partiallyReconciled)} tone="warning"/>
          <StatTile label={tx('Pending')} value={String(summary.pending)} tone={summary.pending?'danger':'success'}/>
        </div>
      )}

      <div style={{display:'flex',justifyContent:'center'}}>
        <Button onClick={()=>setShowImport(!showImport)}><Upload size={15}/>{tx('Import Bank Statement')}</Button>
      </div>

      {showImport && (
        <Panel style={{padding:16}}>
          <h3 style={{color:'var(--text-primary)',fontSize:14,fontWeight:700,marginBottom:12}}>{tx('Import Statement')}</h3>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
            <Field label={tx('Bank Name')}><input value={fBank} onChange={e=>setFBank(e.target.value)} placeholder={tx('Everest Bank')} style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Period')}><input value={fPeriod} onChange={e=>setFPeriod(e.target.value)} placeholder={tx('Jan 2025')} style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Opening Balance')}><input type="number" value={fOpen} onChange={e=>setFOpen(e.target.value)} placeholder="0" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label={tx('Closing Balance')}><input type="number" value={fClose} onChange={e=>setFClose(e.target.value)} placeholder="0" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
          </div>
          <div style={{marginTop:12}}>
            <Field label={tx('Entries (JSON)')}>
              <textarea value={fEntries} onChange={e=>setFEntries(e.target.value)} placeholder='[{"date":"2025-01-10", "description":"Interest Paid", "amount":500, "type":"credit", "reference":"REF102"}]' style={{width:'100%',minHeight:60,background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:12,outline:'none',fontFamily:'monospace'}}/>
            </Field>
          </div>
          <div style={{display:'flex',gap:8,marginTop:14}}>
            <Button onClick={handleImport} disabled={!fBank.trim()||!fPeriod.trim()||saving}>{saving?tx('Importing...'):tx('Import Statement')}</Button>
            <Button variant="ghost" onClick={()=>setShowImport(false)}>{tx('Cancel')}</Button>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader title={tx('Bank Statements')} subtitle={`${statements.length} imported`}/>
        {loading ? <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:40,gap:8}}><Loader2 size={18} className="animate-spin" style={{color:'var(--text-muted)'}}/><span style={{color:'var(--text-muted)',fontSize:13}}>{tx('Loading...')}</span></div>
        : statements.length===0 ? <div style={{padding:24,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('No statements imported yet.')}</div>
        : <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
            <thead><tr style={{borderBottom:'1px solid var(--border)'}}>
              <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Account')}</th>
              <th style={{padding:'10px 12px',textAlign:'left',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Period')}</th>
              <th style={{padding:'10px 12px',textAlign:'right',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Opening')}</th>
              <th style={{padding:'10px 12px',textAlign:'right',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Closing')}</th>
              <th style={{padding:'10px 12px',textAlign:'center',color:'var(--text-muted)',fontSize:11,fontWeight:650,textTransform:'uppercase'}}>{tx('Status')}</th>
              <th style={{width:50}}></th>
            </tr></thead>
            <tbody>{statements.map((s,i) => (
              <tr key={s.statementId||i} style={{borderBottom:'1px solid var(--border-subtle)',cursor:'pointer'}} onClick={()=>onSelect(s)}>
                <td style={{padding:'8px 12px',color:'var(--text-primary)',fontWeight:600}}>{s.bankAccountName}</td>
                <td style={{padding:'8px 12px',color:'var(--text-secondary)'}}>{s.statementPeriod}</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(s.openingBalance)}</td>
                <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(s.closingBalance)}</td>
                <td style={{padding:'8px 12px',textAlign:'center'}}>
                  <Badge tone={s.status==='Reconciled'?'success':s.status==='Partially Reconciled'?'warning':'neutral'}>{tx(s.status)}</Badge>
                </td>
                <td style={{padding:'8px 12px',textAlign:'center'}}>
                  <button onClick={(e)=>{e.stopPropagation(); handleDelete(s.statementId);}} style={{background:'transparent',border:'none',color:'var(--danger)',cursor:'pointer',padding:4}}><Trash2 size={14}/></button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>}
      </Panel>
    </div>
  );
}

function ReconciliationDetail({ statement, tx, lang, onBack }: { statement: BankStatement; tx: (v: string) => string; lang: string; onBack: () => void }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<BankReconciliationResponse | null>(null);
  const [error, setError] = useState('');
  const [selectedBankIdx, setSelectedBankIdx] = useState<number | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    setError('');
    try {
      const res = await reconcileStatementInBackend(statement.statementId);
      setData(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
  }, [statement.statementId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetchDetail();
  }, [fetchDetail]);

  const handleManualMatch = async () => {
    if (selectedBankIdx === null || !selectedBookId) return;
    try {
      await manualMatchInBackend(statement.statementId, selectedBankIdx, selectedBookId);
      setSelectedBankIdx(null);
      setSelectedBookId(null);
      await fetchDetail();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <Button variant="ghost" onClick={onBack} style={{padding:4}}><ArrowLeft size={16}/></Button>
        <h2 style={{color:'var(--text-primary)',fontSize:18,fontWeight:800,margin:0}}>{statement.bankAccountName} ({statement.statementPeriod})</h2>
      </div>

      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'rgba(239,68,68,0.1)',color:'var(--danger)',fontSize:13}}>{error}</div>}

      {loading ? <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:60,gap:8}}><Loader2 size={18} className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
            <StatTile label={tx('Book Balance')} value={cg(data.bookBalance)} tone="accent"/>
            <StatTile label={tx('Statement Balance')} value={cg(data.statementBalance)} tone="warning"/>
            <StatTile label={tx('Difference')} value={cg(data.difference)} tone={data.difference===0?'success':'danger'}/>
            <StatTile label={tx('Matched')} value={`${data.matchedCount} entries`} tone="success"/>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,alignItems:'stretch'}}>
            <Panel style={{display:'flex',flexDirection:'column',minHeight:320}}>
              <PanelHeader title={tx('Unmatched Bank Entries')} subtitle={`${data.unmatchedBankEntries.length} entries`}/>
              <div style={{flex:1,overflowY:'auto',padding:12}}>
                {data.unmatchedBankEntries.length === 0 ? <p style={{color:'var(--text-muted)',fontSize:12,textAlign:'center',padding:20}}>{tx('No unmatched bank entries')}</p>
                : data.unmatchedBankEntries.map((e: any, i: number) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                  const isSelected = selectedBankIdx === i;
                  return (
                    <div key={i} onClick={()=>setSelectedBankIdx(isSelected ? null : i)}
                      style={{padding:8,borderRadius:8,background:isSelected?'var(--accent-glow)':'transparent',border:isSelected?'1px solid var(--accent)':'1px solid transparent',cursor:'pointer',marginBottom:6,transition:'all 0.15s ease'}}
                    >
                      <div style={{display:'flex',justifyContent:'space-between',fontWeight:600,fontSize:13,color:'var(--text-primary)'}}>
                        <span>{e.description}</span>
                        <span style={{color:e.type==='credit'?'var(--success)':'var(--danger)'}}>{e.type==='credit'?'+':'-'}{cg(e.amount)}</span>
                      </div>
                      <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'var(--text-muted)',marginTop:4}}>
                        <span>{e.date}</span>
                        <span>Ref: {e.reference}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel style={{display:'flex',flexDirection:'column',minHeight:320}}>
              <PanelHeader title={tx('Unmatched Book Entries')} subtitle={`${data.unmatchedBookEntries.length} entries`}/>
              <div style={{flex:1,overflowY:'auto',padding:12}}>
                {data.unmatchedBookEntries.length === 0 ? <p style={{color:'var(--text-muted)',fontSize:12,textAlign:'center',padding:20}}>{tx('No unmatched journal entries')}</p>
                 : data.unmatchedBookEntries.map((e: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                  const isSelected = selectedBookId === e.journalId;
                  return (
                    <div key={e.journalId} onClick={()=>setSelectedBookId(isSelected ? null : e.journalId)}
                      style={{padding:8,borderRadius:8,background:isSelected?'var(--accent-glow)':'transparent',border:isSelected?'1px solid var(--accent)':'1px solid transparent',cursor:'pointer',marginBottom:6,transition:'all 0.15s ease'}}
                    >
                      <div style={{display:'flex',justifyContent:'space-between',fontWeight:600,fontSize:13,color:'var(--text-primary)'}}>
                        <span>{e.memo || tx('Journal Entry')}</span>
                        <span>{cg(e.totalDebit || e.totalCredit)}</span>
                      </div>
                      <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'var(--text-muted)',marginTop:4}}>
                        <span>{e.date}</span>
                        <span>ID: {e.journalId}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>

          {selectedBankIdx !== null && selectedBookId && (
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:8}}>
              <Button onClick={handleManualMatch}><CheckCircle size={15}/>{tx('Match Selected Entries')}</Button>
            </div>
          )}

          <Panel>
            <PanelHeader title={tx('Matched Entries')} subtitle={`${data.matched.length} reconciled`}/>
            {data.matched.length === 0 ? <div style={{padding:20,textAlign:'center',color:'var(--text-muted)',fontSize:12}}>{tx('No reconciled entries yet.')}</div>
            : <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
                  <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Bank Detail')}</th>
                  <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Book Detail')}</th>
                  <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Amount')}</th>
                </tr></thead>
                 <tbody>{data.matched.map((m: any, idx: number) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                  <tr key={idx} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                    <td style={{padding:'8px 12px'}}>
                      <div style={{fontWeight:600,color:'var(--text-primary)'}}>{m.statementEntry?.description}</div>
                      <div style={{color:'var(--text-muted)',fontSize:11}}>{m.statementEntry?.date} | Ref: {m.statementEntry?.reference}</div>
                    </td>
                    <td style={{padding:'8px 12px'}}>
                      <div style={{fontWeight:600,color:'var(--text-primary)'}}>{m.journalEntry?.memo || tx('Journal')}</div>
                      <div style={{color:'var(--text-muted)',fontSize:11}}>{m.journalEntry?.date} | ID: {m.journalId}</div>
                    </td>
                    <td style={{padding:'8px 12px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{cg(m.statementEntry?.amount)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>}
          </Panel>
        </>
      )}
    </div>
  );
}

export function BankReconciliationPage() {
  const [selectedStatement, setSelectedStatement] = useState<BankStatement | null>(null);
  const { settings } = useAppStore();
  const lang = settings.language;
  const tx = useCallback((v: string) => uiText(lang, v), [lang]);

  return (
    <div style={{padding:4}}>
      {selectedStatement ? (
        <ReconciliationDetail statement={selectedStatement} tx={tx} lang={lang} onBack={()=>setSelectedStatement(null)} />
      ) : (
        <StatementsTab lang={lang} tx={tx} onSelect={setSelectedStatement} />
      )}
    </div>
  );
}
