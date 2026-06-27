'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Shield, AlertTriangle, CheckCircle, XCircle, FileText,
  ClipboardList, Eye, Plus, Search, Filter, Clock, Trash2,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle, Badge, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import {
  listNCRsInBackend, createNCRInBackend, updateNCRInBackend, deleteNCRInBackend,
  listCAPAsInBackend, createCAPAInBackend, updateCAPAInBackend, deleteCAPAInBackend,
  listInspectionPlansInBackend, createInspectionPlanInBackend, getQMSDashboardInBackend,
} from '@/lib/api';

interface NCR {
  id: string; title: string; description: string; source: string; severity: string;
  productName: string; batchNo: string; detectedBy: string; detectedAt: string;
  status: string; rootCause: string; correctiveAction: string;
}

interface CAPA {
  id: string; title: string; description: string; ncrId: string; rootCause: string;
  actionType: string; assignedTo: string; dueDate: string; priority: string;
  status: string; implementation: string; verification: string;
}

interface InspectionPlan {
  id: string; title: string; productName: string; status: string;
  checksCount: number; createdAt: string;
}

const presetNCRs: NCR[] = [
  { id: 'NCR-001', title: 'Weld porosity on H-Beam flange', description: 'Porosity detected in weld seam of H-Beam 200 batch #B-2406', source: 'Inspection', severity: 'Major', productName: 'Steel Beam H-Beam 200', batchNo: 'B-2406', detectedBy: 'Ram P.', detectedAt: '2026-06-20', status: 'Open', rootCause: '', correctiveAction: '' },
  { id: 'NCR-002', title: 'Paint thickness below spec', description: 'Paint thickness on GI Pipe batch #B-2405 measured at 45µm vs 60µm spec', source: 'QC Lab', severity: 'Major', productName: 'GI Pipe 2 inch', batchNo: 'B-2405', detectedBy: 'Sita K.', detectedAt: '2026-06-19', status: 'In Progress', rootCause: 'Spray gun nozzle worn', correctiveAction: 'Replace nozzle and recalibrate' },
  { id: 'NCR-003', title: 'Incorrect labeling on packaging', description: 'Batch label missing manufacturing date on 50 cartons', source: 'Audit', severity: 'Minor', productName: 'Aluminum Sheet 2mm', batchNo: 'B-2404', detectedBy: 'Mohan T.', detectedAt: '2026-06-18', status: 'Closed', rootCause: 'Printer ribbon expired', correctiveAction: 'Replace ribbon and reprint labels' },
  { id: 'NCR-004', title: 'Dimension out of tolerance', description: 'TMT Rod diameter measured 15.6mm vs 16mm spec on 5 samples', source: 'Inspection', severity: 'Critical', productName: 'TMT Rod 16mm', batchNo: 'B-2403', detectedBy: 'Rajesh K.', detectedAt: '2026-06-17', status: 'Open', rootCause: '', correctiveAction: '' },
  { id: 'NCR-005', title: 'Surface scratch on finished product', description: 'Surface scratches found on 12 units of H-Beam after painting', source: 'Final QC', severity: 'Minor', productName: 'Steel Beam H-Beam 200', batchNo: 'B-2402', detectedBy: 'Anita S.', detectedAt: '2026-06-16', status: 'Closed', rootCause: 'Conveyor roller misalignment', correctiveAction: 'Realigned conveyor rollers' },
];

const presetCAPAs: CAPA[] = [
  { id: 'CAPA-001', title: 'Weld quality improvement program', description: 'Systematic improvement to reduce weld porosity defects', ncrId: 'NCR-001', rootCause: 'Inadequate shielding gas flow', actionType: 'Corrective', assignedTo: 'Ram P.', dueDate: '2026-07-15', priority: 'High', status: 'Open', implementation: 'Implement gas flow monitoring', verification: '' },
  { id: 'CAPA-002', title: 'Paint thickness control', description: 'Improve paint application process control', ncrId: 'NCR-002', rootCause: 'Worn spray nozzle', actionType: 'Corrective', assignedTo: 'Sita K.', dueDate: '2026-07-10', priority: 'High', status: 'In Progress', implementation: 'Nozzle replacement procedure updated', verification: 'Pending QA sign-off' },
  { id: 'CAPA-003', title: 'Label verification process', description: 'Add label check step before dispatch', ncrId: 'NCR-003', rootCause: 'No verification step', actionType: 'Preventive', assignedTo: 'Mohan T.', dueDate: '2026-06-30', priority: 'Medium', status: 'Closed', implementation: 'Label checklist added to packing SOP', verification: 'Verified by QA' },
];

