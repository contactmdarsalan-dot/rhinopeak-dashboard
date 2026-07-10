'use client';
import { useState } from 'react';
import { Plus, Lock, Unlock, Calendar } from 'lucide-react';
import { Button, Badge } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';
import type { PeriodStatus } from '@/lib/domain';

export function PeriodLockingPage() {
  const { fiscalPeriods, addFiscalPeriod, closeFiscalPeriod, openFiscalPeriod, deleteFiscalPeriod } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ label: '', startDate: '', endDate: '' });

  const openPeriods = fiscalPeriods.filter(p => p.status === 'Open').length;
  const closedPeriods = fiscalPeriods.filter(p => p.status === 'Closed').length;

  function handleAdd() {
    if (!form.label || !form.startDate || !form.endDate) return;
    addFiscalPeriod({ label: form.label, startDate: form.startDate, endDate: form.endDate, status: 'Open' as PeriodStatus });
    setForm({ label: '', startDate: '', endDate: '' });
    setShowForm(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Period Locking</h2>
        <Button variant="primary" onClick={() => setShowForm(!showForm)}><Plus size={14} /> Add Period</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Periods</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{fiscalPeriods.length}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Open</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--success)' }}>{openPeriods}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Closed</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--danger)' }}>{closedPeriods}</div>
        </div>
      </div>

      {showForm && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>New Fiscal Period</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Label *</span>
              <input value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} placeholder="FY 2026 Q1"
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Start Date *</span>
              <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>End Date *</span>
              <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAdd}><Plus size={14} /> Save Period</Button>
          </div>
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
              <th style={{ padding: '10px 12px' }}>Period</th>
              <th style={{ padding: '10px 12px' }}>Start</th>
              <th style={{ padding: '10px 12px' }}>End</th>
              <th style={{ padding: '10px 12px' }}>Status</th>
              <th style={{ padding: '10px 12px' }}>Closed By</th>
              <th style={{ padding: '10px 12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {fiscalPeriods.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No fiscal periods defined</td></tr>
            ) : fiscalPeriods.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>{p.label}</td>
                <td style={{ padding: '10px 12px' }}>{p.startDate}</td>
                <td style={{ padding: '10px 12px' }}>{p.endDate}</td>
                <td style={{ padding: '10px 12px' }}>
                  <Badge tone={p.status === 'Open' ? 'success' : 'danger'}>{p.status}</Badge>
                </td>
                <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>{p.closedBy || '-'}</td>
                <td style={{ padding: '10px 12px' }}>
                  {p.status === 'Open' ? (
                    <Button size="sm" variant="ghost" onClick={() => closeFiscalPeriod(p.id)}><Lock size={12} /> Close</Button>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => openFiscalPeriod(p.id)}><Unlock size={12} /> Reopen</Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => deleteFiscalPeriod(p.id)} style={{ color: 'var(--danger)' }}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
