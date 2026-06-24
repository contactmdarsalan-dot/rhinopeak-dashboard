import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccountingPage } from '@/components/pages/AccountingPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

let mockStore: MockStore;

vi.mock('@/lib/store', async (importOriginal) => {
  const actual = await importOriginal() as Record<string, unknown>;
  return {
    ...actual,
    useAppStore: new Proxy((() => {}) as { (s?: (st: MockStore) => unknown): unknown; getState: () => MockStore }, {
      apply(_target, _thisArg, args: unknown[]) {
        const st = (globalThis as Record<string, unknown>).__MOCK_STORE__ as MockStore;
        return args[0] ? (args[0] as (s: MockStore) => unknown)(st) : st;
      },
      get(_target, prop: string | symbol) {
        if (prop === 'getState') return () => (globalThis as Record<string, unknown>).__MOCK_STORE__ as MockStore;
        if (prop === 'setState') return () => {};
        return undefined;
      },
    }),
  };
});

vi.mock('@/lib/api', () => ({
  registerStoreGetState: vi.fn(),
  registerStoreSetState: vi.fn(),
  getEntityDetail: vi.fn(() => Promise.resolve({ entity: 'accounting', id: '', record: {}, related: {} })),
  validateAccountingEquationInBackend: vi.fn(() => Promise.resolve({
    valid: true, asAt: '2026-06-20T00:00:00Z',
    equation: { assets: 500000, contraAssets: 50000, netAssets: 450000, liabilities: 200000, equity: 200000, netProfit: 50000 },
    unbalancedEntries: [], errors: [],
  })),
  getReconciliationSummaryInBackend: vi.fn(() => Promise.resolve({
    totalStatements: 10,
    reconciled: 5,
    partiallyReconciled: 3,
    pending: 2,
    recentStatements: [
      { statementId: 'STMT-001', bankAccountId: 'BANK-001', bankAccountName: 'Nabil Bank', statementPeriod: 'Jun 2026', openingBalance: 100000, closingBalance: 120000, entries: [], status: 'Reconciled', matchedCount: 15, unmatchedCount: 1, difference: 0, importedAt: '2026-06-20T00:00:00Z' },
      { statementId: 'STMT-002', bankAccountId: 'BANK-002', bankAccountName: 'Global IME', statementPeriod: 'May 2026', openingBalance: 50000, closingBalance: 55000, entries: [], status: 'Partially Reconciled', matchedCount: 8, unmatchedCount: 3, difference: 200, importedAt: '2026-06-15T00:00:00Z' },
    ],
  })),
  getCashFlowInBackend: vi.fn(() => Promise.resolve({
    openingCash: 50000,
    closingCash: 75000,
    netCashChange: 25000,
    operatingActivities: { netProfit: 30000, adjustments: { depreciation: 5000, changesInReceivables: -2000, changesInPayables: 3000, changesInInventory: -1000 }, netCashFromOperations: 35000 },
    investingActivities: { netCashFromInvesting: -10000 },
    financingActivities: { netCashFromFinancing: 0 },
  })),
  getRatioAnalysisInBackend: vi.fn(() => Promise.resolve({
    ratios: {
      liquidity: { currentRatio: { formula: 'CA/CL', benchmark: '2:1', value: 2.5 }, quickRatio: { formula: '(CA-Inv)/CL', benchmark: '1:1', value: 1.2 } },
      profitability: { netMargin: { formula: 'Net Profit/Revenue', benchmark: '10%', value: 0.15 } },
    },
  })),
  getAgeingAnalysisInBackend: vi.fn(() => Promise.resolve({
    totalAmount: 150000,
    buckets: [{ label: '0-30 Days', count: 5, amount: 80000 }, { label: '31-60 Days', count: 3, amount: 40000 }, { label: '61+ Days', count: 2, amount: 30000 }],
  })),
  getCostCenterReportInBackend: vi.fn(() => Promise.resolve({
    report: [
      { costCenterId: 'CC-001', name: 'Marketing', budgetAmount: 100000, actualAmount: 85000, variance: 15000 },
      { costCenterId: 'CC-002', name: 'Operations', budgetAmount: 200000, actualAmount: 220000, variance: -20000 },
    ],
  })),
  getBudgetVarianceInBackend: vi.fn(() => Promise.resolve({
    report: {
      totalBudgeted: 300000,
      totalActual: 305000,
      totalVariance: -5000,
      budgets: [
        { budgetId: 'BG-001', name: 'Annual Marketing', category: 'Marketing', budgetedAmount: 100000, actualAmount: 85000, variance: 15000, variancePercent: 15, status: 'Under Budget' },
        { budgetId: 'BG-002', name: 'Operations Budget', category: 'Operations', budgetedAmount: 200000, actualAmount: 220000, variance: -20000, variancePercent: -10, status: 'Over Budget' },
      ],
    },
  })),
}));

beforeEach(() => {
  mockStore = createMockStore();
  (globalThis as Record<string, unknown>).__MOCK_STORE__ = mockStore;
});

afterEach(() => {
  delete (globalThis as Record<string, unknown>).__MOCK_STORE__;
});

