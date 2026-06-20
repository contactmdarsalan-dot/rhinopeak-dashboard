import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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
  getEntityDetail: vi.fn(() => Promise.resolve({ entity: 'accounting', id: '', record: {}, related: {} })),
  validateAccountingEquationInBackend: vi.fn(() => Promise.resolve({
    valid: true, asAt: '2026-06-20T00:00:00Z',
    equation: { assets: 500000, contraAssets: 50000, netAssets: 450000, liabilities: 200000, equity: 200000, netProfit: 50000 },
    unbalancedEntries: [], errors: [],
  })),
}));

beforeEach(() => {
  mockStore = createMockStore();
  (globalThis as Record<string, unknown>).__MOCK_STORE__ = mockStore;
});

afterEach(() => {
  delete (globalThis as Record<string, unknown>).__MOCK_STORE__;
});

describe('AccountingPage renders all 8 tab buttons', () => {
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
