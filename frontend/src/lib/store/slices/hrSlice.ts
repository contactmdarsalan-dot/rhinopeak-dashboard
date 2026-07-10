// @ts-nocheck
import { nowStamp, makeId, roleCan, today } from './dataHelpers';
import type { Employee, SalaryStructure, PayrollRun, PayrollEntry, PayrollStatus, Loan, LoanRepaymentSchedule, JournalEntry } from '@/lib/domain';

export const createHrSlice = (set: SetFn, get: GetFn) => ({
  employees: [],
  payrollRuns: [],
  salaryStructures: [],
  addEmployee: (emp) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
       
      return null as any;
    }
    const employee: Employee = {
      ...emp,
      id: makeId('EMP'),
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
    };
    set({
      employees: [employee, ...state.employees],
      lastNotice: 'Employee added: ' + employee.name,
    });
    return employee;
  },
  updateEmployee: (employeeId, patch) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
      return;
    }
    set({
      employees: state.employees.map(e =>
        e.id === employeeId ? { ...e, ...patch, updatedAt: nowStamp() } : e
      ),
      lastNotice: 'Employee updated',
    });
  },
  deleteEmployee: (employeeId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    set({
      employees: state.employees.filter(e => e.id !== employeeId),
      lastNotice: 'Employee deleted',
    });
    return true;
  },
  addSalaryStructure: (structure) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'settings.manage')) {
      set({ lastNotice: 'Permission denied' });
       
      return null as any;
    }
    const record: SalaryStructure = {
      ...structure,
      id: makeId('SALSTR'),
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
    };
    set({
      salaryStructures: [...state.salaryStructures, record],
      lastNotice: 'Salary structure saved',
    });
    return record;
  },
  createPayrollRun: (periodStart, periodEnd, paymentDate) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
       
      return null as any;
    }
    const activeEmployees = state.employees.filter(e => e.status === 'Active' || e.status === 'On Leave');
    if (activeEmployees.length === 0) {
      set({ lastNotice: 'No active employees to run payroll' });
       
      return null as any;
    }
    const entries: PayrollEntry[] = activeEmployees.map((e) => {
      const grossPay = e.basicSalary + e.allowances;
      const tdsAmount = e.taxRegime === 'With TDS' ? Math.round(grossPay * e.tdsRate / 100) : 0;
      const netPay = Math.max(0, grossPay - e.deductions - tdsAmount);
      return {
        id: makeId('PE'),
        employeeId: e.id,
        employeeName: e.name,
        employeeCode: e.code,
        department: e.department,
        designation: e.designation,
        bankName: e.bankName,
        bankAccount: e.bankAccount,
        pan: e.pan,
        basicSalary: e.basicSalary,
        allowances: e.allowances,
        deductions: e.deductions,
        tdsDeduction: tdsAmount,
        grossPay,
        netPay,
        workingDays: 26,
        absentDays: 0,
        overtimeHours: 0,
        overtimeAmount: 0,
        notes: '',
      };
    });
    const totalGross = entries.reduce((s, e) => s + e.grossPay, 0);
    const totalDed = entries.reduce((s, e) => s + e.deductions, 0);
    const totalTds = entries.reduce((s, e) => s + e.tdsDeduction, 0);
    const totalNet = entries.reduce((s, e) => s + e.netPay, 0);
    const run: PayrollRun = {
      id: makeId('PR'),
      period: periodStart + ' to ' + periodEnd,
      periodStart,
      periodEnd,
      paymentDate: paymentDate || periodEnd,
      status: 'Draft',
      totalGrossPay: totalGross,
      totalDeductions: totalDed,
      totalTds: totalTds,
      totalNetPay: totalNet,
      employeeCount: entries.length,
      entries,
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
    };
    set({
      payrollRuns: [run, ...state.payrollRuns],
      lastNotice: 'Payroll run created: ' + run.period,
    });
    return run;
  },
  approvePayrollRun: (runId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    set({
      payrollRuns: state.payrollRuns.map(r =>
        r.id === runId
          ? { ...r, status: 'Approved' as PayrollStatus, approvedBy: state.currentUser?.name ?? 'system', approvedAt: nowStamp() }
          : r
      ),
      lastNotice: 'Payroll run approved',
    });
    return true;
  },
  markPayrollPaid: (runId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    const run = state.payrollRuns.find(r => r.id === runId);
    if (!run) { set({ lastNotice: 'Payroll run not found' }); return false; }
    const salaryJE: JournalEntry = {
      id: makeId('JRN'),
      date: run.paymentDate,
      source: 'Payment',
      sourceId: run.id,
      memo: 'Salary accrued: ' + run.period,
      locked: false,
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-salary-expense', accountName: 'Salary Expense', debit: run.totalGrossPay, credit: 0 },
        { accountId: 'acct-salary-payable', accountName: 'Salary Payable', debit: 0, credit: run.totalGrossPay },
      ],
    };
    const paymentJE: JournalEntry = {
      id: makeId('JRN'),
      date: run.paymentDate,
      source: 'Payment',
      sourceId: run.id,
      memo: 'Salary paid: ' + run.period,
      locked: false,
      createdBy: state.currentUser?.name ?? 'system',
      createdAt: nowStamp(),
      lines: [
        { accountId: 'acct-salary-payable', accountName: 'Salary Payable', debit: run.totalNetPay, credit: 0 },
        { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 0, credit: run.totalNetPay },
      ],
    };
    set({
      payrollRuns: state.payrollRuns.map(r =>
        r.id === runId ? { ...r, status: 'Paid' as PayrollStatus } : r
      ),
      journalEntries: [...state.journalEntries, salaryJE, paymentJE],
      lastNotice: 'Payroll marked as paid: ' + run.period,
    });
    return true;
  },
  deletePayrollRun: (runId) => {
    const state = get();
    if (!roleCan(state.roleDefinitions, state.currentUser.role, 'accounting.view')) {
      set({ lastNotice: 'Permission denied' });
      return false;
    }
    set({
      payrollRuns: state.payrollRuns.filter(r => r.id !== runId),
      lastNotice: 'Payroll run deleted',
    });
    return true;
  },
  addLoan: (loanData) => {
    const state = get(); const user = state.currentUser?.name ?? 'system';
    const loan: Loan = { ...loanData, id: makeId('LN'), createdBy: user, createdAt: nowStamp() };
    set({ loans: [loan, ...state.loans], lastNotice: 'Loan added: ' + loan.lender });
    return loan;
  },
  updateLoan: (loanId, patch) => {
    const state = get();
    set({
      loans: state.loans.map(l => l.id === loanId ? { ...l, ...patch, updatedAt: nowStamp() } : l),
      lastNotice: 'Loan updated',
    });
  },
  recordLoanPaymentSchedule: (loanId, installmentNo, amount, interest, principal) => {
    const state = get();
    const schedule: LoanRepaymentSchedule = {
      id: makeId('LNSCH'),
      loanId, installmentNo, dueDate: today(), principal, interest, total: amount, status: 'Paid', paidDate: today(),
    };
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) { set({ lastNotice: 'Loan not found' }); return false; }
    set({
      loanSchedules: [...state.loanSchedules, schedule],
      loans: state.loans.map(l =>
        l.id === loanId ? { ...l, outstanding: Math.max(0, l.outstanding - principal), paidEMIs: l.paidEMIs + 1 } : l
      ),
      lastNotice: 'Loan payment recorded for ' + loan.lender,
    });
    return true;
  },
});
