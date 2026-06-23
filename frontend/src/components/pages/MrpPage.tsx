'use client';
import { useState } from 'react';
import {
  Calculator, Grid3x3, AlertTriangle, CheckCircle, Clock, BarChart3,
  Package, Truck, Loader,
} from 'lucide-react';
import { Button, Field, Panel, controlStyle, Badge, ProgressBar } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface MRPPeriod {
  period: string; weekStart: string; weekEnd: string;
  grossRequirements: number; scheduledReceipts: number;
  projectedOnHand: number; netRequirements: number; plannedOrderRelease: number;
}

interface MRPComponent {
  componentId: string; componentName: string; qtyPerUnit: number;
  totalRequired: number; onHand: number; netRequirement: number; unit: string;
}

interface CapacityPlan {
  workCenterId: string; workCenterName: string;
  availableHours: number; loadHours: number; utilization: number;
  status: string; workOrderCount: number;
}

const presetProducts = ['STEEL-001 - Steel Beam H-Beam 200', 'PIPE-002 - GI Pipe 2 inch', 'SHEET-003 - Aluminum Sheet 2mm'];

const presetMRPPeriods: MRPPeriod[] = [
  { period: 'W-1', weekStart: '2026-06-01', weekEnd: '2026-06-07', grossRequirements: 500, scheduledReceipts: 200, projectedOnHand: 300, netRequirements: 0, plannedOrderRelease: 0 },
  { period: 'W-2', weekStart: '2026-06-08', weekEnd: '2026-06-14', grossRequirements: 600, scheduledReceipts: 0, projectedOnHand: -300, netRequirements: 300, plannedOrderRelease: 350 },
  { period: 'W-3', weekStart: '2026-06-15', weekEnd: '2026-06-21', grossRequirements: 550, scheduledReceipts: 350, projectedOnHand: -200, netRequirements: 200, plannedOrderRelease: 250 },
  { period: 'W-4', weekStart: '2026-06-22', weekEnd: '2026-06-28', grossRequirements: 700, scheduledReceipts: 0, projectedOnHand: -450, netRequirements: 450, plannedOrderRelease: 500 },
  { period: 'W-5', weekStart: '2026-06-29', weekEnd: '2026-07-05', grossRequirements: 650, scheduledReceipts: 500, projectedOnHand: -150, netRequirements: 150, plannedOrderRelease: 200 },
];

const presetComponents: MRPComponent[] = [
  { componentId: 'RAW-001', componentName: 'Steel Plate 8mm', qtyPerUnit: 2.5, totalRequired: 4500, onHand: 3200, netRequirement: 1300, unit: 'kg' },
  { componentId: 'RAW-002', componentName: 'Welding Electrode', qtyPerUnit: 0.5, totalRequired: 900, onHand: 1200, netRequirement: 0, unit: 'pcs' },
  { componentId: 'RAW-003', componentName: 'Paint Primer', qtyPerUnit: 0.1, totalRequired: 180, onHand: 95, netRequirement: 85, unit: 'ltr' },
  { componentId: 'RAW-004', componentName: 'Packing Straps', qtyPerUnit: 2, totalRequired: 3600, onHand: 500, netRequirement: 3100, unit: 'm' },
];

const presetCapacity: CapacityPlan[] = [
  { workCenterId: 'WC-001', workCenterName: 'Assembly Line 1', availableHours: 160, loadHours: 175, utilization: 109.4, status: 'Overloaded', workOrderCount: 8 },
  { workCenterId: 'WC-002', workCenterName: 'CNC Machining', availableHours: 160, loadHours: 145, utilization: 90.6, status: 'At Risk', workOrderCount: 6 },
  { workCenterId: 'WC-003', workCenterName: 'Welding Station', availableHours: 120, loadHours: 130, utilization: 108.3, status: 'Overloaded', workOrderCount: 5 },
  { workCenterId: 'WC-004', workCenterName: 'Painting Booth', availableHours: 120, loadHours: 85, utilization: 70.8, status: 'Normal', workOrderCount: 4 },
  { workCenterId: 'WC-005', workCenterName: 'Packaging', availableHours: 160, loadHours: 110, utilization: 68.8, status: 'Normal', workOrderCount: 7 },
];

const presetRequisitions = [
  { component: 'Steel Plate 8mm', qty: 1300, unit: 'kg', onOrder: false, priority: 'High' },
  { component: 'Paint Primer', qty: 85, unit: 'ltr', onOrder: true, poRef: 'PO-2026-0421', priority: 'Medium' },
  { component: 'Packing Straps', qty: 3100, unit: 'm', onOrder: false, priority: 'High' },
];

