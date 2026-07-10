'use client';
import { FormEvent, useMemo, useState } from 'react';
import {
  Plus, Search, ClipboardList, Edit3, Trash2, ChevronLeft, ChevronRight,
  AlertTriangle, CheckCircle2, BarChart3, Package, ClipboardCheck,
  PlayCircle, StopCircle, SkipForward, User,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { WorkOrder, WorkOrderOperation, MaterialCheckItem, BOM, InventoryProduct } from '@/lib/domain';

const priorities = ['Low', 'Medium', 'High', 'Critical'] as const;
const woStatuses = ['Draft', 'Released', 'In Progress', 'Completed', 'Closed', 'Cancelled'] as const;

const presetOps: WorkOrderOperation[] = [
  { operationNo: 10, operationName: 'Pre-assembly', workCenterId: 'WC-ASM01', workCenterName: 'Assembly Line #1', plannedSetupMin: 15, plannedRunMin: 120, status: 'Completed', operatorName: 'Ram P.', startedAt: '2026-01-15T08:00', completedAt: '2026-01-15T10:15' },
  { operationNo: 20, operationName: 'Final Assembly', workCenterId: 'WC-ASM01', workCenterName: 'Assembly Line #1', plannedSetupMin: 10, plannedRunMin: 180, status: 'In Progress', operatorName: 'Sita K.', startedAt: '2026-01-15T10:30' },
  { operationNo: 30, operationName: 'QA Inspection', workCenterId: 'WC-QA01', workCenterName: 'Quality Station', plannedSetupMin: 5, plannedRunMin: 30, status: 'Pending' },
];
const presetOps2: WorkOrderOperation[] = [
  { operationNo: 10, operationName: 'Rough Cut', workCenterId: 'WC-MIL01', workCenterName: 'CNC Milling #1', plannedSetupMin: 30, plannedRunMin: 45, status: 'Completed', operatorName: 'Hari G.', startedAt: '2026-01-10T09:00', completedAt: '2026-01-10T09:50' },
  { operationNo: 20, operationName: 'Fine Finish', workCenterId: 'WC-MIL02', workCenterName: 'CNC Milling #2', plannedSetupMin: 20, plannedRunMin: 60, status: 'Completed', operatorName: 'Hari G.', startedAt: '2026-01-10T10:00', completedAt: '2026-01-10T11:10' },
];

const presets: WorkOrder[] = [
  { id: 'WO-A', orderNo: 'WO-2026-001', productId: 'P001', productName: 'Assembly A', bomId: 'BOM-001', bomVersion: '1.0', routingId: 'ROUTING-001', quantity: 500, quantityProduced: 320, quantityScrapped: 8, scheduledStart: '2026-01-15', scheduledEnd: '2026-01-20', actualStart: '2026-01-15', actualEnd: '', priority: 'High', status: 'In Progress', notes: 'Rush order for client A', operations: presetOps, workCenterId: 'WC-ASM01', workCenterName: 'Assembly Line #1', createdAt: '' },
  { id: 'WO-B', orderNo: 'WO-2026-002', productId: 'P002', productName: 'Sub-assembly B', bomId: 'BOM-002', bomVersion: '2.1', routingId: 'ROUTING-002', quantity: 200, quantityProduced: 200, quantityScrapped: 3, scheduledStart: '2026-01-10', scheduledEnd: '2026-01-14', actualStart: '2026-01-10', actualEnd: '2026-01-13', priority: 'Medium', status: 'Completed', notes: 'Standard production run', operations: presetOps2, workCenterId: 'WC-MIL01', workCenterName: 'CNC Milling #1', createdAt: '' },
  { id: 'WO-C', orderNo: 'WO-2026-003', productId: 'P003', productName: 'Engine Block', bomId: 'BOM-003', bomVersion: '1.0', routingId: 'ROUTING-003', quantity: 50, quantityProduced: 0, quantityScrapped: 0, scheduledStart: '2026-02-01', scheduledEnd: '2026-02-10', actualStart: '', actualEnd: '', priority: 'Low', status: 'Draft', notes: 'New product line', operations: [
    { operationNo: 10, operationName: 'Rough Cut', workCenterId: 'WC-MIL01', workCenterName: 'CNC Milling #1', plannedSetupMin: 30, plannedRunMin: 45, status: 'Pending' },
    { operationNo: 20, operationName: 'Fine Finish', workCenterId: 'WC-MIL02', workCenterName: 'CNC Milling #2', plannedSetupMin: 20, plannedRunMin: 60, status: 'Pending' },
    { operationNo: 30, operationName: 'Welding', workCenterId: 'WC-WLD01', workCenterName: 'Welding Station #1', plannedSetupMin: 10, plannedRunMin: 90, status: 'Pending' },
  ], workCenterId: 'WC-MIL01', workCenterName: 'CNC Milling #1', createdAt: '' },
];

const priorityColor: Record<string, string> = { Low: 'var(--text-muted)', Medium: 'var(--accent)', High: 'var(--warning)', Critical: 'var(--danger)' };
const statusColor: Record<string, string> = { Draft: 'var(--text-muted)', Released: 'var(--accent)', 'In Progress': 'var(--warning)', Completed: 'var(--success)', Closed: 'var(--text-muted)', Cancelled: 'var(--danger)' };

type Tab = 'list' | 'gantt';

const sampleBOMs: BOM[] = [
  { id: 'BOM-001', productId: 'P001', productName: 'Assembly A', version: '1.0', description: '', items: [{ componentId: 'C001', componentName: 'Steel Plate', quantity: 2, unit: 'pcs', scrapPercent: 5 }, { componentId: 'C002', componentName: 'Screw M8', quantity: 24, unit: 'pcs', scrapPercent: 2 }, { componentId: 'C003', componentName: 'Rubber Gasket', quantity: 1, unit: 'pcs', scrapPercent: 0 }], revisionNo: 1, status: 'Active', effectiveDate: '2026-01-01' },
  { id: 'BOM-002', productId: 'P002', productName: 'Sub-assembly B', version: '2.1', description: '', items: [{ componentId: 'C001', componentName: 'Steel Plate', quantity: 1, unit: 'pcs', scrapPercent: 3 }, { componentId: 'C004', componentName: 'Bolt M10', quantity: 8, unit: 'pcs', scrapPercent: 1 }], revisionNo: 2, status: 'Active', effectiveDate: '2026-01-01' },
];
const sampleInventory: InventoryProduct[] = [
  { id: 'C001', name: 'Steel Plate', sku: 'SP-001', category: 'Raw', stock: 500, reorderLevel: 50, price: 0, costPrice: 15, supplier: '', status: 'In Stock' },
  { id: 'C002', name: 'Screw M8', sku: 'SC-M8', category: 'Hardware', stock: 2000, reorderLevel: 500, price: 0, costPrice: 0.5, supplier: '', status: 'In Stock' },
  { id: 'C003', name: 'Rubber Gasket', sku: 'RG-001', category: 'Raw', stock: 30, reorderLevel: 100, price: 0, costPrice: 2, supplier: '', status: 'Low Stock' },
  { id: 'C004', name: 'Bolt M10', sku: 'BT-M10', category: 'Hardware', stock: 0, reorderLevel: 200, price: 0, costPrice: 0.8, supplier: '', status: 'Out of Stock' },
];

function statusBadge(s: string) {
  const c = statusColor[s] || 'var(--text-muted)';
  return <span style={{ background: 'color-mix(in srgb, ' + c + ' 12%, transparent)', color: c, fontSize: fs.xs, fontWeight: 700, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm }}>{s}</span>;
}

function priorityBadge(p: string) {
  return <span style={{ color: priorityColor[p] || 'var(--text-muted)', fontWeight: 600, fontSize: fs.sm }}>{p}</span>;
}

function checkMaterialAvailability(bomId: string, qty: number): MaterialCheckItem[] {
  const bom = sampleBOMs.find(b => b.id === bomId);
  if (!bom) return [];
  return bom.items.map(item => {
    const inv = sampleInventory.find(i => i.id === item.componentId);
    const required = Math.ceil(item.quantity * qty * (1 + item.scrapPercent / 100));
    const available = inv?.stock ?? 0;
    const short = Math.max(0, required - available);
    const status: MaterialCheckItem['status'] = available === 0 ? 'Out of Stock' : short > 0 ? 'Short' : 'Available';
    return { componentId: item.componentId, componentName: item.componentName, requiredQty: required, availableStock: available, shortQty: short, unit: item.unit, status };
  });
}

function calcGanttLeft(dateStr: string, rangeStart: Date, dayW: number): number {
  const d = new Date(dateStr);
  const diffDays = Math.floor((d.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays * dayW;
}

function calcGanttWidth(start: string, end: string, dayW: number): number {
  const s = new Date(start), e = new Date(end);
  const days = Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  return days * dayW;
}

export function WorkOrdersPage() {
  const { settings, hasPermission, workOrders, addWorkOrder, updateWorkOrder, deleteWorkOrder } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');

  const [records, setRecords] = useState<WorkOrder[]>(() => {
    const stored = useAppStore.getState().workOrders;
    return stored.length > 0 ? stored : presets;
  });

  const [tab, setTab] = useState<Tab>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [fONo, setFONo] = useState('');
  const [fProdId, setFProdId] = useState('');
  const [fProdName, setFProdName] = useState('');
  const [fBomId, setFBomId] = useState('');
  const [fBomVer, setFBomVer] = useState('1.0');
  const [fRoutingId, setFRoutingId] = useState('');
  const [fQty, setFQty] = useState(1);
  const [fQtyProd, setFQtyProd] = useState(0);
  const [fQtyScrap, setFQtyScrap] = useState(0);
  const [fSchedStart, setFSchedStart] = useState(new Date().toISOString().slice(0, 10));
  const [fSchedEnd, setFSchedEnd] = useState('');
  const [fActStart, setFActStart] = useState('');
  const [fActEnd, setFActEnd] = useState('');
  const [fPriority, setFPriority] = useState('Medium');
  const [fStatus, setFStatus] = useState('Draft');
  const [fNotes, setFNotes] = useState('');
  const [fWcId, setFWcId] = useState('');
  const [fWcName, setFWcName] = useState('');

  const [showOpsModal, setShowOpsModal] = useState(false);
  const [opsTrackingId, setOpsTrackingId] = useState<string | null>(null);
  const [showMatModal, setShowMatModal] = useState(false);
  const [matCheckItems, setMatCheckItems] = useState<MaterialCheckItem[]>([]);
  const [matCheckTitle, setMatCheckTitle] = useState('');

  const itemsPerPage = 10;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && r.priority !== priorityFilter) return false;
      return !q || r.orderNo.toLowerCase().includes(q) || r.productName.toLowerCase().includes(q);
    });
  }, [records, search, statusFilter, priorityFilter]);

  const paginated = useMemo(() => {
    const s = (currentPage - 1) * itemsPerPage;
    return filtered.slice(s, s + itemsPerPage);
  }, [filtered, currentPage]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;

  const ganttRecords = useMemo(() => records.filter(r => r.scheduledStart && r.scheduledEnd), [records]);

  const ganttRange = useMemo(() => {
    if (ganttRecords.length === 0) {
      const now = new Date();
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: new Date(now.getFullYear(), now.getMonth() + 1, 0) };
    }
    let minDate = new Date(ganttRecords[0].scheduledStart);
    let maxDate = new Date(ganttRecords[0].scheduledEnd);
    ganttRecords.forEach(r => {
      const s = new Date(r.scheduledStart);
      const e = new Date(r.scheduledEnd);
      if (s < minDate) minDate = s;
      if (e > maxDate) maxDate = e;
    });
    minDate.setDate(minDate.getDate() - 2);
    maxDate.setDate(maxDate.getDate() + 2);
    return { start: minDate, end: maxDate };
  }, [ganttRecords]);

  const ganttDayCount = useMemo(() =>
    Math.max(1, Math.ceil((ganttRange.end.getTime() - ganttRange.start.getTime()) / (1000 * 60 * 60 * 24)))
  , [ganttRange]);

  const ganttDayW = 32;
  const ganttTotalW = ganttDayCount * ganttDayW + 40;
  const ganttRowH = 40;

  const ganttWorkCenters = useMemo(() => {
    const wcs = new Map<string, { id: string; name: string }>();
    ganttRecords.forEach(r => {
      if (r.workCenterId && r.workCenterName) wcs.set(r.workCenterId, { id: r.workCenterId, name: r.workCenterName });
    });
    return Array.from(wcs.values());
  }, [ganttRecords]);

  const ganttRows = useMemo(() => {
    if (ganttWorkCenters.length === 0) return [{ wcId: 'unassigned', wcName: 'Unassigned', orders: ganttRecords }];
    return ganttWorkCenters.map(wc => ({ wcId: wc.id, wcName: wc.name, orders: ganttRecords.filter(r => r.workCenterId === wc.id) }));
  }, [ganttWorkCenters, ganttRecords]);

  const openMaterialCheck = (wo: WorkOrder) => {
    setMatCheckItems(checkMaterialAvailability(wo.bomId, wo.quantity));
    setMatCheckTitle(wo.orderNo + ' - ' + wo.productName);
    setShowMatModal(true);
  };

  const openOpsTracking = (wo: WorkOrder) => {
    setOpsTrackingId(wo.id);
    setShowOpsModal(true);
  };

  const updateOpStatus = (woId: string, opNo: number, updates: Partial<WorkOrderOperation>) => {
    const wo = records.find(r => r.id === woId);
    if (!wo) return;
    const updated: WorkOrder = {
      ...wo,
      operations: (wo.operations || []).map(op => op.operationNo === opNo ? { ...op, ...updates } : op),
    };
    updateWorkOrder(woId, updated);
    setRecords(prev => prev.map(r => r.id === woId ? updated : r));
  };

  const currentOpsWorkOrder = useMemo(() => {
    if (!opsTrackingId) return null;
    return records.find(r => r.id === opsTrackingId) || null;
  }, [records, opsTrackingId]);

  const reset = () => {
    setEditingId(null); setFONo(''); setFProdId(''); setFProdName('');
    setFBomId(''); setFBomVer('1.0'); setFRoutingId('');
    setFQty(1); setFQtyProd(0); setFQtyScrap(0);
    setFSchedStart(new Date().toISOString().slice(0, 10)); setFSchedEnd('');
    setFActStart(''); setFActEnd('');
    setFPriority('Medium'); setFStatus('Draft'); setFNotes('');
    setFWcId(''); setFWcName('');
  };

  const openModal = (wo?: WorkOrder) => {
    if (wo) {
      setEditingId(wo.id); setFONo(wo.orderNo); setFProdId(wo.productId);
      setFProdName(wo.productName); setFBomId(wo.bomId); setFBomVer(wo.bomVersion);
      setFRoutingId(wo.routingId); setFQty(wo.quantity);
      setFQtyProd(wo.quantityProduced); setFQtyScrap(wo.quantityScrapped);
      setFSchedStart(wo.scheduledStart); setFSchedEnd(wo.scheduledEnd);
      setFActStart(wo.actualStart); setFActEnd(wo.actualEnd);
      setFPriority(wo.priority); setFStatus(wo.status); setFNotes(wo.notes);
      setFWcId(wo.workCenterId || ''); setFWcName(wo.workCenterName || '');
    } else reset();
    setShowModal(true);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const record: WorkOrder = {
      id: editingId || 'WO-' + Date.now().toString(36),
      orderNo: fONo || 'WO-' + now.slice(0, 10),
      productId: fProdId, productName: fProdName,
      bomId: fBomId, bomVersion: fBomVer, routingId: fRoutingId,
      quantity: fQty, quantityProduced: fQtyProd, quantityScrapped: fQtyScrap,
      scheduledStart: fSchedStart, scheduledEnd: fSchedEnd,
      actualStart: fActStart, actualEnd: fActEnd,
      priority: fPriority, status: fStatus, notes: fNotes,
      workCenterId: fWcId || undefined,
      workCenterName: fWcName || undefined,
      operations: editingId ? (records.find(r => r.id === editingId)?.operations || []) : [],
      createdAt: now, updatedAt: now,
    };
    if (editingId) {
      updateWorkOrder(editingId, record);
      setRecords(prev => prev.map(r => r.id === editingId ? { ...r, ...record } : r));
    } else {
      addWorkOrder(record);
      setRecords(prev => [record, ...prev]);
    }
    setShowModal(false); reset();
  };

  const handleDelete = (id: string) => {
    deleteWorkOrder(id);
    setRecords(prev => prev.filter(r => r.id !== id));
  };

  const opStatusIcon = (s: string) => {
    switch (s) {
      case 'Completed': return <CheckCircle2 size={13} color="var(--success)" />;
      case 'In Progress': return <PlayCircle size={13} color="var(--warning)" />;
      case 'Skipped': return <SkipForward size={13} color="var(--text-muted)" />;
      default: return <StopCircle size={13} color="var(--text-muted)" />;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('Work Orders')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Create and track production orders with scheduling and priorities')}</p>
        </div>
        <Button onClick={() => openModal()} disabled={!canManage}><Plus size={14} /> {t('Add Work Order')}</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
        {[
          { icon: ClipboardList, color: 'var(--accent)', label: t('Total Orders'), value: records.length },
          { icon: CheckCircle2, color: 'var(--success)', label: t('Completed'), value: records.filter(r => r.status === 'Completed').length },
          { icon: AlertTriangle, color: 'var(--warning)', label: t('In Progress'), value: records.filter(r => r.status === 'In Progress' || r.status === 'Released').length },
          { icon: BarChart3, color: 'var(--accent)', label: t('Avg Completion'), value: records.filter(r => r.status === 'Completed').length > 0 ? '-89%' : 'N/A' },
        ].map(stat => (
          <div key={stat.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: sp['2xl'] + 'px', display: 'flex', alignItems: 'center', gap: sp.xl }}>
            <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, ' + stat.color + ' 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: stat.color }}><stat.icon size={22} /></div>
            <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{stat.label}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{stat.value}</span></div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: sp.sm, borderBottom: '1px solid var(--border)', paddingBottom: sp.xs }}>
        {(['list', 'gantt'] as Tab[]).map(tabKey => (
          <button key={tabKey} onClick={() => setTab(tabKey)}
            style={{ background: tab === tabKey ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'transparent', border: 'none', borderRadius: `${br.md}px ${br.md}px 0 0`, padding: `${sp.md}px ${sp['2xl']}px`, cursor: 'pointer', color: tab === tabKey ? 'var(--accent)' : 'var(--text-muted)', fontWeight: 600, fontSize: fs.sm, borderBottom: tab === tabKey ? '2px solid var(--accent)' : '2px solid transparent', transition: 'all .15s' }}>
            {tabKey === 'list' ? t('List View') : t('Gantt View')}
          </button>
        ))}
      </div>

      {tab === 'list' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: sp.xl }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex' }}><Search size={15} /></span>
              <input value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} placeholder={t('Search work orders...')} style={{ ...controlStyle, paddingLeft: 36 }} />
            </div>
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }} style={{ ...controlStyle, width: 140 }}>
              <option value="All">{t('All Status')}</option>
              {woStatuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value); setCurrentPage(1); }} style={{ ...controlStyle, width: 130 }}>
              <option value="All">{t('All Priority')}</option>
              {priorities.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Order No', 'Product', 'Qty', 'Produced', 'Scrap', 'Priority', 'Status', 'Schedule', 'Work Center', ''].map(h => (
                    <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{t(h)}</th>
                  ))}
                </tr></thead>
                <tbody>{paginated.length === 0 ? (
                  <tr><td colSpan={10} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No work orders found')}</td></tr>
                ) : paginated.map(record => (
                  <tr key={record.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background .15s' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{record.orderNo}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><strong>{record.productName}</strong><br /><span style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>{record.productId}</span></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{record.quantity}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{record.quantityProduced}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, color: 'var(--danger)' }}>{record.quantityScrapped}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{priorityBadge(record.priority)}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{statusBadge(record.status)}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm, color: 'var(--text-secondary)' }}>{record.scheduledStart} &rarr; {record.scheduledEnd}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm, color: 'var(--text-secondary)' }}>{record.workCenterName || '—'}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                      <div style={{ display: 'flex', gap: sp.sm }}>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => openModal(record)} disabled={!canManage} title="Edit"><Edit3 size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => openOpsTracking(record)} title="Track operations" style={{ color: 'var(--accent)' }}><ClipboardCheck size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => openMaterialCheck(record)} title="Check materials" style={{ color: 'var(--warning)' }}><Package size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(record.id)} disabled={!canManage} style={{ color: 'var(--danger)' }} title="Delete"><Trash2 size={14} /></UIButton>
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: sp.lg, padding: `${sp.xl}px 0`, borderTop: '1px solid var(--border)', marginTop: sp.md }}>
                <UIButton variant="ghost" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)}><ChevronLeft size={16} /> {t('Prev')}</UIButton>
                <span style={{ color: 'var(--text-secondary)', fontSize: fs.sm }}>{t('Page')} {currentPage} {t('of')} {totalPages}</span>
                <UIButton variant="ghost" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)}>{t('Next')} <ChevronRight size={16} /></UIButton>
              </div>
            )}
          </Panel>
        </>
      )}

      {tab === 'gantt' && (
        <Panel>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: sp.xl }}>
            <h3 style={{ margin: 0, fontSize: fs.lg, fontWeight: 600, color: 'var(--text-primary)' }}>{t('Production Schedule') + ' - Gantt Chart'}</h3>
            <div style={{ display: 'flex', gap: sp.xl, fontSize: fs.xs, alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}><span style={{ width: 12, height: 12, borderRadius: 3, background: 'color-mix(in srgb, var(--warning) 60%, transparent)', display: 'inline-block' }} /> {t('In Progress')}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}><span style={{ width: 12, height: 12, borderRadius: 3, background: 'color-mix(in srgb, var(--success) 60%, transparent)', display: 'inline-block' }} /> {t('Completed')}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}><span style={{ width: 12, height: 12, borderRadius: 3, background: 'color-mix(in srgb, var(--text-muted) 40%, transparent)', display: 'inline-block' }} /> {t('Draft')}</span>
            </div>
          </div>

          <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 500 }}>
            <div style={{ minWidth: ganttTotalW, position: 'relative' }}>
              <div style={{ display: 'flex', marginLeft: 180, height: 28, position: 'sticky', top: 0, background: 'var(--bg-card)', zIndex: 2, borderBottom: '1px solid var(--border)' }}>
                {Array.from({ length: ganttDayCount }).map((_, i) => {
                  const d = new Date(ganttRange.start);
                  d.setDate(d.getDate() + i);
                  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <div key={i} style={{ width: ganttDayW, minWidth: ganttDayW, textAlign: 'center', fontSize: 9, color: isWeekend ? 'var(--text-muted)' : 'var(--text-secondary)', background: isWeekend ? 'color-mix(in srgb, var(--border) 30%, transparent)' : 'transparent', paddingTop: sp.sm }}>
                      {d.getDate()}
                    </div>
                  );
                })}
              </div>

              {ganttRows.length === 0 && (
                <div style={{ padding: sp['5xl'], textAlign: 'center', color: 'var(--text-muted)' }}>{t('No scheduled orders to display')}</div>
              )}

              {ganttRows.map(row => (
                <div key={row.wcId} style={{ borderBottom: '1px solid var(--border)', minHeight: ganttRowH, position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 0, top: 0, width: 176, height: ganttRowH, display: 'flex', alignItems: 'center', padding: `0 ${sp.md}px`, fontWeight: 600, fontSize: fs.sm, color: 'var(--text-primary)', background: 'var(--bg-card)', borderRight: '1px solid var(--border)', zIndex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.wcName}</div>
                  <div style={{ marginLeft: 180, display: 'flex', height: ganttRowH }}>
                    {Array.from({ length: ganttDayCount }).map((_, i) => {
                      const d = new Date(ganttRange.start);
                      d.setDate(d.getDate() + i);
                      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                      return <div key={i} style={{ width: ganttDayW, minWidth: ganttDayW, background: isWeekend ? 'color-mix(in srgb, var(--border) 20%, transparent)' : 'transparent', borderRight: '1px solid var(--border)', opacity: 0.3 }} />;
                    })}
                  </div>
                  <div style={{ position: 'absolute', left: 180, top: 0, right: 0, bottom: 0 }}>
                    {row.orders.map(wo => {
                      const left = calcGanttLeft(wo.scheduledStart, ganttRange.start, ganttDayW);
                      const width = calcGanttWidth(wo.scheduledStart, wo.scheduledEnd, ganttDayW);
                      const barColor = wo.status === 'Completed' ? 'var(--success)' :
                        wo.status === 'In Progress' || wo.status === 'Released' ? 'var(--warning)' :
                        wo.status === 'Draft' ? 'var(--text-muted)' : 'var(--accent)';
                      const barOpacity = wo.status === 'Completed' ? 0.7 : 0.85;
                      return (
                        <div key={wo.id} style={{
                          position: 'absolute', left: Math.max(0, left), top: 6, width: Math.min(width, ganttTotalW - left),
                          height: ganttRowH - 12, borderRadius: br.sm,
                          background: 'color-mix(in srgb, ' + barColor + ' ' + (barOpacity * 100) + '%, transparent)',
                          border: '1px solid ' + barColor,
                          display: 'flex', alignItems: 'center', padding: `0 ${sp.md}px`, gap: sp.sm,
                          cursor: 'pointer', overflow: 'hidden', whiteSpace: 'nowrap',
                          transition: 'all .15s', zIndex: 3,
                        }} title={wo.orderNo + ': ' + wo.productName} onClick={() => openModal(wo)}>
                          <span style={{ fontSize: fs.xs, fontWeight: 700, color: wo.status === 'Completed' ? 'var(--success)' : 'var(--text-primary)', textShadow: '0 0 4px var(--bg-card)' }}>{wo.orderNo}</span>
                          {width > 100 && <span style={{ fontSize: 9, color: 'var(--text-secondary)', marginLeft: sp.sm }}>{wo.quantityProduced}/{wo.quantity}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {(() => {
                const now = new Date();
                if (now < ganttRange.start || now > ganttRange.end) return null;
                const left = calcGanttLeft(now.toISOString().slice(0, 10), ganttRange.start, ganttDayW);
                return <div style={{ position: 'absolute', left: 180 + left, top: 0, bottom: 0, width: 2, background: 'var(--danger)', zIndex: 5, opacity: 0.7 }} title={t('Today')} />;
              })()}
            </div>
          </div>
        </Panel>
      )}

      {showModal && (
        <Modal title={editingId ? t('Edit Work Order') : t('Add Work Order')} onClose={() => { setShowModal(false); reset(); }}>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <div><Field label={t('Order No')}><input value={fONo} onChange={e => setFONo(e.target.value)} placeholder="WO-2026-001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Product ID')}><input value={fProdId} onChange={e => setFProdId(e.target.value)} required placeholder="P001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Product Name')}><input value={fProdName} onChange={e => setFProdName(e.target.value)} required placeholder="Assembly A" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Priority')}><select value={fPriority} onChange={e => setFPriority(e.target.value)} style={{ ...controlStyle, width: '100%' }}>{priorities.map(p => <option key={p} value={p}>{p}</option>)}</select></Field></div>
              <div><Field label={t('Status')}><select value={fStatus} onChange={e => setFStatus(e.target.value)} style={{ ...controlStyle, width: '100%' }}>{woStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select></Field></div>
              <div><Field label={t('Quantity')}><input type="number" value={fQty} onChange={e => setFQty(Number(e.target.value))} min={1} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('BOM ID')}><input value={fBomId} onChange={e => setFBomId(e.target.value)} placeholder="BOM-001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('BOM Version')}><input value={fBomVer} onChange={e => setFBomVer(e.target.value)} placeholder="1.0" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Routing ID')}><input value={fRoutingId} onChange={e => setFRoutingId(e.target.value)} placeholder="ROUTING-001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Work Center ID')}><input value={fWcId} onChange={e => setFWcId(e.target.value)} placeholder="WC-ASM01" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Work Center Name')}><input value={fWcName} onChange={e => setFWcName(e.target.value)} placeholder="Assembly Line #1" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Quantity Produced')}><input type="number" value={fQtyProd} onChange={e => setFQtyProd(Number(e.target.value))} min={0} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Scheduled Start')}><input type="date" value={fSchedStart} onChange={e => setFSchedStart(e.target.value)} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Scheduled End')}><input type="date" value={fSchedEnd} onChange={e => setFSchedEnd(e.target.value)} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Actual Start')}><input type="date" value={fActStart} onChange={e => setFActStart(e.target.value)} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Actual End')}><input type="date" value={fActEnd} onChange={e => setFActEnd(e.target.value)} style={{ ...controlStyle, width: '100%' }} /></Field></div>
            </div>
            <div><Field label={t('Notes')}><textarea value={fNotes} onChange={e => setFNotes(e.target.value)} rows={2} style={{ ...controlStyle, width: '100%', resize: 'vertical' }} /></Field></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowModal(false); reset(); }}>{t('Cancel')}</Button>
              <Button type="submit">{editingId ? t('Update') : t('Create')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {showOpsModal && currentOpsWorkOrder && (
        <Modal title={'Operations - ' + currentOpsWorkOrder.orderNo} onClose={() => { setShowOpsModal(false); setOpsTrackingId(null); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, padding: sp.lg, background: 'var(--bg-table)', borderRadius: br.xl }}>
              <div><strong style={{ fontSize: fs.lg }}>{currentOpsWorkOrder.productName}</strong><br /><span style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>{currentOpsWorkOrder.productId} - Qty: {currentOpsWorkOrder.quantity}</span></div>
              <div style={{ marginLeft: 'auto' }}>{statusBadge(currentOpsWorkOrder.status)}</div>
            </div>

            {(currentOpsWorkOrder.operations || []).length === 0 ? (
              <div style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No operations defined. Add a routing to enable operation tracking.')}</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
                <div style={{ display: 'grid', gridTemplateColumns: '30px 1fr 100px 80px 80px 80px 110px', gap: sp.md, padding: `${sp.md}px ${sp.lg}px`, fontWeight: 600, fontSize: fs.xs, color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <span>#</span><span>{t('Operation')}</span><span>{t('WC')}</span><span>{t('Setup')}</span><span>{t('Run')}</span><span>{t('Status')}</span><span>{t('Actions')}</span>
                </div>
                {(currentOpsWorkOrder.operations || []).map(op => (
                  <div key={op.operationNo} style={{ display: 'grid', gridTemplateColumns: '30px 1fr 100px 80px 80px 80px 110px', gap: sp.md, padding: `${sp.md}px ${sp.lg}px`, alignItems: 'center', borderBottom: '1px solid var(--border)', fontSize: fs.sm }}>
                    <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{op.operationNo}</span>
                    <span>
                      <strong>{op.operationName}</strong>
                      {op.operatorName && <span style={{ display: 'block', fontSize: fs.xs, color: 'var(--text-muted)' }}><User size={10} style={{ display: 'inline', marginRight: sp.xs }} />{op.operatorName}</span>}
                    </span>
                    <span style={{ fontSize: fs.xs, color: 'var(--text-secondary)' }}>{op.workCenterName}</span>
                    <span style={{ fontSize: fs.xs, color: 'var(--text-secondary)' }}>{op.actualSetupMin ?? op.plannedSetupMin} min</span>
                    <span style={{ fontSize: fs.xs, color: 'var(--text-secondary)' }}>{op.actualRunMin ?? op.plannedRunMin} min</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}>{opStatusIcon(op.status)} <span style={{ fontSize: fs.xs }}>{op.status}</span></span>
                    <div style={{ display: 'flex', gap: sp.sm }}>
                      {op.status === 'Pending' && (
                        <UIButton variant="ghost" size="icon-sm" onClick={() => updateOpStatus(currentOpsWorkOrder.id, op.operationNo, { status: 'In Progress', startedAt: new Date().toISOString() })} style={{ color: 'var(--warning)' }} title="Start"><PlayCircle size={13} /></UIButton>
                      )}
                      {op.status === 'In Progress' && (
                        <UIButton variant="ghost" size="icon-sm" onClick={() => updateOpStatus(currentOpsWorkOrder.id, op.operationNo, { status: 'Completed', completedAt: new Date().toISOString() })} style={{ color: 'var(--success)' }} title="Complete"><CheckCircle2 size={13} /></UIButton>
                      )}
                      {op.status === 'Pending' && (
                        <UIButton variant="ghost" size="icon-sm" onClick={() => updateOpStatus(currentOpsWorkOrder.id, op.operationNo, { status: 'Skipped' })} style={{ color: 'var(--text-muted)' }} title="Skip"><SkipForward size={13} /></UIButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(() => {
              const ops = currentOpsWorkOrder.operations || [];
              const completed = ops.filter(o => o.status === 'Completed').length;
              const inProgress = ops.filter(o => o.status === 'In Progress').length;
              const total = ops.length;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
              return total > 0 ? (
                <div style={{ marginTop: sp.lg }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: fs.xs, color: 'var(--text-muted)', marginBottom: sp.sm }}>
                    <span>{t('Progress')}: {completed}/{total} {t('operations completed')}</span>
                    <span>{pct}%</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: pct + '%', background: 'var(--success)', borderRadius: 3, transition: 'width .3s' }} />
                  </div>
                  {inProgress > 0 && <span style={{ fontSize: fs.xs, color: 'var(--warning)' }}>{inProgress} {t('in progress')}</span>}
                </div>
              ) : null;
            })()}
          </div>
        </Modal>
      )}

      {showMatModal && (
        <Modal title={'Material Availability - ' + matCheckTitle} onClose={() => { setShowMatModal(false); setMatCheckItems([]); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg }}>
            {matCheckItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('BOM not found for this work order')}</div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px 80px', gap: sp.md, padding: `${sp.md}px ${sp.lg}px`, fontWeight: 600, fontSize: fs.xs, color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <span>{t('Component')}</span><span>{t('Required')}</span><span>{t('Available')}</span><span>{t('Short')}</span><span>{t('Status')}</span>
                </div>
                {matCheckItems.map(item => (
                  <div key={item.componentId} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px 80px', gap: sp.md, padding: `${sp.md}px ${sp.lg}px`, alignItems: 'center', fontSize: fs.sm, borderBottom: '1px solid var(--border)' }}>
                    <span><strong>{item.componentName}</strong><br /><span style={{ fontSize: fs.xs, color: 'var(--text-muted)' }}>{item.componentId}</span></span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{item.requiredQty} {item.unit}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{item.availableStock}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: fs.sm, color: item.shortQty > 0 ? 'var(--danger)' : 'var(--success)' }}>{item.shortQty > 0 ? item.shortQty : '—'}</span>
                    <span>{statusBadge(item.status)}</span>
                  </div>
                ))}
                <div style={{ marginTop: sp.lg, padding: sp.lg, borderRadius: br.xl, background: 'var(--bg-table)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: fs.sm }}>
                    <span>{t('Total components')}: <strong>{matCheckItems.length}</strong></span>
                    <span style={{ color: 'var(--success)' }}>{t('Available')}: <strong>{matCheckItems.filter(i => i.status === 'Available').length}</strong></span>
                    <span style={{ color: 'var(--danger)' }}>{t('Short')}: <strong>{matCheckItems.filter(i => i.status === 'Short' || i.status === 'Out of Stock').length}</strong></span>
                  </div>
                  {matCheckItems.some(i => i.status !== 'Available') && (
                    <div style={{ marginTop: sp.md }}>
                      <span style={{ background: 'color-mix(in srgb, var(--warning) 12%, transparent)', color: 'var(--warning)', fontSize: fs.xs, padding: '6px 12px', borderRadius: br.sm, display: 'flex', alignItems: 'center', gap: sp.sm }}>
                        <AlertTriangle size={12} /> {t('Some materials are short. Consider adjusting the production quantity or postponing the order.')}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