describe('AccountingPage renders all 11 tab buttons', () => {
  it('renders all tab button labels', () => {
    render(<AccountingPage />);
    expect(screen.getByText('Overview')).toBeTruthy();
    expect(screen.getByText('Chart of Accounts')).toBeTruthy();
    expect(screen.getByText('Vouchers')).toBeTruthy();
    expect(screen.getByText('Journal')).toBeTruthy();
    expect(screen.getByText('Trial Balance')).toBeTruthy();
    expect(screen.getByText('P&L')).toBeTruthy();
    expect(screen.getByText('Balance Sheet')).toBeTruthy();
    expect(screen.getByText('Account Ledger')).toBeTruthy();
    expect(screen.getByText('VAT Reports')).toBeTruthy();
    expect(screen.getByText('Bank Rec')).toBeTruthy();
    expect(screen.getByText('Advanced')).toBeTruthy();
  });
});

describe('AccountingPage tab switching', () => {
  it('switches active tab on click', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    const coaTab = screen.getByText('Chart of Accounts');
    await user.click(coaTab);
    expect(coaTab.closest('button')?.style.borderBottom).toContain('accent');
  });
});

describe('AccountingPage stat tiles render on Overview', () => {
  it('shows accounting stat tiles', () => {
    render(<AccountingPage />);
    expect(screen.getByText('Taxable sales (est.)')).toBeTruthy();
    expect(screen.getByText('VAT collected')).toBeTruthy();
    expect(screen.getByText('Cash & Bank')).toBeTruthy();
  });

  it('shows Period-End Closing section', () => {
    render(<AccountingPage />);
    expect(screen.getByText('Period-End Closing')).toBeTruthy();
  });

  it('shows Accounting Equation section', () => {
    render(<AccountingPage />);
    expect(screen.getByText('Accounting Equation')).toBeTruthy();
  });
});

// ─── Bank Reconciliation Tab ──────────────────────────────────────────

describe('BankReconTab', () => {
  it('shows bank reconciliation summary stat tiles', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Bank Rec'));
    await waitFor(() => expect(screen.getByText('Total Statements')).toBeTruthy());
    expect(screen.getAllByText('Reconciled').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Partially Reconciled').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Pending')).toBeTruthy();
  });

  it('shows Go to Bank Reconciliation button', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Bank Rec'));
    expect(await screen.findByText('Go to Bank Reconciliation')).toBeTruthy();
  });

  it('shows recent statements table with account names', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Bank Rec'));
    expect(await screen.findByText('Recent Statements')).toBeTruthy();
    expect(screen.getByText('Nabil Bank')).toBeTruthy();
    expect(screen.getByText('Global IME')).toBeTruthy();
  });

  it('shows statement periods and balances', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Bank Rec'));
    expect(await screen.findByText('Jun 2026')).toBeTruthy();
    expect(screen.getByText('May 2026')).toBeTruthy();
  });

  it('shows statement status badges', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Bank Rec'));
    expect(await screen.findByText('Recent Statements')).toBeTruthy();
    expect(screen.getAllByText('Reconciled').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Partially Reconciled').length).toBeGreaterThanOrEqual(1);
  });
});

// ─── Advanced Reports Tab ─────────────────────────────────────────────

describe('AdvancedTab', () => {
  it('shows five sub-tab buttons', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    expect(await screen.findByText('Ratios')).toBeTruthy();
    expect(screen.getByText('Aging')).toBeTruthy();
    expect(screen.getByText('Cost Centers')).toBeTruthy();
    expect(screen.getByText('Budgets')).toBeTruthy();
    expect(screen.getAllByText('Cash Flow').length).toBeGreaterThanOrEqual(1);
  });

  it('renders Cash Flow data by default with opening/closing cash', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    expect(await screen.findByText('Opening Cash')).toBeTruthy();
    expect(screen.getByText('Closing Cash')).toBeTruthy();
    expect(screen.getByText('Net Cash Change')).toBeTruthy();
  });

  it('renders Cash Flow operating activities section', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    expect(await screen.findByText('Operating Activities')).toBeTruthy();
    expect(screen.getByText('Net Cash from Operating Activities')).toBeTruthy();
  });

  it('renders investing & financing section', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    expect(await screen.findByText('Investing & Financing Activities')).toBeTruthy();
    expect(screen.getByText('Net Cash from Investing Activities')).toBeTruthy();
    expect(screen.getByText('Net Cash from Financing Activities')).toBeTruthy();
  });

  it('switches to Ratios tab and renders ratio data', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    await user.click(await screen.findByText('Ratios'));
    expect(await screen.findByText('LIQUIDITY RATIOS')).toBeTruthy();
    expect(screen.getByText('PROFITABILITY RATIOS')).toBeTruthy();
    expect(screen.getByText('current Ratio')).toBeTruthy();
  });

  it('switches to Aging tab and renders aging data', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    await user.click(await screen.findByText('Aging'));
    expect(await screen.findByText('Total Outstanding')).toBeTruthy();
    expect(screen.getByText('Ageing Buckets')).toBeTruthy();
  });

  it('switches to Cost Centers tab and renders cost center data', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    await user.click(await screen.findByText('Cost Centers'));
    expect(await screen.findByText('Marketing')).toBeTruthy();
    expect(screen.getByText('Operations')).toBeTruthy();
  });

  it('switches to Budgets tab and renders budget variance data', async () => {
    const user = userEvent.setup();
    render(<AccountingPage />);
    await user.click(screen.getByText('Advanced'));
    await user.click(await screen.findByText('Budgets'));
    expect(await screen.findByText('Total Budgeted')).toBeTruthy();
    expect(screen.getByText('Total Actual')).toBeTruthy();
    expect(screen.getByText('Total Variance')).toBeTruthy();
    expect(screen.getByText('Budget Variance Report')).toBeTruthy();
  });
});
