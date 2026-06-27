'use client';
import { useEffect, useMemo, useState } from 'react';
import { FileText, Send, TrendingUp, Globe } from 'lucide-react';
import { Button, Field, Modal, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { EInvoiceLog, ForexSummary } from '@/lib/domain';
import { listEInvoiceLogsInBackend, queueEInvoiceInBackend, markEInvoiceDispatchedInBackend, markEInvoiceFailedInBackend, calculateUnrealizedForexInBackend, getForexSummaryInBackend, listForexValuationsInBackend } from '@/lib/api';

export function EInvoicePage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const [tab, setTab] = useState<'einvoice' | 'forex'>('einvoice');
  const [logs, setLogs] = useState<EInvoiceLog[]>([]);
  const [showQueue, setShowQueue] = useState(false);
  const [queueForm, setQueueForm] = useState({ referenceType: 'sales', referenceId: '', jurisdiction: 'nepal' });
  const [forexSummary, setForexSummary] = useState<ForexSummary | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [forexValuations, setForexValuations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const r = await listEInvoiceLogsInBackend();
      setLogs(r.eInvoiceLogs || []);
    } catch {} finally { setLoading(false); }
  };

  const loadForex = async () => {
    setLoading(true);
    try {
      const s = await getForexSummaryInBackend();
      setForexSummary(s);
      const v = await listForexValuationsInBackend();
      setForexValuations(v.forexValuations || []);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => {
  // eslint-disable-next-line react-hooks/set-state-in-effect
    if (tab === 'einvoice') loadLogs();
    else loadForex();
  }, [tab]);

  const handleQueue = async () => {
    try {
      await queueEInvoiceInBackend(queueForm.referenceType, queueForm.referenceId, queueForm.jurisdiction);
      setShowQueue(false); loadLogs();
    } catch {}
  };

  const handleDispatch = async (id: string) => { try { await markEInvoiceDispatchedInBackend(id); loadLogs(); } catch {} };
  const handleFail = async (id: string) => { try { await markEInvoiceFailedInBackend(id); loadLogs(); } catch {} };
  const handleCalcForex = async () => { try { await calculateUnrealizedForexInBackend(); loadForex(); } catch {} };

  const statusColors: Record<string, string> = {
    Queued: 'var(--warning)', Dispatched: 'var(--success)', Failed: 'var(--danger)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <Globe size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> E-Invoicing & Forex
        </h1>
        <div style={{ display: 'flex', gap: sp.md }}>
          {tab === 'einvoice' && <Button onClick={() => setShowQueue(true)}><FileText size={14} /> Queue Invoice</Button>}
          {tab === 'forex' && <Button onClick={handleCalcForex}><TrendingUp size={14} /> Calculate Forex</Button>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: sp.md }}>
        <UIButton variant={tab === 'einvoice' ? 'default' : 'outline'} size="sm" onClick={() => setTab('einvoice')}>E-Invoices</UIButton>
        <UIButton variant={tab === 'forex' ? 'default' : 'outline'} size="sm" onClick={() => setTab('forex')}>Forex</UIButton>
      </div>

      {tab === 'einvoice' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading invoices...</div>}
          {!loading && logs.length === 0 && (
            <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
              No e-invoice logs found. Queue an invoice to get started.
            </div>
          )}
          {logs.map(l => (
            <div key={l.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: sp.md }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{l.referenceId} ({l.jurisdiction})</div>
                  <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', marginTop: sp.xs }}>Type: {l.referenceType} | Format: {l.format}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}>
                  <span style={{ padding: `${sp.xs}px ${sp.sm}px`, borderRadius: br.sm, fontSize: fs.xs, fontWeight: 600,
                    background: `color-mix(in srgb, ${statusColors[l.status] || 'var(--text-muted)'} 15%, transparent)`,
                    color: statusColors[l.status] || 'var(--text-muted)' }}>{l.status}</span>
                  {l.status === 'Queued' && (
                    <><UIButton size="sm" onClick={() => handleDispatch(l.id)}><Send size={12} /></UIButton>
                    <UIButton size="sm" variant="outline" onClick={() => handleFail(l.id)}>Fail</UIButton></>
                  )}
                </div>
              </div>
              {l.errorMessage && <div style={{ fontSize: fs.xs, color: 'var(--danger)', marginTop: sp.xs }}>{l.errorMessage}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'forex' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading forex data...</div>}
          {!loading && !forexSummary && (
            <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
              No forex data available. Click &quot;Calculate Forex&quot; to generate.
            </div>
          )}
          {forexSummary && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: sp.lg }}>
              <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
                <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Total Unrealized Gain/Loss</div>
                <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: forexSummary.isGain ? 'var(--success)' : 'var(--danger)', marginTop: sp.xs }}>
                  {forexSummary.totalUnrealizedGainLoss.toFixed(2)}
                </div>
              </div>
              <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
                <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Entries Analyzed</div>
                <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.xs }}>{forexSummary.valuationsCount}</div>
              </div>
            </div>
          )}
          {forexSummary?.byCurrency?.map(c => (
            <div key={c.currency} style={{ padding: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md }}>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.currency}</div>
              <div style={{ fontSize: fs.sm, color: c.totalGainLoss >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {c.totalGainLoss.toFixed(2)} ({c.count} entries)
              </div>
            </div>
          ))}
        </div>
      )}

      {showQueue && <Modal onClose={() => setShowQueue(false)} title="Queue E-Invoice">
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 400 }}>
          <Field label="Reference Type">
            <select value={queueForm.referenceType} onChange={e => setQueueForm({...queueForm, referenceType: e.target.value})} style={controlStyle}>
              <option value="sales">Sales</option><option value="purchases">Purchases</option>
            </select>
          </Field>
          <Field label="Reference ID"><input value={queueForm.referenceId} onChange={e => setQueueForm({...queueForm, referenceId: e.target.value})} style={controlStyle} /></Field>
          <Field label="Jurisdiction">
            <select value={queueForm.jurisdiction} onChange={e => setQueueForm({...queueForm, jurisdiction: e.target.value})} style={controlStyle}>
              <option value="nepal">Nepal (IRD)</option><option value="india">India (GST)</option><option value="uae">UAE (VAT)</option>
            </select>
          </Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}>
            <Button type="button" onClick={() => setShowQueue(false)}>Cancel</Button>
            <Button onClick={handleQueue}>Queue</Button>
          </div>
        </div>
      </Modal>}
    </div>
  );
}
