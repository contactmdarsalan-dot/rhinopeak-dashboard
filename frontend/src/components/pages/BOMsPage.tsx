'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Plus, Search, GitBranch, Edit3, Trash2, ChevronLeft, ChevronRight, ChevronDown, Layers, TreePine, FileDiff, MapPin, DollarSign, Route, Copy } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import { formatCurrency } from '@/lib/utils';
import type { BOM, BOMItem } from '@/lib/domain';

const statuses = ['Draft','Active','Revised','Obsolete'];
const units = ['pcs','kg','m','L','box','pallet','set'];

// ─── Multi-level preset BOMs (parent → child) ──────────────────────
const presetBOMs: BOM[] = [
  {
    id:'BOM-001', productId:'P001', productName:'Electric Scooter', version:'2.0',
    description:'Complete electric scooter assembly', revisionNo:3, status:'Active',
    effectiveDate:'2026-01-15', isAssembly:true, routingId:'ROUTING-001', standardCost:45200,
    items:[
      {componentId:'C001',componentName:'Frame Assembly',quantity:1,unit:'pcs',scrapPercent:2,isSubAssembly:true,costPerUnit:12500},
      {componentId:'C002',componentName:'Battery Pack',quantity:1,unit:'pcs',scrapPercent:1,costPerUnit:18000,isSubAssembly:true},
      {componentId:'C003',componentName:'Electric Motor',quantity:1,unit:'pcs',scrapPercent:3,costPerUnit:8500},
      {componentId:'C004',componentName:'Wheel Set',quantity:2,unit:'pcs',scrapPercent:2,costPerUnit:2200},
      {componentId:'C005',componentName:'Handlebar Assembly',quantity:1,unit:'pcs',scrapPercent:1,costPerUnit:1500},
      {componentId:'C006',componentName:'Wiring Harness',quantity:1,unit:'pcs',scrapPercent:4,costPerUnit:800},
      {componentId:'C007',componentName:'Fasteners Kit',quantity:1,unit:'set',scrapPercent:5,costPerUnit:350},
    ],
    createdAt:'2026-01-01T00:00:00Z',
  },
  {
    id:'BOM-002', productId:'P001-SUB', productName:'Frame Assembly', version:'1.2',
    description:'Welded frame with suspension mounts', revisionNo:2, status:'Active',
    effectiveDate:'2026-01-10', parentBomId:'BOM-001', isAssembly:true, routingId:'ROUTING-002', standardCost:12500,
    items:[
      {componentId:'C008',componentName:'Steel Tubing',quantity:6,unit:'m',scrapPercent:8,costPerUnit:800},
      {componentId:'C009',componentName:'Suspension Mounts',quantity:2,unit:'pcs',scrapPercent:3,costPerUnit:1200},
      {componentId:'C010',componentName:'Welding Consumables',quantity:1,unit:'kg',scrapPercent:15,costPerUnit:400},
      {componentId:'C011',componentName:'Paint Coating',quantity:1,unit:'L',scrapPercent:5,costPerUnit:600},
    ],
    createdAt:'2026-01-05T00:00:00Z',
  },
  {
    id:'BOM-003', productId:'P001-SUB2', productName:'Battery Pack 48V', version:'1.0',
    description:'48V lithium-ion battery pack assembly', revisionNo:1, status:'Active',
    effectiveDate:'2026-01-12', parentBomId:'BOM-001', isAssembly:true, routingId:'ROUTING-003', standardCost:18000,
    items:[
      {componentId:'C012',componentName:'Li-Ion Cells (18650)',quantity:40,unit:'pcs',scrapPercent:2,costPerUnit:320},
      {componentId:'C013',componentName:'BMS Module',quantity:1,unit:'pcs',scrapPercent:1,costPerUnit:2200},
      {componentId:'C014',componentName:'Battery Casing',quantity:1,unit:'pcs',scrapPercent:3,costPerUnit:1500},
      {componentId:'C015',componentName:'Connector Wire Set',quantity:1,unit:'set',scrapPercent:2,costPerUnit:500},
    ],
    createdAt:'2026-01-08T00:00:00Z',
  },
  {
    id:'BOM-004', productId:'P002', productName:'Sub-assembly B', version:'2.1',
    description:'Sub-assembly with fasteners', revisionNo:3, status:'Active',
    effectiveDate:'2026-02-15', isAssembly:false,
    items:[
      {componentId:'C003',componentName:'Plate Steel',quantity:2,unit:'pcs',scrapPercent:3,costPerUnit:450},
      {componentId:'C004',componentName:'Bracket',quantity:4,unit:'pcs',scrapPercent:5,costPerUnit:120},
    ],
    createdAt:'2026-01-20T00:00:00Z',
  },
  {
    id:'BOM-005', productId:'P003', productName:'Engine Block', version:'1.0',
    description:'Engine block casting BOM', revisionNo:1, status:'Draft',
    effectiveDate:'', isAssembly:false,
    items:[
      {componentId:'C005',componentName:'Cast Iron Ingot',quantity:15,unit:'kg',scrapPercent:10,costPerUnit:80},
      {componentId:'C006',componentName:'Screw Set M10',quantity:8,unit:'pcs',scrapPercent:2,costPerUnit:15},
    ],
    createdAt:'',
  },
  {
    id:'BOM-006', productId:'P004', productName:'Handlebar Assembly v1', version:'1.0',
    description:'Original handlebar assembly (superseded)', revisionNo:1, status:'Obsolete',
    effectiveDate:'2025-06-01', isAssembly:true, standardCost:1400,
    items:[
      {componentId:'C016',componentName:'Handlebar Tube',quantity:1,unit:'pcs',scrapPercent:3,costPerUnit:600},
      {componentId:'C017',componentName:'Grip Set',quantity:2,unit:'pcs',scrapPercent:2,costPerUnit:250},
      {componentId:'C018',componentName:'Clamp Set',quantity:1,unit:'set',scrapPercent:4,costPerUnit:200},
    ],
    createdAt:'2025-05-15T00:00:00Z',
  },
  {
    id:'BOM-007', productId:'P004', productName:'Handlebar Assembly', version:'2.0',
    description:'Revised handlebar with ergonomic grips', revisionNo:2, status:'Revised',
    effectiveDate:'2026-01-20', isAssembly:true, routingId:'ROUTING-004', standardCost:1500,
    items:[
      {componentId:'C016',componentName:'Handlebar Tube',quantity:1,unit:'pcs',scrapPercent:2,costPerUnit:600},
      {componentId:'C019',componentName:'Ergonomic Grip Set',quantity:2,unit:'pcs',scrapPercent:2,costPerUnit:400},
      {componentId:'C018',componentName:'Clamp Set',quantity:1,unit:'set',scrapPercent:3,costPerUnit:200},
    ],
    createdAt:'2026-01-10T00:00:00Z',
  },
];

