'use client';
import { useState } from 'react';
import { Plus, Banknote, Calendar, Users, Percent, CircleDollarSign } from 'lucide-react';
import { Button, Badge } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';
import type { Loan } from '@/lib/domain';

type Tab = 'loans' | 'schedule' | 'new-loan';

export function LoanManagementPage() {
  const { loans, loanSchedules, addLoan, recordLoanPaymentSchedule } = useAppStore();
  const [tab, setTab] = useState<Tab>('loans');
  const [selectedLoan, setSelectedLoan] = useState<string | null>(null);
  const [form, setForm] = useState({
    lender: '', amount: 0, interestRate: 0, tenureMonths: 12, startDate: '', notes: '',
  });

  const activeLoans = loans.filter(l => l.status === 'Active');
  const totalOutstanding = activeLoans.reduce((s, l) => s + l.outstanding, 0);

  function handleAddLoan() {
    if (!form.lender || !form.amount || !form.startDate) return;
    const monthlyRate = form.interestRate / 100 / 12;
    const emi = form.amount * monthlyRate * Math.pow(1 + monthlyRate, form.tenureMonths) / (Math.pow(1 + monthlyRate, form.tenureMonths) - 1);
    const totalInt = emi * form.tenureMonths - form.amount;
    const endDate = new Date(form.startDate);
    endDate.setMonth(endDate.getMonth() + form.tenureMonths);
    addLoan({
      lender: form.lender, loanNo: 'LN-' + Date.now().toString().slice(-6),
      amount: form.amount, outstanding: form.amount, interestRate: form.interestRate,
      tenureMonths: form.tenureMonths, startDate: form.startDate,
      endDate: endDate.toISOString().slice(0, 10),
      status: 'Active', monthlyEMI: Math.round(emi), totalInterest: Math.round(totalInt),
      paidEMIs: 0, notes: form.notes,
    });
    setForm({ lender: '', amount: 0, interestRate: 0, tenureMonths: 12, startDate: '', notes: '' });
    setTab('loans');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Loan Management</h2>
        <Button variant="primary" onClick={() => setTab('new-loan')}><Plus size={14} /> New Loan</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Active Loans</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{activeLoans.length}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Outstanding</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{formatCurrency(totalOutstanding)}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Loans</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{loans.length}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', borderRadius: 10, padding: 3, border: '1px solid var(--border)' }}>
        <Button variant={tab === 'loans' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('loans')}>Active Loans</Button>
        <Button variant={tab === 'schedule' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('schedule')}>Payment Schedule</Button>
      </div>

      {tab === 'new-loan' && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>New Loan</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Lender *</span>
              <input value={form.lender} onChange={e => setForm(f => ({ ...f, lender: e.target.value }))} placeholder="Nabil Bank"
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Amount *</span>
              <input type="number" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Interest Rate (%)</span>
              <input type="number" value={form.interestRate || ''} onChange={e => setForm(f => ({ ...f, interestRate: Number(e.target.value) }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tenure (months)</span>
              <input type="number" value={form.tenureMonths} onChange={e => setForm(f => ({ ...f, tenureMonths: Number(e.target.value) }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Start Date</span>
              <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setTab('loans')}>Cancel</Button>
            <Button variant="primary" onClick={handleAddLoan}><Plus size={14} /> Add Loan</Button>
          </div>
        </div>
      )}

      {tab === 'loans' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Lender</th>
                <th style={{ padding: '10px 12px' }}>Loan No</th>
                <th style={{ padding: '10px 12px' }}>Amount</th>
                <th style={{ padding: '10px 12px' }}>Outstanding</th>
                <th style={{ padding: '10px 12px' }}>Rate</th>
                <th style={{ padding: '10px 12px' }}>EMI</th>
                <th style={{ padding: '10px 12px' }}>Paid</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loans.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No loans registered</td></tr>
              ) : loans.map(loan => (
                <tr key={loan.id} style={{ borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer' }}
                    onClick={() => setSelectedLoan(selectedLoan === loan.id ? null : loan.id)}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{loan.lender}</td>
                  <td style={{ padding: '10px 12px' }}>{loan.loanNo}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(loan.amount)}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(loan.outstanding)}</td>
                  <td style={{ padding: '10px 12px' }}>{loan.interestRate}%</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(loan.monthlyEMI)}</td>
                  <td style={{ padding: '10px 12px' }}>{loan.paidEMIs}/{loan.tenureMonths}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone={loan.status === 'Active' ? 'success' : 'neutral'}>{loan.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'schedule' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Loan</th>
                <th style={{ padding: '10px 12px' }}>Installment</th>
                <th style={{ padding: '10px 12px' }}>Due Date</th>
                <th style={{ padding: '10px 12px' }}>Principal</th>
                <th style={{ padding: '10px 12px' }}>Interest</th>
                <th style={{ padding: '10px 12px' }}>Total</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loanSchedules.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No payments recorded</td></tr>
              ) : loanSchedules.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px' }}>{loans.find(l => l.id === s.loanId)?.lender || s.loanId}</td>
                  <td style={{ padding: '10px 12px' }}>#{s.installmentNo}</td>
                  <td style={{ padding: '10px 12px' }}>{s.dueDate}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(s.principal)}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(s.interest)}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(s.total)}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone={s.status === 'Paid' ? 'success' : s.status === 'Overdue' ? 'danger' : 'neutral'}>{s.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
