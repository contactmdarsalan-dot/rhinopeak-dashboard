'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Link2, FileText, RefreshCw, CheckCircle } from 'lucide-react';
import { Button, Field, Modal, controlStyle } from '@/components/ui/Primitives';
import { MoreDetailsPanel } from '@/components/ui/MoreDetailsPanel';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { BankFeedConnection } from '@/lib/domain';
import { listBankFeedConnectionsInBackend, createBankFeedConnectionInBackend, updateBankFeedConnectionInBackend, deleteBankFeedConnectionInBackend, parseMt940InBackend, autoReconcileWithFuzzyInBackend } from '@/lib/api';

export function BankFeedsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('cashbank.manage');
  const [tab, setTab] = useState<'connections' | 'reconcile'>('connections');
  const [connections, setConnections] = useState<BankFeedConnection[]>([]);
  const [showForm, setShowForm] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [editing, setEditing] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [form, setForm] = useState<any>({});
  const [mt940Text, setMt940Text] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [parsedEntries, setParsedEntries] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [reconcileResult, setReconcileResult] = useState<any>(null);
  const [statementId, setStatementId] = useState('');
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const r = await listBankFeedConnectionsInBackend();
      setConnections(r.bankFeedConnections || []);
    } catch {} finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editing) await updateBankFeedConnectionInBackend(editing.id, form);
      else await createBankFeedConnectionInBackend(form);
      setShowForm(false); setEditing(null); loadData();
    } catch {}
  };

  const handleDelete = async (id: string) => {
    try { await deleteBankFeedConnectionInBackend(id); loadData(); } catch {}
  };

  const handleParseMt940 = async () => {
    try {
      const r = await parseMt940InBackend(mt940Text);
      setParsedEntries(r);
    } catch {}
  };

  const handleAutoReconcile = async () => {
    if (!statementId) return;
    try {
      const r = await autoReconcileWithFuzzyInBackend(statementId);
      setReconcileResult(r);
    } catch {}
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <Link2 size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> Bank Feed Automation
        </h1>
        <Button onClick={() => { setEditing(null); setForm({}); setShowForm(true); }} disabled={!canManage}><Plus size={14} /> New Connection</Button>
      </div>

      <div style={{ display: 'flex', gap: sp.md }}>
        <UIButton variant={tab === 'connections' ? 'default' : 'outline'} size="sm" onClick={() => setTab('connections')}>Connections</UIButton>
        <UIButton variant={tab === 'reconcile' ? 'default' : 'outline'} size="sm" onClick={() => setTab('reconcile')}>MT940 & Auto-Reconcile</UIButton>
      </div>

      {tab === 'connections' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading connections...</div>}
          {!loading && connections.length === 0 && (
            <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
              No bank feed connections. Click &quot;New Connection&quot; to add one.
            </div>
          )}
          {connections.map(c => (
            <div key={c.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.accountName} ({c.provider})</div>
                <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', marginTop: sp.xs }}>Status: {c.status} | Last Sync: {c.lastSyncAt || 'Never'}</div>
              </div>
              <div style={{ display: 'flex', gap: sp.sm }}>
                <UIButton size="sm" variant="outline" onClick={() => { setEditing(c); setForm({ ...c }); setShowForm(true); }}>Edit</UIButton>
                <UIButton size="sm" variant="outline" onClick={() => handleDelete(c.id)}>Delete</UIButton>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reconcile' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <MoreDetailsPanel title="MT940 Statement Parser">
            <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
              <textarea value={mt940Text} onChange={e => setMt940Text(e.target.value)} rows={8} placeholder="Paste MT940 statement text here..."
                style={{ ...controlStyle, width: '100%', fontFamily: 'monospace', fontSize: fs.sm }} />
              <Button onClick={handleParseMt940}><FileText size={14} /> Parse MT940</Button>
              {parsedEntries && (
                <div style={{ padding: sp.md, background: 'var(--bg-muted)', borderRadius: br.md }}>
                  <div style={{ fontWeight: 600, marginBottom: sp.sm }}>Parsed {parsedEntries.totalEntries} entries</div>
                  <div style={{ maxHeight: 200, overflow: 'auto' }}>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {parsedEntries.entries?.slice(0, 20).map((e: any, i: number) => (
                      <div key={i} style={{ padding: `${sp.xs}px 0`, borderBottom: '1px solid var(--border)', fontSize: fs.sm }}>
                        {e.date} | {e.type} | {e.amount} | {e.description || e.raw}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </MoreDetailsPanel>

          <MoreDetailsPanel title="Auto-Reconciliation">
            <div style={{ display: 'flex', gap: sp.md, alignItems: 'center' }}>
              <input value={statementId} onChange={e => setStatementId(e.target.value)} placeholder="Bank Statement ID"
                style={{ ...controlStyle, flex: 1, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }} />
              <Button onClick={handleAutoReconcile}><RefreshCw size={14} /> Run Fuzzy Match</Button>
            </div>
            {reconcileResult && (
              <div style={{ marginTop: sp.md, padding: sp.md, background: 'var(--bg-muted)', borderRadius: br.md }}>
                <div style={{ fontWeight: 600 }}>Result: {reconcileResult.autoReconciled ? 'Fully Reconciled' : 'Partial Match'}</div>
                <div style={{ fontSize: fs.sm, marginTop: sp.xs }}>
                  Matched: {reconcileResult.matchedCount} / {reconcileResult.totalEntries} |
                  Unmatched: {reconcileResult.unmatchedCount}
                </div>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {reconcileResult.matched?.slice(0, 10).map((m: any, i: number) => (
                  <div key={i} style={{ padding: `${sp.xs}px 0`, borderBottom: '1px solid var(--border)', fontSize: fs.sm }}>
                    Confidence: {m.confidence}% — {m.statementEntry?.description} ↔ {m.bookEntry?.description}
                  </div>
                ))}
              </div>
            )}
          </MoreDetailsPanel>
        </div>
      )}

      {showForm && <Modal onClose={() => setShowForm(false)} title={editing ? 'Edit Connection' : 'New Bank Feed Connection'}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 400 }}>
          <Field label="Account ID"><input value={form.accountId || ''} onChange={e => setForm({...form, accountId: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Account Name"><input value={form.accountName || ''} onChange={e => setForm({...form, accountName: e.target.value})} style={controlStyle} /></Field>
          <Field label="Provider">
            <select value={form.provider || 'mt940'} onChange={e => setForm({...form, provider: e.target.value})} style={controlStyle}>
              <option value="mt940">MT940 (SWIFT)</option>
              <option value="openbanking">Open Banking</option>
              <option value="nchl">NCHL (Nepal)</option>
              <option value="manual">Manual</option>
            </select>
          </Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}>
            <Button type="button" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}
