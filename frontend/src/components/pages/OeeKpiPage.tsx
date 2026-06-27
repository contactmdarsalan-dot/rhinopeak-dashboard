'use client';
import { useMemo, useState, useEffect, useCallback } from 'react';
import {
  Activity, Clock, CheckCircle, XCircle, AlertTriangle, BarChart3,
  Search, ChevronDown, Filter, Calendar, Settings, Eye, Plus,
  Gauge, Target, TrendingUp, TrendingDown,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle, Badge, ProgressBar } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import {
  listOEEMetricsInBackend, getOEESummaryInBackend,
  listDowntimeEntriesInBackend, recordDowntimeEntryInBackend
} from '@/lib/api';

// ─── Types ─────────────────────────────────────────────────────────────────

interface OEEMetric {
  workCenter: string;
  workCenterCode: string;
  oee: number;
  availability: number;
  performance: number;
  quality: number;
  status: 'excellent' | 'good' | 'fair' | 'poor';
}

interface DowntimeEntry {
  id: string;
  date: string;
  workCenter: string;
  reason: string;
  duration: number;
  category: string;
  notes: string;
  operator: string;
  shift: string;
}

interface ProductionKPI {
  totalProduced: number;
  goodUnits: number;
  rejectUnits: number;
  rejectRate: number;
  yieldPercent: number;
  firstPassYield: number;
  throughput: number;
  cycleTime: number;
}

interface ShiftRecord {
  id: string;
  date: string;
  shift: string;
  workCenter: string;
  produced: number;
  good: number;
  reject: number;
  oee: number;
}

// ─── Preset Data ────────────────────────────────────────────────────────────

const presetOEE: OEEMetric[] = [
  { workCenter: 'Assembly Line 1', workCenterCode: 'ASM-01', oee: 85.2, availability: 92.1, performance: 94.5, quality: 97.8, status: 'excellent' },
  { workCenter: 'Assembly Line 2', workCenterCode: 'ASM-02', oee: 76.4, availability: 84.3, performance: 91.2, quality: 99.1, status: 'good' },
  { workCenter: 'CNC Machining', workCenterCode: 'CNC-01', oee: 72.8, availability: 81.5, performance: 88.7, quality: 99.3, status: 'fair' },
  { workCenter: 'Welding Station', workCenterCode: 'WLD-01', oee: 68.3, availability: 79.0, performance: 85.6, quality: 99.8, status: 'fair' },
  { workCenter: 'Painting Booth', workCenterCode: 'PNT-01', oee: 81.9, availability: 88.4, performance: 92.3, quality: 99.5, status: 'good' },
  { workCenter: 'Packaging', workCenterCode: 'PKG-01', oee: 79.6, availability: 86.7, performance: 90.1, quality: 99.7, status: 'good' },
];

const presetDowntime: DowntimeEntry[] = [
  { id: 'DT-001', date: '2026-06-20', workCenter: 'Assembly Line 1', reason: 'Belt replacement', duration: 45, category: 'Mechanical', notes: 'Conveyor belt snapped during operation', operator: 'Rajesh K.', shift: 'Morning' },
  { id: 'DT-002', date: '2026-06-20', workCenter: 'CNC Machining', reason: 'Tool bit change', duration: 30, category: 'Tooling', notes: 'Scheduled tool change for precision pass', operator: 'Anita S.', shift: 'Morning' },
  { id: 'DT-003', date: '2026-06-20', workCenter: 'Welding Station', reason: 'Power fluctuation', duration: 60, category: 'Electrical', notes: 'Voltage drop caused welder shutdown', operator: 'Bikram P.', shift: 'Evening' },
  { id: 'DT-004', date: '2026-06-19', workCenter: 'Assembly Line 2', reason: 'Material shortage', duration: 90, category: 'Material', notes: 'Awaiting fastener kit from warehouse', operator: 'Sita R.', shift: 'Morning' },
  { id: 'DT-005', date: '2026-06-19', workCenter: 'Painting Booth', reason: 'Filter cleaning', duration: 20, category: 'Maintenance', notes: 'Routine filter replacement cycle', operator: 'Deepak M.', shift: 'Evening' },
  { id: 'DT-006', date: '2026-06-18', workCenter: 'CNC Machining', reason: 'Coolant leak', duration: 55, category: 'Mechanical', notes: 'Coolant hose cracked at joint', operator: 'Anita S.', shift: 'Night' },
  { id: 'DT-007', date: '2026-06-18', workCenter: 'Packaging', reason: 'Sensor calibration', duration: 25, category: 'Electrical', notes: 'Photo-eye sensor misalignment', operator: 'Mohan T.', shift: 'Morning' },
  { id: 'DT-008', date: '2026-06-17', workCenter: 'Assembly Line 1', reason: 'Quality check hold', duration: 40, category: 'Quality', notes: 'Random sampling inspection per SOP', operator: 'Rajesh K.', shift: 'Evening' },
];

