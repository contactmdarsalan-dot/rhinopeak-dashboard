import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RecentSalesTable } from '@/components/ui/RecentSalesTable';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => selector ? selector(mockStore) : mockStore,
}));

let mockStore: MockStore;

beforeEach(() => { mockStore = createMockStore(); });

describe('RecentSalesTable', () => {
  it('renders panel title', () => {
    render(<RecentSalesTable />);
    expect(screen.getByText('Recent Sales')).toBeTruthy();
  });
  it('renders sales data', () => {
    render(<RecentSalesTable />);
    expect(screen.getByText('Test Customer')).toBeTruthy();
    expect(screen.getByText('Credit Customer')).toBeTruthy();
  });
  it('renders View All button', () => {
    render(<RecentSalesTable />);
    expect(screen.getByText('View All')).toBeTruthy();
  });
  it('shows empty state when no sales', () => {
    mockStore = createMockStore({ sales: [] });
    const { container } = render(<RecentSalesTable />);
    expect(container.querySelectorAll('tbody tr').length).toBe(0);
  });
  it('limits to 10 non-deleted sales', () => {
    const many = Array.from({ length: 15 }, (_, i) => ({
      ...mockStore.sales[0], id: `O${i}`, customer: `C${i}`,
      deletedAt: i === 0 ? new Date().toISOString() : undefined,
    }));
    mockStore = createMockStore({ sales: many as unknown as MockStore['sales'] });
    const { container } = render(<RecentSalesTable />);
    expect(container.querySelectorAll('tbody tr').length).toBeLessThanOrEqual(10);
  });
  it('renders sale IDs', () => {
    render(<RecentSalesTable />);
    expect(screen.getByText('ORD-001')).toBeTruthy();
  });
  it('renders payment method badges', () => {
    render(<RecentSalesTable />);
    expect(screen.getByText('Cash')).toBeTruthy();
    expect(screen.getByText('Credit')).toBeTruthy();
  });
});
