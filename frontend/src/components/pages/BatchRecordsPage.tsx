'use client';
import { FormEvent, useMemo, useState } from 'react';
import {
  Plus, Search, FileSpreadsheet, Edit3, Trash2, ChevronLeft, ChevronRight,
  CheckCircle2, AlertTriangle, Info, Lock, Unlock, FileText,
  FlaskConical, Package,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { BatchRecord, BMRMaterial, BMRSignoff, BMRIPC, QAHold, COATestResult, CertificateOfAnalysis } from '@/lib/domain';


type Tab = 'list' | 'detail' | 'qa' | 'coa';

const bmrStatuses = ['Draft', 'In Progress', 'Completed', 'QA Review', 'Approved', 'Rejected'];
const qcStatuses = ['Passed', 'Quarantine', 'Rejected'];
const holdStatuses: QAHold['status'][] = ['Active', 'Released'];

const presetMaterials: BMRMaterial[] = [
  { componentId: 'C001', componentName: 'Base Frame', lotNo: 'LOT-001', quantityIssued: 100, quantityUsed: 98, quantityReturned: 2, supplierName: 'SteelCo Ltd', receivedDate: '2026-01-05', expiryDate: '2027-01-05', qcStatus: 'Passed' },
  { componentId: 'C002', componentName: 'Motor Unit', lotNo: 'LOT-002', quantityIssued: 50, quantityUsed: 50, quantityReturned: 0, supplierName: 'MotorWorks Inc', receivedDate: '2026-01-08', expiryDate: '2027-07-08', qcStatus: 'Passed' },
];
const presetMaterials2: BMRMaterial[] = [
  { componentId: 'C004', componentName: 'Bracket', lotNo: 'LOT-003', quantityIssued: 200, quantityUsed: 197, quantityReturned: 3, supplierName: 'MetalFab Ltd', receivedDate: '2026-01-02', expiryDate: '2028-01-02', qcStatus: 'Passed' },
  { componentId: 'C005', componentName: 'Screw Set M6', lotNo: 'LOT-004', quantityIssued: 600, quantityUsed: 597, quantityReturned: 3, supplierName: 'FastenerPro', receivedDate: '2026-01-03', expiryDate: '2028-01-03', qcStatus: 'Quarantine' },
];

const presetSignoffs: BMRSignoff[] = [
  { operatorName: 'Ram S.', step: 'Pre-assembly', timestamp: '2026-01-15T08:00:00Z', notes: 'All clear, standard parameters' },
  { operatorName: 'Sita K.', step: 'Final Assembly', timestamp: '2026-01-15T10:30:00Z', notes: 'Torque checked, within spec' },
];
const presetIPCs: BMRIPC[] = [
  { parameter: 'Temperature', value: '185C', target: '180-190C', result: 'Pass' },
  { parameter: 'Pressure', value: '4.2 bar', target: '4.0-4.5 bar', result: 'Pass' },
  { parameter: 'Humidity', value: '45%', target: '<60%', result: 'Pass' },
];
const presetHolds: QAHold[] = [
  { id: 'HLD-001', batchNo: 'BATCH-2026-001', reason: 'Deviation in base frame alignment – 2% scrap', heldBy: 'S. Gurung', heldAt: '2026-01-16T14:00', releasedBy: 'M. Tamang', releasedAt: '2026-01-16T16:30', releaseNotes: 'Deviation within tolerance, batch released', status: 'Released' },
];

const presetCOATests: COATestResult[] = [
  { parameter: 'Dimensions', testMethod: 'Calipers - ISO 2768', specification: '+/- 0.5mm', result: '0.3mm', resultUnit: 'mm', status: 'Pass', testedBy: 'QC Lab A', testedAt: '2026-01-16' },
  { parameter: 'Surface Finish', testMethod: 'Visual Inspection', specification: 'No visible defects', result: 'Pass', resultUnit: '', status: 'Pass', testedBy: 'QC Lab A', testedAt: '2026-01-16' },
  { parameter: 'Tensile Strength', testMethod: 'ASTM E8', specification: '>250 MPa', result: '312 MPa', resultUnit: 'MPa', status: 'Pass', testedBy: 'QC Lab A', testedAt: '2026-01-16' },
];

const presets: BatchRecord[] = [
  { id: 'BMR-A', batchNo: 'BATCH-2026-001', productId: 'P001', productName: 'Assembly A', bomId: 'BOM-001', bomVersion: '1.0', workOrderId: 'WO-2026-001', manufacturingDate: '2026-01-15', expiryDate: '2027-01-15', rawMaterials: presetMaterials, equipment: ['Injection Molder #1', 'Conveyor A'], operatorSignoffs: presetSignoffs, inProcessControls: presetIPCs, yieldExpected: 100, yieldActual: 98, yieldPercent: 98, deviation: '2% scrap from base frame misalignment', qaDecision: 'Approved', qaInspector: 'S. Gurung', status: 'Approved', holdRecords: presetHolds, qaDecisionDate: '2026-01-16', coaGenerated: true, createdAt: '' },
  { id: 'BMR-B', batchNo: 'BATCH-2026-002', productId: 'P002', productName: 'Sub-assembly B', bomId: 'BOM-002', bomVersion: '2.1', workOrderId: 'WO-2026-002', manufacturingDate: '2026-01-12', expiryDate: '2027-01-12', rawMaterials: presetMaterials2, equipment: ['CNC Milling #2'], operatorSignoffs: [{ operatorName: 'P. Thapa', step: 'Rough Cut', timestamp: '2026-01-12T09:00', notes: 'Standard run' }], inProcessControls: [{ parameter: 'Spindle Speed', value: '2400 RPM', target: '2200-2500 RPM', result: 'Pass' }], yieldExpected: 200, yieldActual: 197, yieldPercent: 98.5, deviation: '1.5% scrap - edge defects', qaDecision: 'Approved', qaInspector: 'S. Gurung', status: 'Approved', holdRecords: [], qaDecisionDate: '2026-01-13', coaGenerated: false, createdAt: '' },
  { id: 'BMR-C', batchNo: 'BATCH-2026-003', productId: 'P003', productName: 'Engine Block', bomId: 'BOM-003', bomVersion: '1.0', workOrderId: 'WO-2026-003', manufacturingDate: '2026-01-20', expiryDate: '2026-07-20', rawMaterials: [{ componentId: 'C010', componentName: 'Cast Iron Block', lotNo: 'LOT-005', quantityIssued: 50, quantityUsed: 48, quantityReturned: 2, supplierName: 'FoundryCo', receivedDate: '2026-01-10', expiryDate: '2026-07-10', qcStatus: 'Passed' }], equipment: ['CNC Milling #1', 'Welding Station #1'], operatorSignoffs: [{ operatorName: 'Hari G.', step: 'Rough Cut', timestamp: '2026-01-20T08:00', notes: 'Running' }], inProcessControls: [{ parameter: 'Temperature', value: '190C', target: '180-200C', result: 'Pass' }], yieldExpected: 50, yieldActual: 0, yieldPercent: 0, deviation: 'Batch in progress', qaDecision: 'Pending', qaInspector: '', status: 'In Progress', holdRecords: [], coaGenerated: false, createdAt: '' },
];

const statusColor: Record<string, string> = { Draft: 'var(--text-muted)', 'In Progress': 'var(--accent)', Completed: 'var(--accent)', 'QA Review': 'var(--warning)', Approved: 'var(--success)', Rejected: 'var(--danger)' };


function statusBadge(s: string) {
  const c = statusColor[s] || 'var(--text-muted)';
  return <span style={{ background: 'color-mix(in srgb, ' + c + ' 12%, transparent)', color: c, fontSize: fs.xs, fontWeight: 700, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm }}>{s}</span>;
}

function qcStatusBadge(s: string | undefined) {
  const c = s === 'Passed' ? 'var(--success)' : s === 'Quarantine' ? 'var(--warning)' : s === 'Rejected' ? 'var(--danger)' : 'var(--text-muted)';
  return <span style={{ background: 'color-mix(in srgb, ' + c + ' 12%, transparent)', color: c, fontSize: fs.xs, fontWeight: 700, padding: `${sp.xs}px ${br.sm}px`, borderRadius: 4 }}>{s || 'N/A'}</span>;
}


function generateCOA(record: BatchRecord): CertificateOfAnalysis {
  return {
    id: 'COA-' + record.batchNo,
    certificateNo: 'COA-' + record.batchNo + '-R1',
    batchNo: record.batchNo,
    productId: record.productId,
    productName: record.productName,
    issueDate: new Date().toISOString().slice(0, 10),
    issuedBy: 'QA Department',
    testResults: record.inProcessControls.map(ipc => ({
      parameter: ipc.parameter,
      testMethod: 'In-Process Control',
      specification: ipc.target,
      result: ipc.value,
      resultUnit: '',
      status: ipc.result === 'Pass' ? 'Pass' as const : 'Fail' as const,
      testedBy: 'QC Lab',
      testedAt: record.manufacturingDate,
    })),
    overallStatus: record.qaDecision === 'Approved' ? 'Pass' as const : record.qaDecision === 'Rejected' ? 'Fail' as const : 'Pending' as const,
    notes: record.deviation || 'All specifications met.',
  };
}


export function BatchRecordsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');

  const [tab, setTab] = useState<Tab>('list');
  const [records, setRecords] = useState<BatchRecord[]>(presets as BatchRecord[]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Detail view
  const [selectedBatch, setSelectedBatch] = useState<BatchRecord | null>(null);

  // QA hold state
  const [showHoldModal, setShowHoldModal] = useState(false);
  const [holdReason, setHoldReason] = useState('');
  const [holdTargetId, setHoldTargetId] = useState<string | null>(null);

  // COA state
  const [showCOAModal, setShowCOAModal] = useState(false);
  const [coaRecord, setCoaRecord] = useState<CertificateOfAnalysis | null>(null);

  // Form fields
  const [fBatch, setFBatch] = useState('');
  const [fProdId, setFProdId] = useState('');
  const [fProdName, setFProdName] = useState('');
  const [fBomId, setFBomId] = useState('');
  const [fBomVer, setFBomVer] = useState('1.0');
  const [fWOId, setFWOId] = useState('');
  const [fMfgDate, setFMfgDate] = useState(new Date().toISOString().slice(0, 10));
  const [fExpDate, setFExpDate] = useState('');
  const [fYieldExp, setFYieldExp] = useState(0);
  const [fYieldAct, setFYieldAct] = useState(0);
  const [fDeviation, setFDeviation] = useState('');
  const [fQADec, setFQADec] = useState('Pending');
  const [fQAInsp, setFQAInsp] = useState('');
  const [fStatus, setFStatus] = useState('Draft');
  const [matRows, setMatRows] = useState<BMRMaterial[]>([{ componentId: '', componentName: '', lotNo: '', quantityIssued: 0, quantityUsed: 0, quantityReturned: 0 }]);

  const itemsPerPage = 10;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      return !q || r.batchNo.toLowerCase().includes(q) || r.productName.toLowerCase().includes(q);
    });
  }, [records, search, statusFilter]);

  const paginated = useMemo(() => {
    const s = (currentPage - 1) * itemsPerPage;
    return filtered.slice(s, s + itemsPerPage);
  }, [filtered, currentPage]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;

  const reset = () => {
    setEditingId(null); setFBatch(''); setFProdId(''); setFProdName(''); setFBomId(''); setFBomVer('1.0'); setFWOId('');
    setFMfgDate(new Date().toISOString().slice(0, 10)); setFExpDate(''); setFYieldExp(0); setFYieldAct(0);
    setFDeviation(''); setFQADec('Pending'); setFQAInsp(''); setFStatus('Draft');
    setMatRows([{ componentId: '', componentName: '', lotNo: '', quantityIssued: 0, quantityUsed: 0, quantityReturned: 0 }]);
  };

  const openModal = (r?: BatchRecord) => {
    if (r) {
      setEditingId(r.id); setFBatch(r.batchNo); setFProdId(r.productId); setFProdName(r.productName);
      setFBomId(r.bomId); setFBomVer(r.bomVersion); setFWOId(r.workOrderId);
      setFMfgDate(r.manufacturingDate); setFExpDate(r.expiryDate); setFYieldExp(r.yieldExpected);
      setFYieldAct(r.yieldActual); setFDeviation(r.deviation); setFQADec(r.qaDecision);
      setFQAInsp(r.qaInspector); setFStatus(r.status);
      setMatRows(r.rawMaterials.length > 0 ? r.rawMaterials.map(m => ({ ...m })) : [{ componentId: '', componentName: '', lotNo: '', quantityIssued: 0, quantityUsed: 0, quantityReturned: 0 }]);
    } else reset();
    setShowModal(true);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const record: BatchRecord = {
      id: editingId || 'BMR-' + Date.now().toString(36),
      batchNo: fBatch || 'BATCH-' + now.slice(0, 10),
      productId: fProdId, productName: fProdName, bomId: fBomId, bomVersion: fBomVer,
      workOrderId: fWOId, manufacturingDate: fMfgDate, expiryDate: fExpDate,
      rawMaterials: matRows.filter(m => m.componentId.trim()), equipment: [], operatorSignoffs: [],
      inProcessControls: [], yieldExpected: fYieldExp, yieldActual: fYieldAct,
      yieldPercent: fYieldExp > 0 ? (fYieldAct / fYieldExp) * 100 : 0, deviation: fDeviation,
      qaDecision: fQADec, qaInspector: fQAInsp, status: fStatus, holdRecords: editingId
        ? (records.find(r => r.id === editingId)?.holdRecords || [])
        : [], createdAt: now, updatedAt: now,
    };
    if (editingId) setRecords(prev => prev.map(r => r.id === editingId ? { ...r, ...record } : r));
    else setRecords(prev => [record, ...prev]);
    setShowModal(false); reset();
  };

  const handleDelete = (id: string) => setRecords(prev => prev.filter(r => r.id !== id));

  // Material rows management
  const addMat = () => setMatRows(prev => [...prev, { componentId: '', componentName: '', lotNo: '', quantityIssued: 0, quantityUsed: 0, quantityReturned: 0 }]);
  const removeMat = (idx: number) => setMatRows(prev => prev.filter((_, i) => i !== idx));
  const updMat = (idx: number, field: keyof BMRMaterial, value: string | number) => setMatRows(prev => prev.map((m, i) => i === idx ? { ...m, [field]: value } : m));

  // Open detail view
  const openDetail = (r: BatchRecord) => {
    setSelectedBatch(r);
    setTab('detail');
  };

  // Place QA Hold
  const openHoldModal = (batchId: string) => {
    setHoldTargetId(batchId);
    setHoldReason('');
    setShowHoldModal(true);
  };

  const submitHold = () => {
    if (!holdTargetId || !holdReason.trim()) return;
    const now = new Date().toISOString();
    const hold: QAHold = {
      id: 'HLD-' + Date.now().toString(36),
      batchNo: records.find(r => r.id === holdTargetId)?.batchNo || '',
      reason: holdReason,
      heldBy: 'Current User',
      heldAt: now,
      status: 'Active',
    };
    setRecords(prev => prev.map(r => {
      if (r.id !== holdTargetId) return r;
      return { ...r, holdRecords: [...(r.holdRecords || []), hold], status: 'QA Review', qaDecision: 'Pending' };
    }));
    setShowHoldModal(false); setHoldReason(''); setHoldTargetId(null);
  };

  // Release QA Hold
  const releaseHold = (batchId: string, holdId: string) => {
    const now = new Date().toISOString();
    setRecords(prev => prev.map(r => {
      if (r.id !== batchId) return r;
      return {
        ...r,
        holdRecords: (r.holdRecords || []).map(h =>
          h.id === holdId ? { ...h, status: 'Released' as const, releasedBy: 'Current User', releasedAt: now, releaseNotes: 'Batch released after QA review' } : h
        ),
        status: 'Approved', qaDecision: 'Approved', qaDecisionDate: now, qaInspector: 'Current User',
      };
    }));
  };

  // COA generation
  const openCOA = (r: BatchRecord) => {
    const coa = generateCOA(r);
    setCoaRecord(coa);
    setShowCOAModal(true);
    // Mark COA as generated
    setRecords(prev => prev.map(rec => rec.id === r.id ? { ...rec, coaGenerated: true } : rec));
  };

  const addCOATest = () => {
    if (!coaRecord) return;
    const newTest: COATestResult = { parameter: '', testMethod: '', specification: '', result: '', resultUnit: '', status: 'N/A', testedBy: '', testedAt: new Date().toISOString().slice(0, 10) };
    setCoaRecord({ ...coaRecord, testResults: [...coaRecord.testResults, newTest] });
  };

  const updateCOATest = (idx: number, updates: Partial<COATestResult>) => {
    if (!coaRecord) return;
    setCoaRecord({
      ...coaRecord,
      testResults: coaRecord.testResults.map((tr, i) => i === idx ? { ...tr, ...updates } : tr),
    });
  };

  

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('Batch Records (BMR)')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Digital batch manufacturing records with lot traceability, QA holds, and COA generation')}</p>
        </div>
        <Button onClick={() => openModal()} disabled={!canManage}><Plus size={14} /> {t('Add BMR')}</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
          <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--accent) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}><FileSpreadsheet size={22} /></div>
          <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Total Batches')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{records.length}</span></div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
          <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--success) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--success)' }}><CheckCircle2 size={22} /></div>
          <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Approved')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{records.filter(r => r.status === 'Approved').length}</span></div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
          <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--warning) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}><Lock size={22} /></div>
          <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('Active Holds')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{records.filter(r => (r.holdRecords || []).some(h => h.status === 'Active')).length}</span></div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: `${sp['2xl']}px`, display: 'flex', alignItems: 'center', gap: sp.xl }}>
          <div style={{ width: 44, height: 44, borderRadius: br.xl, background: 'color-mix(in srgb, var(--accent) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}><FileText size={22} /></div>
          <div><span style={{ color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 600 }}>{t('COAs')}</span><span style={{ color: 'var(--text-primary)', fontSize: fs['3xl'], fontWeight: 700, display: 'block' }}>{records.filter(r => r.coaGenerated).length}/{records.length}</span></div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: sp.sm, borderBottom: '1px solid var(--border)', paddingBottom: sp.xs }}>
        {(['list', 'detail', 'qa', 'coa'] as Tab[]).map(tabKey => (
          <button key={tabKey} onClick={() => setTab(tabKey)}
            style={{ background: tab === tabKey ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'transparent', border: 'none', borderRadius: `${br.md}px ${br.md}px 0 0`, padding: `${sp.md}px ${sp['2xl']}px`, cursor: 'pointer', color: tab === tabKey ? 'var(--accent)' : 'var(--text-muted)', fontWeight: 600, fontSize: fs.sm, borderBottom: tab === tabKey ? '2px solid var(--accent)' : '2px solid transparent', transition: 'all .15s' }}>
            {tabKey === 'list' ? t('List') : tabKey === 'detail' ? t('BMR Detail') : tabKey === 'qa' ? t('QA Workflow') : t('COA')}
          </button>
        ))}
      </div>


      {tab === 'list' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br['3xl'], padding: sp.xl }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <span style={{ position: 'absolute', left: sp.lg, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex' }}><Search size={15} /></span>
              <input value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} placeholder={t('Search batch records...')} style={{ ...controlStyle, paddingLeft: 36 }} />
            </div>
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }} style={{ ...controlStyle, width: 140 }}>
              <option value="All">{t('All Status')}</option>
              {bmrStatuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <Panel>
            <div style={{ overflowX: 'auto' }}>
              <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Batch No', 'Product', 'Materials', 'Yield', 'Yield %', 'QA Decision', 'Holds', 'COA', 'Status', ''].map(h => (
                    <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{t(h)}</th>
                  ))}
                </tr></thead>
                <tbody>{paginated.length === 0 ? (
                  <tr><td colSpan={10} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No batch records found')}</td></tr>
                ) : paginated.map(record => (
                  <tr key={record.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background .15s' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--hover)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{record.batchNo}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><strong>{record.productName}</strong><br /><span style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>{record.productId}</span></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: sp.sm, fontSize: fs.xs }}>
                        <Package size={12} /> {record.rawMaterials.length} items
                      </span>
                    </td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{record.yieldActual}/{record.yieldExpected}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{record.yieldPercent.toFixed(1)}%</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                      <span style={{ color: record.qaDecision === 'Approved' ? 'var(--success)' : record.qaDecision === 'Rejected' ? 'var(--danger)' : 'var(--warning)', fontSize: fs.sm, fontWeight: 600 }}>{record.qaDecision}</span>
                    </td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                      {(record.holdRecords || []).filter(h => h.status === 'Active').length > 0 ? (
                        <span style={{ color: 'var(--warning)', fontSize: fs.xs, display: 'flex', alignItems: 'center', gap: sp.xs }}><Lock size={11} /> {(record.holdRecords || []).filter(h => h.status === 'Active').length}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: fs.xs }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                      {record.coaGenerated ? (
                        <span style={{ color: 'var(--success)', fontSize: fs.xs, display: 'flex', alignItems: 'center', gap: sp.xs }}><FileText size={11} /> {t('Yes')}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: fs.xs }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{statusBadge(record.status)}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                      <div style={{ display: 'flex', gap: sp.sm }}>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => openDetail(record)} title="View detail" style={{ color: 'var(--accent)' }}><Info size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => openModal(record)} disabled={!canManage}><Edit3 size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => openCOA(record)} title="Generate COA" style={{ color: 'var(--accent)' }}><FileText size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => openHoldModal(record.id)} disabled={!canManage} title="Place hold" style={{ color: 'var(--warning)' }}><Lock size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => handleDelete(record.id)} disabled={!canManage} style={{ color: 'var(--danger)' }}><Trash2 size={14} /></UIButton>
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


      {tab === 'detail' && (
        <Panel>
          {selectedBatch ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)' }}>{selectedBatch.batchNo}</h3>
                  <p style={{ margin: `${sp.xs}px 0 0`, color: 'var(--text-secondary)', fontSize: fs.sm }}>{selectedBatch.productName} ({selectedBatch.productId})</p>
                </div>
                <div style={{ display: 'flex', gap: sp.md }}>
                  {statusBadge(selectedBatch.status)}
                  <UIButton variant="ghost" size="sm" onClick={() => setTab('list')}>{t('Back to List')}</UIButton>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: sp.lg, padding: sp.lg, background: 'var(--bg-table)', borderRadius: br.xl, fontSize: fs.sm }}>
                <div><span style={{ color: 'var(--text-muted)' }}>{t('Mfg Date')}:</span> <strong>{selectedBatch.manufacturingDate}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>{t('Expiry')}:</span> <strong>{selectedBatch.expiryDate}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>{t('Yield')}:</span> <strong>{selectedBatch.yieldActual}/{selectedBatch.yieldExpected} ({selectedBatch.yieldPercent.toFixed(1)}%)</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>{t('BOM')}:</span> <strong>{selectedBatch.bomId} v{selectedBatch.bomVersion}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>{t('Work Order')}:</span> <strong>{selectedBatch.workOrderId}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>{t('QA Inspector')}:</span> <strong>{selectedBatch.qaInspector || '—'}</strong></div>
              </div>

              <h4 style={{ margin: 0, fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: br.sm }}><Package size={14} /> {t('Raw Materials — Lot Traceability')}</h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.sm }}>
                  <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Component')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Lot No')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Supplier')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Issued')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Used')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Returned')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Received')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Expiry')}</th>
                    <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('QC Status')}</th>
                  </tr></thead>
                  <tbody>{selectedBatch.rawMaterials.map((mat, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontWeight: 600 }}>{mat.componentName}<br /><span style={{ fontSize: fs.xs, color: 'var(--text-muted)' }}>{mat.componentId}</span></td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontFamily: 'var(--font-mono)', fontSize: fs.xs }}>{mat.lotNo}</td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{mat.supplierName || '—'}</td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontFamily: 'var(--font-mono)' }}>{mat.quantityIssued}</td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontFamily: 'var(--font-mono)' }}>{mat.quantityUsed}</td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontFamily: 'var(--font-mono)' }}>{mat.quantityReturned}</td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{mat.receivedDate || '—'}</td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{mat.expiryDate || '—'}</td>
                      <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>{qcStatusBadge(mat.qcStatus)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>

              {selectedBatch.inProcessControls.length > 0 && (
                <>
                  <h4 style={{ margin: `${sp.md}px 0 0`, fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: br.sm }}><FlaskConical size={14} /> {t('In-Process Controls')}</h4>
                  <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap' }}>
                    {selectedBatch.inProcessControls.map((ipc, i) => (
                      <div key={i} style={{ border: '1px solid var(--border)', borderRadius: br.md, padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs, background: ipc.result === 'Pass' ? 'color-mix(in srgb, var(--success) 6%, transparent)' : 'color-mix(in srgb, var(--danger) 6%, transparent)' }}>
                        <strong>{ipc.parameter}</strong><br />
                        <span>{ipc.value} ({t('Target')}: {ipc.target})</span><br />
                        <span style={{ color: ipc.result === 'Pass' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{ipc.result}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {selectedBatch.deviation && (
                <div style={{ padding: sp.lg, background: 'color-mix(in srgb, var(--warning) 8%, transparent)', borderRadius: br.xl, border: '1px solid color-mix(in srgb, var(--warning) 20%, transparent)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: br.sm, fontSize: fs.sm, fontWeight: 600, color: 'var(--warning)' }}><AlertTriangle size={14} /> {t('Deviation')}</span>
                  <p style={{ margin: `${sp.sm}px 0 0`, fontSize: fs.sm, color: 'var(--text-secondary)' }}>{selectedBatch.deviation}</p>
                </div>
              )}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: sp['5xl'] + sp['2xl'], color: 'var(--text-muted)' }}>{t('Select a batch record from the list view to see detailed information.')}</div>
          )}
        </Panel>
      )}


      {tab === 'qa' && (
        <Panel>
          <h3 style={{ margin: `0 0 ${sp.lg}px`, fontSize: fs.lg, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: sp.md }}><Lock size={18} /> {t('QA Hold/Release Workflow')}</h3>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.sm }}>
              <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Batch')}</th>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Product')}</th>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Hold ID')}</th>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Reason')}</th>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Held By')}</th>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Date')}</th>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Status')}</th>
                <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Actions')}</th>
              </tr></thead>
              <tbody>
                {records.filter(r => (r.holdRecords || []).length > 0).length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No holds recorded across all batches')}</td></tr>
                ) : records.filter(r => (r.holdRecords || []).length > 0).map(r => (
                  (r.holdRecords || []).map(h => (
                    <tr key={h.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: fs.xs }}>{r.batchNo}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}><strong>{r.productName}</strong></td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, fontFamily: 'var(--font-mono)', fontSize: fs.xs }}>{h.id}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={h.reason}>{h.reason}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, fontSize: fs.xs }}>{h.heldBy}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, fontSize: fs.xs }}>{h.heldAt.slice(0, 10)}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}>
                        <span style={{ background: 'color-mix(in srgb, ' + (h.status === 'Active' ? 'var(--warning)' : 'var(--success)') + ' 12%, transparent)', color: h.status === 'Active' ? 'var(--warning)' : 'var(--success)', fontSize: fs.xs, fontWeight: 700, padding: `${sp.xs}px ${sp.md}px`, borderRadius: br.sm }}>{h.status}</span>
                      </td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}>
                        {h.status === 'Active' && (
                          <UIButton variant="ghost" size="icon-sm" onClick={() => releaseHold(r.id, h.id)} style={{ color: 'var(--success)' }} title="Release hold"><Unlock size={14} /></UIButton>
                        )}
                      </td>
                    </tr>
                  ))
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: sp.xl, padding: sp.lg, background: 'var(--bg-table)', borderRadius: br.xl, fontSize: fs.sm }}>
            <h4 style={{ margin: 0, fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)' }}>{t('QA Actions Summary')}</h4>
            <div style={{ display: 'flex', gap: sp['3xl'], marginTop: sp.md }}>
              <span>{t('Active Holds')}: <strong style={{ color: 'var(--warning)' }}>{records.filter(r => (r.holdRecords || []).some(h => h.status === 'Active')).length}</strong></span>
              <span>{t('Released')}: <strong style={{ color: 'var(--success)' }}>{records.filter(r => (r.holdRecords || []).some(h => h.status === 'Released')).length}</strong></span>
              <span>{t('Approved Batches')}: <strong style={{ color: 'var(--success)' }}>{records.filter(r => r.status === 'Approved').length}</strong></span>
              <span>{t('Rejected')}: <strong style={{ color: 'var(--danger)' }}>{records.filter(r => r.status === 'Rejected').length}</strong></span>
            </div>
          </div>
        </Panel>
      )}


      {tab === 'coa' && (
        <Panel>
          <h3 style={{ margin: `0 0 ${sp.lg}px`, fontSize: fs.lg, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: sp.md }}><FileText size={18} /> {t('Certificate of Analysis')}</h3>

          {records.filter(r => r.coaGenerated).length === 0 ? (
            <div style={{ textAlign: 'center', padding: sp['5xl'] + sp['2xl'], color: 'var(--text-muted)' }}>
              <FileText size={40} style={{ opacity: 0.3, marginBottom: sp.lg }} />
              <p>{t('No COAs generated yet. Click the COA icon on any batch record to generate one.')}</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.sm }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Batch')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Product')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Certificate No')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Issue Date')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Tests')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Status')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp['2xl']}px` }}>{t('Action')}</th>
                </tr></thead>
                <tbody>{records.filter(r => r.coaGenerated).map(r => {
                  const coa = generateCOA(r);
                  return (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: fs.xs }}>{r.batchNo}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}><strong>{r.productName}</strong><br /><span style={{ fontSize: fs.xs, color: 'var(--text-muted)' }}>{r.productId}</span></td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, fontFamily: 'var(--font-mono)', fontSize: fs.xs }}>{coa.certificateNo}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px`, fontSize: fs.xs }}>{coa.issueDate}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}>{coa.testResults.length} {t('tests')}</td>
                      <td style={{ padding: `${sp.md}px ${sp['2xl']}px` }}>
                        <span style={{ color: coa.overallStatus === 'Pass' ? 'var(--success)' : coa.overallStatus === 'Fail' ? 'var(--danger)' : 'var(--warning)', fontWeight: 600, fontSize: fs.xs }}>{coa.overallStatus}</span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <UIButton variant="ghost" size="sm" onClick={() => openCOA(r)}><FileText size={13} /> {t('View')}</UIButton>
                      </td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
        </Panel>
      )}


      {showModal && (
        <Modal title={editingId ? t('Edit BMR') : t('Add BMR')} onClose={() => { setShowModal(false); reset(); }}>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <div><Field label={t('Batch No')}><input value={fBatch} onChange={e => setFBatch(e.target.value)} placeholder="BATCH-2026-001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Product ID')}><input value={fProdId} onChange={e => setFProdId(e.target.value)} required placeholder="P001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Product Name')}><input value={fProdName} onChange={e => setFProdName(e.target.value)} required placeholder="Assembly A" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Status')}><select value={fStatus} onChange={e => setFStatus(e.target.value)} style={{ ...controlStyle, width: '100%' }}>{bmrStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select></Field></div>
              <div><Field label={t('Mfg Date')}><input type="date" value={fMfgDate} onChange={e => setFMfgDate(e.target.value)} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Expiry Date')}><input type="date" value={fExpDate} onChange={e => setFExpDate(e.target.value)} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('BOM ID')}><input value={fBomId} onChange={e => setFBomId(e.target.value)} placeholder="BOM-001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('BOM Version')}><input value={fBomVer} onChange={e => setFBomVer(e.target.value)} placeholder="1.0" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Work Order ID')}><input value={fWOId} onChange={e => setFWOId(e.target.value)} placeholder="WO-2026-001" style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div style={{ display: 'contents' }}></div>
              <div><Field label={t('Expected Yield')}><input type="number" value={fYieldExp} onChange={e => setFYieldExp(Number(e.target.value))} min={0} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('Actual Yield')}><input type="number" value={fYieldAct} onChange={e => setFYieldAct(Number(e.target.value))} min={0} style={{ ...controlStyle, width: '100%' }} /></Field></div>
              <div><Field label={t('QA Decision')}><select value={fQADec} onChange={e => setFQADec(e.target.value)} style={{ ...controlStyle, width: '100%' }}><option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option></select></Field></div>
              <div><Field label={t('QA Inspector')}><input value={fQAInsp} onChange={e => setFQAInsp(e.target.value)} placeholder="Inspector name" style={{ ...controlStyle, width: '100%' }} /></Field></div>
            </div>
            <div><Field label={t('Deviation')}><textarea value={fDeviation} onChange={e => setFDeviation(e.target.value)} rows={2} style={{ ...controlStyle, width: '100%', resize: 'vertical' }} /></Field></div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: sp.md }}>
                <label style={{ fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)' }}>{t('Raw Materials with Lot Tracking')}</label>
                <UIButton variant="ghost" size="sm" onClick={addMat}><Plus size={13} /> {t('Add Material')}</UIButton>
              </div>
              {matRows.map((m, idx) => (
                <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: br.md, padding: sp.md + sp.xs, marginBottom: br.sm }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px 60px 60px 28px', gap: br.sm, marginBottom: sp.sm }}>
                    <input value={m.componentId} onChange={e => updMat(idx, 'componentId', e.target.value)} placeholder="ID" style={{ ...controlStyle, fontSize: fs.xs }} />
                    <input value={m.componentName} onChange={e => updMat(idx, 'componentName', e.target.value)} placeholder="Name" style={{ ...controlStyle, fontSize: fs.xs }} />
                    <input value={m.lotNo} onChange={e => updMat(idx, 'lotNo', e.target.value)} placeholder="Lot#" style={{ ...controlStyle, fontSize: fs.xs }} />
                    <input type="number" value={m.quantityIssued} onChange={e => updMat(idx, 'quantityIssued', Number(e.target.value))} min={0} title={t('Issued')} style={{ ...controlStyle, fontSize: fs.xs }} />
                    <input type="number" value={m.quantityUsed} onChange={e => updMat(idx, 'quantityUsed', Number(e.target.value))} min={0} title={t('Used')} style={{ ...controlStyle, fontSize: fs.xs }} />
                    {matRows.length > 1 && <UIButton variant="ghost" size="icon-sm" onClick={() => removeMat(idx)} style={{ color: 'var(--danger)', marginBottom: 2 }}><Trash2 size={13} /></UIButton>}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: br.sm }}>
                    <input value={m.supplierName || ''} onChange={e => updMat(idx, 'supplierName', e.target.value)} placeholder="Supplier" style={{ ...controlStyle, fontSize: fs.xs }} />
                    <input type="date" value={m.receivedDate || ''} onChange={e => updMat(idx, 'receivedDate', e.target.value)} title={t('Received')} style={{ ...controlStyle, fontSize: fs.xs }} />
                    <input type="date" value={m.expiryDate || ''} onChange={e => updMat(idx, 'expiryDate', e.target.value)} title={t('Expiry')} style={{ ...controlStyle, fontSize: fs.xs }} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowModal(false); reset(); }}>{t('Cancel')}</Button>
              <Button type="submit">{editingId ? t('Update') : t('Create')}</Button>
            </div>
          </form>
        </Modal>
      )}


      {showHoldModal && (
        <Modal title={t('Place QA Hold')} onClose={() => { setShowHoldModal(false); setHoldReason(''); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <p style={{ fontSize: fs.sm, color: 'var(--text-secondary)', margin: 0 }}>{t('Placing a hold will move the batch to QA Review status and prevent further processing until released.')}</p>
            <div><Field label={t('Reason for Hold')}>
              <textarea value={holdReason} onChange={e => setHoldReason(e.target.value)} rows={3} placeholder={t('Describe the quality concern...')} style={{ ...controlStyle, width: '100%', resize: 'vertical' }} />
            </Field></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => { setShowHoldModal(false); setHoldReason(''); }}>{t('Cancel')}</Button>
              <Button onClick={submitHold} disabled={!holdReason.trim()}><Lock size={14} /> {t('Place Hold')}</Button>
            </div>
          </div>
        </Modal>
      )}

      {showCOAModal && coaRecord && (
        <Modal title={t('Certificate of Analysis') + ' - ' + coaRecord.certificateNo} onClose={() => { setShowCOAModal(false); setCoaRecord(null); }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: sp.lg, padding: sp.lg, background: 'var(--bg-table)', borderRadius: br.xl, fontSize: fs.sm }}>
              <div><span style={{ color: 'var(--text-muted)' }}>{t('Certificate No')}:</span><br /><strong style={{ fontFamily: 'var(--font-mono)' }}>{coaRecord.certificateNo}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>{t('Batch')}:</span><br /><strong>{coaRecord.batchNo}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>{t('Product')}:</span><br /><strong>{coaRecord.productName}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>{t('Issue Date')}:</span><br /><strong>{coaRecord.issueDate}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>{t('Issued By')}:</span><br /><strong>{coaRecord.issuedBy}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>{t('Overall Status')}:</span><br />
                <span style={{ color: coaRecord.overallStatus === 'Pass' ? 'var(--success)' : coaRecord.overallStatus === 'Fail' ? 'var(--danger)' : 'var(--warning)', fontWeight: 700 }}>{coaRecord.overallStatus}</span>
              </div>
            </div>

            <h4 style={{ margin: 0, fontSize: fs.sm, fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: br.sm }}><FlaskConical size={14} /> {t('Test Results')}</h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.sm }}>
                <thead><tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Parameter')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Method')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Specification')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Result')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Status')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Tested By')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Date')}</th>
                  <th style={{ ...th, padding: `${sp.md}px ${sp.lg}px` }}>{t('Actions')}</th>
                </tr></thead>
                <tbody>{coaRecord.testResults.map((tr, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>
                      {canManage ? (
                        <input value={tr.parameter} onChange={e => updateCOATest(i, { parameter: e.target.value })} style={{ ...controlStyle, fontSize: fs.xs, width: 100 }} />
                      ) : (
                        <strong>{tr.parameter}</strong>
                      )}
                    </td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{tr.testMethod}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{tr.specification}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontWeight: 600 }}>{tr.result}{tr.resultUnit ? ' ' + tr.resultUnit : ''}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>
                      <span style={{ color: tr.status === 'Pass' ? 'var(--success)' : tr.status === 'Fail' ? 'var(--danger)' : 'var(--text-muted)', fontWeight: 600, fontSize: fs.xs }}>{tr.status}</span>
                    </td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{tr.testedBy}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px`, fontSize: fs.xs }}>{tr.testedAt}</td>
                    <td style={{ padding: `${sp.md}px ${sp.lg}px` }}>
                      {canManage && (
                        <select value={tr.status} onChange={e => updateCOATest(i, { status: e.target.value as COATestResult['status'] })} style={{ ...controlStyle, fontSize: fs.xs, width: 70 }}>
                          <option value="Pass">Pass</option>
                          <option value="Fail">Fail</option>
                          <option value="N/A">N/A</option>
                        </select>
                      )}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>

            {canManage && (
              <UIButton variant="ghost" size="sm" onClick={addCOATest}><Plus size={13} /> {t('Add Test Result')}</UIButton>
            )}

            <div><Field label={t('Notes')}>
              <textarea value={coaRecord.notes} onChange={e => setCoaRecord({ ...coaRecord, notes: e.target.value })} rows={2} style={{ ...controlStyle, width: '100%', resize: 'vertical' }} />
            </Field></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
