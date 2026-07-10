import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AlertsPanel } from '@/components/ui/AlertsPanel';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => selector ? selector(mockStore) : mockStore,
}));

let mockStore: MockStore;

beforeEach(() => { mockStore = createMockStore(); });

describe('AlertsPanel', () => {
  it('shows stock alerts for low/out-of-stock products', () => {
    render(<AlertsPanel />);
    expect(screen.queryByText(/All clear/i)).toBeNull();
    expect(screen.getByText('Alerts & Notifications')).toBeTruthy();
  });
  it('shows all-clear with only in-stock products', () => {
    mockStore = createMockStore({
      inventory: [{ id: 'P1', name: 'Milk', sku: '', category: 'Dairy', stock: 100, reorderLevel: 5, price: 120, costPrice: 95, supplier: '', status: 'In Stock' as const, unit: 'ltr' }],
      lowStockAlerts: true,
    });
    render(<AlertsPanel />);
    expect(screen.getByText(/All clear/i)).toBeTruthy();
  });
  it('shows plan usage alert near free limit', () => {
    const many = Array.from({ length: 85 }, (_, i) => ({
      ...mockStore.sales[0], id: `O${i}`, date: new Date().toISOString().slice(0, 10),
    }));
    mockStore = createMockStore({ sales: many as MockStore['sales'], plan: 'free' });
    render(<AlertsPanel />);
    expect(screen.queryByText(/All clear/i)).toBeNull();
  });
  it('shows out-of-stock critical alert', () => {
    render(<AlertsPanel />);
    expect(screen.getByText(/out of stock/i)).toBeTruthy();
  });
});