const presetKPI: ProductionKPI = {
  totalProduced: 12450,
  goodUnits: 12088,
  rejectUnits: 362,
  rejectRate: 2.91,
  yieldPercent: 97.09,
  firstPassYield: 94.80,
  throughput: 185,
  cycleTime: 4.8,
};

const presetShifts: ShiftRecord[] = [
  { id: 'S-001', date: '2026-06-20', shift: 'Morning', workCenter: 'Assembly Line 1', produced: 520, good: 508, reject: 12, oee: 87.3 },
  { id: 'S-002', date: '2026-06-20', shift: 'Evening', workCenter: 'Assembly Line 1', produced: 480, good: 465, reject: 15, oee: 83.1 },
  { id: 'S-003', date: '2026-06-20', shift: 'Morning', workCenter: 'CNC Machining', produced: 340, good: 338, reject: 2, oee: 78.5 },
  { id: 'S-004', date: '2026-06-19', shift: 'Morning', workCenter: 'Assembly Line 1', produced: 550, good: 535, reject: 15, oee: 86.8 },
  { id: 'S-005', date: '2026-06-19', shift: 'Evening', workCenter: 'Welding Station', produced: 210, good: 209, reject: 1, oee: 72.4 },
  { id: 'S-006', date: '2026-06-19', shift: 'Night', workCenter: 'CNC Machining', produced: 320, good: 318, reject: 2, oee: 76.9 },
];

const workCenters = ['All','Assembly Line 1','Assembly Line 2','CNC Machining','Welding Station','Painting Booth','Packaging'];
const shifts = ['All','Morning','Evening','Night'];
const dates = ['This Week','This Month','Last Month','Custom'];

// ─── Helpers ────────────────────────────────────────────────────────────────

function oeeTone(val: number): 'success' | 'accent' | 'warning' | 'danger' {
  if (val >= 85) return 'success';
  if (val >= 75) return 'accent';
  if (val >= 60) return 'warning';
  return 'danger';
}

function oeeColor(val: number): string {
  if (val >= 85) return 'var(--success)';
  if (val >= 75) return 'var(--accent)';
  if (val >= 60) return 'var(--warning)';
  return 'var(--danger)';
}

// ═════════════════════════════════════════════════════════════════════════════
// Main Component
// ═════════════════════════════════════════════════════════════════════════════

type Tab = 'overview' | 'downtime' | 'kpis';

