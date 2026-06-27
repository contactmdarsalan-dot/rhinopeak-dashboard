'use client';
import { useMemo, useState, useEffect, useCallback } from 'react';
import {
  BarChart3, TrendingUp, TrendingDown, CheckCircle, Clock,
  Activity, Target, Grid3x3, DollarSign, RefreshCw, ZoomIn,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';
import { Panel, controlStyle, Badge, ProgressBar, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import { listOEEMetricsInBackend, listWorkCentersInBackend, getOEESummaryInBackend } from '@/lib/api';

interface OverviewCard {
  label: string; value: string; sub: string; icon: React.ReactNode; color: string; trend: 'up' | 'down' | 'neutral';
}

interface WorkCenterPerf {
  name: string; produced: number; oee: number; downtime: number; throughput: number; yield: number; utilization: number;
}

interface TrendPoint {
  label: string; value: number;
}

const presetOverview: OverviewCard[] = [
  { label: 'Total Produced', value: '12,450', sub: 'Units this period', icon: <BarChart3 size={22} />, color: 'var(--accent)', trend: 'up' },
  { label: 'OEE', value: '77.5%', sub: 'Overall Equipment Effectiveness', icon: <Activity size={22} />, color: 'var(--accent)', trend: 'up' },
  { label: 'Yield', value: '97.1%', sub: 'First-pass yield rate', icon: <CheckCircle size={22} />, color: 'var(--success)', trend: 'up' },
  { label: 'Rejection Rate', value: '2.9%', sub: 'Scrap / Total produced', icon: <TrendingDown size={22} />, color: 'var(--danger)', trend: 'down' },
  { label: 'Utilization', value: '85.3%', sub: 'Overall capacity utilization', icon: <Target size={22} />, color: 'var(--info)', trend: 'up' },
  { label: 'On-Time Delivery', value: '92.8%', sub: 'Orders delivered on schedule', icon: <Clock size={22} />, color: 'var(--success)', trend: 'up' },
];

const presetTrend: TrendPoint[] = [
  { label: 'Wk 1', value: 1850 }, { label: 'Wk 2', value: 2100 }, { label: 'Wk 3', value: 1980 },
  { label: 'Wk 4', value: 2320 }, { label: 'Wk 5', value: 2450 }, { label: 'Wk 6', value: 2200 },
  { label: 'Wk 7', value: 2680 }, { label: 'Wk 8', value: 2520 },
];

const presetPrevTrend: TrendPoint[] = [
  { label: 'Wk 1', value: 1720 }, { label: 'Wk 2', value: 1900 }, { label: 'Wk 3', value: 1850 },
  { label: 'Wk 4', value: 2100 }, { label: 'Wk 5', value: 2050 }, { label: 'Wk 6', value: 2150 },
  { label: 'Wk 7', value: 2300 }, { label: 'Wk 8', value: 2280 },
];

const presetWorkCenters: WorkCenterPerf[] = [
  { name: 'Assembly Line 1', produced: 4200, oee: 85.2, downtime: 185, throughput: 185, yield: 97.8, utilization: 92 },
  { name: 'Assembly Line 2', produced: 3800, oee: 76.4, downtime: 240, throughput: 165, yield: 99.1, utilization: 88 },
  { name: 'CNC Machining', produced: 2600, oee: 72.8, downtime: 195, throughput: 90, yield: 99.3, utilization: 78 },
  { name: 'Welding Station', produced: 1800, oee: 68.3, downtime: 210, throughput: 75, yield: 99.8, utilization: 85 },
  { name: 'Painting Booth', produced: 2200, oee: 81.9, downtime: 120, throughput: 95, yield: 99.5, utilization: 70 },
  { name: 'Packaging', produced: 4500, oee: 79.6, downtime: 90, throughput: 200, yield: 99.7, utilization: 65 },
];

type Tab = 'overview' | 'trend' | 'heatmap';

export function ProductionBiPage() {
  const { settings } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);

  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [chartMetric, setChartMetric] = useState<'produced' | 'oee'>('produced');
  const [biLoading, setBiLoading] = useState(true);
  const [biError, setBiError] = useState<string | null>(null);
  const [drillDownWc, setDrillDownWc] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [overview, setOverview] = useState<OverviewCard[]>(presetOverview);
  const [workCenters, setWorkCenters] = useState<WorkCenterPerf[]>(presetWorkCenters);
  const [trend, setTrend] = useState<TrendPoint[]>(presetTrend);
  const [prevTrend, setPrevTrend] = useState<TrendPoint[]>(presetPrevTrend);

  const maxTrend = useMemo(() => {
    const all = [...trend.map(p => p.value), ...prevTrend.map(p => p.value)];
    return all.length ? Math.max(...all) : 1;
  }, [trend, prevTrend]);

  const drillDownData = useMemo(() => {
    if (!drillDownWc) return null;
    const wc = workCenters.find(w => w.name === drillDownWc);
    if (!wc) return null;
    return [
      { metric: 'Total Produced', value: wc.produced, fill: 'var(--accent)' },
      { metric: 'OEE %', value: Math.round(wc.oee), fill: 'var(--success)' },
      { metric: 'Downtime (min)', value: wc.downtime, fill: 'var(--danger)' },
      { metric: 'Throughput', value: wc.throughput, fill: 'var(--info)' },
      { metric: 'Yield %', value: Math.round(wc.yield), fill: 'var(--warning)' },
      { metric: 'Utilization %', value: wc.utilization, fill: 'var(--accent)' },
    ];
  }, [drillDownWc, workCenters]);

  const fetchBiData = useCallback(async (from: string, to: string) => {
    setBiLoading(true);
    setBiError(null);
    try {
      const [oeeRes, wcRes, summaryRes] = await Promise.all([
        listOEEMetricsInBackend({ dateFrom: from, dateTo: to }),
        listWorkCentersInBackend(),
        getOEESummaryInBackend(from, to),
      ]);
      if (oeeRes?.oeeMetrics?.length) {
        const pts: TrendPoint[] = oeeRes.oeeMetrics.map((d, i) => ({
          label: d.workCenterName ?? `Wk ${i + 1}`,
          value: d.totalPieces ?? 0,
        }));
        if (pts.length) setTrend(pts);
        setWorkCenters(oeeRes.oeeMetrics.map((d) => ({
          name: d.workCenterName ?? 'Unknown',
          produced: d.totalPieces ?? 0,
          oee: d.oee ?? 0,
          downtime: 0,
          throughput: 0,
          yield: d.goodPieces && d.totalPieces ? Math.round((d.goodPieces / d.totalPieces) * 1000) / 10 : 0,
          utilization: 0,
        })));
      }
      if (summaryRes) {
        setOverview(prev => prev.map((card) => {
          const s = summaryRes;
          const map: Record<string, string> = {
            'Total Produced': s.totalGoodPieces?.toLocaleString() ?? card.value,
            'OEE': s.overallOEE != null ? s.overallOEE.toFixed(1) + '%' : card.value,
            'Quality': s.quality != null ? s.quality.toFixed(1) + '%' : card.value,
          };
          return { ...card, value: map[card.label] ?? card.value };
        }));
      }
    } catch (err: unknown) {
      console.error('Failed to fetch BI data:', err);
      setBiError(err instanceof Error ? err.message : 'Failed to load production BI data');
    } finally {
      setBiLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchBiData(dateFrom, dateTo); }, [fetchBiData, dateFrom, dateTo]);

  const oeeTone = (val: number): 'success' | 'accent' | 'warning' | 'danger' =>
    val >= 85 ? 'success' : val >= 75 ? 'accent' : val >= 60 ? 'warning' : 'danger';

  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding: `${sp.md}px ${sp.xl}px`, fontSize: fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius: br.md, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: sp.sm, transition: 'all .15s',
  });

  const tabHeader = (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, marginBottom: sp.xl, flexWrap: 'wrap', background: 'var(--bg-table)', padding: sp.sm, borderRadius: br.xl, border: '1px solid var(--border)', width: 'fit-content' }}>
      <button style={tabStyle('overview')} onClick={() => setActiveTab('overview')}><BarChart3 size={14} /> {t('Production Overview')}</button>
      <button style={tabStyle('trend')} onClick={() => setActiveTab('trend')}><TrendingUp size={14} /> {t('Trend Analysis')}</button>
      <button style={tabStyle('heatmap')} onClick={() => setActiveTab('heatmap')}><Grid3x3 size={14} /> {t('Capacity Heatmap')}</button>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('Production BI')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Production KPIs, trend analysis, capacity utilization, and performance dashboards')}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, flexWrap: 'wrap' }}>
          <label style={{ fontSize: fs.sm, color: 'var(--text-secondary)' }}>{t('From')}:</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            style={{ ...controlStyle, width: 140, fontSize: fs.sm }} />
          <label style={{ fontSize: fs.sm, color: 'var(--text-secondary)' }}>{t('To')}:</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            style={{ ...controlStyle, width: 140, fontSize: fs.sm }} />
          <button onClick={() => fetchBiData(dateFrom, dateTo)}
            style={{ ...controlStyle, display: 'flex', alignItems: 'center', gap: sp.sm, cursor: 'pointer' }}>
            <RefreshCw size={14} /> {t('Refresh')}
          </button>
        </div>
      </div>

      {biError && (
        <div style={{ background: 'color-mix(in srgb, var(--danger) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 30%, transparent)', borderRadius: br.xl, padding: `${sp.lg}px`, color: 'var(--danger)', fontSize: fs.sm }}>
          {biError}
        </div>
      )}
      {biLoading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, padding: `${sp.sm}px 0`, color: 'var(--text-muted)', fontSize: fs.sm }}>
          <RefreshCw size={14} className="animate-spin" /> {t('Loading')}...
        </div>
      )}

      {/* Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
        {overview.map(card => (
          <div key={card.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
            <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, ' + card.color + ' 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: card.color }}>{card.icon}</div>
            <div style={{ flex: 1 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t(card.label)}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}>
                <span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, lineHeight: 1.1 }}>{card.value}</span>
                {card.trend === 'up' ? <TrendingUp size={14} style={{ color: 'var(--success)' }} /> : card.trend === 'down' ? <TrendingDown size={14} style={{ color: 'var(--danger)' }} /> : null}
              </div>
              <span style={{ color: 'var(--text-secondary)', fontSize: fs.xs }}>{card.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {tabHeader}

      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          {/* Period-over-Period */}
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <BarChart3 size={16} style={{ color: 'var(--accent)' }} />
              {t('Period-over-Period')}
            </div>
            <div style={{ padding: sp.xl }}>
              <div style={{ display: 'flex', gap: sp['3xl'], alignItems: 'flex-end', marginBottom: sp.xl }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: sp.md }}>
                  <span style={{ fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)' }}>{t('Metric')}:</span>
                  <select value={chartMetric} onChange={e => setChartMetric(e.target.value as 'produced' | 'oee')} style={{ ...controlStyle, width: 160 }}>
                    <option value="produced">{t('Total Produced')}</option>
                    <option value="oee">OEE %</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.xl }}>
                <div style={{ background: 'var(--bg-table)', borderRadius: br.xl, padding: `${sp.lg}px ${sp.xl}px` }}>
                  <div style={{ fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', marginBottom: sp.sm }}>{t('This Period')}</div>
                  <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--accent)' }}>
                    {chartMetric === 'produced' ? trend.reduce((s, p) => s + p.value, 0).toLocaleString() : '77.5%'}
                  </div>
                  <div style={{ fontSize: fs.xs, color: 'var(--text-secondary)' }}>
                    <TrendingUp size={12} style={{ display: 'inline', marginRight: sp.sm, color: 'var(--success)' }} />
                    +8.2% {t('vs last period')}
                  </div>
                </div>
                <div style={{ background: 'var(--bg-table)', borderRadius: br.xl, padding: `${sp.lg}px ${sp.xl}px` }}>
                  <div style={{ fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', marginBottom: sp.sm }}>{t('Previous Period')}</div>
                  <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--text-primary)' }}>
                    {chartMetric === 'produced' ? prevTrend.reduce((s, p) => s + p.value, 0).toLocaleString() : '71.6%'}
                  </div>
                </div>
              </div>
            </div>
          </Panel>

          {/* Work Center Performance */}
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <Activity size={16} style={{ color: 'var(--accent)' }} />
              {t('Work Center Performance')}
              {drillDownWc && (
                <button onClick={() => setDrillDownWc(null)}
                  style={{ marginLeft: 'auto', ...controlStyle, display: 'flex', alignItems: 'center', gap: sp.sm, cursor: 'pointer', fontSize: fs.sm }}>
                  {t('Back to Overview')}
                </button>
              )}
            </div>
            {drillDownWc && drillDownData ? (
              <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.xl }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: sp.md }}>
                  <ZoomIn size={18} style={{ color: 'var(--accent)' }} />
                  <span style={{ fontWeight: 700, fontSize: fs.lg }}>{drillDownWc} — {t('Drill-down')}</span>
                </div>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={drillDownData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: fs.md }} />
                    <YAxis dataKey="metric" type="category" tick={{ fill: 'var(--text-primary)', fontSize: fs.md }} width={150} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {drillDownData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      {[t('Work Center'), t('Total Produced'), 'OEE %', t('Downtime') + ' (min)', t('Throughput'), t('Yield')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {workCenters.map(wc => (
                      <tr key={wc.name} style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
                        onClick={() => setDrillDownWc(wc.name)}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{wc.name}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{wc.produced.toLocaleString()}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                          <Badge tone={oeeTone(wc.oee)}>{wc.oee.toFixed(1)}%</Badge>
                        </td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, color: wc.downtime > 180 ? 'var(--danger)' : 'var(--text-primary)' }}>{wc.downtime}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{wc.throughput} u/hr</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, color: 'var(--success)', fontWeight: 600 }}>{wc.yield.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      )}

      {activeTab === 'trend' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <TrendingUp size={16} style={{ color: 'var(--accent)' }} />
              {t('Production Trend')}
            </div>
            <div style={{ padding: sp.xl }}>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trend.map((p, i) => ({ label: p.label, current: p.value, previous: prevTrend[i]?.value ?? 0 }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-secondary)', fontSize: fs.md }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: fs.md }} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md }}
                    labelStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
                  />
                  <Legend />
                  <Bar dataKey="previous" fill="color-mix(in srgb, var(--text-muted) 30%, transparent)" name={t('Previous Period')} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="current" fill="var(--accent)" name={t('This Period')} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          {/* Period comparison table */}
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <DollarSign size={16} style={{ color: 'var(--accent)' }} />
              {t('Period-over-Period')} {t('Comparison')}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Metric'), t('This Period'), t('Previous Period'), t('Variance'), ''].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { metric: t('Total Produced'), current: 18450, prev: 16350, fmt: (v: number) => v.toLocaleString() },
                    { metric: 'OEE %', current: 77.5, prev: 71.6, fmt: (v: number) => v.toFixed(1) + '%' },
                    { metric: t('Yield'), current: 97.1, prev: 96.3, fmt: (v: number) => v.toFixed(1) + '%' },
                    { metric: t('Rejection Rate'), current: 2.9, prev: 3.7, fmt: (v: number) => v.toFixed(1) + '%' },
                    { metric: t('Throughput') + ' (u/hr)', current: 185, prev: 172, fmt: (v: number) => v.toString() },
                  ].map(row => {
                    const fav = row.current >= row.prev;
                    const pct = row.prev > 0 ? ((row.current - row.prev) / row.prev * 100) : 0;
                    return (
                      <tr key={row.metric} style={{ borderBottom: '1px solid var(--border)' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{row.metric}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{row.fmt(row.current)}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{row.fmt(row.prev)}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600, color: fav ? 'var(--success)' : 'var(--danger)' }}>
                          {fav ? '+' : ''}{pct.toFixed(1)}%
                        </td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                          {fav ? <TrendingUp size={14} style={{ color: 'var(--success)' }} /> : <TrendingDown size={14} style={{ color: 'var(--danger)' }} />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'heatmap' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <Grid3x3 size={16} style={{ color: 'var(--accent)' }} />
              {t('Capacity Heatmap')}
            </div>
            <div style={{ padding: sp.xl, overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{t('Work Center')}</th>
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                      <th key={d} style={{ ...th, padding: `${sp.md}px ${sp.lg}px`, textAlign: 'center', fontSize: fs.xs }}>{t(d)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {workCenters.map(wc => {
                    const loads = [92, 88, 95, 78, 85, 45].map(v => Math.round(v * (wc.utilization / 100 * 0.9 + 0.1)));
                    return (
                      <tr key={wc.name} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{wc.name}</td>
                        {loads.map((load, i) => {
                          const intensity = load / 100;
                          const r = intensity > 0.8 ? 239 : intensity > 0.6 ? 245 : intensity > 0.4 ? 52 : 34;
                          const g = intensity > 0.8 ? 68 : intensity > 0.6 ? 158 : intensity > 0.4 ? 211 : 197;
                          const b = intensity > 0.8 ? 68 : intensity > 0.6 ? 184 : intensity > 0.4 ? 153 : 94;
                          return (
                            <td key={i} style={{
                              padding: `${sp.md}px ${sp.lg}px`, textAlign: 'center', fontWeight: 700, fontSize: fs.xs,
                              background: `rgba(${r}, ${g}, ${b}, ${intensity * 0.6 + 0.1})`,
                              color: intensity > 0.6 ? 'var(--accent-contrast)' : 'var(--text-primary)',
                            }}>
                              {load}%
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
