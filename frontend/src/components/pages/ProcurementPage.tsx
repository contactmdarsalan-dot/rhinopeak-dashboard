'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Search, CheckCircle, XCircle, ShoppingCart, TrendingUp } from 'lucide-react';
import { Button, Field, Modal, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { ProcurementProposal } from '@/lib/domain';
import { listProcurementProposalsInBackend, generateProcurementProposalsInBackend, approveProcurementProposalInBackend, rejectProcurementProposalInBackend, convertProposalToPoInBackend } from '@/lib/api';
import { useConfirmDialog } from '@/lib/useConfirmDialog';

export function ProcurementPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('inventory.manage');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');
  const [proposals, setProposals] = useState<ProcurementProposal[]>([]);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const pageSize = 10;

  const loadData = async () => {
    setLoading(true);
    try {
      const r = await listProcurementProposalsInBackend(filterStatus || undefined, page, pageSize);
      setProposals(r.proposals || []);
    } catch {} finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, [page, filterStatus]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return proposals.filter(p => p.productName?.toLowerCase().includes(q) || p.vendorName?.toLowerCase().includes(q));
  }, [proposals, search]);

  const handleGenerate = async () => {
    const ok = await confirm({
      title: 'Generate?',
      message: 'Do you want to generate procurement proposals?',
      confirmLabel: 'Generate',
    });
    if (!ok) return;
    setGenerating(true);
    try {
      const r = await generateProcurementProposalsInBackend(90, 0.95);
      loadData();
    } catch {}
    setGenerating(false);
  };

  const handleApprove = async (id: string) => {
    const ok = await confirm({
      title: 'Approve?',
      message: 'Do you want to approve this proposal?',
      confirmLabel: 'Approve',
    });
    if (!ok) return;
    try { await approveProcurementProposalInBackend(id); loadData(); } catch {}
  };
  const handleReject = async (id: string) => {
    const ok = await confirm({
      title: 'Reject?',
      message: 'Do you want to reject this proposal?',
      confirmLabel: 'Reject',
      danger: true,
    });
    if (!ok) return;
    try { await rejectProcurementProposalInBackend(id); loadData(); } catch {}
  };
  const handleConvert = async (id: string) => {
    const ok = await confirm({
      title: 'Convert to PO?',
      message: 'Do you want to convert this to a purchase order?',
      confirmLabel: 'Convert',
    });
    if (!ok) return;
    try { await convertProposalToPoInBackend(id); loadData(); } catch {}
  };

  const statusColors: Record<string, string> = {
    Draft: 'var(--warning)', Approved: 'var(--info)', Rejected: 'var(--danger)', Placed: 'var(--success)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <ShoppingCart size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> Predictive Procurement
        </h1>
        <Button onClick={handleGenerate} disabled={generating || !canManage}>
          <TrendingUp size={14} /> {generating ? 'Analyzing...' : 'Run AI Analysis'}
        </Button>
      </div>

      <div style={{ display: 'flex', gap: sp.md, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: sp.md, alignItems: 'center', maxWidth: 400, flex: 1 }}>
          <Search size={16} style={{ color: 'var(--text-muted)' }} />
          <input placeholder="Search proposals..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ ...controlStyle, flex: 1, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }} />
        </div>
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}
          style={{ ...controlStyle, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }}>
          <option value="">All Status</option>
          <option value="Draft">Draft</option><option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option><option value="Placed">Placed</option>
        </select>
      </div>

      {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading proposals...</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
        {filtered.map(p => (
          <div key={p.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: sp.md }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: fs.lg }}>{p.productName}</span>
                  <span style={{ padding: `${sp.xs}px ${sp.sm}px`, borderRadius: br.sm, fontSize: fs.xs, fontWeight: 600,
                    background: `color-mix(in srgb, ${statusColors[p.status] || 'var(--text-muted)'} 15%, transparent)`,
                    color: statusColors[p.status] || 'var(--text-muted)' }}>{p.status}</span>
                  <span style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>SKU: {p.sku}</span>
                </div>
                <div style={{ display: 'flex', gap: sp.lg, marginTop: sp.md, flexWrap: 'wrap', fontSize: fs.sm }}>
                  <span><strong>Suggested:</strong> {p.suggestedQty} units</span>
                  <span><strong>Current Stock:</strong> {p.currentStock}</span>
                  <span><strong>Reorder Point:</strong> {p.reorderPoint}</span>
                  <span><strong>Safety Stock:</strong> {p.safetyStock}</span>
                  <span><strong>Avg Daily Demand:</strong> {p.avgDailyDemand}</span>
                  <span><strong>Vendor:</strong> {p.vendorName || 'N/A'}</span>
                  <span><strong>Confidence:</strong> {p.confidence}%</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: sp.sm, flexShrink: 0 }}>
                {p.status === 'Draft' && (
                  <><UIButton size="sm" onClick={() => handleApprove(p.id)}><CheckCircle size={12} /> Approve</UIButton>
                  <UIButton size="sm" variant="outline" onClick={() => handleReject(p.id)}><XCircle size={12} /> Reject</UIButton></>
                )}
                {p.status === 'Approved' && (
                  <UIButton size="sm" onClick={() => handleConvert(p.id)}><ShoppingCart size={12} /> Convert to PO</UIButton>
                )}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
            No procurement proposals. Click &ldquo;Run AI Analysis&rdquo; to generate them.
          </div>
        )}
      </div>
      {confirmDialog}
    </div>
  );
}
