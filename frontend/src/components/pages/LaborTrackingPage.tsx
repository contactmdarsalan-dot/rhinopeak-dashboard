'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Clock, Users, Cpu, DollarSign } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { WorkOrderLabor, MachineRunLog, WorkOrderCostSummary } from '@/lib/domain';
import { clockInLaborInBackend, clockOutLaborInBackend, listWorkOrderLaborsInBackend, deleteWorkOrderLaborInBackend, recordMachineRunInBackend, listMachineRunLogsInBackend, deleteMachineRunLogInBackend, getWorkOrderCostSummaryInBackend } from '@/lib/api';

export function LaborTrackingPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.manage');
  const [tab, setTab] = useState<'labor' | 'machines' | 'cost'>('labor');
  const [labors, setLabors] = useState<WorkOrderLabor[]>([]);
  const [machineLogs, setMachineLogs] = useState<MachineRunLog[]>([]);
  const [costSummary, setCostSummary] = useState<WorkOrderCostSummary | null>(null);
  const [workOrderId, setWorkOrderId] = useState('');
  const [showClockIn, setShowClockIn] = useState(false);
  const [showMachineRun, setShowMachineRun] = useState(false);
  const [clockForm, setClockForm] = useState({ workOrderId: '', employeeName: '', employeeId: '', task: '', hourlyRate: 100 });
  const [machineForm, setMachineForm] = useState({ workOrderId: '', machineName: '', machineId: '', runtimeHours: 0, downtimeHours: 0, operatorName: '' });
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'labor') {
        const r = await listWorkOrderLaborsInBackend(workOrderId || undefined);
        setLabors(r.workOrderLabors || []);
      } else if (tab === 'machines') {
        const r = await listMachineRunLogsInBackend(workOrderId || undefined);
        setMachineLogs(r.machineRunLogs || []);
      } else if (tab === 'cost' && workOrderId) {
        const r = await getWorkOrderCostSummaryInBackend(workOrderId);
        setCostSummary(r);
      }
    } catch {} finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, [tab, workOrderId]);

  const handleClockIn = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await clockInLaborInBackend(clockForm);
      setShowClockIn(false); loadData();
    } catch {}
  };

  const handleClockOut = async (id: string) => {
    try { await clockOutLaborInBackend(id); loadData(); } catch {}
  };

  const handleMachineRun = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await recordMachineRunInBackend(machineForm);
      setShowMachineRun(false); loadData();
    } catch {}
  };

  const activeLabors = labors.filter(l => l.status === 'Active');
  const completedLabors = labors.filter(l => l.status === 'Completed');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <Users size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> Labor & Machine Tracking
        </h1>
        <div style={{ display: 'flex', gap: sp.md }}>
          {tab === 'labor' && <Button onClick={() => { setClockForm({ workOrderId: '', employeeName: '', employeeId: '', task: '', hourlyRate: 100 }); setShowClockIn(true); }}><Clock size={14} /> Clock In</Button>}
          {tab === 'machines' && <Button onClick={() => { setMachineForm({ workOrderId: '', machineName: '', machineId: '', runtimeHours: 0, downtimeHours: 0, operatorName: '' }); setShowMachineRun(true); }}><Cpu size={14} /> Record Run</Button>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: sp.md, flexWrap: 'wrap', alignItems: 'center' }}>
        <UIButton variant={tab === 'labor' ? 'default' : 'outline'} size="sm" onClick={() => setTab('labor')}><Clock size={14} /> Labor</UIButton>
        <UIButton variant={tab === 'machines' ? 'default' : 'outline'} size="sm" onClick={() => setTab('machines')}><Cpu size={14} /> Machines</UIButton>
        <UIButton variant={tab === 'cost' ? 'default' : 'outline'} size="sm" onClick={() => setTab('cost')}><DollarSign size={14} /> Cost Summary</UIButton>
        <input value={workOrderId} onChange={e => setWorkOrderId(e.target.value)} placeholder="Work Order ID (filter)..."
          style={{ ...controlStyle, flex: 1, maxWidth: 350, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }} />
      </div>

      {tab === 'labor' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading labor entries...</div>}
          {!loading && labors.length === 0 && (
            <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
              No labor entries found. Clock in to get started.
            </div>
          )}
          {activeLabors.length > 0 && (
            <>
              <h3 style={{ color: 'var(--success)', margin: 0 }}>Active ({activeLabors.length})</h3>
              {activeLabors.map(l => (
                <div key={l.id} style={{ padding: sp.xl, background: 'color-mix(in srgb, var(--success) 5%, var(--bg-card))', border: '1px solid color-mix(in srgb, var(--success) 20%, transparent)', borderRadius: br.lg }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{l.employeeName} — {l.task}</div>
                      <div style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>WO: {l.workOrderId} | Rate: {l.hourlyRate}/hr | Since: {l.clockedInAt?.slice(11, 19)}</div>
                    </div>
                    <UIButton size="sm" onClick={() => handleClockOut(l.id)}>Clock Out</UIButton>
                  </div>
                </div>
              ))}
            </>
          )}
          <h3 style={{ color: 'var(--text-primary)', margin: activeLabors.length > 0 ? sp.md : 0 }}>Completed ({completedLabors.length})</h3>
          {completedLabors.map(l => (
            <div key={l.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{l.employeeName}</div>
                <div style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>WO: {l.workOrderId} | {l.hoursWorked}h × {l.hourlyRate} = {l.totalCost.toFixed(2)}</div>
              </div>
              <UIButton size="sm" variant="outline" onClick={async () => { await deleteWorkOrderLaborInBackend(l.id); loadData(); }}>Delete</UIButton>
            </div>
          ))}
        </div>
      )}

      {tab === 'machines' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading machine runs...</div>}
          {!loading && machineLogs.length === 0 && (
            <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
              No machine logs found. Record a run to get started.
            </div>
          )}
          {machineLogs.map(m => (
            <div key={m.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{m.machineName}</div>
                <div style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>WO: {m.workOrderId} | Runtime: {m.runtimeHours}h | Downtime: {m.downtimeHours}h</div>
              </div>
              <UIButton size="sm" variant="outline" onClick={async () => { await deleteMachineRunLogInBackend(m.id); loadData(); }}>Delete</UIButton>
            </div>
          ))}
        </div>
      )}

      {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading cost summary...</div>}
      {!loading && tab === 'cost' && !costSummary && (
        <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
          No cost data found. Enter a work order ID to view costs.
        </div>
      )}
      {tab === 'cost' && costSummary && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.lg }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: sp.lg }}>
            <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
              <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Material</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, marginTop: sp.xs }}>{costSummary.materialCost.toFixed(2)}</div>
            </div>
            <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
              <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Labor ({costSummary.laborEntries})</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, marginTop: sp.xs }}>{costSummary.laborCost.toFixed(2)}</div>
            </div>
            <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
              <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Machine ({costSummary.machineEntries})</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, marginTop: sp.xs }}>{costSummary.machineCost.toFixed(2)}</div>
            </div>
            <div style={{ padding: sp.xl, background: 'color-mix(in srgb, var(--info) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--info) 20%, transparent)', borderRadius: br.xl }}>
              <div style={{ fontSize: fs.xs, color: 'var(--info)', fontWeight: 600 }}>Total Cost</div>
              <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--info)', marginTop: sp.xs }}>{costSummary.totalCost.toFixed(2)}</div>
            </div>
          </div>
          <div style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>
            Work Order: {costSummary.workOrderNo} ({costSummary.productName}) | Overhead Rate: {costSummary.overheadRate}/hr
          </div>
        </div>
      )}

      {showClockIn && <Modal onClose={() => setShowClockIn(false)} title="Clock In">
        <form onSubmit={handleClockIn} style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 350 }}>
          <Field label="Work Order ID"><input value={clockForm.workOrderId} onChange={e => setClockForm({...clockForm, workOrderId: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Employee Name"><input value={clockForm.employeeName} onChange={e => setClockForm({...clockForm, employeeName: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Task"><input value={clockForm.task} onChange={e => setClockForm({...clockForm, task: e.target.value})} style={controlStyle} /></Field>
          <Field label="Hourly Rate"><input type="number" value={clockForm.hourlyRate} onChange={e => setClockForm({...clockForm, hourlyRate: +e.target.value})} style={controlStyle} /></Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}>
            <Button type="button" onClick={() => setShowClockIn(false)}>Cancel</Button>
            <Button type="submit">Clock In</Button>
          </div>
        </form>
      </Modal>}

      {showMachineRun && <Modal onClose={() => setShowMachineRun(false)} title="Record Machine Run">
        <form onSubmit={handleMachineRun} style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 350 }}>
          <Field label="Work Order ID"><input value={machineForm.workOrderId} onChange={e => setMachineForm({...machineForm, workOrderId: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Machine Name"><input value={machineForm.machineName} onChange={e => setMachineForm({...machineForm, machineName: e.target.value})} style={controlStyle} required /></Field>
          <Field label="Runtime (hours)"><input type="number" step="0.1" value={machineForm.runtimeHours} onChange={e => setMachineForm({...machineForm, runtimeHours: +e.target.value})} style={controlStyle} /></Field>
          <Field label="Downtime (hours)"><input type="number" step="0.1" value={machineForm.downtimeHours} onChange={e => setMachineForm({...machineForm, downtimeHours: +e.target.value})} style={controlStyle} /></Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}>
            <Button type="button" onClick={() => setShowMachineRun(false)}>Cancel</Button>
            <Button type="submit">Record</Button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}