// ─── Helper: build multi-level tree ────────────────────────────────
interface BOMNode {
  bom: BOM;
  children: BOMNode[];
  depth: number;
}

function buildTree(allBOMs: BOM[]): BOMNode[] {
  const childrenOf = new Map<string, BOM[]>();
  for (const bom of allBOMs) {
    const parentId = bom.parentBomId || '';
    if (!childrenOf.has(parentId)) childrenOf.set(parentId, []);
    childrenOf.get(parentId)!.push(bom);
  }
  function build(parentId: string, depth: number): BOMNode[] {
    return (childrenOf.get(parentId) || [])
      .sort((a, b) => a.productName.localeCompare(b.productName))
      .map(bom => ({
        bom,
        children: build(bom.id, depth + 1),
        depth,
      }));
  }
  return build('', 0);
}

function flattenTree(nodes: BOMNode[]): BOMNode[] {
  const result: BOMNode[] = [];
  function walk(list: BOMNode[]) {
    for (const n of list) { result.push(n); walk(n.children); }
  }
  walk(nodes);
  return result;
}

function findBOM(allBOMs: BOM[], productId: string, version: string): BOM | undefined {
  return allBOMs.find(b => b.productId === productId && b.version === version);
}

// ─── Cost roll-up ──────────────────────────────────────────────────
function calcComponentCost(item: BOMItem, allBOMs: BOM[]): { materialCost: number; scrapCost: number; total: number } {
  const base = (item.costPerUnit || 0) * item.quantity;
  if (item.isSubAssembly && item.childBomId) {
    const child = allBOMs.find(b => b.id === item.childBomId);
    if (child) return calcBOMCost(child, allBOMs);
  }
  if (item.isSubAssembly) {
    const childBOM = findBOM(allBOMs, item.componentId, 'latest');
    if (childBOM) return calcBOMCost(childBOM, allBOMs);
  }
  const scrap = base * (item.scrapPercent / 100);
  return { materialCost: base, scrapCost: scrap, total: base + scrap };
}

function calcBOMCost(bom: BOM, allBOMs: BOM[]): { materialCost: number; scrapCost: number; total: number } {
  let materialCost = 0, scrapCost = 0;
  for (const item of bom.items) {
    const c = calcComponentCost(item, allBOMs);
    materialCost += c.materialCost;
    scrapCost += c.scrapCost;
  }
  return { materialCost, scrapCost, total: materialCost + scrapCost };
}

// ─── Version diff ──────────────────────────────────────────────────
interface DiffItem {
  componentId: string;
  componentName: string;
  change: 'added' | 'removed' | 'modified' | 'unchanged';
  oldQty?: number;
  newQty?: number;
  oldScrap?: number;
  newScrap?: number;
  oldUnit?: string;
  newUnit?: string;
}

function diffVersions(oldBOM: BOM, newBOM: BOM): DiffItem[] {
  const oldMap = new Map(oldBOM.items.map(i => [i.componentId, i]));
  const newMap = new Map(newBOM.items.map(i => [i.componentId, i]));
  const allIds = new Set([...oldMap.keys(), ...newMap.keys()]);
  const diffs: DiffItem[] = [];
  for (const id of allIds) {
    const oldItem = oldMap.get(id);
    const newItem = newMap.get(id);
    if (!oldItem && newItem) {
      diffs.push({ componentId: id, componentName: newItem.componentName, change: 'added', newQty: newItem.quantity, newScrap: newItem.scrapPercent, newUnit: newItem.unit });
    } else if (oldItem && !newItem) {
      diffs.push({ componentId: id, componentName: oldItem.componentName, change: 'removed', oldQty: oldItem.quantity, oldScrap: oldItem.scrapPercent, oldUnit: oldItem.unit });
    } else if (oldItem && newItem) {
      const changed = oldItem.quantity !== newItem.quantity || oldItem.scrapPercent !== newItem.scrapPercent || oldItem.unit !== newItem.unit || oldItem.componentName !== newItem.componentName;
      diffs.push({
        componentId: id, componentName: newItem.componentName, change: changed ? 'modified' : 'unchanged',
        oldQty: oldItem.quantity, newQty: newItem.quantity, oldScrap: oldItem.scrapPercent, newScrap: newItem.scrapPercent,
        oldUnit: oldItem.unit, newUnit: newItem.unit,
      });
    }
  }
  return diffs;
}

