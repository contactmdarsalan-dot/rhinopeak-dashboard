'use client';
import { useMemo, useState } from 'react';
import {
  Plus, Users, DollarSign, Banknote, Calendar, Search, Download,
  FileText, CheckCircle2, XCircle, Clock, UserPlus, Trash2, Filter,
} from 'lucide-react';
import { Badge, Button, Panel, PanelHeader } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';
import { formatCurrency, downloadCsv } from '@/lib/utils';
import { uiText } from '@/lib/i18n';
import type { Employee, EmployeeStatus, PayrollStatus, SalaryType, TaxRegime } from '@/lib/domain';

type PayrollTab = 'employees' | 'salary-structure' | 'payroll-run' | 'history';

const DEFAULT_DEPARTMENTS = ['General', 'Production', 'Sales', 'Administration', 'Finance'];

export function PayrollPage() {
  const { settings, employees, payrollRuns, addEmployee, updateEmployee, deleteEmployee, createPayrollRun, approvePayrollRun, markPayrollPaid, deletePayrollRun } = useAppStore();
  const tx = (value: string) => uiText(settings.language, value);
  const [activeTab, setActiveTab] = useState<PayrollTab>('employees');
  const [search, setSearch] = useState('');

  // Employee form state
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [empForm, setEmpForm] = useState<Partial<Employee>>({
    name: '', code: '', department: 'General' as const, designation: '',
    pan: '', phone: '', email: '', bankName: '', bankAccount: '',
    joinedDate: '', salaryType: 'Monthly' as const, basicSalary: 0,
    allowances: 0, deductions: 0, tdsRate: 0, taxRegime: 'With TDS' as const, notes: '',
  });

  // Payroll run state
  const [showPayrollForm, setShowPayrollForm] = useState(false);
  const [payPeriod, setPayPeriod] = useState({ start: '', end: '', paymentDate: '' });

  const filteredEmployees = useMemo(() => {
    if (!search) return employees;
    const q = search.toLowerCase();
    return employees.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.code.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q)
    );
  }, [employees, search]);

  function handleAddEmployee() {
    if (!empForm.name || !empForm.code) return;
    addEmployee({
      code: empForm.code || `E${String(employees.length + 1).padStart(3, '0')}`,
      name: empForm.name.trim(),
      department: empForm.department || 'General',
      designation: empForm.designation || '',
      pan: empForm.pan || '',
      citizenshipNo: '',
      phone: empForm.phone || '',
      email: empForm.email || '',
      address: '',
      bankName: empForm.bankName || '',
      bankAccount: empForm.bankAccount || '',
      joinedDate: empForm.joinedDate || new Date().toISOString().slice(0, 10),
      status: 'Active' as EmployeeStatus,
      salaryType: (empForm.salaryType || 'Monthly') as SalaryType,
      basicSalary: Math.max(0, empForm.basicSalary || 0),
      allowances: Math.max(0, empForm.allowances || 0),
      deductions: Math.max(0, empForm.deductions || 0),
      tdsRate: Math.max(0, empForm.tdsRate || 0),
      taxRegime: (empForm.taxRegime || 'With TDS') as TaxRegime,
      notes: empForm.notes || '',
    });
    setShowEmployeeForm(false);
    setEmpForm({ name: '', code: '', department: 'General' as const, designation: '', pan: '', phone: '', email: '', bankName: '', bankAccount: '', joinedDate: '', salaryType: 'Monthly' as const, basicSalary: 0, allowances: 0, deductions: 0, tdsRate: 0, taxRegime: 'With TDS' as const, notes: '' });
  }

  function handleRunPayroll() {
    if (!payPeriod.start || !payPeriod.end) return;
    createPayrollRun(payPeriod.start, payPeriod.end, payPeriod.paymentDate);
    setShowPayrollForm(false);
    setPayPeriod({ start: '', end: '', paymentDate: '' });
  }

  function handleApprovePayroll(runId: string) {
    approvePayrollRun(runId);
  }

  function handleMarkPaid(runId: string) {
    markPayrollPaid(runId);
  }

  function handleDeleteEmployee(id: string) {
    deleteEmployee(id);
  }

  const TABS: { id: PayrollTab; label: string }[] = [
    { id: 'employees', label: 'Employees' },
    { id: 'salary-structure', label: 'Salary Structure' },
    { id: 'payroll-run', label: 'Run Payroll' },
    { id: 'history', label: 'History' },
  ];

  const activeEmployees = employees.filter(e => e.status === 'Active').length;
  const totalPayrollCost = employees.reduce((s, e) => s + e.basicSalary + e.allowances, 0);

  function SalaryStructureView() {
    if (employees.length === 0) return (
      <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
        <Users size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
        <p>No employees yet. Add employees first to view salary structure.</p>
      </div>
    );
    return (
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
              <th style={{ padding: '10px 12px' }}>Employee</th>
              <th style={{ padding: '10px 12px' }}>Basic Salary</th>
              <th style={{ padding: '10px 12px' }}>Allowances</th>
              <th style={{ padding: '10px 12px' }}>Deductions</th>
              <th style={{ padding: '10px 12px' }}>TDS Rate</th>
              <th style={{ padding: '10px 12px' }}>Tax Regime</th>
              <th style={{ padding: '10px 12px' }}>Gross</th>
              <th style={{ padding: '10px 12px' }}>Net Payable</th>
            </tr>
          </thead>
          <tbody>
            {employees.filter(e => e.status === 'Active').map(emp => {
              const gross = emp.basicSalary + emp.allowances;
              const tds = emp.taxRegime === 'With TDS' ? Math.round(gross * emp.tdsRate / 100) : 0;
              const net = Math.max(0, gross - emp.deductions - tds);
              return (
                <tr key={emp.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px' }}>
                    <strong>{emp.name}</strong>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{emp.code} · {emp.department}</div>
                  </td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(emp.basicSalary)}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(emp.allowances)}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(emp.deductions)}</td>
                  <td style={{ padding: '10px 12px' }}>{emp.taxRegime === 'With TDS' ? `${emp.tdsRate}%` : '-'}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone="info">{emp.taxRegime}</Badge></td>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{formatCurrency(gross)}</td>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{formatCurrency(net)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function PayrollRunForm() {
    const activeEmps = employees.filter(e => e.status === 'Active');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h4 style={{ margin: 0 }}>Create Payroll Run</h4>
        {activeEmps.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            <Users size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p>No active employees to run payroll. Add employees first.</p>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <label>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Period Start</span>
                <input type="date" value={payPeriod.start} onChange={e => setPayPeriod(p => ({ ...p, start: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
              </label>
              <label>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Period End</span>
                <input type="date" value={payPeriod.end} onChange={e => setPayPeriod(p => ({ ...p, end: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
              </label>
              <label>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Payment Date</span>
                <input type="date" value={payPeriod.paymentDate} onChange={e => setPayPeriod(p => ({ ...p, paymentDate: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
              </label>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 12px' }}>Employee</th>
                    <th style={{ padding: '10px 12px' }}>Bank</th>
                    <th style={{ padding: '10px 12px' }}>Basic</th>
                    <th style={{ padding: '10px 12px' }}>Allowances</th>
                    <th style={{ padding: '10px 12px' }}>Deductions</th>
                    <th style={{ padding: '10px 12px' }}>TDS</th>
                    <th style={{ padding: '10px 12px' }}>Gross</th>
                    <th style={{ padding: '10px 12px' }}>Net Pay</th>
                  </tr>
                </thead>
                <tbody>
                  {activeEmps.map(emp => {
                    const gross = emp.basicSalary + emp.allowances;
                    const tds = emp.taxRegime === 'With TDS' ? Math.round(gross * emp.tdsRate / 100) : 0;
                    const net = Math.max(0, gross - emp.deductions - tds);
                    return (
                      <tr key={emp.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px' }}>{emp.name}</td>
                        <td style={{ padding: '8px 12px', fontSize: 12, color: 'var(--text-muted)' }}>{emp.bankName || '-'}</td>
                        <td style={{ padding: '8px 12px' }}>{formatCurrency(emp.basicSalary)}</td>
                        <td style={{ padding: '8px 12px' }}>{formatCurrency(emp.allowances)}</td>
                        <td style={{ padding: '8px 12px' }}>{formatCurrency(emp.deductions)}</td>
                        <td style={{ padding: '8px 12px' }}>{tds > 0 ? formatCurrency(tds) : '-'}</td>
                        <td style={{ padding: '8px 12px', fontWeight: 600 }}>{formatCurrency(gross)}</td>
                        <td style={{ padding: '8px 12px', fontWeight: 600 }}>{formatCurrency(net)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setShowPayrollForm(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleRunPayroll}>
                <DollarSign size={14} /> Generate Payroll ({activeEmps.length} employees)
              </Button>
            </div>
          </>
        )}
      </div>
    );
  }

  function PayrollHistory() {
    if (payrollRuns.length === 0) return (
      <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
        <Calendar size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
        <p>No payroll runs yet. Run payroll to generate payslips.</p>
      </div>
    );
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {payrollRuns.map(run => (
          <div key={run.id} style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <strong style={{ fontSize: 14 }}>Period: {run.period}</strong>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Payment: {run.paymentDate} · {run.employeeCount} employees
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <Badge tone={run.status === 'Paid' ? 'success' : run.status === 'Approved' ? 'info' : 'neutral'}>
                  {run.status}
                </Badge>
                {run.status === 'Draft' && (
                  <Button size="sm" variant="primary" onClick={() => handleApprovePayroll(run.id)}>
                    <CheckCircle2 size={12} /> Approve
                  </Button>
                )}
                {run.status === 'Approved' && (
                  <Button size="sm" variant="primary" onClick={() => handleMarkPaid(run.id)}>
                    <Banknote size={12} /> Mark Paid
                  </Button>
                )}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, fontSize: 13 }}>
              <div><span style={{ color: 'var(--text-muted)' }}>Gross Pay:</span> <strong>{formatCurrency(run.totalGrossPay)}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Deductions:</span> <strong>{formatCurrency(run.totalDeductions)}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>TDS:</span> <strong>{formatCurrency(run.totalTds)}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Net Pay:</span> <strong>{formatCurrency(run.totalNetPay)}</strong></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 800, margin: 0 }}>Payroll</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {activeTab === 'employees' && (
            <Button variant="primary" onClick={() => setShowEmployeeForm(true)}>
              <UserPlus size={14} /> Add Employee
            </Button>
          )}
          {activeTab === 'payroll-run' && (
            <Button variant="primary" onClick={() => setShowPayrollForm(true)}>
              <DollarSign size={14} /> Run Payroll
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Active Employees</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{activeEmployees}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Monthly Payroll Cost</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{formatCurrency(totalPayrollCost)}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Payroll Runs</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{payrollRuns.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', borderRadius: 10, padding: 3, border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        {TABS.map(tab => (
          <Button key={tab.id} variant={activeTab === tab.id ? 'primary' : 'ghost'} size="sm" onClick={() => setActiveTab(tab.id)}>
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Search */}
      {activeTab === 'employees' && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '7px 11px' }}>
          <Search size={13} color="var(--text-muted)" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employees by name, code, department..."
            style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 12, width: '100%' }} />
        </label>
      )}

      {/* Employees Tab */}
      {activeTab === 'employees' && (
        <>
          {/* Employee Form Modal */}
          {showEmployeeForm && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
              <h4 style={{ margin: '0 0 16px' }}>Add Employee</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Employee Code *</span>
                  <input value={empForm.code} onChange={e => setEmpForm(f => ({ ...f, code: e.target.value }))} placeholder="E001"
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Full Name *</span>
                  <input value={empForm.name} onChange={e => setEmpForm(f => ({ ...f, name: e.target.value }))} placeholder="Ram Thapa"
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Department</span>
                  <select value={empForm.department} onChange={e => setEmpForm(f => ({ ...f, department: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }}>
                    {DEFAULT_DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Designation</span>
                  <input value={empForm.designation} onChange={e => setEmpForm(f => ({ ...f, designation: e.target.value }))} placeholder="Cashier"
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>PAN</span>
                  <input value={empForm.pan} onChange={e => setEmpForm(f => ({ ...f, pan: e.target.value }))} placeholder="302345678"
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Phone</span>
                  <input value={empForm.phone} onChange={e => setEmpForm(f => ({ ...f, phone: e.target.value }))} placeholder="9851123456"
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Bank Name</span>
                  <input value={empForm.bankName} onChange={e => setEmpForm(f => ({ ...f, bankName: e.target.value }))} placeholder="Nabil Bank"
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Bank Account</span>
                  <input value={empForm.bankAccount} onChange={e => setEmpForm(f => ({ ...f, bankAccount: e.target.value }))} placeholder="00123456789"
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Joined Date</span>
                  <input type="date" value={empForm.joinedDate} onChange={e => setEmpForm(f => ({ ...f, joinedDate: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Salary Type</span>
                  <select value={empForm.salaryType} onChange={e => setEmpForm(f => ({ ...f, salaryType: e.target.value as SalaryType }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }}>
                    <option value="Monthly">Monthly</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Daily">Daily</option>
                    <option value="Hourly">Hourly</option>
                  </select>
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Basic Salary</span>
                  <input type="number" value={empForm.basicSalary || ''} onChange={e => setEmpForm(f => ({ ...f, basicSalary: Number(e.target.value) }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Allowances</span>
                  <input type="number" value={empForm.allowances || ''} onChange={e => setEmpForm(f => ({ ...f, allowances: Number(e.target.value) }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Deductions</span>
                  <input type="number" value={empForm.deductions || ''} onChange={e => setEmpForm(f => ({ ...f, deductions: Number(e.target.value) }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>TDS Rate (%)</span>
                  <input type="number" value={empForm.tdsRate || ''} onChange={e => setEmpForm(f => ({ ...f, tdsRate: Number(e.target.value) }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} />
                </label>
                <label>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tax Regime</span>
                  <select value={empForm.taxRegime} onChange={e => setEmpForm(f => ({ ...f, taxRegime: e.target.value as TaxRegime }))}
                    style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }}>
                    <option value="With TDS">With TDS</option>
                    <option value="Exempt">Exempt</option>
                    <option value="Not Registered">Not Registered</option>
                  </select>
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
                <Button variant="ghost" onClick={() => setShowEmployeeForm(false)}>Cancel</Button>
                <Button variant="primary" onClick={handleAddEmployee}><Plus size={14} /> Save Employee</Button>
              </div>
            </div>
          )}

          {/* Employee List */}
          {filteredEmployees.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              <Users size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
              <p>{search ? 'No employees match your search.' : 'No employees registered yet.'}</p>
              {!search && <Button variant="primary" onClick={() => setShowEmployeeForm(true)}><UserPlus size={14} /> Add Employee</Button>}
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 12px' }}>Code</th>
                    <th style={{ padding: '10px 12px' }}>Name</th>
                    <th style={{ padding: '10px 12px' }}>Department</th>
                    <th style={{ padding: '10px 12px' }}>Designation</th>
                    <th style={{ padding: '10px 12px' }}>Status</th>
                    <th style={{ padding: '10px 12px' }}>Salary</th>
                    <th style={{ padding: '10px 12px' }}>Bank</th>
                    <th style={{ padding: '10px 12px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map(emp => (
                    <tr key={emp.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{emp.code}</td>
                      <td style={{ padding: '10px 12px' }}>{emp.name}</td>
                      <td style={{ padding: '10px 12px' }}>{emp.department}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>{emp.designation || '-'}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <Badge tone={emp.status === 'Active' ? 'success' : 'danger'}>{emp.status}</Badge>
                      </td>
                      <td style={{ padding: '10px 12px' }}>{formatCurrency(emp.basicSalary)}</td>
                      <td style={{ padding: '10px 12px', fontSize: 12, color: 'var(--text-muted)' }}>{emp.bankName || '-'}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteEmployee(emp.id)}>
                          <Trash2 size={12} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Salary Structure Tab */}
      {/* eslint-disable-next-line react-hooks/static-components */}
      {activeTab === 'salary-structure' && <SalaryStructureView />}

      {/* Payroll Run Tab */}
      {/* eslint-disable react-hooks/static-components */}
      {activeTab === 'payroll-run' && (
        showPayrollForm ? <PayrollRunForm /> : <PayrollHistory />
      )}

      {/* History Tab */}
      {activeTab === 'history' && <PayrollHistory />}
      {/* eslint-enable react-hooks/static-components */}
    </div>
  );
}