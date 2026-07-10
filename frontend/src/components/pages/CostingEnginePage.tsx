'use client';
import { useMemo, useState } from 'react';
import {
  DollarSign, BarChart3, TrendingUp, TrendingDown, PieChart, Percent,
  Calculator, CheckCircle, XCircle, AlertTriangle, Divide,
} from 'lucide-react';
import { Button, Field, Panel, controlStyle, Badge, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface MarginalData {
  productId: string; productName: string; version: string;
  directMaterials: number; directLabor: number; variableOverhead: number; fixedOverhead: number;
  variableCost: number; fixedCost: number; totalCost: number; sellingPrice: number;
  contributionMargin: number; contributionRatio: number;
  periodFixedCosts?: number; breakEvenUnits?: number; breakEvenRevenue?: number; marginOfSafety?: string;
}

interface AbsorptionData {
  productId: string; productName: string;
  directMaterials: number; directLabor: number; variableOverhead: number; fixedOverhead: number;
  overheadRate: number; absorbedOverhead: number; totalAbsorptionCost: number;
  underOverAbsorption: number; sellingPrice: number; profitPerUnit: number;
}

interface VarianceData {
  productId: string; productName: string; period: string;
  standard: { materialCost: number; laborCost: number; variableOverhead: number; fixedOverhead: number; totalCost: number };
  actual: { materialCost: number; laborCost: number; overheadCost: number; totalCost: number };
  variances: { materialVariance: number; laborVariance: number; overheadVariance: number; totalVariance: number; favorable: boolean };
  variancePercent: number;
}

interface ScrapData {
  totalProduced: number; totalRejected: number; standardCostPerUnit: number;
  scrapValue: number; scrapRate: number; yieldVariance: number; expectedYield: number; actualYield: number;
}

interface ByproductData {
  productName: string; byproductValue: number; netProductionCost: number;
  costReduction: number; totalCost: number; variableCost: number; fixedCost: number;
}

const presetProducts = ['STEEL-001 - Steel Beam H-Beam 200', 'PIPE-002 - GI Pipe 2 inch', 'SHEET-003 - Aluminum Sheet 2mm', 'ROD-004 - TMT Rod 16mm'];

const presetMarginal: MarginalData = {
  productId: 'STEEL-001', productName: 'Steel Beam H-Beam 200', version: 'V1.0',
  directMaterials: 4500, directLabor: 1200, variableOverhead: 800, fixedOverhead: 600,
  variableCost: 6500, fixedCost: 600, totalCost: 7100, sellingPrice: 9500,
  contributionMargin: 3000, contributionRatio: 31.58,
  periodFixedCosts: 120000, breakEvenUnits: 40, breakEvenRevenue: 380000, marginOfSafety: '28.9%',
};

const presetAbsorption: AbsorptionData = {
  productId: 'STEEL-001', productName: 'Steel Beam H-Beam 200',
  directMaterials: 4500, directLabor: 1200, variableOverhead: 800, fixedOverhead: 600,
  overheadRate: 85, absorbedOverhead: 1020, totalAbsorptionCost: 7520,
  underOverAbsorption: 420, sellingPrice: 9500, profitPerUnit: 1980,
};

const presetVariance: VarianceData = {
  productId: 'STEEL-001', productName: 'Steel Beam H-Beam 200', period: '2026-06',
  standard: { materialCost: 4500, laborCost: 1200, variableOverhead: 800, fixedOverhead: 600, totalCost: 7100 },
  actual: { materialCost: 4720, laborCost: 1150, overheadCost: 1480, totalCost: 7350 },
  variances: { materialVariance: 220, laborVariance: -50, overheadVariance: 80, totalVariance: 250, favorable: false },
  variancePercent: 3.5,
};

const presetScrap: ScrapData = {
  totalProduced: 5000, totalRejected: 185, standardCostPerUnit: 950,
  scrapValue: 175750, scrapRate: 3.7, yieldVariance: 2.8, expectedYield: 4850, actualYield: 4815,
};

const presetByproduct: ByproductData = {
  productName: 'Steel Beam H-Beam 200', byproductValue: 25000, netProductionCost: 68600,
  costReduction: 25000, totalCost: 7100, variableCost: 6500, fixedCost: 600,
};

type Tab = 'marginal' | 'absorption' | 'variance' | 'breakeven' | 'scrap';

export function CostingEnginePage() {
  const { settings } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);

  const [activeTab, setActiveTab] = useState<Tab>('marginal');
  const [selProduct, setSelProduct] = useState(presetProducts[0]);
  const [overheadRate, setOverheadRate] = useState(85);
  const [periodFixedCosts, setPeriodFixedCosts] = useState(120000);
  const [byproductAmount, setByproductAmount] = useState(25000);

  const marginal = presetMarginal;
  const absorption = presetAbsorption;
  const variance = presetVariance;
  const scrap = presetScrap;
  const byproduct = presetByproduct;

  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding: `${sp.md}px ${sp.xl}px`, fontSize: fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius: br.md, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: sp.md, transition: 'all .15s',
  });

  const tabHeader = (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, marginBottom: sp.xl, flexWrap: 'wrap', background: 'var(--bg-card)', padding: sp.sm, borderRadius: br.xl, border: '1px solid var(--border)', width: 'fit-content' }}>
      <button style={tabStyle('marginal')} onClick={() => setActiveTab('marginal')}><BarChart3 size={14} /> {t('Marginal Costing')}</button>
      <button style={tabStyle('absorption')} onClick={() => setActiveTab('absorption')}><PieChart size={14} /> {t('Absorption Costing')}</button>
      <button style={tabStyle('variance')} onClick={() => setActiveTab('variance')}><Divide size={14} /> {t('Variance Analysis')}</button>
      <button style={tabStyle('breakeven')} onClick={() => setActiveTab('breakeven')}><TrendingUp size={14} /> {t('Break-even Analysis')}</button>
      <button style={tabStyle('scrap')} onClick={() => setActiveTab('scrap')}><AlertTriangle size={14} /> {t('Scrap & By-product Costing')}</button>
    </div>
  );

  const kpiCard = (icon: React.ReactNode, label: string, value: string, sub: string, color: string) => (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
      <div style={{ width: 48, height: 48, borderRadius: br.xl, background: 'color-mix(in srgb, ' + color + ' 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>{icon}</div>
      <div>
        <span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{label}</span>
        <span style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, display: 'block', lineHeight: 1.1 }}>{value}</span>
        <span style={{ color: 'var(--text-secondary)', fontSize: fs.xs }}>{sub}</span>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('Costing Engine')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: '4px 0 0' }}>{t('Marginal costing, absorption costing, variance analysis, and break-even analysis')}</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'center', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp.lg}px ${sp.xl}px` }}>
        <Field label={t('Select Product')}>
          <select value={selProduct} onChange={e => setSelProduct(e.target.value)} style={{ ...controlStyle, width: 280 }}>
            {presetProducts.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
      </div>

      {tabHeader}

      {activeTab === 'marginal' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: sp.xl }}>
            {kpiCard(<DollarSign size={22} />, t('Variable Cost'), 'NPR ' + marginal.variableCost.toLocaleString(), t('Direct Materials') + ' + ' + t('Direct Labor') + ' + ' + t('Variable Overhead'), 'var(--accent)')}
            {kpiCard(<DollarSign size={22} />, t('Fixed Cost'), 'NPR ' + marginal.fixedCost.toLocaleString(), t('Fixed Overhead'), 'var(--warning)')}
            {kpiCard(<BarChart3 size={22} />, t('Contribution Margin'), 'NPR ' + marginal.contributionMargin.toLocaleString(), marginal.contributionRatio.toFixed(1) + '% ' + t('Contribution Ratio'), 'var(--success)')}
            {kpiCard(<DollarSign size={22} />, t('Total Cost'), 'NPR ' + marginal.totalCost.toLocaleString(), t('Selling Price') + ': NPR ' + marginal.sellingPrice.toLocaleString(), 'var(--text-primary)')}
          </div>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Component', t('Amount'), t('Basis')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: t('Direct Materials'), amount: marginal.directMaterials, basis: 'Per unit' },
                    { name: t('Direct Labor'), amount: marginal.directLabor, basis: 'Per unit' },
                    { name: t('Variable Overhead'), amount: marginal.variableOverhead, basis: 'Per unit' },
                    { name: t('Fixed Overhead'), amount: marginal.fixedOverhead, basis: 'Per unit' },
                  ].map(row => (
                    <tr key={row.name} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{row.name}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)' }}>NPR {row.amount.toLocaleString()}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, color: 'var(--text-secondary)' }}>{row.basis}</td>
                    </tr>
                  ))}
                  <tr style={{ background: 'color-mix(in srgb, var(--accent) 6%, transparent)' }}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{t('Total Cost')}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>NPR {marginal.totalCost.toLocaleString()}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'absorption' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'flex', gap: sp.xl, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <Field label={t('Overhead Rate') + ' (%)'}>
              <input type="number" value={overheadRate} onChange={e => setOverheadRate(Number(e.target.value))} min={0} max={500} style={{ ...controlStyle, width: 160 }} />
            </Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: sp.xl }}>
            {kpiCard(<DollarSign size={22} />, t('Absorbed Overhead'), 'NPR ' + absorption.absorbedOverhead.toLocaleString(), t('Overhead Rate') + ': ' + overheadRate + '%', 'var(--accent)')}
            {kpiCard(<Percent size={22} />, t('Under/Over Absorption'), 'NPR ' + absorption.underOverAbsorption.toLocaleString(), absorption.underOverAbsorption > 0 ? t('Unfavorable') : t('Favorable'), absorption.underOverAbsorption > 0 ? 'var(--danger)' : 'var(--success)')}
            {kpiCard(<DollarSign size={22} />, t('Total Absorption Cost'), 'NPR ' + absorption.totalAbsorptionCost.toLocaleString(), t('Selling Price') + ': NPR ' + absorption.sellingPrice.toLocaleString(), 'var(--text-primary)')}
            {kpiCard(<TrendingUp size={22} />, t('Profit per Unit'), 'NPR ' + absorption.profitPerUnit.toLocaleString(), t('Selling Price') + ' - ' + t('Total Absorption Cost'), 'var(--success)')}
          </div>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Component'), t('Amount')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: t('Direct Materials'), amount: absorption.directMaterials },
                    { name: t('Direct Labor'), amount: absorption.directLabor },
                    { name: t('Variable Overhead'), amount: absorption.variableOverhead },
                    { name: t('Fixed Overhead'), amount: absorption.fixedOverhead },
                    { name: t('Absorbed Overhead'), amount: absorption.absorbedOverhead },
                  ].map(row => (
                    <tr key={row.name} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{row.name}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)' }}>NPR {row.amount.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ background: 'color-mix(in srgb, var(--success) 6%, transparent)' }}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{t('Total Absorption Cost')}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>NPR {absorption.totalAbsorptionCost.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'variance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: sp.xl }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px` }}>
              <div style={{ fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', marginBottom: sp.md }}>{t('Standard Cost')}</div>
              <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--accent)' }}>NPR {variance.standard.totalCost.toLocaleString()}</div>
              <div style={{ fontSize: fs.xs, color: 'var(--text-secondary)', marginTop: sp.sm }}>{t('Material')}: NPR {variance.standard.materialCost.toLocaleString()} | {t('Labor')}: NPR {variance.standard.laborCost.toLocaleString()}</div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px` }}>
              <div style={{ fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', marginBottom: sp.md }}>{t('Actual Cost')}</div>
              <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--warning)' }}>NPR {variance.actual.totalCost.toLocaleString()}</div>
              <div style={{ fontSize: fs.xs, color: 'var(--text-secondary)', marginTop: sp.sm }}>{t('Material')}: NPR {variance.actual.materialCost.toLocaleString()} | {t('Labor')}: NPR {variance.actual.laborCost.toLocaleString()}</div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px` }}>
              <div style={{ fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', marginBottom: sp.md }}>{t('Total Variance')}</div>
              <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: variance.variances.favorable ? 'var(--success)' : 'var(--danger)' }}>
                {variance.variances.favorable ? '-' : '+'}NPR {Math.abs(variance.variances.totalVariance).toLocaleString()}
              </div>
              <Badge tone={variance.variances.favorable ? 'success' : 'danger'}>{variance.variances.favorable ? t('Favorable') : t('Unfavorable')}</Badge>
            </div>
          </div>
          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[t('Variance Type'), t('Standard'), t('Actual'), t('Variance'), ''].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { type: t('Material Variance'), std: variance.standard.materialCost, actual: variance.actual.materialCost, var: variance.variances.materialVariance },
                    { type: t('Labor Variance'), std: variance.standard.laborCost, actual: variance.actual.laborCost, var: variance.variances.laborVariance },
                    { type: t('Overhead Variance'), std: variance.standard.variableOverhead + variance.standard.fixedOverhead, actual: variance.actual.overheadCost, var: variance.variances.overheadVariance },
                  ].map(row => {
                    const fav = row.var <= 0;
                    return (
                      <tr key={row.type} style={{ borderBottom: '1px solid var(--border)' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{row.type}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)' }}>NPR {row.std.toLocaleString()}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)' }}>NPR {row.actual.toLocaleString()}</td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontWeight: 600, color: fav ? 'var(--success)' : 'var(--danger)' }}>
                          {fav ? '' : '+'}NPR {row.var.toLocaleString()}
                        </td>
                        <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                          <Badge tone={fav ? 'success' : 'danger'}>{fav ? t('Favorable') : t('Unfavorable')}</Badge>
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

      {activeTab === 'breakeven' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'flex', gap: sp.xl, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <Field label={t('Period Fixed Costs')}>
              <input type="number" value={periodFixedCosts} onChange={e => setPeriodFixedCosts(Number(e.target.value))} min={0} style={{ ...controlStyle, width: 180 }} />
            </Field>
            <Button onClick={() => {}}><Calculator size={14} /> {t('Calculate Break-even')}</Button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: sp.xl }}>
            {kpiCard(<BarChart3 size={22} />, t('Break-even Units'), marginal.breakEvenUnits?.toString() ?? '—', t('Units needed to break even'), 'var(--accent)')}
            {kpiCard(<DollarSign size={22} />, t('Break-even Revenue'), 'NPR ' + (marginal.breakEvenRevenue ?? 0).toLocaleString(), t('Revenue at break-even point'), 'var(--success)')}
            {kpiCard(<Percent size={22} />, t('Margin of Safety'), marginal.marginOfSafety ?? '—', t('Sales above break-even'), 'var(--info)')}
            {kpiCard(<TrendingUp size={22} />, t('Contribution Margin'), 'NPR ' + marginal.contributionMargin.toLocaleString(), t('Contribution Ratio') + ': ' + marginal.contributionRatio.toFixed(1) + '%', 'var(--warning)')}
          </div>
          <Panel>
            <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.lg }}>
              <div style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Break-even Point')}</div>
              <div style={{ position: 'relative', height: sp['4xl'], background: 'var(--bg-card)', borderRadius: br.md, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: (((marginal.breakEvenUnits ?? 40) / ((marginal.breakEvenUnits ?? 40) * 1.8)) * 100) + '%', background: 'var(--warning)', borderRadius: br.md, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-contrast)', fontSize: fs.xs, fontWeight: 700 }}>
                  {t('Break-even')}: {marginal.breakEvenUnits} {t('Units')}
                </div>
                <div style={{ position: 'absolute', left: '80%', top: 0, height: '100%', width: '20%', background: 'var(--success)', borderRadius: br.md, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-contrast)', fontSize: fs.xs, fontWeight: 700, opacity: 0.9 }}>
                  {t('Profit Zone')}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: fs.xs, color: 'var(--text-muted)' }}>
                <span>0</span>
                <span>{marginal.breakEvenUnits} {t('Units')}</span>
                <span>{(marginal.breakEvenUnits ?? 40) * 2} {t('Units')}</span>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {activeTab === 'scrap' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: sp.xl }}>
            {kpiCard(<XCircle size={22} />, t('Scrap Value'), 'NPR ' + scrap.scrapValue.toLocaleString(), t('Scrap Rate') + ': ' + scrap.scrapRate + '%', 'var(--danger)')}
            {kpiCard(<Percent size={22} />, t('Scrap Rate'), scrap.scrapRate + '%', scrap.totalRejected + ' ' + t('of') + ' ' + scrap.totalProduced + ' units', 'var(--warning)')}
            {kpiCard(<TrendingDown size={22} />, t('Yield Variance'), scrap.yieldVariance.toFixed(1) + '%', t('Expected Yield') + ': ' + scrap.expectedYield.toLocaleString() + ' | ' + t('Actual Yield') + ': ' + scrap.actualYield.toLocaleString(), scrap.yieldVariance > 0 ? 'var(--danger)' : 'var(--success)')}
            {kpiCard(<DollarSign size={22} />, t('Standard Cost per Unit'), 'NPR ' + scrap.standardCostPerUnit.toLocaleString(), t('Total Produced') + ': ' + scrap.totalProduced.toLocaleString(), 'var(--text-primary)')}
          </div>
          <Panel>
            <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.xl }}>
              <div style={{ fontSize: fs.lg, fontWeight: 700, color: 'var(--accent)' }}>{t('By-product Allocation')}</div>
              <div style={{ display: 'flex', gap: sp.xl, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <Field label={t('By-product Amount')}>
                  <input type="number" value={byproductAmount} onChange={e => setByproductAmount(Number(e.target.value))} min={0} style={{ ...controlStyle, width: 180 }} />
                </Field>
                <Button onClick={() => {}}><CheckCircle size={14} /> {t('Allocate By-product')}</Button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: sp.lg }}>
                {[
                  { label: t('By-product Value'), value: 'NPR ' + byproduct.byproductValue.toLocaleString(), color: 'var(--success)' },
                  { label: t('Net Production Cost'), value: 'NPR ' + byproduct.netProductionCost.toLocaleString(), color: 'var(--accent)' },
                  { label: t('Cost Reduction'), value: 'NPR ' + byproduct.costReduction.toLocaleString(), color: 'var(--info)' },
                  { label: t('Variable Cost'), value: 'NPR ' + byproduct.variableCost.toLocaleString(), color: 'var(--warning)' },
                  { label: t('Fixed Cost'), value: 'NPR ' + byproduct.fixedCost.toLocaleString(), color: 'var(--text-muted)' },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl, padding: `${sp.lg}px`, textAlign: 'center' }}>
                    <div style={{ fontSize: fs.xs, fontWeight: 600, color: 'var(--text-muted)', marginBottom: sp.sm }}>{item.label}</div>
                    <div style={{ fontSize: fs.xl, fontWeight: 700, color: item.color }}>{item.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
