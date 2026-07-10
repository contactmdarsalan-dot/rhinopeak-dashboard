import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AnalyticsPage } from '@/components/pages/AnalyticsPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: Object.assign(
    (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
    { getState: () => mockStore }
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn() })),
  usePathname: vi.fn(() => '/analytics'),
}));

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Pie: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Cell: () => <div />,
  Tooltip: () => <div />,
  AreaChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Area: () => <div />,
  BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Bar: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  CartesianGrid: () => <div />,
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('AnalyticsPage', () => {
  it('renders page title', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText('Revenue Trend')).toBeTruthy();
  });

  it('renders KPI stats', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText('Units sold')).toBeTruthy();
    expect(screen.getByText('Profit margin')).toBeTruthy();
    expect(screen.getByText('Products ranked')).toBeTruthy();
    expect(screen.getAllByText('Revenue').length).toBeGreaterThanOrEqual(2);
  });

  it('renders date range select', () => {
    render(<AnalyticsPage />);
    expect(screen.getAllByRole('combobox').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Last 30 days')).toBeTruthy();
  });

  it('renders customer split section', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText('Customer Split')).toBeTruthy();
  });
});
