'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Brain, FileSpreadsheet, FileText, Loader2, Trash2, Upload, ArrowLeft, CheckCircle, Sparkles, Plus, X } from 'lucide-react';
import { Badge, Button, Field, Panel, PanelHeader, StatTile } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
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
  autoReconcileWithFuzzyInBackend,
  getReconciliationSummaryInBackend,
  parseBankStatementPDF,
} from '@/lib/api';

const cg = (v: number) => formatCurrency(v);

function parseBankCSV(text: string): { entries: { date: string; description: string; amount: number; type: string; reference: string }[]; openingBalance: number; closingBalance: number } {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return { entries: [], openingBalance: 0, closingBalance: 0 };

  const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
  const dateIdx = headers.findIndex(h => /date|trans[.-]date|value.?date|posting.?date/.test(h));
  const descIdx = headers.findIndex(h => /desc|narr|particular|details|remark|memo|transaction.?detail/.test(h));
  const amountIdx = headers.findIndex(h => /amount|value|sum|debit|credit|dr|cr|transaction.?amount/.test(h));
  const refIdx = headers.findIndex(h => /ref|cheque[.-]?no|chq|check.?no|txn.?id|transaction.?id|voucher.?no/.test(h));
  const typeIdx = headers.findIndex(h => /type|mode|transaction.?type|dr.?cr|debit.?credit/.test(h));
  const debitIdx = headers.findIndex(h => /^debit$|^dr$|withdrawal|withdraw/.test(h));
  const creditIdx = headers.findIndex(h => /^credit$|^cr$|deposit/.test(h));

  const isAmountPositive = (val: string): boolean => {
    const n = parseFloat(val.replace(/[₹$,()]/g, '').trim());
    if (val.includes('(') || val.startsWith('-')) return false;
    return n > 0;
  };

  const parsedOpening = 0;
  const parsedClosing = 0;

  const entries = lines.slice(1).map((line) => {
    const cols = line.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
    const rawDate = dateIdx >= 0 ? cols[dateIdx] || '' : '';
    const rawDesc = descIdx >= 0 ? cols[descIdx] || '' : '';
    const rawAmount = amountIdx >= 0 ? cols[amountIdx] || '0' : '0';
    const rawRef = refIdx >= 0 ? cols[refIdx] || '' : '';
    const rawType = typeIdx >= 0 ? cols[typeIdx] || '' : '';

    let amount = 0;
    let type = 'debit';

    if (debitIdx >= 0 && creditIdx >= 0) {
      const debitVal = parseFloat(cols[debitIdx]?.replace(/[₹$,()]/g, '').trim() || '0');
      const creditVal = parseFloat(cols[creditIdx]?.replace(/[₹$,()]/g, '').trim() || '0');
      if (creditVal > 0) { amount = creditVal; type = 'credit'; }
      else if (debitVal > 0) { amount = debitVal; type = 'debit'; }
    } else if (rawType) {
      const t = rawType.toLowerCase();
      if (/credit|cr|deposit|inward/.test(t)) { type = 'credit'; }
      else { type = 'debit'; }
      amount = parseFloat(rawAmount.replace(/[₹$,()]/g, '').trim()) || 0;
    } else {
      const parsed = parseFloat(rawAmount.replace(/[₹$,()]/g, '').trim());
      amount = Math.abs(parsed);
      type = isAmountPositive(rawAmount) ? 'credit' : 'debit';
    }

    return {
      date: rawDate,
      description: rawDesc,
      amount,
      type,
      reference: rawRef,
    };
  }).filter(e => e.description || e.amount > 0);

  return { entries, openingBalance: parsedOpening, closingBalance: parsedClosing };
}

