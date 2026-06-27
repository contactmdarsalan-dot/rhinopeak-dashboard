'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Search, CheckCircle, XCircle, AlertTriangle, ClipboardCheck } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { QcTicket, QcDashboard } from '@/lib/domain';
import { listQcTicketsInBackend, createQcTicketInBackend, closeQcTicketInBackend, getQcDashboardInBackend } from '@/lib/api';

export function QcAdvancedPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [form, setForm] = useState<any>({});
  const [tickets, setTickets] = useState<QcTicket[]>([]);
  const [dashboard, setDashboard] = useState<QcDashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const pageSize = 10;

  const loadData = async () => {
    setLoading(true);
    try {
      const r = await listQcTicketsInBackend(undefined, page, pageSize);
      setTickets(r.qcTickets || []);
      const d = await getQcDashboardInBackend();
      setDashboard(d);
    } catch {} finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, [page]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return tickets.filter(t => t.productName?.toLowerCase().includes(q) || t.inspector?.toLowerCase().includes(q));
  }, [tickets, search]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createQcTicketInBackend(form);
      setShowForm(false); setForm({}); loadData();
    } catch {}
  };

  const handleClose = async (id: string, disposition: string) => {
    try {
      await closeQcTicketInBackend(id, disposition);
      loadData();
    } catch {}
  };

  const kpiItems = dashboard ? [
    { label: 'Open Tickets', value: dashboard.openTickets, color: 'var(--warning)' },
    { label: 'Passed', value: dashboard.passed, color: 'var(--success)' },
    { label: 'Rejected', value: dashboard.rejected, color: 'var(--danger)' },
    { label: 'Quarantined Batches', value: dashboard.quarantinedBatches, color: 'var(--warning)' },
  ] : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <ClipboardCheck size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> Quality Control
        </h1>
        <Button onClick={() => { setForm({}); setShowForm(true); }} disabled={!canManage}><Plus size={14} /> New QC Ticket</Button>
      </div>

      {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading dashboard...</div>}
      {!loading && !dashboard && (
        <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
          No dashboard data available.
        </div>
      )}
      {kpiItems.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: sp.lg }}>
          {kpiItems.map((k, i) => (
            <div key={i} style={{ padding: `${sp.lg}px ${sp.xl}px`, background: 'var(--bg-card)', border: `1px solid ${k.color}20`, borderRadius: br.xl }}>
              <div style={{ fontSize: fs.xs, color: k.color, fontWeight: 600 }}>{k.label}</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.xs }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: sp.md, alignItems: 'center', maxWidth: 400 }}>
        <Search size={16} style={{ color: 'var(--text-muted)' }} />
        <input placeholder="Search tickets..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ ...controlStyle, flex: 1, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }} />
      </div>

      {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading tickets...</div>}
      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
          No tickets found. Click &ldquo;New QC Ticket&rdquo; to create one.
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
        {filtered.map(t => (
          <div key={t.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: sp.md }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t.productName}</div>
                <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', marginTop: sp.xs }}>
                  Batch: {t.batchId} | Inspector: {t.inspector} | Sample: {t.sampleSize}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}>
                <span style={{ padding: `${sp.xs}px ${sp.sm}px`, borderRadius: br.sm, fontSize: fs.xs, fontWeight: 600,
                  background: t.status === 'Closed' ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'color-mix(in srgb, var(--warning) 15%, transparent)',
                  color: t.status === 'Closed' ? 'var(--success)' : 'var(--warning)' }}>
                  {t.status}
                </span>
                {t.disposition && (
                  <span style={{ padding: `${sp.xs}px ${sp.sm}px`, borderRadius: br.sm, fontSize: fs.xs, fontWeight: 600,
                    background: t.disposition === 'Passed' ? 'color-mix(in srgb, var(--success) 15%, transparent)' :
                      t.disposition === 'Rejected' ? 'color-mix(in srgb, var(--danger) 15%, transparent)' : 'color-mix(in srgb, var(--warning) 15%, transparent)',
                    color: t.disposition === 'Passed' ? 'var(--success)' : t.disposition === 'Rejected' ? 'var(--danger)' : 'var(--warning)' }}>
                    {t.disposition}
                  </span>
                )}
              </div>
            </div>
            {t.status === 'Open' && (
              <div style={{ display: 'flex', gap: sp.sm, marginTop: sp.md }}>
                <UIButton size="sm" onClick={() => handleClose(t.id, 'Passed')}><CheckCircle size={12} /> Pass</UIButton>
                <UIButton size="sm" variant="outline" onClick={() => handleClose(t.id, 'Rejected')}><XCircle size={12} /> Reject</UIButton>
                <UIButton size="sm" variant="outline" onClick={() => handleClose(t.id, 'Partial')}><AlertTriangle size={12} /> Partial</UIButton>
              </div>
            )}
          </div>
        ))}
      </div>

      {showForm && <Modal onClose={() => setShowForm(false)} title="New QC Ticket">
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 400 }}>
          <Field label="GRN ID"><input value={form.grnId || ''} onChange={e => setForm({...form, grnId: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Batch ID"><input value={form.batchId || ''} onChange={e => setForm({...form, batchId: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Product ID"><input value={form.productId || ''} onChange={e => setForm({...form, productId: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Product Name"><input value={form.productName || ''} onChange={e => setForm({...form, productName: e.target.value})} style={controlStyle} /></Field>
          <Field label="Inspector"><input value={form.inspector || ''} onChange={e => setForm({...form, inspector: e.target.value})} style={controlStyle} /></Field>
          <Field label="Sample Size"><input type="number" value={form.sampleSize || 0} onChange={e => setForm({...form, sampleSize: +e.target.value})} style={controlStyle} /></Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}>
            <Button type="button" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit">Create</Button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}