// ─── Where-used ────────────────────────────────────────────────────
function whereUsed(componentId: string, allBOMs: BOM[]): { bom: BOM; item: BOMItem }[] {
  const results: { bom: BOM; item: BOMItem }[] = [];
  for (const bom of allBOMs) {
    const match = bom.items.find(i => i.componentId === componentId || i.componentName.toLowerCase().includes(componentId.toLowerCase()));
    if (match) results.push({ bom, item: match });
  }
  return results;
}

// ═══════════════════════════════════════════════════════════════════
// BOMTreeRecursive Component
// ═══════════════════════════════════════════════════════════════════
function BOMTreeRecursive({ nodes, expandedSet, toggleExpand, allBOMs, onEdit, onDelete, t, canManage, costVisible }: {
  nodes: BOMNode[];
  expandedSet: Set<string>;
  toggleExpand: (id: string) => void;
  allBOMs: BOM[];
  onEdit: (b: BOM) => void;
  onDelete: (id: string) => void;
  t: (k: string) => string;
  canManage: boolean;
  costVisible: boolean;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  return (
    <>
      {nodes.map(node => {
        const isExpanded = expandedSet.has(node.bom.id);
        const hasChildren = node.children.length > 0;
        const cost = costVisible ? calcBOMCost(node.bom, allBOMs) : null;
        return (
          <div key={node.bom.id}>
            <div
              style={{ display:'flex', alignItems:'center', gap: sp.md, padding: `${sp.md}px ${sp.lg}px`, borderRadius: br.md, marginBottom: sp.xs, cursor:'pointer', background: hoveredId === node.bom.id ? 'var(--hover)' : 'transparent', transition:'background .15s' }}
              onMouseEnter={() => setHoveredId(node.bom.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => hasChildren && toggleExpand(node.bom.id)}
            >
              {/* Indent */}
              <div style={{ display:'flex', gap: sp.xs, marginRight: sp.sm }}>
                {Array.from({ length: node.depth }).map((_, i) => (
                  <div key={i} style={{ width:20, borderLeft:'1px dashed var(--border)', height:20 }} />
                ))}
              </div>
              {/* Expand/collapse */}
              <div style={{ width:20, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text-muted)' }}>
                {hasChildren ? (isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />) : <div style={{ width:14 }} />}
              </div>
              {/* Icon */}
              <div style={{ width:28, height:28, borderRadius: br.sm, display:'flex', alignItems:'center', justifyContent:'center',
                background: node.bom.isAssembly ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : 'color-mix(in srgb, var(--text-muted) 8%, transparent)',
                color: node.bom.isAssembly ? 'var(--accent)' : 'var(--text-muted)' }}>
                {node.bom.isAssembly ? <Layers size={14} /> : <GitBranch size={14} />}
              </div>
              {/* Info */}
              <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap: sp.md }}>
                  <strong style={{ fontSize:fs.lg, color:'var(--text-primary)' }}>{node.bom.productName}</strong>
                  <span style={{ fontSize:fs.xs, color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>v{node.bom.version}</span>
                  <span style={{ fontSize: fs.xs, fontWeight:700, padding: `${sp.xs}px ${sp.sm}px`, borderRadius: 4,
                    background: node.bom.status === 'Active' ? 'color-mix(in srgb, var(--success) 12%, transparent)' : node.bom.status === 'Obsolete' ? 'color-mix(in srgb, var(--danger) 12%, transparent)' : 'color-mix(in srgb, var(--text-muted) 8%, transparent)',
                    color: node.bom.status === 'Active' ? 'var(--success)' : node.bom.status === 'Obsolete' ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {t(node.bom.status)}
                  </span>
                </div>
                <div style={{ fontSize:fs.xs, color:'var(--text-secondary)' }}>
                  {node.bom.description} &middot; {node.bom.items.length} {t('components')}
                  {node.bom.routingId && <span> &middot; <Route size={11} style={{ display:'inline', verticalAlign:'middle' }} /> {node.bom.routingId}</span>}
                  {cost && <span> &middot; <DollarSign size={11} style={{ display:'inline', verticalAlign:'middle' }} /> {formatCurrency(cost.total)}</span>}
                </div>
              </div>
              {/* Actions */}
              <div style={{ display:'flex', gap: sp.xs, opacity: hoveredId === node.bom.id ? 1 : 0.3, transition:'opacity .15s' }}>
                <UIButton variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); onEdit(node.bom); }} disabled={!canManage}><Edit3 size={13} /></UIButton>
                <UIButton variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); onDelete(node.bom.id); }} disabled={!canManage} style={{ color:'var(--danger)' }}><Trash2 size={13} /></UIButton>
              </div>
            </div>
            {isExpanded && hasChildren && (
              <BOMTreeRecursive nodes={node.children} expandedSet={expandedSet} toggleExpand={toggleExpand} allBOMs={allBOMs} onEdit={onEdit} onDelete={onDelete} t={t} canManage={canManage} costVisible={costVisible} />
            )}
          </div>
        );
      })}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════════════════════════════
type Tab = 'list' | 'tree' | 'where-used';

export function BOMsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [records, setRecords] = useState<BOM[]>(presetBOMs);
  const [activeTab, setActiveTab] = useState<Tab>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCost, setShowCost] = useState(false);

  // ── Tree state ──
  const [expandedSet, setExpandedSet] = useState<Set<string>>(new Set(['BOM-001']));
  const toggleExpand = (id: string) => setExpandedSet(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const tree = useMemo(() => buildTree(records), [records]);
  const flatTree = useMemo(() => flattenTree(tree), [tree]);

  // ── Version diff state ──
  const [showDiff, setShowDiff] = useState(false);
  const [diffOldId, setDiffOldId] = useState('');
  const [diffNewId, setDiffNewId] = useState('');
  const diffResult = useMemo(() => {
    if (!diffOldId || !diffNewId) return [];
    const oldBOM = records.find(r => r.id === diffOldId);
    const newBOM = records.find(r => r.id === diffNewId);
    if (!oldBOM || !newBOM) return [];
    return diffVersions(oldBOM, newBOM);
  }, [diffOldId, diffNewId, records]);

  // ── Where-used state ──
  const [wuSearch, setWuSearch] = useState('');
  const wuResults = useMemo(() => {
    if (!wuSearch.trim()) return [];
    return whereUsed(wuSearch.trim(), records);
  }, [wuSearch, records]);

  // ── Form state ──
  const [fProdId, setFProdId] = useState('');
  const [fProdName, setFProdName] = useState('');
  const [fVersion, setFVersion] = useState('1.0');
  const [fDesc, setFDesc] = useState('');
  const [fStatus, setFStatus] = useState('Draft');
  const [fEffDate, setFEffDate] = useState('');
  const [fRevNo, setFRevNo] = useState(1);
  const [fIsAssembly, setFIsAssembly] = useState(false);
  const [fRoutingId, setFRoutingId] = useState('');
  const [fParentId, setFParentId] = useState('');
  const [fItems, setFItems] = useState<BOMItem[]>([{componentId:'',componentName:'',quantity:1,unit:'pcs',scrapPercent:0,costPerUnit:0,isSubAssembly:false}]);

  const itemsPerPage = 10;

  // ── Filtered list ──
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      return !q || r.productName.toLowerCase().includes(q) || r.productId.toLowerCase().includes(q) || r.version.includes(q);
    });
  }, [records, search, statusFilter]);

  const paginated = useMemo(() => { const s = (currentPage-1)*itemsPerPage; return filtered.slice(s, s+itemsPerPage); }, [filtered, currentPage]);
  const totalPages = Math.ceil(filtered.length/itemsPerPage) || 1;

  // ── Same product versions (for diff selector) ──
  const productVersions = useMemo(() => {
    const map = new Map<string, BOM[]>();
    for (const r of records) {
      if (!map.has(r.productId)) map.set(r.productId, []);
      map.get(r.productId)!.push(r);
    }
    return map;
  }, [records]);

  const diffProductOptions = useMemo(() => {
    const result: { productId: string; productName: string; versions: BOM[] }[] = [];
    for (const [pid, boms] of productVersions) {
      if (boms.length >= 2) result.push({ productId: pid, productName: boms[0].productName, versions: boms });
    }
    return result;
  }, [productVersions]);

  const reset = () => {
    setEditingId(null); setFProdId(''); setFProdName(''); setFVersion('1.0'); setFDesc('');
    setFStatus('Draft'); setFEffDate(''); setFRevNo(1); setFIsAssembly(false); setFRoutingId(''); setFParentId('');
    setFItems([{componentId:'',componentName:'',quantity:1,unit:'pcs',scrapPercent:0,costPerUnit:0,isSubAssembly:false}]);
  };

  const openModal = (r?: BOM) => {
    if (r) {
      setEditingId(r.id); setFProdId(r.productId); setFProdName(r.productName); setFVersion(r.version);
      setFDesc(r.description); setFStatus(r.status); setFEffDate(r.effectiveDate); setFRevNo(r.revisionNo);
      setFIsAssembly(r.isAssembly || false); setFRoutingId(r.routingId || ''); setFParentId(r.parentBomId || '');
      setFItems(r.items.map(i => ({...i})));
    } else reset();
    setShowModal(true);
  };

  const addItem = () => setFItems(prev => [...prev, {componentId:'',componentName:'',quantity:1,unit:'pcs',scrapPercent:0,costPerUnit:0,isSubAssembly:false}]);
  const removeItem = (idx: number) => setFItems(prev => prev.filter((_,i) => i !== idx));
  const updItem = (idx: number, field: keyof BOMItem, value: string|number|boolean) => setFItems(prev => prev.map((item,i) => i === idx ? {...item, [field]: value} : item));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const filteredItems = fItems.filter(i => i.componentId.trim());
    const costSum = filteredItems.reduce((s, i) => s + (i.costPerUnit || 0) * i.quantity, 0);
    const record: BOM = {
      id: editingId || 'BOM-'+Date.now().toString(36), productId: fProdId, productName: fProdName,
      version: fVersion, description: fDesc, items: filteredItems,
      revisionNo: fRevNo, status: fStatus, effectiveDate: fEffDate,
      isAssembly: fIsAssembly, parentBomId: fParentId || undefined,
      routingId: fRoutingId || undefined, standardCost: costSum,
      createdAt: editingId ? undefined : now, updatedAt: now,
    };
    if (editingId) setRecords(prev => prev.map(r => r.id === editingId ? {...r, ...record} : r));
    else setRecords(prev => [record, ...prev]);
    setShowModal(false); reset();
  };

  const handleDelete = (id: string) => setRecords(prev => prev.filter(r => r.id !== id));

  const statusBadge = (s: string) => {
    const colors: Record<string,string> = {Draft:'var(--text-muted)',Active:'var(--success)',Revised:'var(--warning)',Obsolete:'var(--danger)'};
    return <span style={{ background:'color-mix(in srgb, '+(colors[s]||'var(--text-muted)')+' 12%, transparent)', color:colors[s]||'var(--text-muted)', fontSize: fs.xs, fontWeight:700, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm }}>{t(s)}</span>;
  };

  // ─── Tabs ──────────────────────────────────────────────────────
  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding: `${sp.md}px ${sp.xl}px`, fontSize:fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius: br.md, cursor:'pointer', display:'flex', alignItems:'center', gap: sp.md, transition:'all .15s',
  });

  const tabHeader = (
    <div style={{ display:'flex', alignItems:'center', gap: sp.md, marginBottom: sp.xl, flexWrap:'wrap', background:'var(--bg-table)', padding: sp.sm, borderRadius: br.xl, border:'1px solid var(--border)', width:'fit-content' }}>
      <button style={tabStyle('list')} onClick={() => setActiveTab('list')}><GitBranch size={14} /> {t('List')}</button>
      <button style={tabStyle('tree')} onClick={() => setActiveTab('tree')}><TreePine size={14} /> {t('Tree View')} <span style={{ fontSize: fs.xs, opacity:0.7 }}>({records.length} BOMs)</span></button>
      <button style={tabStyle('where-used')} onClick={() => setActiveTab('where-used')}><MapPin size={14} /> {t('Where Used')}</button>
    </div>
  );

  return (
    <div style={{ display:'flex', flexDirection:'column', gap: sp['2xl'] }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap: sp.xl, flexWrap:'wrap' }}>
        <div>
          <h1 style={{ color:'var(--text-primary)', fontSize:fs['4xl'], fontWeight:700, margin:0 }}>{t('Bill of Materials')}</h1>
          <p style={{ color:'var(--text-secondary)', fontSize:fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Multi-level BOM with version control, where-used, and cost roll-up')}</p>
        </div>
        <div style={{ display:'flex', gap: sp.md }}>
          <Button variant="secondary" onClick={() => setShowCost(v => !v)}>{t(showCost ? 'Hide Cost' : 'Show Cost')}</Button>
          <Button onClick={() => { setActiveTab('list'); openModal(); }} disabled={!canManage}><Plus size={14} /> {t('Add BOM')}</Button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px, 1fr))', gap: sp.xl }}>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding: `${sp['2xl']}px`, display:'flex', alignItems:'center', gap: sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--accent) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><GitBranch size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Total BOMs')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{records.length}</span></div>
        </div>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding: `${sp['2xl']}px`, display:'flex', alignItems:'center', gap: sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--success) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--success)' }}><Layers size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Components')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{records.reduce((s,r) => s + r.items.length, 0)}</span></div>
        </div>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding: `${sp['2xl']}px`, display:'flex', alignItems:'center', gap: sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--accent) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}><TreePine size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Assemblies')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{records.filter(r => r.isAssembly).length}</span></div>
        </div>
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding: `${sp['2xl']}px`, display:'flex', alignItems:'center', gap: sp.xl }}>
          <div style={{ width:44, height:44, borderRadius:br.xl, background:'color-mix(in srgb, var(--warning) 12%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--warning)' }}><DollarSign size={22} /></div>
          <div><span style={{ color:'var(--text-muted)', fontSize:fs.sm, fontWeight:600 }}>{t('Total Std Cost')}</span><span style={{ color:'var(--text-primary)', fontSize:fs['3xl'], fontWeight:700, display:'block' }}>{formatCurrency(records.reduce((s, r) => s + (r.standardCost || 0), 0))}</span></div>
        </div>
      </div>

      {/* Tab bar */}
      {tabHeader}

      {/* ─── Tab: List ─────────────────────────────────────────── */}
      {activeTab === 'list' && (
        <>
          <div style={{ display:'flex', alignItems:'center', gap: sp.lg, flexWrap:'wrap', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp.xl }}>
            <div style={{ position:'relative', flex:'1 1 240px' }}>
              <span style={{ position:'absolute', left: sp.lg, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', display:'flex' }}><Search size={15} /></span>
              <input value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} placeholder={t('Search BOMs...')} style={{ ...controlStyle, paddingLeft: 36 }} />
            </div>
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }} style={{ ...controlStyle, width:140 }}>
              <option value="All">{t('All Status')}</option>
              {statuses.map(s => <option key={s} value={s}>{t(s)}</option>)}
            </select>
          </div>

          <Panel>
            <div style={{ overflowX:'auto' }}>
              <table className="responsive-card-table" style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ borderBottom:'1px solid var(--border)' }}>
                    {['Product','Version','Type','Components','Revision','Status','Std Cost',''].map(h => <th key={h} style={{...th, padding: `${sp.lg}px ${sp.xl}px`}}>{t(h)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign:'center', padding: sp['5xl'], color:'var(--text-muted)' }}>{t('No BOMs found')}</td></tr>
                  ) : paginated.map(record => (
                    <tr key={record.id} style={{ borderBottom:'1px solid var(--border)', transition:'background .15s' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='var(--hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><strong>{record.productName}</strong><br /><span style={{ fontSize:fs.sm, color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>{record.productId}</span></td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily:'var(--font-mono)', fontSize:fs.sm }}>{record.version}{record.parentBomId && <span style={{ color:'var(--text-muted)', fontSize: fs.xs }}> (sub)</span>}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{record.isAssembly ? <span style={{ color:'var(--accent)', fontWeight:600 }}>{t('Assembly')}</span> : <span style={{ color:'var(--text-muted)' }}>{t('Component')}</span>}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight:600 }}>{record.items.length}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>v{record.revisionNo}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{statusBadge(record.status)}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily:'var(--font-mono)', fontSize:fs.sm }}>{showCost && record.standardCost ? formatCurrency(record.standardCost) : '-'}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                        <div style={{ display:'flex', gap: sp.xs }}>
                          <UIButton variant="ghost" size="icon-sm" title={t('Compare versions')} onClick={() => {
                            const sameProd = productVersions.get(record.productId);
                            if (sameProd && sameProd.length >= 2) {
                              const others = sameProd.filter(v => v.id !== record.id);
                              setDiffOldId(others[0]?.id || record.id);
                              setDiffNewId(record.id);
                              setShowDiff(true);
                            }
                          }} disabled={(productVersions.get(record.productId)?.length || 0) < 2}><FileDiff size={14} /></UIButton>
                          <UIButton variant="ghost" size="icon-sm" onClick={() => openModal(record)} disabled={!canManage}><Edit3 size={14} /></UIButton>
                          <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(record.id)} disabled={!canManage} style={{ color:'var(--danger)' }}><Trash2 size={14} /></UIButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap: sp.lg, padding: `${sp.xl}px 0`, borderTop:'1px solid var(--border)', marginTop: sp.md }}>
                <UIButton variant="ghost" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p-1)}><ChevronLeft size={16} /> {t('Prev')}</UIButton>
                <span style={{ color:'var(--text-secondary)', fontSize:fs.sm }}>{t('Page')} {currentPage} {t('of')} {totalPages}</span>
                <UIButton variant="ghost" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p+1)}>{t('Next')} <ChevronRight size={16} /></UIButton>
              </div>
            )}
          </Panel>
        </>
      )}

      {/* ─── Tab: Tree View ─────────────────────────────────────── */}
      {activeTab === 'tree' && (
        <Panel>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding: `${sp.lg}px ${sp.xl}px`, borderBottom:'1px solid var(--border)' }}>
            <div style={{ display:'flex', alignItems:'center', gap: sp.md }}>
              <TreePine size={16} style={{ color:'var(--accent)' }} />
              <span style={{ fontWeight:600, fontSize:fs.lg }}>{t('Multi-level BOM Tree')}</span>
              <span style={{ color:'var(--text-muted)', fontSize:fs.sm }}>({tree.length} {t('top-level assemblies')})</span>
            </div>
            <div style={{ display:'flex', gap: sp.sm }}>
              <UIButton variant="ghost" size="sm" onClick={() => setExpandedSet(new Set(records.map(r => r.id)))}>{t('Expand All')}</UIButton>
              <UIButton variant="ghost" size="sm" onClick={() => setExpandedSet(new Set())}>{t('Collapse All')}</UIButton>
            </div>
          </div>
          <div style={{ padding: `${sp.md}px 0` }}>
            <BOMTreeRecursive nodes={tree} expandedSet={expandedSet} toggleExpand={toggleExpand} allBOMs={records} onEdit={openModal} onDelete={handleDelete} t={t} canManage={canManage} costVisible={showCost} />
          </div>
          {/* Legend */}
          <div style={{ display:'flex', gap: sp.xl, padding: `${sp.md}px ${sp.xl}px`, borderTop:'1px solid var(--border)', fontSize:fs.xs, color:'var(--text-muted)' }}>
            <span><Layers size={12} style={{ display:'inline', verticalAlign:'middle', color:'var(--accent)' }} /> {t('Assembly')}</span>
            <span><GitBranch size={12} style={{ display:'inline', verticalAlign:'middle' }} /> {t('Component')}</span>
            <span><Route size={12} style={{ display:'inline', verticalAlign:'middle' }} /> {t('Has routing')}</span>
            {showCost && <span><DollarSign size={12} style={{ display:'inline', verticalAlign:'middle' }} /> {t('Cost shown')}</span>}
          </div>
        </Panel>
      )}

      {/* ─── Tab: Where Used ────────────────────────────────────── */}
      {activeTab === 'where-used' && (
        <div style={{ display:'flex', flexDirection:'column', gap: sp.xl }}>
          <div style={{ display:'flex', alignItems:'center', gap: sp.lg, background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:br['3xl'], padding:sp.xl }}>
            <div style={{ position:'relative', flex:'1 1 320px' }}>
              <span style={{ position:'absolute', left: sp.lg, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', display:'flex' }}><Search size={15} /></span>
              <input value={wuSearch} onChange={e => setWuSearch(e.target.value)} placeholder={t('Search component ID or name...')} style={{ ...controlStyle, paddingLeft:36 }} />
            </div>
            <span style={{ color:'var(--text-muted)', fontSize:fs.sm }}>{wuResults.length} {t('results')}</span>
          </div>

          {wuResults.length === 0 && wuSearch.trim() && (
            <Panel><div style={{ padding: sp['5xl'], textAlign:'center', color:'var(--text-muted)' }}>{t('No BOMs use this component')}</div></Panel>
          )}

          {wuResults.length > 0 && (
            <Panel>
              <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom:'1px solid var(--border)', fontWeight:600, fontSize:fs.lg, display:'flex', alignItems:'center', gap: sp.md }}>
                <MapPin size={16} style={{ color:'var(--accent)' }} />
                {t('Where used:')} &quot;{wuSearch}&quot;
              </div>
              {wuResults.map((res, idx) => {
                const cost = showCost ? (res.item.costPerUnit || 0) * res.item.quantity : null;
                return (
                  <div key={idx} style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom: idx < wuResults.length - 1 ? '1px solid var(--border)' : 'none', display:'flex', alignItems:'center', gap: sp.lg }}>
                    <div style={{ width:32, height:32, borderRadius: br.sm, background:'color-mix(in srgb, var(--accent) 10%, transparent)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)' }}>
                      <GitBranch size={14} />
                    </div>
                    <div style={{ flex:1 }}>
                      <div><strong>{res.bom.productName}</strong> <span style={{ fontFamily:'var(--font-mono)', fontSize:fs.sm, color:'var(--text-muted)' }}>v{res.bom.version}</span></div>
                      <div style={{ fontSize:fs.sm, color:'var(--text-secondary)' }}>
                        {t('Qty')}: {res.item.quantity} {res.item.unit} &middot; {t('Scrap')}: {res.item.scrapPercent}% &middot; {t('Component')}: {res.item.componentId} - {res.item.componentName}
                        {res.item.isSubAssembly && <span> &middot; <Layers size={12} style={{ display:'inline', verticalAlign:'middle' }} /> {t('Sub-assembly')}</span>}
                        {cost !== null && <span> &middot; <DollarSign size={12} style={{ display:'inline', verticalAlign:'middle' }} /> {formatCurrency(cost)}</span>}
                      </div>
                    </div>
                    <div style={{ display:'flex', gap: sp.sm }}>
                      {statusBadge(res.bom.status)}
                    </div>
                  </div>
                );
              })}
            </Panel>
          )}
        </div>
      )}

      {/* ─── Modal: Add/Edit BOM ────────────────────────────────── */}
      {showModal && (
        <Modal title={editingId ? t('Edit BOM') : t('Add BOM')} onClose={() => { setShowModal(false); reset(); }}>
          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap: sp.xl }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap: sp.lg }}>
              <div><Field label={t('Product ID')}><input value={fProdId} onChange={e => setFProdId(e.target.value)} required placeholder="P001" style={{...controlStyle, width:'100%'}} /></Field></div>
              <div><Field label={t('Product Name')}><input value={fProdName} onChange={e => setFProdName(e.target.value)} required placeholder="Assembly A" style={{...controlStyle, width:'100%'}} /></Field></div>
              <div><Field label={t('Version')}><input value={fVersion} onChange={e => setFVersion(e.target.value)} placeholder="1.0" style={{...controlStyle, width:'100%'}} /></Field></div>
              <div><Field label={t('Status')}><select value={fStatus} onChange={e => setFStatus(e.target.value)} style={{...controlStyle, width:'100%'}}>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></Field></div>
              <div><Field label={t('Revision No')}><input type="number" value={fRevNo} onChange={e => setFRevNo(Number(e.target.value))} min={1} style={{...controlStyle, width:'100%'}} /></Field></div>
              <div><Field label={t('Effective Date')}><input type="date" value={fEffDate} onChange={e => setFEffDate(e.target.value)} style={{...controlStyle, width:'100%'}} /></Field></div>
            </div>

            {/* Assembly & routing fields */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap: sp.lg }}>
              <div>
                <label style={{ display:'flex', alignItems:'center', gap: sp.md, fontSize:fs.sm, color:'var(--text-secondary)', marginBottom: sp.md }}>
                  <input type="checkbox" checked={fIsAssembly} onChange={e => setFIsAssembly(e.target.checked)} /> {t('This is a manufactured assembly')}
                </label>
                <Field label={t('Parent BOM (optional)')}>
                  <select value={fParentId} onChange={e => setFParentId(e.target.value)} style={{...controlStyle, width:'100%'}}>
                    <option value="">{t('None — top level')}</option>
                    {records.filter(r => r.isAssembly && r.id !== editingId).map(r => (
                      <option key={r.id} value={r.id}>{r.productName} v{r.version}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div>
                <Field label={t('Routing ID (optional)')}>
                  <select value={fRoutingId} onChange={e => setFRoutingId(e.target.value)} style={{...controlStyle, width:'100%'}}>
                    <option value="">{t('None')}</option>
                    {['ROUTING-001','ROUTING-002','ROUTING-003','ROUTING-004'].map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <p style={{ fontSize:fs.xs, color:'var(--text-muted)', margin: `${sp.sm}px 0 0` }}>{t('Link to a manufacturing routing for process visibility')}</p>
              </div>
            </div>
            <div><Field label={t('Description')}><textarea value={fDesc} onChange={e => setFDesc(e.target.value)} rows={2} style={{...controlStyle, width:'100%', resize:'vertical'}} /></Field></div>

            {/* Components */}
            <div>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: sp.md }}>
                <label style={{ fontSize:fs.sm, fontWeight:600, color:'var(--text-muted)' }}>{t('Components')}</label>
                <UIButton variant="ghost" size="sm" onClick={addItem}><Plus size={13} /> {t('Add Item')}</UIButton>
              </div>
              {fItems.map((item, idx) => (
                <div key={idx} style={{ border:'1px solid var(--border)', borderRadius: br.md, padding: sp.md, marginBottom: br.sm }}>
                  <div style={{ display:'grid', gridTemplateColumns:'0.8fr 1.2fr 70px 60px 60px', gap: br.sm, marginBottom: sp.sm, alignItems:'end' }}>
                    <input value={item.componentId} onChange={e => updItem(idx,'componentId',e.target.value)} placeholder="ID" style={{...controlStyle}} />
                    <input value={item.componentName} onChange={e => updItem(idx,'componentName',e.target.value)} placeholder="Name" style={{...controlStyle}} />
                    <input type="number" value={item.quantity} onChange={e => updItem(idx,'quantity',Number(e.target.value))} min={0} step={0.01} style={{...controlStyle}} />
                    <select value={item.unit} onChange={e => updItem(idx,'unit',e.target.value)} style={{...controlStyle}}>{units.map(u => <option key={u} value={u}>{u}</option>)}</select>
                    <input type="number" value={item.scrapPercent} onChange={e => updItem(idx,'scrapPercent',Number(e.target.value))} min={0} max={100} placeholder="Scrap%" title={t('Scrap %')} style={{...controlStyle}} />
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 80px 28px', gap: br.sm, alignItems:'end' }}>
                    <input type="number" value={item.costPerUnit || ''} onChange={e => updItem(idx,'costPerUnit',Number(e.target.value))} min={0} step={0.01} placeholder={t('Cost/unit')} style={{...controlStyle}} />
                    <label style={{ display:'flex', alignItems:'center', gap: br.sm, fontSize:fs.sm, color:'var(--text-secondary)' }}>
                      <input type="checkbox" checked={item.isSubAssembly || false} onChange={e => updItem(idx,'isSubAssembly',e.target.checked)} /> {t('Sub-assembly')}
                    </label>
                    {fItems.length > 1 && <UIButton variant="ghost" size="icon-sm" onClick={() => removeItem(idx)} style={{ color:'var(--danger)', justifySelf:'end' }}><Trash2 size={13} /></UIButton>}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display:'flex', justifyContent:'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowModal(false); reset(); }}>{t('Cancel')}</Button>
              <Button type="submit">{editingId ? t('Update') : t('Create')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── Modal: Version Diff ──────────────────────────────────── */}
      {showDiff && (
        <Modal title={t('Version Comparison')} onClose={() => setShowDiff(false)} width={800}>
          <div style={{ display:'flex', flexDirection:'column', gap: sp.xl }}>
            {/* Version selectors */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap: sp.xl }}>
              <div>
                <Field label={t('Old Version')}>
                  <select value={diffOldId} onChange={e => setDiffOldId(e.target.value)} style={{...controlStyle}}>
                    {records.filter(r => r.productId === records.find(x => x.id === diffNewId)?.productId).map(r => (
                      <option key={r.id} value={r.id}>{r.productName} v{r.version} ({r.status})</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div>
                <Field label={t('New Version')}>
                  <select value={diffNewId} onChange={e => setDiffNewId(e.target.value)} style={{...controlStyle}}>
                    {records.filter(r => r.productId === records.find(x => x.id === diffOldId)?.productId).map(r => (
                      <option key={r.id} value={r.id}>{r.productName} v{r.version} ({r.status})</option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>

            {/* Duplicate versions filter */}
            {diffProductOptions.map(group => (
              <div key={group.productId} style={{ marginBottom: sp.md }}>
                <div style={{ fontSize:fs.sm, fontWeight:600, color:'var(--text-muted)', marginBottom: sp.sm }}>{group.productName} ({group.versions.length} {t('versions')})</div>
                <div style={{ display:'flex', gap: br.sm, flexWrap:'wrap' }}>
                  <UIButton variant="ghost" size="sm" onClick={() => {
                    setDiffOldId(group.versions[0].id);
                    setDiffNewId(group.versions[group.versions.length - 1].id);
                  }}><Copy size={12} /> {t('Compare oldest to newest')}</UIButton>
                </div>
              </div>
            ))}

            {/* Diff result */}
            {diffResult.length > 0 && (
              <div style={{ border:'1px solid var(--border)', borderRadius: br.xl, overflow:'hidden' }}>
                <div style={{ padding: `${sp.lg}px ${sp.xl}px`, borderBottom:'1px solid var(--border)', fontWeight:600, fontSize:fs.lg, display:'flex', alignItems:'center', gap: sp.md }}>
                  <FileDiff size={16} style={{ color:'var(--accent)' }} />
                  {t('Changes')} ({diffResult.filter(d => d.change !== 'unchanged').length} {t('changes')})
                </div>
                <table style={{ width:'100%', borderCollapse:'collapse', fontSize:fs.md }}>
                  <thead>
                    <tr style={{ borderBottom:'1px solid var(--border)' }}>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`, width:80}}>{t('Change')}</th>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`}}>{t('Component')}</th>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`, textAlign:'right'}}>{t('Old Qty')}</th>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`, textAlign:'right'}}>{t('New Qty')}</th>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`}}>{t('Old Unit')}</th>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`}}>{t('New Unit')}</th>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`, textAlign:'right'}}>{t('Old Scrap%')}</th>
                      <th style={{...th, padding: `${sp.md}px ${sp.lg}px`, textAlign:'right'}}>{t('New Scrap%')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diffResult.map((d, idx) => {
                      const color = d.change === 'added' ? 'var(--success)' : d.change === 'removed' ? 'var(--danger)' : d.change === 'modified' ? 'var(--warning)' : 'inherit';
                      return (
                        <tr key={idx} style={{ borderBottom:'1px solid var(--border)', background: d.change === 'unchanged' ? 'transparent' : 'color-mix(in srgb, '+color+' 4%, transparent)' }}>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>
                            <span style={{ fontSize: fs.xs, fontWeight:700, padding: `${sp.xs}px ${br.sm}px`, borderRadius: 4, background: color+'18', color }}>
                              {d.change === 'added' ? t('ADDED') : d.change === 'removed' ? t('REMOVED') : d.change === 'modified' ? t('CHANGED') : ''}
                            </span>
                          </td>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px` }}><strong>{d.componentName}</strong><br /><span style={{ fontSize:fs.xs, color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>{d.componentId}</span></td>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign:'right', fontFamily:'var(--font-mono)' }}>{d.oldQty ?? '-'}</td>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign:'right', fontFamily:'var(--font-mono)' }}>{d.newQty ?? '-'}</td>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>{d.oldUnit ?? '-'}</td>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>{d.newUnit ?? '-'}</td>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign:'right' }}>{d.oldScrap != null ? d.oldScrap + '%' : '-'}</td>
                          <td style={{ padding: `${sp.md}px ${sp.lg}px`, textAlign:'right' }}>{d.newScrap != null ? d.newScrap + '%' : '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