export function OeeKpiPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');

  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [dateRange, setDateRange] = useState('This Month');
  const [wcFilter, setWcFilter] = useState('All');
  const [shiftFilter, setShiftFilter] = useState('All');
  const [showDowntimeModal, setShowDowntimeModal] = useState(false);
  const [selectedDowntime, setSelectedDowntime] = useState<DowntimeEntry | null>(null);
  const [showLogDowntime, setShowLogDowntime] = useState(false);

  // Downtime form state
  const [fDate, setFDate] = useState('');
  const [fWorkCenter, setFWorkCenter] = useState('Assembly Line 1');
  const [fReason, setFReason] = useState('');
  const [fDuration, setFDuration] = useState(30);
  const [fCategory, setFCategory] = useState('Mechanical');
  const [fNotes, setFNotes] = useState('');
  const [fOperator, setFOperator] = useState('');
  const [fShift, setFShift] = useState('Morning');
  const [downtimeRecords, setDowntimeRecords] = useState<DowntimeEntry[]>(presetDowntime);
  const [oeeMetrics, setOeeMetrics] = useState<OEEMetric[]>(presetOEE);
  const [kpiData, setKpiData] = useState<ProductionKPI>(presetKPI);
  const [oeeLoading, setOeeLoading] = useState(true);
  const [oeeError, setOeeError] = useState('');

  const categories = ['Mechanical','Electrical','Tooling','Material','Maintenance','Quality','Operator','Other'];

  const fetchOeeData = useCallback(async () => {
    setOeeLoading(true);
    setOeeError('');
    try {
      const [metricsRes, summaryRes, downtimeRes] = await Promise.all([
        listOEEMetricsInBackend(),
        getOEESummaryInBackend(),
        listDowntimeEntriesInBackend(),
      ]);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((metricsRes as any)?.oeeMetrics?.length) setOeeMetrics((metricsRes as any).oeeMetrics);
      if (summaryRes) setKpiData({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        totalProduced: (summaryRes as any).totalGoodPieces ?? presetKPI.totalProduced,
        goodUnits: presetKPI.goodUnits,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rejectUnits: (summaryRes as any).totalRejectPieces ?? presetKPI.rejectUnits,
        rejectRate: presetKPI.rejectRate,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        yieldPercent: (summaryRes as any).quality ?? presetKPI.yieldPercent,
        firstPassYield: presetKPI.firstPassYield,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        throughput: (summaryRes as any).performance ?? presetKPI.throughput,
        cycleTime: presetKPI.cycleTime,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((downtimeRes as any)?.downtimeEntries?.length) setDowntimeRecords((downtimeRes as any).downtimeEntries);
    } catch {
      // Keep preset data as fallback
    } finally {
      setOeeLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchOeeData(); }, [fetchOeeData]);

  // Computed summary
  const summary = useMemo(() => {
    if (oeeMetrics.length === 0) return { avgOEE: 0, avgAvail: 0, avgPerf: 0, avgQual: 0 };
    const avgOEE = oeeMetrics.reduce((s, wc) => s + wc.oee, 0) / oeeMetrics.length;
    const avgAvail = oeeMetrics.reduce((s, wc) => s + wc.availability, 0) / oeeMetrics.length;
    const avgPerf = oeeMetrics.reduce((s, wc) => s + wc.performance, 0) / oeeMetrics.length;
    const avgQual = oeeMetrics.reduce((s, wc) => s + wc.quality, 0) / oeeMetrics.length;
    return { avgOEE, avgAvail, avgPerf, avgQual };
  }, [oeeMetrics]);

  const totalDowntime = useMemo(() =>
    downtimeRecords.reduce((s, d) => s + d.duration, 0), [downtimeRecords]);

  // Filtered downtime
  const filteredDowntime = useMemo(() => {
    return downtimeRecords.filter(d => {
      if (wcFilter !== 'All' && d.workCenter !== wcFilter) return false;
      if (shiftFilter !== 'All' && d.shift !== shiftFilter) return false;
      return true;
    });
  }, [wcFilter, shiftFilter]);

  // Filtered shifts
  const filteredShifts = useMemo(() => {
    return presetShifts.filter(s => {
      if (wcFilter !== 'All' && s.workCenter !== wcFilter) return false;
      if (shiftFilter !== 'All' && s.shift !== shiftFilter) return false;
      return true;
    });
  }, [wcFilter, shiftFilter]);

  const resetDowntimeForm = () => {
    setFDate(''); setFWorkCenter('Assembly Line 1'); setFReason('');
    setFDuration(30); setFCategory('Mechanical'); setFNotes('');
    setFOperator(''); setFShift('Morning');
  };

  const submitDowntime = () => {
    const entry: DowntimeEntry = {
      id: 'DT-' + Date.now(),
      date: fDate || new Date().toISOString().split('T')[0],
      workCenter: fWorkCenter === 'All' ? 'Assembly Line 1' : fWorkCenter,
      reason: fReason || 'Unplanned stop',
      duration: fDuration,
      category: fCategory,
      operator: fOperator || '',
      shift: fShift || 'Morning',
      notes: fNotes,
    };
    setDowntimeRecords(prev => [entry, ...prev]);
    setShowLogDowntime(false);
    resetDowntimeForm();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    try { recordDowntimeEntryInBackend(entry as any); } catch { /* fallback */ }
  };

  // ─── Tabs ──────────────────────────────────────────────────────────────
  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding:`${sp.md}px ${sp.xl}px`, fontSize:fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius:br.md, cursor:'pointer', display:'flex', alignItems:'center', gap:sp.sm, transition:'all .15s',
  });

  const tabHeader = (
    <div style={{ display:'flex', alignItems:'center', gap:sp.md, marginBottom:sp.xl, flexWrap:'wrap', background:'var(--bg-table)', padding:sp.sm, borderRadius:br.xl, border:'1px solid var(--border)', width:'fit-content' }}>
      <button style={tabStyle('overview')} onClick={() => setActiveTab('overview')}><Activity size={14} /> {t('OEE Overview')}</button>
      <button style={tabStyle('downtime')} onClick={() => setActiveTab('downtime')}><AlertTriangle size={14} />         {t('Downtime Analysis')} <span style={{ fontSize:fs.xs, opacity:0.7 }}>({downtimeRecords.length})</span></button>
      <button style={tabStyle('kpis')} onClick={() => setActiveTab('kpis')}><BarChart3 size={14} /> {t('Production KPIs')}</button>
    </div>
  );

  // ─── KPI card helper ──────────────────────────────────────────────────
  const kpiCard = (icon: React.ReactNode, label: string, value: string, sub: string, color: string) => (
    <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
      <div style={{ width:48, height:48, borderRadius:br.xl, background:'color-mix(in srgb, '+color+' 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color }}>
        {icon}
      </div>
      <div>
        <span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t(label)}</span>
        <span style={{ color:'var(--text-primary)', fontSize:fs['4xl'], fontWeight:700, display:'block', lineHeight:1.1 }}>{value}</span>
        <span style={{ color:'var(--text-secondary)', fontSize:fs.xs }}>{sub}</span>
      </div>
    </div>
  );

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:sp['2xl'] }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:sp.xl, flexWrap:'wrap' }}>
        <div>
          <h1 style={{ color:'var(--text-primary)', fontSize:fs['4xl'], fontWeight:700, margin:0 }}>{t('OEE & KPI Dashboard')}</h1>
          <p style={{ color:'var(--text-secondary)', fontSize:fs.lg, margin:`${sp.sm}px 0 0` }}>{t('Overall Equipment Effectiveness, yield tracking, downtime analysis, and production KPIs')}</p>
        </div>
        <div style={{ display:'flex', gap:sp.md }}>
          <Button variant="secondary" onClick={() => setShowLogDowntime(true)} disabled={!canManage}><Plus size={14} /> {t('Log Downtime')}</Button>
        </div>
      </div>

      {/* Sticky filters row */}
      <div style={{ position:'sticky', top:0, zIndex:10, display:'flex', alignItems:'center', gap:sp.lg, flexWrap:'wrap', background:'var(--bg)', padding:`${sp.md}px 0` }}>
        <div style={{ display:'flex', alignItems:'center', gap:sp.md, background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp.sm}px ${sp.md}px ${sp.sm}px ${sp.lg}px` }}>
          <Calendar size={14} style={{ color:'var(--text-muted)' }} />
          <select value={dateRange} onChange={e => setDateRange(e.target.value)} style={{ ...controlStyle, border:'none', minHeight:32, padding:`${sp.sm}px ${sp.md}px`, background:'transparent', width:130 }}>
            {dates.map(d => <option key={d} value={d}>{t(d)}</option>)}
          </select>
        </div>
        <div style={{ position:'relative' }}>
          <Filter size={14} style={{ position:'absolute', left:sp.lg, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', pointerEvents:'none' }} />
          <select value={wcFilter} onChange={e => setWcFilter(e.target.value)} style={{ ...controlStyle, paddingLeft:sp['4xl'], width:180 }}>
            {workCenters.map(w => <option key={w} value={w}>{t(w)}</option>)}
          </select>
        </div>
        <div style={{ position:'relative' }}>
          <Clock size={14} style={{ position:'absolute', left:sp.lg, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', pointerEvents:'none' }} />
          <select value={shiftFilter} onChange={e => setShiftFilter(e.target.value)} style={{ ...controlStyle, paddingLeft:sp['4xl'], width:140 }}>
            {shifts.map(s => <option key={s} value={s}>{t(s)}</option>)}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:sp.xl }}>
        {kpiCard(<Gauge size={22} />, 'OEE %', summary.avgOEE.toFixed(1)+'%', 'Overall Equipment Effectiveness', oeeColor(summary.avgOEE))}
        {kpiCard(<Activity size={22} />, 'Availability %', summary.avgAvail.toFixed(1)+'%', 'Uptime / Planned production time', 'var(--accent)')}
        {kpiCard(<Target size={22} />, 'Performance %', summary.avgPerf.toFixed(1)+'%', 'Actual output / Ideal output', 'var(--success)')}
        {kpiCard(<CheckCircle size={22} />, 'Quality %', summary.avgQual.toFixed(1)+'%', 'Good units / Total units', 'var(--info)')}
      </div>

      {/* Tab bar */}
      {tabHeader}

      {oeeLoading && (
        <Panel>
          <div style={{ padding: sp['5xl'], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.md }}>
            {t('Loading OEE data...')}
          </div>
        </Panel>
      )}

      {oeeError && (
        <Panel>
          <div style={{ padding: sp.xl, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', borderRadius: br.xl, color: 'var(--danger)', fontSize: fs.sm }}>
            {t('Error')}: {oeeError}
          </div>
        </Panel>
      )}

      {/* ─── Tab 1: OEE Overview ────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div style={{ display:'flex', flexDirection:'column', gap:sp.xl }}>
          {/* Current OEE scores */}
          <Panel>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:sp.xl, padding:sp.xl }}>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:fs.xs, color:'var(--text-muted)', fontWeight:600, marginBottom:sp.sm }}>{t('OEE')}</div>
                <div style={{ fontSize:fs['5xl'], fontWeight:700, color: oeeColor(summary.avgOEE) }}>{summary.avgOEE.toFixed(1)}%</div>
                <ProgressBar value={summary.avgOEE} tone={oeeTone(summary.avgOEE)} />
              </div>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:fs.xs, color:'var(--text-muted)', fontWeight:600, marginBottom:sp.sm }}>{t('Availability')}</div>
                <div style={{ fontSize:fs['5xl'], fontWeight:700, color:'var(--accent)' }}>{summary.avgAvail.toFixed(1)}%</div>
                <ProgressBar value={summary.avgAvail} tone="accent" />
              </div>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:fs.xs, color:'var(--text-muted)', fontWeight:600, marginBottom:sp.sm }}>{t('Performance')}</div>
                <div style={{ fontSize:fs['5xl'], fontWeight:700, color:'var(--success)' }}>{summary.avgPerf.toFixed(1)}%</div>
                <ProgressBar value={summary.avgPerf} tone="success" />
              </div>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:fs.xs, color:'var(--text-muted)', fontWeight:600, marginBottom:sp.sm }}>{t('Quality')}</div>
                <div style={{ fontSize:fs['5xl'], fontWeight:700, color:'var(--info)' }}>{summary.avgQual.toFixed(1)}%</div>
                <ProgressBar value={summary.avgQual} tone="accent" />
              </div>
            </div>
          </Panel>

          {/* Work center grid */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(320px, 1fr))', gap:sp.xl }}>
            {(oeeMetrics.length ? oeeMetrics : presetOEE).map(wc => (
              <Panel key={wc.workCenterCode}>
                <div style={{ padding:sp.xl }}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:sp.lg }}>
                    <div>
                      <strong style={{ fontSize:fs.lg, color:'var(--text-primary)' }}>{wc.workCenter}</strong>
                      <span style={{ fontSize:fs.xs, color:'var(--text-muted)', fontFamily:'var(--font-mono)', display:'block' }}>{wc.workCenterCode}</span>
                    </div>
                    <Badge tone={oeeTone(wc.oee)}>{wc.oee.toFixed(1)}% OEE</Badge>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:sp.md }}>
                    <div>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:fs.sm, marginBottom:sp.xs }}>
                        <span style={{ color:'var(--text-muted)' }}>{t('Availability')}</span>
                        <span style={{ fontWeight:600 }}>{wc.availability.toFixed(1)}%</span>
                      </div>
                      <ProgressBar value={wc.availability} tone={wc.availability >= 85 ? 'success' : wc.availability >= 75 ? 'accent' : 'warning'} />
                    </div>
                    <div>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:fs.sm, marginBottom:2 }}>
                        <span style={{ color:'var(--text-muted)' }}>{t('Performance')}</span>
                        <span style={{ fontWeight:600 }}>{wc.performance.toFixed(1)}%</span>
                      </div>
                      <ProgressBar value={wc.performance} tone={wc.performance >= 90 ? 'success' : wc.performance >= 80 ? 'accent' : 'warning'} />
                    </div>
                    <div>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:fs.sm, marginBottom:sp.xs }}>
                        <span style={{ color:'var(--text-muted)' }}>{t('Quality')}</span>
                        <span style={{ fontWeight:600 }}>{wc.quality.toFixed(1)}%</span>
                      </div>
                      <ProgressBar value={wc.quality} tone={wc.quality >= 99 ? 'success' : wc.quality >= 97 ? 'accent' : 'warning'} />
                    </div>
                  </div>
                </div>
              </Panel>
            ))}
          </div>
        </div>
      )}

      {/* ─── Tab 2: Downtime Analysis ───────────────────────────────── */}
      {activeTab === 'downtime' && (
        <div style={{ display:'flex', flexDirection:'column', gap:sp.xl }}>
          {/* Summary stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:sp.xl }}>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--danger) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--danger)' }}><AlertTriangle size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Total Downtime')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{totalDowntime} min</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--warning) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--warning)' }}><Clock size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Avg Duration')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{(downtimeRecords.length > 0 ? totalDowntime / downtimeRecords.length : 0).toFixed(0)} min</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--accent) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><BarChart3 size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Events')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{downtimeRecords.length}</span></div>
            </div>
          </div>

          <Panel>
            <div style={{ overflowX:'auto' }}>
              <table className="responsive-card-table" style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ borderBottom:'1px solid var(--border)' }}>
                    {['Date','Work Center','Reason','Duration (min)','Category','Notes',''].map(h => <th key={h} style={{...th, padding:`${sp.lg}px ${sp.xl}px`}}>{t(h)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredDowntime.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign:'center', padding:sp['5xl'], color:'var(--text-muted)' }}>{t('No downtime records found')}</td></tr>
                  ) : filteredDowntime.map(record => (
                    <tr key={record.id} style={{ borderBottom:'1px solid var(--border)', transition:'background .15s', cursor:'pointer' }}
                        onClick={() => { setSelectedDowntime(record); setShowDowntimeModal(true); }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='var(--bg-card-hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontFamily:'var(--font-mono)', fontSize:fs.sm }}>{record.date}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><strong>{record.workCenter}</strong></td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}>{record.reason}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontWeight:600 }}>{record.duration}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><span style={{ fontSize:fs.xs, fontWeight:700, padding:`${sp.xs}px ${sp.md}px`, borderRadius:br.sm, background:'color-mix(in srgb, var(--accent) 10%, transparent)', color:'var(--accent)' }}>{record.category}</span></td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontSize:fs.sm, color:'var(--text-secondary)', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{record.notes}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><Eye size={14} style={{ color:'var(--text-muted)' }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* ─── Tab 3: Production KPIs ─────────────────────────────────── */}
      {activeTab === 'kpis' && (
        <div style={{ display:'flex', flexDirection:'column', gap:sp.xl }}>
          {/* KPI metrics cards */}
<div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:sp.xl }}>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--accent) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><BarChart3 size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Total Produced')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.totalProduced.toLocaleString()}</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--success) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--success)' }}><CheckCircle size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Good Units')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.goodUnits.toLocaleString()}</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--danger) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--danger)' }}><XCircle size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Reject Units')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.rejectUnits.toLocaleString()}</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--warning) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--warning)' }}><TrendingDown size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Reject Rate')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.rejectRate}%</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--success) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--success)' }}><TrendingUp size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Yield')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.yieldPercent}%</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--accent) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><Activity size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('First Pass Yield')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.firstPassYield}%</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--accent) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><Target size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Throughput')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.throughput} u/hr</span></div>
            </div>
            <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:`${sp['2xl']}px`, display:'flex', alignItems:'center', gap:sp.xl }}>
              <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--text-muted) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text-muted)' }}><Clock size={22} /></div>
              <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Cycle Time')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{presetKPI.cycleTime} min</span></div>
            </div>
          </div>

          {/* Recent shifts table */}
          <Panel>
            <div style={{ padding:`${sp.lg}px ${sp.xl}px`, borderBottom:'1px solid var(--border)', fontWeight:600, fontSize:fs.lg, display:'flex', alignItems:'center', gap:sp.md }}>
              <Clock size={16} style={{ color:'var(--accent)' }} />
              {t('Recent Shifts')}
            </div>
            <div style={{ overflowX:'auto' }}>
              <table className="responsive-card-table" style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ borderBottom:'1px solid var(--border)' }}>
                    {['Date','Shift','Work Center','Produced','Good','Reject','OEE %'].map(h => <th key={h} style={{...th, padding:`${sp.lg}px ${sp.xl}px`}}>{t(h)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredShifts.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign:'center', padding:sp['5xl'], color:'var(--text-muted)' }}>{t('No shift data found')}</td></tr>
                  ) : filteredShifts.map(record => (
                    <tr key={record.id} style={{ borderBottom:'1px solid var(--border)', transition:'background .15s' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='var(--bg-card-hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontFamily:'var(--font-mono)', fontSize:fs.sm }}>{record.date}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><span style={{ fontSize:fs.xs, fontWeight:700, padding:`${sp.xs}px ${sp.md}px`, borderRadius:br.sm, background:'color-mix(in srgb, var(--accent) 10%, transparent)', color:'var(--accent)' }}>{record.shift}</span></td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px` }}><strong>{record.workCenter}</strong></td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontWeight:600 }}>{record.produced.toLocaleString()}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, color:'var(--success)', fontWeight:600 }}>{record.good.toLocaleString()}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, color:'var(--danger)', fontWeight:600 }}>{record.reject.toLocaleString()}</td>
                      <td style={{ padding:`${sp.lg}px ${sp.xl}px`, fontWeight:700, color: oeeColor(record.oee) }}>{record.oee.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* ─── Modal: Downtime Detail ────────────────────────────────── */}
      {showDowntimeModal && selectedDowntime && (
        <Modal title={t('Downtime Details')} onClose={() => { setShowDowntimeModal(false); setSelectedDowntime(null); }}>
          <div style={{ display:'flex', flexDirection:'column', gap:sp.xl }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:sp.xl }}>
              <div><Field label={t('Date')}><div style={{ fontSize:fs.xl, fontWeight:600 }}>{selectedDowntime.date}</div></Field></div>
              <div><Field label={t('Work Center')}><div style={{ fontSize:fs.xl, fontWeight:600 }}>{selectedDowntime.workCenter}</div></Field></div>
              <div><Field label={t('Duration')}><div style={{ fontSize:fs.xl, fontWeight:600 }}>{selectedDowntime.duration} min</div></Field></div>
              <div><Field label={t('Category')}><span style={{ fontSize:fs.xs, fontWeight:700, padding:`${sp.xs}px ${sp.md}px`, borderRadius:br.sm, background:'color-mix(in srgb, var(--accent) 10%, transparent)', color:'var(--accent)' }}>{selectedDowntime.category}</span></Field></div>
            </div>
            <div><Field label={t('Reason')}><div style={{ fontSize:fs.lg, fontWeight:600 }}>{selectedDowntime.reason}</div></Field></div>
            <div><Field label={t('Notes')}><p style={{ color:'var(--text-secondary)', margin:0 }}>{selectedDowntime.notes}</p></Field></div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:sp.xl }}>
              <div><Field label={t('Operator')}><span style={{ fontWeight:600 }}>{selectedDowntime.operator}</span></Field></div>
              <div><Field label={t('Shift')}><span style={{ fontWeight:600 }}>{selectedDowntime.shift}</span></Field></div>
            </div>
            <div style={{ display:'flex', justifyContent:'flex-end' }}>
              <Button variant="secondary" onClick={() => { setShowDowntimeModal(false); setSelectedDowntime(null); }}>{t('Close')}</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ─── Modal: Log Downtime ───────────────────────────────────── */}
      {showLogDowntime && (
        <Modal title={t('Log Downtime')} onClose={() => { setShowLogDowntime(false); resetDowntimeForm(); }}>
          <form onSubmit={(e) => { e.preventDefault(); submitDowntime(); }} style={{ display:'flex', flexDirection:'column', gap:sp.xl }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:sp.lg }}>
              <Field label={t('Date')}><input type="date" value={fDate} onChange={e => setFDate(e.target.value)} required style={{...controlStyle}} /></Field>
              <Field label={t('Work Center')}>
                <select value={fWorkCenter} onChange={e => setFWorkCenter(e.target.value)} style={{...controlStyle}}>
                  {workCenters.filter(w => w !== 'All').map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </Field>
              <Field label={t('Duration (min)')}><input type="number" value={fDuration} onChange={e => setFDuration(Number(e.target.value))} min={1} required style={{...controlStyle}} /></Field>
              <Field label={t('Category')}>
                <select value={fCategory} onChange={e => setFCategory(e.target.value)} style={{...controlStyle}}>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label={t('Operator')}><input value={fOperator} onChange={e => setFOperator(e.target.value)} placeholder="e.g. Rajesh K." style={{...controlStyle}} /></Field>
              <Field label={t('Shift')}>
                <select value={fShift} onChange={e => setFShift(e.target.value)} style={{...controlStyle}}>
                  {shifts.filter(s => s !== 'All').map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
            </div>
            <Field label={t('Reason')}><input value={fReason} onChange={e => setFReason(e.target.value)} required placeholder="Describe the downtime reason" style={{...controlStyle}} /></Field>
            <Field label={t('Notes')}><textarea value={fNotes} onChange={e => setFNotes(e.target.value)} rows={3} style={{...controlStyle, width:'100%', resize:'vertical'}} /></Field>
            <div style={{ display:'flex', justifyContent:'flex-end', gap:sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowLogDowntime(false); resetDowntimeForm(); }}>{t('Cancel')}</Button>
              <Button type="submit">{t('Log Downtime')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