function autoMatchEntries(
  bankEntries: { description: string; amount: number; date: string; reference: string; type: string }[],
  bookEntries: { journalId: string; memo?: string; date?: string; totalDebit?: number; totalCredit?: number; amount?: number }[]
): { statementEntryIdx: number; journalId: string }[] {
  const matches: { statementEntryIdx: number; journalId: string }[] = [];
  const usedBook = new Set<string>();

  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '').trim();

  for (let si = 0; si < bankEntries.length; si++) {
    const be = bankEntries[si];
    let bestScore = 0;
    let bestBook: string | null = null;

    for (const je of bookEntries) {
      if (usedBook.has(je.journalId)) continue;
      const beAmount = be.amount;
      const jeAmount = Math.abs(je.totalDebit ?? je.totalCredit ?? je.amount ?? 0);
      const amountMatch = Math.abs(beAmount - jeAmount) < 0.01;

      const beDesc = normalize(be.description || '');
      const jeDesc = normalize(je.memo || '');
      const descOverlap = beDesc && jeDesc ? beDesc.includes(jeDesc) || jeDesc.includes(beDesc) : false;

      let score = amountMatch ? 3 : 0;
      if (descOverlap) score += 2;
      if (be.date && je.date && be.date === je.date) score += 1;

      if (score > bestScore && score >= 3) {
        bestScore = score;
        bestBook = je.journalId;
      }
    }

    if (bestBook) {
      matches.push({ statementEntryIdx: si, journalId: bestBook });
      usedBook.add(bestBook);
    }
  }

  return matches;
}

type EditableEntry = { date: string; description: string; amount: number; type: string; reference: string; _key: string };