type Tab = 'mrp' | 'capacity';

export function MrpPage() {
  const { settings } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);

  const [activeTab, setActiveTab] = useState<Tab>('mrp');
  const [selProduct, setSelProduct] = useState(presetProducts[0]);
  const [demandQty, setDemandQty] = useState(3000);
  const [horizonWeeks, setHorizonWeeks] = useState(5);

  const utilizationTone = (val: number): 'success' | 'accent' | 'warning' | 'danger' =>
    val >= 100 ? 'danger' : val >= 85 ? 'warning' : val >= 70 ? 'accent' : 'success';

  const statusTone = (status: string): 'danger' | 'warning' | 'success' => {
    if (status === 'Overloaded') return 'danger';
    if (status === 'At Risk') return 'warning';
    return 'success';
  };

  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding: `${sp.md}px ${sp.xl}px`, fontSize: fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius: br.md, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: sp.md, transition: 'all .15s',
  });

  const tabHeader = (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, marginBottom: sp.xl, flexWrap: 'wrap', background: 'var(--bg-card)', padding: sp.sm, borderRadius: br.xl, border: '1px solid var(--border)', width: 'fit-content' }}>
      <button style={tabStyle('mrp')} onClick={() => setActiveTab('mrp')}><Calculator size={14} /> {t('MRP Calculation')}</button>
      <button style={tabStyle('capacity')} onClick={() => setActiveTab('capacity')}><Grid3x3 size={14} /> {t('Capacity Planning')}</button>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('MRP Planning')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: '4px 0 0' }}>{t('Material requirements planning, capacity planning, and purchase requisition generation')}</p>
        </div>
      </div>

      {/* Input controls */}
      <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'flex-end', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp.lg}px ${sp.xl}px` }}>
        <Field label={t('Select Product')}>
          <select value={selProduct} onChange={e => setSelProduct(e.target.value)} style={{ ...controlStyle, width: 280 }}>
            {presetProducts.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field label={t('Demand Quantity')}>
          <input type="number" value={demandQty} onChange={e => setDemandQty(Number(e.target.value))} min={1} style={{ ...controlStyle, width: 140 }} />
        </Field>
        <Field label={t('Horizon (Weeks)')}>
          <input type="number" value={horizonWeeks} onChange={e => setHorizonWeeks(Number(e.target.value))} min={1} max={52} style={{ ...controlStyle, width: 120 }} />
        </Field>
        <Button><Calculator size={14} /> {t('Calculate MRP')}</Button>
      </div>

      {tabHeader}

      {activeTab === 'mrp' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          {/* Summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--accent) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}><Package size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Demand Quantity')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{demandQty.toLocaleString()}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--warning) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}><AlertTriangle size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Net Requirements')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{presetMRPPeriods.reduce((s, p) => s + p.netRequirements, 0).toLocaleString()}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--success) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--success)' }}><CheckCircle size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Components')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{presetComponents.length}</span></div>
            </div>
          </div>

          {/* Time-phased grid */}
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <Clock size={16} style={{ color: 'var(--accent)' }} />
              {t('Gross Requirements')} — {t('Horizon (Weeks)')}: {horizonWeeks} {t('weeks')}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Period'), t('Week Start'), t('Week End'), t('Gross Requirements'), t('Scheduled Receipts'), t('Projected On Hand'), t('Net Requirements'), t('Planned Order Release')].map(h => <th key={h} style={{ ...th, padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {presetMRPPeriods.map(p => {
                    const hasIssue = p.netRequirements > 0;
                    return (
                      <tr key={p.period} style={{ borderBottom: '1px solid var(--border)', background: hasIssue ? 'color-mix(in srgb, var(--warning) 4%, transparent)' : 'transparent' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = hasIssue ? 'color-mix(in srgb, var(--warning) 4%, transparent)' : 'transparent'}>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontWeight: 600 }}>{p.period}</td>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{p.weekStart}</td>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{p.weekEnd}</td>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontWeight: 600 }}>{p.grossRequirements.toLocaleString()}</td>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, color: 'var(--success)', fontWeight: 600 }}>{p.scheduledReceipts > 0 ? p.scheduledReceipts.toLocaleString() : '—'}</td>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontWeight: 600, color: p.projectedOnHand < 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
                          {p.projectedOnHand.toLocaleString()}
                        </td>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontWeight: 700, color: hasIssue ? 'var(--danger)' : 'var(--text-primary)' }}>
                          {p.netRequirements > 0 ? p.netRequirements.toLocaleString() : '—'}
                        </td>
                        <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontWeight: 700, color: 'var(--accent)' }}>
                          {p.plannedOrderRelease > 0 ? p.plannedOrderRelease.toLocaleString() : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Component requirements */}
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <Package size={16} style={{ color: 'var(--accent)' }} />
              {t('Component Requirements')}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Component'), t('Qty per Unit'), t('Total Required'), t('On Hand'), t('Net Requirement'), t('Unit')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {presetComponents.map(c => {
                    const hasShortage = c.netRequirement > 0;
                    return (
                      <tr key={c.componentId} style={{ borderBottom: '1px solid var(--border)' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{c.componentName}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{c.qtyPerUnit}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{c.totalRequired.toLocaleString()}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, color: c.onHand > 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{c.onHand.toLocaleString()}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700, color: hasShortage ? 'var(--danger)' : 'var(--success)' }}>
                          {hasShortage ? c.netRequirement.toLocaleString() : '—'}
                          {hasShortage && <span style={{ marginLeft: sp.md }}><Badge tone="danger">{t('Short')}</Badge></span>}
                        </td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, color: 'var(--text-muted)' }}>{c.unit}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Purchase requisitions */}
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <Truck size={16} style={{ color: 'var(--accent)' }} />
              {t('Purchase Requisitions')}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Component'), t('Quantity'), t('Unit'), t('Already on Order'), 'PO Ref', t('Priority')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {presetRequisitions.map((r, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{r.component}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{r.qty.toLocaleString()}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{r.unit}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                        {r.onOrder
                          ? <Badge tone="success">{t('Already on Order')}</Badge>
                          : <Badge tone="danger">{t('Open')}</Badge>}
                      </td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{r.onOrder ? r.poRef : '—'}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                        <Badge tone={r.priority === 'High' ? 'danger' : r.priority === 'Medium' ? 'warning' : 'success'}>{r.priority}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'capacity' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          {/* Capacity summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--accent) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}><Grid3x3 size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Work Centers')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{presetCapacity.length}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--danger) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--danger)' }}><AlertTriangle size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Overloaded')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{presetCapacity.filter(c => c.status === 'Overloaded').length}</span></div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
              <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--warning) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}><Clock size={22} /></div>
              <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('At Risk')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{presetCapacity.filter(c => c.status === 'At Risk').length}</span></div>
            </div>
          </div>

          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Work Center'), t('Available Hours'), t('Load Hours'), t('Utilization'), t('Status'), t('Work Orders')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {presetCapacity.map(wc => (
                    <tr key={wc.workCenterId} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{wc.workCenterName}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{wc.availableHours}h</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{wc.loadHours}h</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, minWidth: 160 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: sp.md }}>
                          <ProgressBar value={wc.utilization} tone={utilizationTone(wc.utilization)} />
                          <span style={{ fontWeight: 700, fontSize: fs.sm, color: utilizationTone(wc.utilization) === 'danger' ? 'var(--danger)' : utilizationTone(wc.utilization) === 'warning' ? 'var(--warning)' : 'var(--text-primary)' }}>
                            {wc.utilization.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                        <Badge tone={statusTone(wc.status)}>{t(wc.status)}</Badge>
                      </td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{wc.workOrderCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Load vs available visual */}
          <Panel>
            <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <BarChart3 size={16} style={{ color: 'var(--accent)' }} />
              {t('Load vs Available')}
            </div>
            <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.xl }}>
              {presetCapacity.map(wc => {
                const pct = Math.min((wc.loadHours / wc.availableHours) * 100, 150);
                const isOver = pct > 100;
                return (
                  <div key={wc.workCenterId}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: fs.sm, marginBottom: sp.sm }}>
                      <span style={{ fontWeight: 600 }}>{wc.workCenterName}</span>
                      <span style={{ color: isOver ? 'var(--danger)' : 'var(--text-secondary)' }}>
                        {wc.loadHours}h / {wc.availableHours}h
                      </span>
                    </div>
                    <div style={{ position: 'relative', height: sp['3xl'], background: 'var(--bg-card)', borderRadius: br.sm, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: Math.min(pct, 100) + '%', background: 'var(--success)', borderRadius: br.sm, transition: 'width 0.3s' }} />
                      {isOver && (
                        <div style={{ position: 'absolute', right: 0, top: 0, height: '100%', width: (pct - 100) + '%', background: 'var(--danger)', borderRadius: br.sm, opacity: 0.7 }} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
