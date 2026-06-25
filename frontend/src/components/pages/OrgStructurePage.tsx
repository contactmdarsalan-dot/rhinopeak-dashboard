'use client';
import { useState } from 'react';
import { Plus, Building2, Users, CircleDollarSign } from 'lucide-react';
import { Button, Badge } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';

type Tab = 'branches' | 'departments' | 'cost-centers';

export function OrgStructurePage() {
  const { branches, departments, costCenterRecords, addBranch, updateBranch, deleteBranch, addDepartment, updateDepartment, deleteDepartment, addCostCenterRecord, updateCostCenterRecord, deleteCostCenterRecord } = useAppStore();
  const [tab, setTab] = useState<Tab>('branches');
  const [showForm, setShowForm] = useState(false);
  const [branchForm, setBranchForm] = useState({ code: '', name: '', address: '', phone: '' });
  const [deptForm, setDeptForm] = useState({ code: '', name: '', branchId: '' });
  const [ccForm, setCCForm] = useState({ code: '', name: '', departmentId: '', budgetAmount: 0 });

  function handleAddBranch() {
    if (!branchForm.name) return;
    addBranch({ ...branchForm, active: true });
    setBranchForm({ code: '', name: '', address: '', phone: '' });
    setShowForm(false);
  }

  function handleAddDept() {
    if (!deptForm.name) return;
    addDepartment({ ...deptForm, active: true });
    setDeptForm({ code: '', name: '', branchId: '' });
    setShowForm(false);
  }

  function handleAddCC() {
    if (!ccForm.name) return;
    addCostCenterRecord({ ...ccForm, active: true });
    setCCForm({ code: '', name: '', departmentId: '', budgetAmount: 0 });
    setShowForm(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Organization Structure</h2>
        <Button variant="primary" onClick={() => setShowForm(!showForm)}><Plus size={14} /> Add</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Branches</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{branches.length}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Departments</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{departments.length}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Cost Centers</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{costCenterRecords.length}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', borderRadius: 10, padding: 3, border: '1px solid var(--border)' }}>
        <Button variant={tab === 'branches' ? 'primary' : 'ghost'} size="sm" onClick={() => { setTab('branches'); setShowForm(false); }}><Building2 size={13} /> Branches</Button>
        <Button variant={tab === 'departments' ? 'primary' : 'ghost'} size="sm" onClick={() => { setTab('departments'); setShowForm(false); }}><Users size={13} /> Departments</Button>
        <Button variant={tab === 'cost-centers' ? 'primary' : 'ghost'} size="sm" onClick={() => { setTab('cost-centers'); setShowForm(false); }}><CircleDollarSign size={13} /> Cost Centers</Button>
      </div>

      {showForm && tab === 'branches' && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>Add Branch</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Code</span>
              <input value={branchForm.code} onChange={e => setBranchForm(f => ({ ...f, code: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Name *</span>
              <input value={branchForm.name} onChange={e => setBranchForm(f => ({ ...f, name: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Address</span>
              <input value={branchForm.address} onChange={e => setBranchForm(f => ({ ...f, address: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Phone</span>
              <input value={branchForm.phone} onChange={e => setBranchForm(f => ({ ...f, phone: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddBranch}><Plus size={14} /> Save</Button>
          </div>
        </div>
      )}

      {showForm && tab === 'departments' && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>Add Department</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Code</span>
              <input value={deptForm.code} onChange={e => setDeptForm(f => ({ ...f, code: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Name *</span>
              <input value={deptForm.name} onChange={e => setDeptForm(f => ({ ...f, name: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Branch</span>
              <select value={deptForm.branchId} onChange={e => setDeptForm(f => ({ ...f, branchId: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }}>
                <option value="">None</option>
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddDept}><Plus size={14} /> Save</Button>
          </div>
        </div>
      )}

      {showForm && tab === 'cost-centers' && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>Add Cost Center</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Code</span>
              <input value={ccForm.code} onChange={e => setCCForm(f => ({ ...f, code: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Name *</span>
              <input value={ccForm.name} onChange={e => setCCForm(f => ({ ...f, name: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Department</span>
              <select value={ccForm.departmentId} onChange={e => setCCForm(f => ({ ...f, departmentId: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }}>
                <option value="">None</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Budget Amount</span>
              <input type="number" value={ccForm.budgetAmount || ''} onChange={e => setCCForm(f => ({ ...f, budgetAmount: Number(e.target.value) }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddCC}><Plus size={14} /> Save</Button>
          </div>
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
              {tab === 'branches' && <><th style={{ padding: '10px 12px' }}>Code</th><th style={{ padding: '10px 12px' }}>Name</th><th style={{ padding: '10px 12px' }}>Address</th><th style={{ padding: '10px 12px' }}>Phone</th><th style={{ padding: '10px 12px' }}>Status</th><th style={{ padding: '10px 12px' }}>Actions</th></>}
              {tab === 'departments' && <><th style={{ padding: '10px 12px' }}>Code</th><th style={{ padding: '10px 12px' }}>Name</th><th style={{ padding: '10px 12px' }}>Branch</th><th style={{ padding: '10px 12px' }}>Status</th><th style={{ padding: '10px 12px' }}>Actions</th></>}
              {tab === 'cost-centers' && <><th style={{ padding: '10px 12px' }}>Code</th><th style={{ padding: '10px 12px' }}>Name</th><th style={{ padding: '10px 12px' }}>Department</th><th style={{ padding: '10px 12px' }}>Budget</th><th style={{ padding: '10px 12px' }}>Status</th><th style={{ padding: '10px 12px' }}>Actions</th></>}
            </tr>
          </thead>
          <tbody>
            {tab === 'branches' && (branches.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No branches defined</td></tr>
            ) : branches.map(b => (
              <tr key={b.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '10px 12px' }}>{b.code}</td>
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>{b.name}</td>
                <td style={{ padding: '10px 12px' }}>{b.address}</td>
                <td style={{ padding: '10px 12px' }}>{b.phone}</td>
                <td style={{ padding: '10px 12px' }}><Badge tone={b.active ? 'success' : 'neutral'}>{b.active ? 'Active' : 'Inactive'}</Badge></td>
                <td style={{ padding: '10px 12px' }}><Button size="sm" variant="ghost" onClick={() => deleteBranch(b.id)} style={{ color: 'var(--danger)' }}>Delete</Button></td>
              </tr>
            )))}
            {tab === 'departments' && (departments.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No departments defined</td></tr>
            ) : departments.map(d => (
              <tr key={d.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '10px 12px' }}>{d.code}</td>
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>{d.name}</td>
                <td style={{ padding: '10px 12px' }}>{branches.find(b => b.id === d.branchId)?.name || '-'}</td>
                <td style={{ padding: '10px 12px' }}><Badge tone={d.active ? 'success' : 'neutral'}>{d.active ? 'Active' : 'Inactive'}</Badge></td>
                <td style={{ padding: '10px 12px' }}><Button size="sm" variant="ghost" onClick={() => deleteDepartment(d.id)} style={{ color: 'var(--danger)' }}>Delete</Button></td>
              </tr>
            )))}
            {tab === 'cost-centers' && (costCenterRecords.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No cost centers defined</td></tr>
            ) : costCenterRecords.map(c => (
              <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '10px 12px' }}>{c.code}</td>
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>{c.name}</td>
                <td style={{ padding: '10px 12px' }}>{departments.find(d => d.id === c.departmentId)?.name || '-'}</td>
                <td style={{ padding: '10px 12px' }}>{c.budgetAmount.toLocaleString()}</td>
                <td style={{ padding: '10px 12px' }}><Badge tone={c.active ? 'success' : 'neutral'}>{c.active ? 'Active' : 'Inactive'}</Badge></td>
                <td style={{ padding: '10px 12px' }}><Button size="sm" variant="ghost" onClick={() => deleteCostCenterRecord(c.id)} style={{ color: 'var(--danger)' }}>Delete</Button></td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
