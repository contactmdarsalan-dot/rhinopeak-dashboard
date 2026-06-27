
'use client';
import { FormEvent, useMemo, useState } from 'react';
import {
  Plus, Search, ChevronLeft, ChevronRight, Edit3, Trash2,
  Calculator, TrendingUp, TrendingDown, Ship, BarChart3, ClipboardList,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import { formatCurrency } from '@/lib/utils';
import type { StandardCostCard, CostComponent, PPVRecord, MRPPlanningItem, LandedCostSummary, LandedCostComponent } from '@/lib/domain';

type Tab = 'cards' | 'ppv' | 'mrp';

const costCategories = ['Direct Materials','Direct Labor','Variable Overhead','Fixed Overhead'];
const statuses = ['Draft','Approved','Superseded'];
const landingCategories: LandedCostComponent['category'][] = ['Freight','Insurance','Customs Duty','Handling','Inspection','Other'];
const allocationBases: LandedCostComponent['allocationBasis'][] = ['By Quantity','By Value','By Volume','Fixed'];
const defComp = (): CostComponent => ({ name: '', category: 'Direct Materials', amount: 0, basis: '', notes: '' });
const emptyCard = (): StandardCostCard => ({
  id: '', productId: '', productName: '', version: '1.0', revisionNo: 1, status: 'Draft',
  effectiveDate: new Date().toISOString().split('T')[0],
  directMaterials: [], directLabor: [], variableOverhead: [], fixedOverhead: [],
  totalStandardCost: 0, marginPercent: 0, sellingPrice: 0
});

// ── Sample PPV data ─────────────────────────────────────────────────────
const presetPPVs: PPVRecord[] = [
  { id:'PPV-001', productId:'C001', productName:'Steel Plate', poReference:'PO-2026-001', supplierName:'SteelCo Ltd', purchaseDate:'2026-01-10', quantity:500, unit:'pcs', standardCost:12.50, actualCost:11.80, unitVariance:-0.70, totalVariance:-350, varianceType:'Favorable', cause:'Bulk purchase discount' },
  { id:'PPV-002', productId:'C002', productName:'Motor Unit', poReference:'PO-2026-002', supplierName:'MotorWorks Inc', purchaseDate:'2026-01-15', quantity:50, unit:'pcs', standardCost:245.00, actualCost:268.00, unitVariance:23.00, totalVariance:1150, varianceType:'Unfavorable', cause:'Raw material price increase' },
  { id:'PPV-003', productId:'C003', productName:'Rubber Gasket', poReference:'PO-2026-003', supplierName:'RubberTech', purchaseDate:'2026-01-20', quantity:1000, unit:'pcs', standardCost:0.85, actualCost:0.82, unitVariance:-0.03, totalVariance:-30, varianceType:'Favorable' },
  { id:'PPV-004', productId:'C004', productName:'Bolt M10', poReference:'PO-2026-004', supplierName:'FastenerPro', purchaseDate:'2026-02-01', quantity:2000, unit:'pcs', standardCost:0.45, actualCost:0.52, unitVariance:0.07, totalVariance:140, varianceType:'Unfavorable', cause:'Supplier price increase' },
  { id:'PPV-005', productId:'C001', productName:'Steel Plate', poReference:'PO-2026-005', supplierName:'SteelCo Ltd', purchaseDate:'2026-02-10', quantity:300, unit:'pcs', standardCost:12.50, actualCost:13.10, unitVariance:0.60, totalVariance:180, varianceType:'Unfavorable' },
  { id:'PPV-006', productId:'C005', productName:'Electronics Module', poReference:'PO-2026-006', supplierName:'ChipSource', purchaseDate:'2026-02-15', quantity:100, unit:'pcs', standardCost:78.00, actualCost:72.50, unitVariance:-5.50, totalVariance:-550, varianceType:'Favorable', cause:'Negotiated lower price' },
];

// ── Sample MRP data ─────────────────────────────────────────────────────
const presetMRPItems: MRPPlanningItem[] = [
  {
    productId:'P001', productName:'Assembly A', sku:'ASSY-A', onHand:120, safetyStock:50, leadTimeDays:7, orderPolicy:'Lot-for-Lot',
    periods:[
      { productId:'P001', productName:'Assembly A', period:'W01', grossRequirements:100, scheduledReceipts:0, projectedOnHand:20, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
      { productId:'P001', productName:'Assembly A', period:'W02', grossRequirements:150, scheduledReceipts:200, projectedOnHand:70, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
      { productId:'P001', productName:'Assembly A', period:'W03', grossRequirements:120, scheduledReceipts:0, projectedOnHand:-50, netRequirements:50, plannedOrderRelease:150, leadTimeOffset:1, unit:'pcs' },
      { productId:'P001', productName:'Assembly A', period:'W04', grossRequirements:130, scheduledReceipts:150, projectedOnHand:-30, netRequirements:30, plannedOrderRelease:150, leadTimeOffset:1, unit:'pcs' },
    ]
  },
  {
    productId:'C001', productName:'Steel Plate', sku:'PLT-STL', onHand:800, safetyStock:200, leadTimeDays:14, orderPolicy:'Fixed Qty', fixedOrderQty:1000,
    periods:[
      { productId:'C001', productName:'Steel Plate', period:'W01', grossRequirements:200, scheduledReceipts:0, projectedOnHand:600, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
      { productId:'C001', productName:'Steel Plate', period:'W02', grossRequirements:300, scheduledReceipts:1000, projectedOnHand:1300, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
      { productId:'C001', productName:'Steel Plate', period:'W03', grossRequirements:250, scheduledReceipts:0, projectedOnHand:1050, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
      { productId:'C001', productName:'Steel Plate', period:'W04', grossRequirements:350, scheduledReceipts:0, projectedOnHand:700, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
    ]
  },
  {
    productId:'C002', productName:'Motor Unit', sku:'MTR-200', onHand:35, safetyStock:25, leadTimeDays:21, orderPolicy:'Fixed Qty', fixedOrderQty:100,
    periods:[
      { productId:'C002', productName:'Motor Unit', period:'W01', grossRequirements:50, scheduledReceipts:0, projectedOnHand:-15, netRequirements:15, plannedOrderRelease:100, leadTimeOffset:1, unit:'pcs' },
      { productId:'C002', productName:'Motor Unit', period:'W02', grossRequirements:0, scheduledReceipts:100, projectedOnHand:85, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
      { productId:'C002', productName:'Motor Unit', period:'W03', grossRequirements:60, scheduledReceipts:0, projectedOnHand:25, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
      { productId:'C002', productName:'Motor Unit', period:'W04', grossRequirements:55, scheduledReceipts:100, projectedOnHand:70, netRequirements:0, plannedOrderRelease:0, leadTimeOffset:0, unit:'pcs' },
    ]
  },
];

// ── Sample Landed Cost data ─────────────────────────────────────────────
const presetLandedCosts: LandedCostSummary[] = [
  { id:'LC-001', productId:'C002', productName:'Motor Unit', poReference:'PO-2026-002', supplierName:'MotorWorks Inc', baseCost:13400, quantity:50, unit:'pcs', components:[{ name:'Ocean Freight', category:'Freight', amount:850, allocationBasis:'By Value', notes:'Sea freight Shanghai-Kolkata' },{ name:'Import Duty', category:'Customs Duty', amount:670, allocationBasis:'By Value', notes:'15% on CIF value' },{ name:'Insurance', category:'Insurance', amount:210, allocationBasis:'By Value', notes:'Marine insurance 1.5%' }], totalLandedCost:1730, totalCost:15130, landedCostPerUnit:34.60, effectiveUnitCost:302.60 },
  { id:'LC-002', productId:'C001', productName:'Steel Plate', poReference:'PO-2026-001', supplierName:'SteelCo Ltd', baseCost:5900, quantity:500, unit:'pcs', components:[{ name:'Freight', category:'Freight', amount:420, allocationBasis:'By Quantity', notes:'Domestic trucking' }], totalLandedCost:420, totalCost:6320, landedCostPerUnit:0.84, effectiveUnitCost:12.64 },
];



export function StandardCostCardsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [tab, setTab] = useState<Tab>('cards');

  // Cost cards state
  const [records, setRecords] = useState<StandardCostCard[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<StandardCostCard | null>(null);
  const [form, setForm] = useState<StandardCostCard>(emptyCard());
  const [formTab, setFormTab] = useState('direct-materials');
  const [compForm, setCompForm] = useState<CostComponent>(defComp());
  const [compIdx, setCompIdx] = useState(-1);
  const [showLandedForm, setShowLandedForm] = useState(false);
  const [landedForm, setLandedForm] = useState<LandedCostComponent>({ name:'', category:'Freight', amount:0, allocationBasis:'By Value', notes:'' });
  const [currentLanded, setCurrentLanded] = useState<LandedCostSummary | null>(null);

  // PPV state
  const [ppvRecords] = useState<PPVRecord[]>(presetPPVs);
  const [ppvFilter, setPpvFilter] = useState<'All' | 'Favorable' | 'Unfavorable'>('All');
  const [ppvSearch, setPpvSearch] = useState('');
  const [ppvPage, setPpvPage] = useState(1);

  // MRP state
  const [mrpItems] = useState<MRPPlanningItem[]>(presetMRPItems);
  const [mrpProductId, setMrpProductId] = useState<string>('All');
  const [showMrpDetail, setShowMrpDetail] = useState(false);
  const [mrpDetailItem, setMrpDetailItem] = useState<MRPPlanningItem | null>(null);

  // Landed cost state
  const [landedCosts, setLandedCosts] = useState<LandedCostSummary[]>(presetLandedCosts);
  const [showLandedDetail, setShowLandedDetail] = useState(false);
  const [landedDetailItem, setLandedDetailItem] = useState<LandedCostSummary | null>(null);

  const pageSize = 10;

  const flexBetween = { display:'flex', alignItems:'center', justifyContent:'space-between', gap: sp.xl } as const;
  const flexCenter = { display:'flex', alignItems:'center', justifyContent:'center', gap: sp.md } as const;
  const flexEnd = { display:'flex', justifyContent:'flex-end', alignItems:'center', gap: sp.md } as const;

  // ── Cost Card filtered/paginated ──
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => r.productName.toLowerCase().includes(q) || r.productId.toLowerCase().includes(q) || r.version.toLowerCase().includes(q));
  }, [records, search]);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const getComps = (card: StandardCostCard, key: string): CostComponent[] => {
    switch (key) {
      case 'direct-materials': return card.directMaterials;
      case 'direct-labor': return card.directLabor;
      case 'variable-overhead': return card.variableOverhead;
      case 'fixed-overhead': return card.fixedOverhead;
      default: return [];
    }
  };
  const setComps = (card: StandardCostCard, key: string, items: CostComponent[]): StandardCostCard => {
    switch (key) {
      case 'direct-materials': return { ...card, directMaterials: items };
      case 'direct-labor': return { ...card, directLabor: items };
      case 'variable-overhead': return { ...card, variableOverhead: items };
      case 'fixed-overhead': return { ...card, fixedOverhead: items };
      default: return card;
    }
  };
  const calcTotal = (card: StandardCostCard) => {
    const sum = (items: CostComponent[]) => items.reduce((a, c) => a + c.amount, 0);
    return sum(card.directMaterials) + sum(card.directLabor) + sum(card.variableOverhead) + sum(card.fixedOverhead);
  };

  const openCreate = () => { setEditing(null); setForm(emptyCard()); setCompForm(defComp()); setCompIdx(-1); setFormTab('direct-materials'); setShowForm(true); };
  const openEdit = (r: StandardCostCard) => { setEditing(r); setForm({ ...r }); setCompForm(defComp()); setCompIdx(-1); setFormTab('direct-materials'); setShowForm(true); };
  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const total = calcTotal(form);
    const card = { ...form, totalStandardCost: total, updatedAt: new Date().toISOString() };
    if (editing) {
      setRecords(prev => prev.map(r => r.id === editing.id ? { ...card, id: editing.id } : r));
    } else {
      setRecords(prev => [...prev, { ...card, id: 'SCC-' + Date.now(), createdAt: new Date().toISOString() }]);
    }
    setShowForm(false); setEditing(null);
  };
  const handleDelete = (id: string) => setRecords(prev => prev.filter(r => r.id !== id));
  const addComponent = () => { if (!compForm.name.trim()) return; setForm(setComps(form, formTab, [...getComps(form, formTab), { ...compForm }])); setCompForm(defComp()); setCompIdx(-1); };
  const editComponent = (idx: number) => { const items = getComps(form, formTab); setCompForm({ ...items[idx] }); setCompIdx(idx); };
  const updateComponent = () => { if (compIdx < 0) { addComponent(); return; } const items = getComps(form, formTab); items[compIdx] = { ...compForm }; setForm(setComps(form, formTab, items)); setCompForm(defComp()); setCompIdx(-1); };
  const deleteComponent = (idx: number) => { setForm(setComps(form, formTab, getComps(form, formTab).filter((_, i) => i !== idx))); if (compIdx === idx) { setCompForm(defComp()); setCompIdx(-1); } };

  // ── PPV filtered ──
  const filteredPPV = useMemo(() => {
    let items = ppvRecords;
    if (ppvFilter !== 'All') items = items.filter(r => r.varianceType === ppvFilter);
    if (ppvSearch) {
      const q = ppvSearch.toLowerCase();
      items = items.filter(r => r.productName.toLowerCase().includes(q) || r.productId.toLowerCase().includes(q) || r.poReference.toLowerCase().includes(q));
    }
    return items;
  }, [ppvRecords, ppvFilter, ppvSearch]);
  const paginatedPPV = filteredPPV.slice((ppvPage - 1) * pageSize, ppvPage * pageSize);
  const ppvTotalPages = Math.max(1, Math.ceil(filteredPPV.length / pageSize));
  const ppvSummary = useMemo(() => {
    const total = filteredPPV.reduce((a, r) => a + r.totalVariance, 0);
    const favorable = filteredPPV.filter(r => r.varianceType === 'Favorable').reduce((a, r) => a + r.totalVariance, 0);
    const unfavorable = filteredPPV.filter(r => r.varianceType === 'Unfavorable').reduce((a, r) => a + r.totalVariance, 0);
    return { total, favorable, unfavorable };
  }, [filteredPPV]);

  // ── MRP filtered ──
  const filteredMRP = useMemo(() =>
    mrpProductId === 'All' ? mrpItems : mrpItems.filter(m => m.productId === mrpProductId)
  , [mrpItems, mrpProductId]);

  // ── KPI values ──
  const kpi = useMemo(() => {
    const totalStdCost = records.reduce((a, r) => a + r.totalStandardCost, 0);
    const totalPPV = ppvRecords.reduce((a, r) => a + Math.abs(r.totalVariance), 0);
    const landedCount = landedCosts.length;
    const mrpCount = mrpItems.length;
    return { totalStdCost, totalPPV, landedCount, mrpCount };
  }, [records, ppvRecords, landedCosts, mrpItems]);



  const canView = hasPermission('manufacturing.view') || hasPermission('manufacturing.manage');
  if (!canView) {
    return <Panel><div style={{ padding: sp['5xl'], textAlign: 'center', color: 'var(--text-muted)' }}>{t('Access restricted')}</div></Panel>;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('Costing & MRP')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Standard cost cards, purchase price variance, MRP netting, and landed cost tracking')}</p>
        </div>
        {tab === 'cards' && (
          <Button onClick={openCreate} disabled={!canManage}><Plus size={14} /> {t('New Cost Card')}</Button>
        )}
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: sp.lg }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl, padding: sp.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: br.sm }}>
            <Calculator size={14} /> {t('Total Std Cost')}
          </div>
          <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.sm }}>{formatCurrency(kpi.totalStdCost)}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl, padding: sp.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: br.sm }}>
            <BarChart3 size={14} /> {t('Total PPV (Abs)')}
          </div>
          <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--warning)', marginTop: sp.sm }}>{formatCurrency(kpi.totalPPV)}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl, padding: sp.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: br.sm }}>
            <Ship size={14} /> {t('Landed Cost Entries')}
          </div>
          <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--accent)', marginTop: sp.sm }}>{kpi.landedCount}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl, padding: sp.xl }}>
          <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: br.sm }}>
            <ClipboardList size={14} /> {t('MRP Products')}
          </div>
          <div style={{ fontSize: fs['3xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.sm }}>{kpi.mrpCount}</div>
        </div>
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: sp.md }}>
        {[
          { key: 'cards' as Tab, label: 'Cost Cards', icon: Calculator },
          { key: 'ppv' as Tab, label: 'PPV Dashboard', icon: TrendingUp },
          { key: 'mrp' as Tab, label: 'MRP Netting', icon: BarChart3 },
        ].map(tb => (
          <button key={tb.key} onClick={() => setTab(tb.key)}
            style={{ padding: `${sp.md}px ${sp.xl}px`, fontSize: fs.lg, fontWeight: tab === tb.key ? 600 : 400,
              background: tab === tb.key ? 'var(--accent)' : 'transparent',
              color: tab === tb.key ? 'var(--accent-contrast)' : 'var(--text-secondary)',
              border: '1px solid var(--border)', borderRadius: br.md, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: sp.md }}>
            <tb.icon size={15} /> {t(tb.label)}
          </button>
        ))}
      </div>


      {/* Tab: Cost Cards */}
      {tab === 'cards' && (
        <>
          <div style={{ position: 'relative', maxWidth: 320 }}>
            <Search size={16} style={{ position: 'absolute', left: sp.md + 2, top: sp.md + 2, opacity: 0.4 }} />
            <input style={{ ...controlStyle, paddingLeft: sp['4xl'] }} placeholder={t('Search cost cards...')} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
              <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={th}>{t('Product')}</th><th style={th}>{t('Version')}</th><th style={th}>{t('Status')}</th><th style={th}>{t('Effective')}</th>
                <th style={{ ...th, textAlign: 'right' }}>{t('Std Cost')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Selling Price')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Margin')}</th><th style={{ width: 60 }}></th>
              </tr></thead>
              <tbody>
                {paginated.map(r => (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}><div style={{ fontWeight: 500 }}>{r.productName}</div><div style={{ fontSize: fs.xs, opacity: 0.5 }}>{r.productId}</div></td>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}>v{r.version}</td>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}><StatusBadge status={r.status} /></td>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}>{r.effectiveDate}</td>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{formatCurrency(r.totalStandardCost)}</td>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{formatCurrency(r.sellingPrice)}</td>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{r.marginPercent}%</td>
                    <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}><div style={{ display: 'flex', gap: sp.sm }}>
                      <UIButton variant="ghost" size="icon-sm" onClick={() => openEdit(r)}><Edit3 size={14}/></UIButton>
                      <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(r.id)}><Trash2 size={14}/></UIButton>
                    </div></td>
                  </tr>
                ))}
                {paginated.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: sp['4xl'], opacity: 0.4 }}>{t('No cost cards yet')}</td></tr>}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div style={flexCenter}>
              <UIButton variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16}/></UIButton>
              <span style={{ fontSize: fs.lg }}>{t('Page')} {page} {t('of')} {totalPages}</span>
              <UIButton variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={16}/></UIButton>
            </div>
          )}
        </>
      )}


      {/* Tab: PPV Dashboard */}
      {tab === 'ppv' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: sp.xl }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <span style={{ position: 'absolute', left: sp.lg, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex' }}><Search size={15} /></span>
              <input value={ppvSearch} onChange={e => { setPpvSearch(e.target.value); setPpvPage(1); }} placeholder={t('Search PPV by product or PO...')} style={{ ...controlStyle, paddingLeft: 36 }} />
            </div>
            <select value={ppvFilter} onChange={e => { setPpvFilter(e.target.value as 'All' | 'Favorable' | 'Unfavorable'); setPpvPage(1); }} style={{ ...controlStyle, maxWidth: 180 }}>
              <option value="All">{t('All Variances')}</option>
              <option value="Favorable">{t('Favorable Only')}</option>
              <option value="Unfavorable">{t('Unfavorable Only')}</option>
            </select>
          </div>

          {/* PPV Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: sp.lg }}>
            <div style={{ padding: `${sp['2xl']}px ${sp.xl + 2}px`, background: 'color-mix(in srgb, var(--success) 8%, transparent)', borderRadius: br.xl, border: '1px solid color-mix(in srgb, var(--success) 20%, transparent)' }}>
              <div style={{ fontSize: fs.xs, color: 'var(--success)', fontWeight: 600 }}>{t('Total Favorable')}</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(ppvSummary.favorable)}</div>
            </div>
            <div style={{ padding: `${sp['2xl']}px ${sp.xl + 2}px`, background: 'color-mix(in srgb, var(--danger) 8%, transparent)', borderRadius: br.xl, border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)' }}>
              <div style={{ fontSize: fs.xs, color: 'var(--danger)', fontWeight: 600 }}>{t('Total Unfavorable')}</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--danger)' }}>{formatCurrency(Math.abs(ppvSummary.unfavorable))}</div>
            </div>
            <div style={{ padding: `${sp['2xl']}px ${sp.xl + 2}px`, background: 'var(--bg-card)', borderRadius: br.xl, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>{t('Net PPV')}</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: ppvSummary.total < 0 ? 'var(--success)' : 'var(--danger)' }}>{formatCurrency(ppvSummary.total)}</div>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.lg }}>
              <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={th}>{t('Product')}</th><th style={th}>{t('PO Ref')}</th><th style={th}>{t('Supplier')}</th><th style={th}>{t('Date')}</th>
                <th style={{ ...th, textAlign: 'right' }}>{t('Std Cost')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Actual Cost')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Var/Unit')}</th>
                <th style={{ ...th, textAlign: 'right' }}>{t('Total Var')}</th><th style={th}>{t('Type')}</th><th style={th}>{t('Cause')}</th>
              </tr></thead>
              <tbody>
                {paginatedPPV.map(r => (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px` }}><div style={{ fontWeight: 500 }}>{r.productName}</div><div style={{ fontSize: fs.xs, opacity: 0.5 }}>{r.productId}</div></td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontFamily: 'var(--font-mono)', fontSize: fs.md }}>{r.poReference}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.md }}>{r.supplierName}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.md }}>{r.purchaseDate}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: fs.md }}>{formatCurrency(r.standardCost)}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: fs.md }}>{formatCurrency(r.actualCost)}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: fs.md, color: r.unitVariance < 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {r.unitVariance < 0 ? '' : '+'}{formatCurrency(r.unitVariance)}
                    </td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: fs.md, fontWeight: 600, color: r.totalVariance < 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {r.totalVariance < 0 ? '' : '+'}{formatCurrency(r.totalVariance)}
                    </td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: sp.sm, fontSize: fs.xs, fontWeight: 600, padding: `${sp.xs}px ${sp.md}px`, borderRadius: 4,
                        background: r.varianceType === 'Favorable' ? 'color-mix(in srgb, var(--success) 12%, transparent)' : 'color-mix(in srgb, var(--danger) 12%, transparent)',
                        color: r.varianceType === 'Favorable' ? 'var(--success)' : 'var(--danger)' }}>
                        {r.varianceType === 'Favorable' ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                        {r.varianceType}
                      </span>
                    </td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.md, opacity: r.cause ? 1 : 0.4 }}>{r.cause || '-'}</td>
                  </tr>
                ))}
                {paginatedPPV.length === 0 && <tr><td colSpan={10} style={{ textAlign: 'center', padding: sp['4xl'], opacity: 0.4 }}>{t('No PPV records found')}</td></tr>}
              </tbody>
            </table>
          </div>
          {ppvTotalPages > 1 && (
            <div style={flexCenter}>
              <UIButton variant="ghost" size="sm" disabled={ppvPage <= 1} onClick={() => setPpvPage(p => p - 1)}><ChevronLeft size={16}/></UIButton>
              <span style={{ fontSize: fs.lg }}>{t('Page')} {ppvPage} {t('of')} {ppvTotalPages}</span>
              <UIButton variant="ghost" size="sm" disabled={ppvPage >= ppvTotalPages} onClick={() => setPpvPage(p => p + 1)}><ChevronRight size={16}/></UIButton>
            </div>
          )}
        </>
      )}


      {/* Tab: MRP Netting */}
      {tab === 'mrp' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: sp.xl }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <span style={{ position: 'absolute', left: sp.lg, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex' }}><Search size={15} /></span>
              <select value={mrpProductId} onChange={e => setMrpProductId(e.target.value)} style={{ ...controlStyle, paddingLeft: 36 }}>
                <option value="All">{t('All Products')}</option>
                {mrpItems.map(m => <option key={m.productId} value={m.productId}>{m.productName} ({m.productId})</option>)}
              </select>
            </div>
          </div>

          {filteredMRP.map(mrpItem => {
            const latestPh = mrpItem.periods.length > 0 ? mrpItem.periods[mrpItem.periods.length - 1].projectedOnHand : mrpItem.onHand;
            const shortageCount = mrpItem.periods.filter(p => p.netRequirements > 0).length;
            return (
              <div key={mrpItem.productId} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl, padding: sp.xl }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: sp.lg }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: fs.xl, fontWeight: 600, color: 'var(--text-primary)' }}>{mrpItem.productName}</h3>
                    <div style={{ fontSize: fs.md, color: 'var(--text-muted)', display: 'flex', gap: sp.xl, marginTop: sp.sm }}>
                      <span>{t('SKU')}: {mrpItem.sku}</span>
                      <span>{t('On Hand')}: {mrpItem.onHand}</span>
                      <span>{t('Safety Stock')}: {mrpItem.safetyStock}</span>
                      <span>{t('Lead Time')}: {mrpItem.leadTimeDays}d</span>
                      <span>{t('Policy')}: {mrpItem.orderPolicy}{mrpItem.fixedOrderQty ? ` (${mrpItem.fixedOrderQty})` : ''}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <UIButton variant="outline" size="sm" onClick={() => { setMrpDetailItem(mrpItem); setShowMrpDetail(true); }}>
                      <ClipboardList size={14} /> {t('Detail')}
                    </UIButton>
                    <span style={{ padding: `${sp.sm}px ${sp.md}px`, borderRadius: br.sm, fontSize: fs.sm, fontWeight: 600,
                      background: shortageCount > 0 ? 'color-mix(in srgb, var(--danger) 12%, transparent)' : 'color-mix(in srgb, var(--success) 12%, transparent)',
                      color: shortageCount > 0 ? 'var(--danger)' : 'var(--success)' }}>
                      {shortageCount > 0 ? `${shortageCount} ${t('Shortages')}` : t('Covered')}
                    </span>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md }}>
                    <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <th style={th}>{t('Period')}</th>
                      <th style={{ ...th, textAlign: 'right' }}>{t('Gross Req')}</th>
                      <th style={{ ...th, textAlign: 'right' }}>{t('Sched Receipts')}</th>
                      <th style={{ ...th, textAlign: 'right' }}>{t('Proj On-Hand')}</th>
                      <th style={{ ...th, textAlign: 'right' }}>{t('Net Req')}</th>
                      <th style={{ ...th, textAlign: 'right' }}>{t('Planned Order')}</th>
                      <th style={th}>{t('Unit')}</th>
                    </tr></thead>
                    <tbody>
                      {mrpItem.periods.map((p, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--border)',
                          background: p.netRequirements > 0 ? 'color-mix(in srgb, var(--danger) 5%, transparent)' : 'transparent' }}>
                          <td style={{ padding: `${sp.sm}px ${sp.md}px`, fontWeight: 600 }}>{p.period}</td>
                          <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right' }}>{p.grossRequirements}</td>
                          <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: p.scheduledReceipts > 0 ? 'var(--accent)' : 'inherit' }}>{p.scheduledReceipts || '-'}</td>
                          <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right',
                            color: p.projectedOnHand < 0 ? 'var(--danger)' : p.projectedOnHand < mrpItem.safetyStock ? 'var(--warning)' : 'inherit',
                            fontWeight: p.projectedOnHand < 0 ? 600 : 400 }}>
                            <span style={{ fontFamily: 'var(--font-mono)' }}>{p.projectedOnHand < mrpItem.safetyStock ? p.projectedOnHand : p.projectedOnHand}</span>
                          </td>
                          <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: p.netRequirements > 0 ? 'var(--danger)' : 'inherit', fontWeight: p.netRequirements > 0 ? 600 : 400 }}>
                            {p.netRequirements > 0 ? p.netRequirements : '- -'}
                          </td>
                          <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: p.plannedOrderRelease > 0 ? 'var(--accent)' : 'inherit' }}>
                            {p.plannedOrderRelease > 0 ? p.plannedOrderRelease : '-'}
                          </td>
                          <td style={{ padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.xs, color: 'var(--text-muted)' }}>{p.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
          {filteredMRP.length === 0 && (
            <div style={{ textAlign: 'center', padding: sp['5xl'] + sp['2xl'], color: 'var(--text-muted)' }}>
              <BarChart3 size={40} style={{ opacity: 0.3, marginBottom: sp.lg }} />
              <p>{t('No MRP data available for the selected filter')}</p>
            </div>
          )}
        </>
      )}


      {/* Cost Card Form Modal */}
      {showForm && (
        <Modal title={editing ? t('Edit Cost Card') : t('New Standard Cost Card')} onClose={() => setShowForm(false)} width={800}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: sp.lg }}>
              <div><Field label={t('Product ID')}><input style={controlStyle} value={form.productId} onChange={e => setForm({...form, productId: e.target.value})} required /></Field></div>
              <div><Field label={t('Product Name')}><input style={controlStyle} value={form.productName} onChange={e => setForm({...form, productName: e.target.value})} required /></Field></div>
              <div><Field label={t('Version')}><input style={controlStyle} value={form.version} onChange={e => setForm({...form, version: e.target.value})} required /></Field></div>
              <div><Field label={t('Status')}><select style={controlStyle} value={form.status} onChange={e => setForm({...form, status: e.target.value})}>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></Field></div>
              <div><Field label={t('Effective Date')}><input type="date" style={controlStyle} value={form.effectiveDate} onChange={e => setForm({...form, effectiveDate: e.target.value})} /></Field></div>
              <div><Field label={t('Selling Price')}><input type="number" step="0.01" style={controlStyle} value={form.sellingPrice || ''} onChange={e => setForm({...form, sellingPrice: +e.target.value})} /></Field></div>
              <div><Field label={t('Margin %')}><input type="number" step="0.1" style={controlStyle} value={form.marginPercent || ''} onChange={e => setForm({...form, marginPercent: +e.target.value})} /></Field></div>
            </div>

            {/* Cost component tabs */}
            <div style={{ display: 'flex', gap: br.sm, flexWrap: 'wrap' }}>
              {['direct-materials','direct-labor','variable-overhead','fixed-overhead'].map(ct => (
                <button key={ct} type="button" onClick={() => { setFormTab(ct); setCompForm(defComp()); setCompIdx(-1); }}
                  style={{ padding: `${sp.sm}px ${sp['2xl']}px`, fontSize: fs.md, fontWeight: formTab === ct ? 600 : 400,
                    background: formTab === ct ? 'var(--accent)' : 'var(--surface)', color: formTab === ct ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                    border: '1px solid var(--border)', borderRadius: br.sm, cursor: 'pointer' }}>
                  {t(ct === 'direct-materials' ? 'Direct Materials' : ct === 'direct-labor' ? 'Direct Labor' : ct === 'variable-overhead' ? 'Variable Overhead' : 'Fixed Overhead')}
                </button>
              ))}
            </div>

            {/* Component inputs */}
            <div style={{ display: 'flex', gap: sp.md, flexWrap: 'wrap', alignItems: 'end', padding: `${sp.md}px ${sp.lg}px`, background: 'var(--surface)', borderRadius: br.xl }}>
              <div style={{ flex: '1 1 140px', minWidth: 0 }}><Field label={t('Name')}><input style={controlStyle} value={compForm.name} onChange={e => setCompForm({...compForm, name: e.target.value})} placeholder={t('Component name')} /></Field></div>
              <div style={{ flex: '1 1 100px', minWidth: 0 }}><Field label={t('Amount')}><input type="number" step="0.01" style={controlStyle} value={compForm.amount || ''} onChange={e => setCompForm({...compForm, amount: +e.target.value})} /></Field></div>
              <div style={{ flex: '1 1 80px', minWidth: 0 }}><Field label={t('Basis')}><input style={controlStyle} value={compForm.basis} onChange={e => setCompForm({...compForm, basis: e.target.value})} placeholder={t('pcs/kg/hr')} /></Field></div>
              <div style={{ flex: '1 1 120px', minWidth: 0 }}><Field label={t('Category')}><select style={controlStyle} value={compForm.category} onChange={e => setCompForm({...compForm, category: e.target.value})}>{costCategories.map(c => <option key={c} value={c}>{c}</option>)}</select></Field></div>
              <div style={{ flex: '1 1 120px', minWidth: 0 }}><Field label={t('Notes')}><input style={controlStyle} value={compForm.notes} onChange={e => setCompForm({...compForm, notes: e.target.value})} /></Field></div>
              <Button type="button" onClick={compIdx >= 0 ? updateComponent : addComponent} style={{ marginBottom: sp.xs }}>
                {compIdx >= 0 ? t('Update') : t('Add')}
              </Button>
            </div>

            {/* Component list */}
            <div style={{ overflowX: 'auto', maxHeight: 200, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={th}>{t('Name')}</th><th style={{...th, textAlign: 'right'}}>{t('Amount')}</th><th style={th}>{t('Basis')}</th><th style={th}>{t('Category')}</th><th style={th}>{t('Notes')}</th><th style={{width: 60}}></th>
                </tr></thead>
                <tbody>
                  {getComps(form, formTab).map((c, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, fontWeight: 500 }}>{c.name}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{formatCurrency(c.amount)}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{c.basis || '-'}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{c.category}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, opacity: 0.6, fontSize: fs.xs }}>{c.notes}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>
                        <div style={{ display: 'flex', gap: sp.sm }}>
                          <UIButton variant="ghost" size="icon-sm" type="button" onClick={() => editComponent(i)}><Edit3 size={12}/></UIButton>
                          <UIButton variant="ghost" size="icon-sm" type="button" onClick={() => deleteComponent(i)}><Trash2 size={12}/></UIButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {getComps(form, formTab).length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: sp.xl, opacity: 0.4 }}>{t('No components in this category')}</td></tr>}
                </tbody>
              </table>
            </div>

            <div style={{ padding: `${sp.md}px ${sp.lg}px`, background: 'var(--surface)', borderRadius: br.xl, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: fs.md, color: 'var(--text-muted)' }}>{t('Total Standard Cost')}:</span>
              <span style={{ fontSize: fs['2xl'], fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{formatCurrency(calcTotal(form))}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>{t('Cancel')}</Button>
              <Button type="submit">{editing ? t('Save Changes') : t('Create Cost Card')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Landed Cost Detail Modal */}
      {showLandedDetail && landedDetailItem && (
        <Modal title={t('Landed Cost Detail') + ' - ' + landedDetailItem.productName} onClose={() => { setShowLandedDetail(false); setLandedDetailItem(null); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <div><Field label={t('Product')}><div style={{ ...controlStyle, background: 'var(--surface)' }}>{landedDetailItem.productName} ({landedDetailItem.productId})</div></Field></div>
              <div><Field label={t('PO Reference')}><div style={{ ...controlStyle, background: 'var(--surface)' }}>{landedDetailItem.poReference || '-'}</div></Field></div>
              <div><Field label={t('Supplier')}><div style={{ ...controlStyle, background: 'var(--surface)' }}>{landedDetailItem.supplierName || '-'}</div></Field></div>
              <div><Field label={t('Quantity')}><div style={{ ...controlStyle, background: 'var(--surface)' }}>{landedDetailItem.quantity} {landedDetailItem.unit}</div></Field></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: sp.lg }}>
              <div style={{ padding: `${sp.md}px ${sp['2xl']}px`, background: 'var(--surface)', borderRadius: br.xl, textAlign: 'center' }}>
                <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>{t('Base Cost')}</div>
                <div style={{ fontSize: fs.xl, fontWeight: 700, color: 'var(--text-primary)' }}>{formatCurrency(landedDetailItem.baseCost)}</div>
              </div>
              <div style={{ padding: `${sp.md}px ${sp['2xl']}px`, background: 'color-mix(in srgb, var(--warning) 8%, transparent)', borderRadius: br.xl, textAlign: 'center' }}>
                <div style={{ fontSize: fs.xs, color: 'var(--warning)', fontWeight: 600 }}>{t('Landed Cost Added')}</div>
                <div style={{ fontSize: fs.xl, fontWeight: 700, color: 'var(--warning)' }}>{formatCurrency(landedDetailItem.totalLandedCost)}</div>
              </div>
              <div style={{ padding: `${sp.md}px ${sp['2xl']}px`, background: 'color-mix(in srgb, var(--accent) 8%, transparent)', borderRadius: br.xl, textAlign: 'center' }}>
                <div style={{ fontSize: fs.xs, color: 'var(--accent)', fontWeight: 600 }}>{t('Effective Unit Cost')}</div>
                <div style={{ fontSize: fs.xl, fontWeight: 700, color: 'var(--accent)' }}>{formatCurrency(landedDetailItem.effectiveUnitCost)}</div>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={th}>{t('Component')}</th><th style={th}>{t('Category')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Amount')}</th><th style={th}>{t('Allocation')}</th><th style={th}>{t('Notes')}</th>
                </tr></thead>
                <tbody>
                  {landedDetailItem.components.map((lc, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, fontWeight: 500 }}>{lc.name}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{lc.category}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{formatCurrency(lc.amount)}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px` }}>{lc.allocationBasis}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, opacity: 0.6 }}>{lc.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}

      {/* MRP Detail Modal */}
      {showMrpDetail && mrpDetailItem && (
        <Modal title={'MRP Detail - ' + mrpDetailItem.productName} onClose={() => { setShowMrpDetail(false); setMrpDetailItem(null); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: sp.lg }}>
              <div><Field label={t('On Hand')}><div style={{ ...controlStyle, background: 'var(--surface)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{mrpDetailItem.onHand}</div></Field></div>
              <div><Field label={t('Safety Stock')}><div style={{ ...controlStyle, background: 'var(--surface)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{mrpDetailItem.safetyStock}</div></Field></div>
              <div><Field label={t('Lead Time (Days)')}><div style={{ ...controlStyle, background: 'var(--surface)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{mrpDetailItem.leadTimeDays}</div></Field></div>
              <div><Field label={t('Order Policy')}><div style={{ ...controlStyle, background: 'var(--surface)', fontWeight: 600 }}>{mrpDetailItem.orderPolicy}</div></Field></div>
              <div><Field label={t('Fixed Order Qty')}><div style={{ ...controlStyle, background: 'var(--surface)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{mrpDetailItem.fixedOrderQty || 'N/A'}</div></Field></div>
              <div><Field label={t('SKU')}><div style={{ ...controlStyle, background: 'var(--surface)' }}>{mrpDetailItem.sku}</div></Field></div>
            </div>
            <h4 style={{ margin: `${sp.md}px 0 0`, fontSize: fs.lg, fontWeight: 600, color: 'var(--text-primary)' }}>{t('Time-Phased Netting')}</h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={th}>{t('Period')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Gross Req')}</th>
                  <th style={{ ...th, textAlign: 'right' }}>{t('Sched Receipts')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Proj On-Hand')}</th>
                  <th style={{ ...th, textAlign: 'right' }}>{t('Net Req')}</th><th style={{ ...th, textAlign: 'right' }}>{t('Planned Order')}</th>
                </tr></thead>
                <tbody>
                  {mrpDetailItem.periods.map((p, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)', background: p.netRequirements > 0 ? 'color-mix(in srgb, var(--danger) 5%, transparent)' : 'transparent' }}>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, fontWeight: 600 }}>{p.period}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right' }}>{p.grossRequirements}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: p.scheduledReceipts > 0 ? 'var(--accent)' : 'inherit' }}>{p.scheduledReceipts || '-'}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: p.projectedOnHand < 0 ? 'var(--danger)' : 'inherit', fontWeight: p.projectedOnHand < 0 ? 600 : 400 }}>{p.projectedOnHand}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: p.netRequirements > 0 ? 'var(--danger)' : 'inherit', fontWeight: p.netRequirements > 0 ? 600 : 400 }}>{p.netRequirements > 0 ? p.netRequirements : '-'}</td>
                      <td style={{ padding: `${sp.sm}px ${sp.md}px`, textAlign: 'right', color: p.plannedOrderRelease > 0 ? 'var(--accent)' : 'inherit' }}>{p.plannedOrderRelease > 0 ? p.plannedOrderRelease : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}

      {/* Landed Cost Form Modal */}
      {showLandedForm && (
        <Modal title={t('Add Landed Cost Component')} onClose={() => { setShowLandedForm(false); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <div><Field label={t('Component Name')}><input style={controlStyle} value={landedForm.name} onChange={e => setLandedForm({...landedForm, name: e.target.value})} placeholder={'e.g. Ocean Freight'} /></Field></div>
              <div><Field label={t('Category')}><select style={controlStyle} value={landedForm.category} onChange={e => setLandedForm({...landedForm, category: e.target.value as LandedCostComponent['category']})}>{landingCategories.map(c => <option key={c} value={c}>{c}</option>)}</select></Field></div>
              <div><Field label={t('Amount')}><input type="number" step="0.01" style={controlStyle} value={landedForm.amount || ''} onChange={e => setLandedForm({...landedForm, amount: +e.target.value})} /></Field></div>
              <div><Field label={t('Allocation Basis')}><select style={controlStyle} value={landedForm.allocationBasis} onChange={e => setLandedForm({...landedForm, allocationBasis: e.target.value as LandedCostComponent['allocationBasis']})}>{allocationBases.map(b => <option key={b} value={b}>{b}</option>)}</select></Field></div>
              <div style={{ gridColumn: '1 / -1' }}><Field label={t('Notes')}><input style={controlStyle} value={landedForm.notes} onChange={e => setLandedForm({...landedForm, notes: e.target.value})} /></Field></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" onClick={() => setShowLandedForm(false)}>{t('Cancel')}</Button>
              <Button onClick={() => {
                if (!landedForm.name.trim()) return;
                const existing = currentLanded || {
                  id: 'LC-' + Date.now(),
                  productId: form.productId,
                  productName: form.productName,
                  baseCost: calcTotal(form),
                  quantity: 1, unit: 'pcs', components: [],
                  totalLandedCost: 0, totalCost: calcTotal(form),
                  landedCostPerUnit: 0, effectiveUnitCost: calcTotal(form),
                };
                const updatedComponents = [...existing.components, { ...landedForm }];
                const totalLandedCost = updatedComponents.reduce((a, c) => a + c.amount, 0);
                const updated = {
                  ...existing,
                  components: updatedComponents,
                  totalLandedCost,
                  totalCost: existing.baseCost + totalLandedCost,
                  landedCostPerUnit: totalLandedCost / Math.max(1, existing.quantity),
                  effectiveUnitCost: (existing.baseCost + totalLandedCost) / Math.max(1, existing.quantity),
                };
                setCurrentLanded(updated);
                setLandedCosts(prev => [updated, ...prev]);
                setShowLandedForm(false);
              }}>{t('Add Component')}</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { Draft: 'var(--warning)', Approved: 'var(--success)', Superseded: 'var(--danger)' };
  return <span style={{ fontSize: fs.xs, fontWeight: 600, padding: `${sp.xs}px ${sp.md}px`, borderRadius: 4, background: (colors[status] || 'var(--accent)') + '20', color: colors[status] || 'var(--accent)' }}>{status}</span>;
}