function EntryPreviewTable({ entries, onUpdate, tx }: { entries: EditableEntry[]; onUpdate: (e: EditableEntry[]) => void; tx: (v: string) => string }) {
  const [editingCell, setEditingCell] = useState<{ row: number; field: string } | null>(null);

  const updateCell = (row: number, field: string, value: string | number) => {
    const updated = entries.map((e, i) => {
      if (i !== row) return e;
      return { ...e, [field]: value };
    });
    onUpdate(updated);
  };

  const removeRow = (row: number) => {
    onUpdate(entries.filter((_, i) => i !== row));
  };

  const addRow = () => {
    const newKey = `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onUpdate([...entries, { date: '', description: '', amount: 0, type: 'debit', reference: '', _key: newKey }]);
  };

  return (
    <div style={{marginTop: 12}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
        <span style={{fontSize:13,fontWeight:600,color:'var(--text-primary)'}}>
          {tx('Entries')} <span style={{color:'var(--text-muted)',fontWeight:400}}>({entries.length})</span>
        </span>
        <button onClick={addRow}
          style={{display:'flex',alignItems:'center',gap:4,background:'none',border:'1px dashed var(--border)',borderRadius:8,padding:'5px 10px',color:'var(--accent)',fontSize:12,cursor:'pointer',transition:'all 0.15s ease'}}
          onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
        >
          <Plus size={13}/> {tx('Add Row')}
        </button>
      </div>
      <div style={{overflowX:'auto',border:'1px solid var(--border)',borderRadius:10}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead>
            <tr style={{borderBottom:'1px solid var(--border)',background:'var(--bg-subtle)'}}>
              <th style={{padding:'7px 8px',textAlign:'center',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase',width:28}}>#</th>
              <th style={{padding:'7px 8px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Date')}</th>
              <th style={{padding:'7px 8px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase'}}>{tx('Description')}</th>
              <th style={{padding:'7px 8px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase',width:80}}>{tx('Type')}</th>
              <th style={{padding:'7px 8px',textAlign:'right',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase',width:110}}>{tx('Amount')}</th>
              <th style={{padding:'7px 8px',textAlign:'left',color:'var(--text-muted)',fontSize:10,fontWeight:650,textTransform:'uppercase',width:110}}>{tx('Reference')}</th>
              <th style={{width:32}}></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, rowIdx) => {
              const isEditing = editingCell?.row === rowIdx;
              return (
                <tr key={entry._key}
                  style={{borderBottom:'1px solid var(--border-subtle)',transition:'background 0.1s'}}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-subtle)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{padding:'6px 8px',textAlign:'center',color:'var(--text-muted)',fontSize:11}}>{rowIdx + 1}</td>
                  <td style={{padding:'6px 8px'}}>
                    {isEditing && editingCell.field === 'date' ? (
                      <input autoFocus value={entry.date} onChange={e => updateCell(rowIdx, 'date', e.target.value)}
                        onBlur={() => setEditingCell(null)}
                        onKeyDown={e => e.key === 'Enter' && setEditingCell(null)}
                        style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--accent)',borderRadius:6,padding:'4px 6px',color:'var(--text-primary)',fontSize:12,outline:'none'}}
                      />
                    ) : (
                      <span onClick={() => setEditingCell({ row: rowIdx, field: 'date' })}
                        style={{cursor:'pointer',color:'var(--text-primary)',padding:'2px 4px',borderRadius:4,display:'inline-block',minWidth:60}}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >{entry.date || <span style={{color:'var(--text-muted)',fontStyle:'italic'}}>{tx('Click to edit')}</span>}</span>
                    )}
                  </td>
                  <td style={{padding:'6px 8px'}}>
                    {isEditing && editingCell.field === 'description' ? (
                      <input autoFocus value={entry.description} onChange={e => updateCell(rowIdx, 'description', e.target.value)}
                        onBlur={() => setEditingCell(null)}
                        onKeyDown={e => e.key === 'Enter' && setEditingCell(null)}
                        style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--accent)',borderRadius:6,padding:'4px 6px',color:'var(--text-primary)',fontSize:12,outline:'none'}}
                      />
                    ) : (
                      <span onClick={() => setEditingCell({ row: rowIdx, field: 'description' })}
                        style={{cursor:'pointer',color:'var(--text-primary)',padding:'2px 4px',borderRadius:4,display:'inline-block',minWidth:80}}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >{entry.description || <span style={{color:'var(--text-muted)',fontStyle:'italic'}}>{tx('Click to edit')}</span>}</span>
                    )}
                  </td>
                  <td style={{padding:'6px 8px'}}>
                    <select value={entry.type} onChange={e => updateCell(rowIdx, 'type', e.target.value)}
                      style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:6,padding:'4px 6px',color:entry.type==='credit'?'var(--success)':'var(--danger)',fontSize:12,fontWeight:600,outline:'none',cursor:'pointer'}}
                    >
                      <option value="debit">Debit</option>
                      <option value="credit">Credit</option>
                    </select>
                  </td>
                  <td style={{padding:'6px 8px'}}>
                    <input type="number" step="0.01" value={entry.amount}
                      onChange={e => updateCell(rowIdx, 'amount', parseFloat(e.target.value) || 0)}
                      style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:6,padding:'4px 6px',color:'var(--text-primary)',fontSize:12,outline:'none',textAlign:'right',fontWeight:600}}
                      onFocus={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                      onBlur={e => e.currentTarget.style.borderColor = 'var(--border)'}
                    />
                  </td>
                  <td style={{padding:'6px 8px'}}>
                    {isEditing && editingCell.field === 'reference' ? (
                      <input autoFocus value={entry.reference} onChange={e => updateCell(rowIdx, 'reference', e.target.value)}
                        onBlur={() => setEditingCell(null)}
                        onKeyDown={e => e.key === 'Enter' && setEditingCell(null)}
                        style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--accent)',borderRadius:6,padding:'4px 6px',color:'var(--text-primary)',fontSize:12,outline:'none'}}
                      />
                    ) : (
                      <span onClick={() => setEditingCell({ row: rowIdx, field: 'reference' })}
                        style={{cursor:'pointer',color:'var(--text-muted)',padding:'2px 4px',borderRadius:4,display:'inline-block',minWidth:50}}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >{entry.reference || <span style={{color:'var(--text-muted)',fontStyle:'italic'}}>{tx('-')}</span>}</span>
                    )}
                  </td>
                  <td style={{padding:'6px 8px',textAlign:'center'}}>
                    <button onClick={() => removeRow(rowIdx)}
                      style={{background:'none',border:'none',color:'var(--text-muted)',cursor:'pointer',padding:2,borderRadius:4,display:'flex',transition:'all 0.15s ease'}}
                      onMouseEnter={e => {e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'color-mix(in srgb, var(--danger) 10%, transparent)'}}
                      onMouseLeave={e => {e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent'}}
                    ><X size={13}/></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          {entries.length > 0 && (
            <tfoot>
              <tr style={{borderTop:'2px solid var(--border)'}}>
                <td colSpan={4} style={{padding:'8px 10px',textAlign:'right',fontSize:12,fontWeight:700,color:'var(--text-primary)'}}>{tx('Totals')}</td>
                <td style={{padding:'8px 10px',textAlign:'right',fontSize:13,fontWeight:800,color:'var(--text-primary)'}}>
                  <span>{cg(entries.reduce((s, e) => s + e.amount, 0))}</span>
                </td>
                <td colSpan={2}></td>
              </tr>
              <tr>
                <td colSpan={4} style={{padding:'4px 10px 8px',textAlign:'right',fontSize:11,color:'var(--text-muted)'}}>{tx('Debit')}</td>
                <td style={{padding:'4px 10px 8px',textAlign:'right',fontSize:12,fontWeight:600,color:'var(--danger)'}}>
                  {cg(entries.filter(e => e.type === 'debit').reduce((s, e) => s + e.amount, 0))}
                </td>
                <td colSpan={2}></td>
              </tr>
              <tr>
                <td colSpan={4} style={{padding:'0 10px 8px',textAlign:'right',fontSize:11,color:'var(--text-muted)'}}>{tx('Credit')}</td>
                <td style={{padding:'0 10px 8px',textAlign:'right',fontSize:12,fontWeight:600,color:'var(--success)'}}>
                  {cg(entries.filter(e => e.type === 'credit').reduce((s, e) => s + e.amount, 0))}
                </td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}


function StatementsTab({ tx, onSelect }: { tx: (v: string) => string; onSelect: (s: BankStatement) => void }) {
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvParseStatus, setCsvParseStatus] = useState('');
  const pdfFileInputRef = useRef<HTMLInputElement>(null);
  const [pdfParseStatus, setPdfParseStatus] = useState('');
  const [pdfParsing, setPdfParsing] = useState(false);

  // Sync between fEntries JSON string and the editable preview entries
  // _key is kept in the serialized JSON for stable React keys during inline editing
  const parsedEntries: EditableEntry[] = (() => {
    try {
      const arr = JSON.parse(fEntries || '[]');
      if (!Array.isArray(arr)) return [];
      return arr.map((e: Record<string, unknown>, i: number) => ({
        date: String(e.date ?? ''),
        description: String(e.description ?? ''),
        amount: Number(e.amount) || 0,
        type: String(e.type ?? 'debit'),
        reference: String(e.reference ?? ''),
        _key: String(e._key ?? `entry-${i}`),
      }));
    } catch { return []; }
  })();

  const handleEntriesUpdate = (updated: EditableEntry[]) => {
    // Keep _key in serialized JSON so React keys stay stable across re-renders
    setFEntries(JSON.stringify(updated, null, 2));
  };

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
  }, []);

  useEffect(() => {
     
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
      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><AlertCircle size={15}/>{error}</div>}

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
          <div style={{display:'grid',gridTemplateColumns:'1fr',gap:12,marginTop:12}}>
            <Field label={tx('Entries (JSON)')}>
              <textarea value={fEntries} onChange={e=>setFEntries(e.target.value)} placeholder='[{"date":"2025-01-10", "description":"Interest Paid", "amount":500, "type":"credit", "reference":"REF102"}]' style={{width:'100%',minHeight:80,background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:12,outline:'none',fontFamily:'monospace'}}/>
            </Field>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <Field label={tx('Or upload CSV bank statement')}>
              <input ref={fileInputRef} type="file" accept=".csv,.txt" style={{display:'none'}} onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setCsvParseStatus(tx('Parsing CSV...'));
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const text = ev.target?.result as string;
                  const result = parseBankCSV(text);
                  if (result.entries.length > 0) {
                    setFEntries(JSON.stringify(result.entries, null, 2));
                    if (!fOpen && result.openingBalance) setFOpen(String(result.openingBalance));
                    if (!fClose && result.closingBalance) setFClose(String(result.closingBalance));
                    setCsvParseStatus(tx(`Parsed ${result.entries.length} entries from CSV`));
                  } else {
                    setCsvParseStatus(tx('Could not parse any entries — check CSV format'));
                  }
                };
                reader.readAsText(file);
              }} />
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{border:'2px dashed var(--border)',borderRadius:12,padding:'18px 12px',textAlign:'center',cursor:'pointer',color:'var(--text-muted)',fontSize:12,transition:'all 0.15s ease'}}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--accent)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
              >
                <FileSpreadsheet size={24} style={{margin:'0 auto 6px',display:'block',color:'var(--accent)'}} />
                {tx('Click to upload CSV')}
              </div>
              {csvParseStatus && <p style={{fontSize:11,color:'var(--text-muted)',marginTop:6}}>{csvParseStatus}</p>}
            </Field>
            <Field label={tx('Or upload PDF bank statement')}>
              <input ref={pdfFileInputRef} type="file" accept=".pdf" style={{display:'none'}} onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setPdfParseStatus(tx('Parsing PDF...'));
                setPdfParsing(true);
                try {
                  // Use FileReader.readAsDataURL to safely convert large PDFs to base64
                  const base64 = await new Promise<string>((resolve, reject) => {
                    const fr = new FileReader();
                    fr.onload = () => {
                      const dataUrl = fr.result as string;
                      resolve(dataUrl.split(',')[1]); // strip data:application/pdf;base64, prefix
                    };
                    fr.onerror = () => reject(new Error('Failed to read PDF file'));
                    fr.readAsDataURL(file);
                  });
                  const result = await parseBankStatementPDF(base64);
                  if (result.entries.length > 0) {
                    setFEntries(JSON.stringify(result.entries, null, 2));
                    if (result.bankName && !fBank) setFBank(result.bankName);
                    if (result.period && !fPeriod) setFPeriod(result.period);
                    if (result.openingBalance) setFOpen(String(result.openingBalance));
                    if (result.closingBalance) setFClose(String(result.closingBalance));
                    setPdfParseStatus(tx(`Parsed ${result.totalEntries} entries from PDF`));
                  } else {
                    setPdfParseStatus(tx('Could not parse any entries from PDF — check file format or paste JSON manually'));
                  }
                } catch (err) {
                  setPdfParseStatus(tx(`PDF parse error: ${err instanceof Error ? err.message : String(err)}`));
                } finally {
                  setPdfParsing(false);
                }
                // Reset file input so the same file can be re-selected
                if (pdfFileInputRef.current) pdfFileInputRef.current.value = '';
              }} />
              <div
                onClick={() => !pdfParsing && pdfFileInputRef.current?.click()}
                style={{border:'2px dashed var(--border)',borderRadius:12,padding:'18px 12px',textAlign:'center',cursor:pdfParsing?'wait':'pointer',color:'var(--text-muted)',fontSize:12,transition:'all 0.15s ease',opacity:pdfParsing?0.6:1}}
                onMouseEnter={e => {if(!pdfParsing)e.currentTarget.style.borderColor = 'var(--accent)'}}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                {pdfParsing ? (
                  <Loader2 size={24} className="animate-spin" style={{margin:'0 auto 6px',display:'block',color:'var(--accent)'}} />
                ) : (
                  <FileText size={24} style={{margin:'0 auto 6px',display:'block',color:'var(--accent)'}} />
                )}
                {pdfParsing ? tx('Parsing PDF...') : tx('Click to upload PDF')}
              </div>
              <p style={{fontSize:10,color:'var(--text-muted)',marginTop:4}}>{tx('Supports multi-page PDF bank statements')}</p>
              {pdfParseStatus && <p style={{fontSize:11,color:'var(--text-muted)',marginTop:6}}>{pdfParseStatus}</p>}
            </Field>
          </div>
          {parsedEntries.length > 0 && (
            <EntryPreviewTable entries={parsedEntries} onUpdate={handleEntriesUpdate} tx={tx} />
          )}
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
                  <UIButton variant="ghost" size="icon-sm" onClick={(e)=>{e.stopPropagation(); handleDelete(s.statementId);}}><Trash2 size={14}/></UIButton>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>}
      </Panel>
    </div>
  );
}

function ReconciliationDetail({ statement, tx, onBack }: { statement: BankStatement; tx: (v: string) => string; onBack: () => void }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<BankReconciliationResponse | null>(null);
  const [error, setError] = useState('');
  const [selectedBankIdx, setSelectedBankIdx] = useState<number | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [autoMatching, setAutoMatching] = useState(false);
  const [autoMatchResult, setAutoMatchResult] = useState<string>('');
  const [fuzzyReconciling, setFuzzyReconciling] = useState(false);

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
  }, [statement.statementId]);

  useEffect(() => {
     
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

  const handleAutoMatchAll = async () => {
    if (!data || data.unmatchedBankEntries.length === 0 || data.unmatchedBookEntries.length === 0) return;
    setAutoMatching(true);
    setAutoMatchResult('');
    try {
      const bankEntries = data.unmatchedBankEntries.map((e: Record<string, unknown>) => ({
        description: (e.description as string) || '',
        amount: (e.amount as number) || 0,
        date: (e.date as string) || '',
        reference: (e.reference as string) || '',
        type: (e.type as string) || 'debit',
      }));
      const bookEntries = data.unmatchedBookEntries.map((e: Record<string, unknown>) => ({
        journalId: (e.journalId as string) || '',
        memo: (e.memo as string) || '',
        date: (e.date as string) || '',
        totalDebit: e.totalDebit as number,
        totalCredit: e.totalCredit as number,
        amount: e.amount as number,
      }));
      const matches = autoMatchEntries(bankEntries, bookEntries);
      if (matches.length === 0) {
        setAutoMatchResult(tx('No matches found — try matching manually'));
      } else {
        let matchCount = 0;
        for (const m of matches) {
          try {
            await manualMatchInBackend(statement.statementId, m.statementEntryIdx, m.journalId);
            matchCount++;
          } catch { /* skip conflicts */ }
        }
        setAutoMatchResult(tx(`Auto-matched ${matchCount} of ${matches.length} suggested entries`));
      }
      await fetchDetail();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setAutoMatching(false);
    }
  };

  const handleFuzzyReconcile = async () => {
    setFuzzyReconciling(true);
    setError('');
    try {
      await autoReconcileWithFuzzyInBackend(statement.statementId);
      setAutoMatchResult(tx('Fuzzy auto-reconciliation completed'));
      await fetchDetail();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setFuzzyReconciling(false);
    }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <Button variant="ghost" onClick={onBack} style={{padding:4}}><ArrowLeft size={16}/></Button>
        <h2 style={{color:'var(--text-primary)',fontSize:18,fontWeight:800,margin:0}}>{statement.bankAccountName} ({statement.statementPeriod})</h2>
      </div>

      {error && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13}}>{error}</div>}
      {autoMatchResult && <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--accent) 10%, transparent)',color:'var(--accent)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><Sparkles size={15}/>{autoMatchResult}</div>}

      {loading ? <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:60,gap:8}}><Loader2 size={18} className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
            <StatTile label={tx('Book Balance')} value={cg(data.bookBalance)} tone="accent"/>
            <StatTile label={tx('Statement Balance')} value={cg(data.statementBalance)} tone="warning"/>
            <StatTile label={tx('Difference')} value={cg(data.difference)} tone={data.difference===0?'success':'danger'}/>
            <StatTile label={tx('Matched')} value={`${data.matchedCount} entries`} tone="success"/>
          </div>

          {data.unmatchedBankEntries.length > 0 && data.unmatchedBookEntries.length > 0 && (
            <div style={{display:'flex',justifyContent:'flex-end',gap:8}}>
              <Button onClick={handleAutoMatchAll} disabled={autoMatching}>
                {autoMatching ? <Loader2 size={15} className="animate-spin" style={{marginRight:4}}/> : <Brain size={15} style={{marginRight:4}}/>}
                {autoMatching ? tx('Matching...') : tx('AI Auto-Match')}
              </Button>
              <Button onClick={handleFuzzyReconcile} disabled={fuzzyReconciling}>
                {fuzzyReconciling ? <Loader2 size={15} className="animate-spin" style={{marginRight:4}}/> : <Sparkles size={15} style={{marginRight:4}}/>}
                {fuzzyReconciling ? tx('Reconciling...') : tx('Fuzzy Auto-Reconcile')}
              </Button>
            </div>
          )}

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
        <ReconciliationDetail statement={selectedStatement} tx={tx} onBack={()=>setSelectedStatement(null)} />
      ) : (
        <StatementsTab tx={tx} onSelect={setSelectedStatement} />
      )}
    </div>
  );
}