const presetInspectionPlans: InspectionPlan[] = [
  { id: 'IP-001', title: 'H-Beam Dimensional Check', productName: 'Steel Beam H-Beam 200', status: 'Active', checksCount: 8, createdAt: '2026-06-01' },
  { id: 'IP-002', title: 'GI Pipe Pressure Test', productName: 'GI Pipe 2 inch', status: 'Active', checksCount: 5, createdAt: '2026-06-05' },
  { id: 'IP-003', title: 'TMT Rod Tensile Test', productName: 'TMT Rod 16mm', status: 'Active', checksCount: 4, createdAt: '2026-06-10' },
  { id: 'IP-004', title: 'Paint Finish Quality Plan', productName: 'Aluminum Sheet 2mm', status: 'Draft', checksCount: 6, createdAt: '2026-06-15' },
];

const presetDashboard = { totalNCRs: 5, openNCRs: 2, criticalNCRs: 1, totalCAPAs: 3, openCAPAs: 1, overdueCAPAs: 1, complianceRate: 94.2 };

type Tab = 'dashboard' | 'ncrs' | 'capa' | 'inspection';

export function QmsPage() {
  const { settings } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showNCRModal, setShowNCRModal] = useState(false);
  const [showCAPAModal, setShowCAPAModal] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [ncrs, setNcrs] = useState(presetNCRs);
  const [capas, setCapas] = useState(presetCAPAs);

  const [qmsLoading, setQmsLoading] = useState(true);
  const [qmsError, setQmsError] = useState('');
  const [inspectionPlans, setInspectionPlans] = useState(presetInspectionPlans);
  const [dashboardData, setDashboardData] = useState(presetDashboard);

  const fetchQmsData = useCallback(async () => {
    setQmsLoading(true); setQmsError('');
    try {
      const [ncrRes, capaRes, inspRes, dashRes] = await Promise.all([
        listNCRsInBackend(), listCAPAsInBackend(), listInspectionPlansInBackend(), getQMSDashboardInBackend(),
      ]);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((ncrRes as any)?.ncrs?.length) setNcrs((ncrRes as any).ncrs);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((capaRes as any)?.capas?.length) setCapas((capaRes as any).capas);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((inspRes as any)?.inspection_plans?.length) setInspectionPlans((inspRes as any).inspection_plans);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((dashRes as any)?.dashboard) setDashboardData((dashRes as any).dashboard);
    } catch { /* keep presets */ }
    finally { setQmsLoading(false); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchQmsData(); }, [fetchQmsData]);

  // NCR form
  const [ncrForm, setNcrForm] = useState({ title: '', description: '', source: 'Inspection', severity: 'Major', productName: '', batchNo: '', detectedBy: '' });
  // CAPA form
  const [capaForm, setCapaForm] = useState({ title: '', description: '', ncrId: '', rootCause: '', actionType: 'Corrective', assignedTo: '', dueDate: '', priority: 'Medium' });
  // Inspection plan form
  const [ipForm, setIpForm] = useState({ title: '', productName: '' });

  const severityTone = (s: string): 'danger' | 'warning' | 'accent' | 'neutral' => {
    if (s === 'Critical') return 'danger';
    if (s === 'Major') return 'warning';
    if (s === 'Minor') return 'accent';
    return 'neutral';
  };

  const statusTone = (s: string): 'success' | 'warning' | 'accent' | 'neutral' => {
    if (s === 'Closed' || s === 'Active') return 'success';
    if (s === 'In Progress') return 'warning';
    if (s === 'Open' || s === 'Draft') return 'accent';
    return 'neutral';
  };

  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding: `${sp.md}px ${sp.xl}px`, fontSize: fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius: br.md, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: sp.sm, transition: 'all .15s',
  });

  const tabHeader = (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, marginBottom: sp.xl, flexWrap: 'wrap', background: 'var(--bg-table)', padding: sp.sm, borderRadius: br.xl, border: '1px solid var(--border)', width: 'fit-content' }}>
      <button style={tabStyle('dashboard')} onClick={() => setActiveTab('dashboard')}><Shield size={14} /> {t('Quality Dashboard')}</button>
      <button style={tabStyle('ncrs')} onClick={() => setActiveTab('ncrs')}><FileText size={14} /> {t('Non-Conformance Reports')} <span style={{ fontSize: fs.xs, opacity: 0.7 }}>({ncrs.length})</span></button>
      <button style={tabStyle('capa')} onClick={() => setActiveTab('capa')}><ClipboardList size={14} /> CAPA <span style={{ fontSize: fs.xs, opacity: 0.7 }}>({capas.length})</span></button>
      <button style={tabStyle('inspection')} onClick={() => setActiveTab('inspection')}><CheckCircle size={14} /> {t('Inspection Plans')}</button>
    </div>
  );

  const filteredNCRs = ncrs.filter(n => statusFilter === 'All' || n.status === statusFilter);
  const filteredCAPAs = capas.filter(c => statusFilter === 'All' || c.status === statusFilter);

  const handleDeleteNCR = async (ncrId: string) => {
    if (!window.confirm(t('Are you sure you want to delete this NCR?'))) return;
    setNcrs(prev => prev.filter(n => n.id !== ncrId));
    try { await deleteNCRInBackend(ncrId); } catch { /* local only */ }
  };

  const handleDeleteCAPA = async (capaId: string) => {
    if (!window.confirm(t('Are you sure you want to delete this CAPA?'))) return;
    setCapas(prev => prev.filter(c => c.id !== capaId));
    try { await deleteCAPAInBackend(capaId); } catch { /* local only */ }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      {qmsLoading && (
        <div style={{ padding: sp.xl, background: 'var(--accent-glow)', borderRadius: br.xl, color: 'var(--text-secondary)', fontSize: fs.sm, textAlign: 'center' }}>
          {t('Loading QMS data...')}
        </div>
      )}
      {qmsError && (
        <div style={{ padding: sp.xl, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', borderRadius: br.xl, color: 'var(--danger)', fontSize: fs.sm, textAlign: 'center' }}>
          {qmsError}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('Quality Management')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Non-conformance reports, CAPA, inspection plans, and quality dashboards')}</p>
        </div>
        <div style={{ display: 'flex', gap: sp.md }}>
          {activeTab === 'ncrs' && <Button onClick={() => setShowNCRModal(true)}><Plus size={14} /> {t('Non-Conformance Report')}</Button>}
          {activeTab === 'capa' && <Button onClick={() => setShowCAPAModal(true)}><Plus size={14} /> CAPA</Button>}
          {activeTab === 'inspection' && <Button onClick={() => setShowInspectionModal(true)}><Plus size={14} /> {t('Inspection Plan')}</Button>}
        </div>
      </div>

      {tabHeader}

      {activeTab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--accent) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}><FileText size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Total NCRs')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{dashboardData.totalNCRs}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--warning) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}><AlertTriangle size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Open NCRs')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{dashboardData.openNCRs}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--danger) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--danger)' }}><XCircle size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Critical NCRs')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{dashboardData.criticalNCRs}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--danger) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--danger)' }}><Clock size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Overdue CAPAs')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{dashboardData.overdueCAPAs}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--success) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--success)' }}><CheckCircle size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Compliance Rate')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{dashboardData.complianceRate}%</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--accent) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}><ClipboardList size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Total CAPAs')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{dashboardData.totalCAPAs}</span></div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ncrs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Filter size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...controlStyle, paddingLeft: 32, width: 160 }}>
                <option value="All">{t('All')}</option>
                <option value="Open">{t('Open')}</option>
                <option value="In Progress">{t('In Progress')}</option>
                <option value="Closed">{t('Closed')}</option>
              </select>
            </div>
          </div>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('NCR ID'), t('Title'), t('Source'), t('Severity'), t('Product'), t('Detected By'), t('Status'), ''].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredNCRs.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No NCRs found')}</td></tr>
                  ) : filteredNCRs.map(ncr => (
                    <tr key={ncr.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{ncr.id}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ncr.title}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{ncr.source}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={severityTone(ncr.severity)}>{ncr.severity}</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm }}>{ncr.productName}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm }}>{ncr.detectedBy}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(ncr.status)}>{t(ncr.status)}</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, display: 'flex', gap: sp.sm }}>
                        <Eye size={14} style={{ color: 'var(--text-muted)', cursor: 'pointer' }} />
                        <Trash2 size={14} style={{ color: 'var(--danger)', cursor: 'pointer' }} onClick={() => handleDeleteNCR(ncr.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'capa' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Filter size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...controlStyle, paddingLeft: 32, width: 160 }}>
                <option value="All">{t('All')}</option>
                <option value="Open">{t('Open')}</option>
                <option value="In Progress">{t('In Progress')}</option>
                <option value="Closed">{t('Closed')}</option>
              </select>
            </div>
          </div>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['CAPA ID', t('Title'), t('Action Type'), t('Priority'), t('Assigned To'), t('Due Date'), t('Status'), ''].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredCAPAs.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No CAPAs found')}</td></tr>
                  ) : filteredCAPAs.map(capa => (
                    <tr key={capa.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{capa.id}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{capa.title}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{capa.actionType}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={capa.priority === 'High' ? 'danger' : capa.priority === 'Medium' ? 'warning' : 'success'}>{capa.priority}</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{capa.assignedTo}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{capa.dueDate}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(capa.status)}>{t(capa.status)}</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, display: 'flex', gap: sp.sm }}>
                        <Eye size={14} style={{ color: 'var(--text-muted)', cursor: 'pointer' }} />
                        <Trash2 size={14} style={{ color: 'var(--danger)', cursor: 'pointer' }} onClick={() => handleDeleteCAPA(capa.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'inspection' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Plan ID'), t('Title'), t('Product'), t('Status'), t('Checks'), t('Created At')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {inspectionPlans.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No inspection plans found')}</td></tr>
                  ) : inspectionPlans.map(ip => (
                    <tr key={ip.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{ip.id}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{ip.title}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{ip.productName}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(ip.status)}>{t(ip.status)}</Badge></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{ip.checksCount}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{ip.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* NCR Modal */}
      {showNCRModal && (
        <Modal title={t('Non-Conformance Report')} onClose={() => setShowNCRModal(false)}>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const newNCR: NCR = {
              id: 'NCR-' + String(ncrs.length + 1).padStart(3, '0'),
              title: ncrForm.title, description: ncrForm.description, source: ncrForm.source,
              severity: ncrForm.severity, productName: ncrForm.productName, batchNo: ncrForm.batchNo,
              detectedBy: ncrForm.detectedBy, detectedAt: new Date().toISOString().split('T')[0],
              status: 'Open', rootCause: '', correctiveAction: '',
            };
            setNcrs(prev => [newNCR, ...prev]);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            try { await createNCRInBackend(newNCR as any); } catch { /* local only */ }
            setShowNCRModal(false);
            setNcrForm({ title: '', description: '', source: 'Inspection', severity: 'Major', productName: '', batchNo: '', detectedBy: '' });
          }} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Title')}><input value={ncrForm.title} onChange={e => setNcrForm(p => ({ ...p, title: e.target.value }))} required style={{ ...controlStyle }} /></Field>
              <Field label={t('Source')}>
                <select value={ncrForm.source} onChange={e => setNcrForm(p => ({ ...p, source: e.target.value }))} style={{ ...controlStyle }}>
                  <option value="Inspection">Inspection</option><option value="QC Lab">QC Lab</option><option value="Audit">Audit</option><option value="Customer">Customer</option>
                </select>
              </Field>
              <Field label={t('Severity')}>
                <select value={ncrForm.severity} onChange={e => setNcrForm(p => ({ ...p, severity: e.target.value }))} style={{ ...controlStyle }}>
                  <option value="Critical">{t('Critical')}</option><option value="Major">{t('Major')}</option><option value="Minor">{t('Minor')}</option>
                </select>
              </Field>
              <Field label={t('Product')}><input value={ncrForm.productName} onChange={e => setNcrForm(p => ({ ...p, productName: e.target.value }))} required style={{ ...controlStyle }} /></Field>
              <Field label={t('Batch No.')}><input value={ncrForm.batchNo} onChange={e => setNcrForm(p => ({ ...p, batchNo: e.target.value }))} style={{ ...controlStyle }} /></Field>
              <Field label={t('Detected By')}><input value={ncrForm.detectedBy} onChange={e => setNcrForm(p => ({ ...p, detectedBy: e.target.value }))} required style={{ ...controlStyle }} /></Field>
            </div>
            <Field label={t('Description')}><textarea value={ncrForm.description} onChange={e => setNcrForm(p => ({ ...p, description: e.target.value }))} rows={3} required style={{ ...controlStyle, width: '100%', resize: 'vertical' }} /></Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => setShowNCRModal(false)}>{t('Cancel')}</Button>
              <Button type="submit">{t('Save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* CAPA Modal */}
      {showCAPAModal && (
        <Modal title="CAPA" onClose={() => setShowCAPAModal(false)}>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const newCAPA: CAPA = {
              id: 'CAPA-' + String(capas.length + 1).padStart(3, '0'),
              title: capaForm.title, description: capaForm.description, ncrId: capaForm.ncrId,
              rootCause: capaForm.rootCause, actionType: capaForm.actionType, assignedTo: capaForm.assignedTo,
              dueDate: capaForm.dueDate, priority: capaForm.priority, status: 'Open',
              implementation: '', verification: '',
            };
            setCapas(prev => [newCAPA, ...prev]);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            try { await createCAPAInBackend(newCAPA as any); } catch { /* local only */ }
            setShowCAPAModal(false);
            setCapaForm({ title: '', description: '', ncrId: '', rootCause: '', actionType: 'Corrective', assignedTo: '', dueDate: '', priority: 'Medium' });
          }} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Title')}><input value={capaForm.title} onChange={e => setCapaForm(p => ({ ...p, title: e.target.value }))} required style={{ ...controlStyle }} /></Field>
              <Field label="NCR ID"><input value={capaForm.ncrId} onChange={e => setCapaForm(p => ({ ...p, ncrId: e.target.value }))} style={{ ...controlStyle }} /></Field>
              <Field label={t('Action Type')}>
                <select value={capaForm.actionType} onChange={e => setCapaForm(p => ({ ...p, actionType: e.target.value }))} style={{ ...controlStyle }}>
                  <option value="Corrective">{t('Corrective Action')}</option>
                  <option value="Preventive">{t('Preventive Action')}</option>
                </select>
              </Field>
              <Field label={t('Assigned To')}><input value={capaForm.assignedTo} onChange={e => setCapaForm(p => ({ ...p, assignedTo: e.target.value }))} required style={{ ...controlStyle }} /></Field>
              <Field label={t('Due Date')}><input type="date" value={capaForm.dueDate} onChange={e => setCapaForm(p => ({ ...p, dueDate: e.target.value }))} required style={{ ...controlStyle }} /></Field>
              <Field label={t('Priority')}>
                <select value={capaForm.priority} onChange={e => setCapaForm(p => ({ ...p, priority: e.target.value }))} style={{ ...controlStyle }}>
                  <option value="High">{t('High')}</option><option value="Medium">{t('Medium')}</option><option value="Low">{t('Low')}</option>
                </select>
              </Field>
            </div>
            <Field label={t('Root Cause')}><textarea value={capaForm.rootCause} onChange={e => setCapaForm(p => ({ ...p, rootCause: e.target.value }))} rows={2} style={{ ...controlStyle, width: '100%', resize: 'vertical' }} /></Field>
            <Field label={t('Description')}><textarea value={capaForm.description} onChange={e => setCapaForm(p => ({ ...p, description: e.target.value }))} rows={2} required style={{ ...controlStyle, width: '100%', resize: 'vertical' }} /></Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => setShowCAPAModal(false)}>{t('Cancel')}</Button>
              <Button type="submit">{t('Save')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Inspection Plan Modal */}
      {showInspectionModal && (
        <Modal title={t('Inspection Plan')} onClose={() => setShowInspectionModal(false)}>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const newIP: InspectionPlan = {
              id: 'IP-' + String(inspectionPlans.length + 1).padStart(3, '0'),
              title: ipForm.title, productName: ipForm.productName,
              status: 'Draft', checksCount: 0, createdAt: new Date().toISOString().split('T')[0],
            };
            setInspectionPlans(prev => [newIP, ...prev]);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            try { await createInspectionPlanInBackend(newIP as any); } catch { /* local only */ }
            setShowInspectionModal(false);
            setIpForm({ title: '', productName: '' });
          }} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Title')}><input value={ipForm.title} onChange={e => setIpForm(p => ({ ...p, title: e.target.value }))} required style={{ ...controlStyle }} /></Field>
              <Field label={t('Product')}><input value={ipForm.productName} onChange={e => setIpForm(p => ({ ...p, productName: e.target.value }))} required style={{ ...controlStyle }} /></Field>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => setShowInspectionModal(false)}>{t('Cancel')}</Button>
              <Button type="submit">{t('Save')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
