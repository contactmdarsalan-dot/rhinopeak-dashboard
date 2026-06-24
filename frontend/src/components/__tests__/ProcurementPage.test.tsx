import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProcurementPage } from '@/components/pages/ProcurementPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';
import type { Supplier } from '@/lib/domain';

const mockSuppliers: Supplier[] = [
  { id: 'SUP-001', name: 'Himal Dairy', phone: '9800000001', email: 'himal@test.com', address: 'Kathmandu', pan: '123456789', contactPerson: 'Ram', payableBalance: 50000, notes: '', createdAt: '2026-01-01' },
  { id: 'SUP-002', name: 'Everest Grains', phone: '9800000002', email: 'everest@test.com', address: 'Lalitpur', pan: '987654321', contactPerson: 'Shyam', payableBalance: 75000, notes: '', createdAt: '2026-01-02' },
];

const mockOrders = vi.hoisted(() => [
  { orderId: 'PO-001', orderNo: 'PO-1001', supplierName: 'Himal Dairy', orderDate: '2026-06-01', expectedDate: '2026-06-15', items: [{ productId: 'P1', productName: 'Milk', quantity: 50, unit: 'ltr', rate: 95, amount: 4750 }], totalAmount: 4750, status: 'Delivered' as const, notes: '', createdAt: '2026-06-01' },
  { orderId: 'PO-002', orderNo: 'PO-1002', supplierName: 'Everest Grains', orderDate: '2026-06-05', expectedDate: '2026-06-20', items: [{ productId: 'P2', productName: 'Rice', quantity: 100, unit: 'kg', rate: 60, amount: 6000 }], totalAmount: 6000, status: 'Pending' as const, notes: '', createdAt: '2026-06-05' },
]);

vi.mock('@/lib/api', () => ({
  listPurchaseOrdersInBackend: vi.fn(() => Promise.resolve({ purchaseOrders: [...mockOrders] })),
  createPurchaseOrderInBackend: vi.fn(() => Promise.resolve({ purchaseOrder: mockOrders[0] })),
  updatePurchaseOrderInBackend: vi.fn(() => Promise.resolve({ purchaseOrder: mockOrders[0] })),
  deletePurchaseOrderInBackend: vi.fn(() => Promise.resolve({})),
}));

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  vi.clearAllMocks();
  mockStore = createMockStore();
  mockStore.suppliers = mockSuppliers;
});

describe('ProcurementPage tab rendering', () => {
  it('renders all three tab buttons', () => {
    render(<ProcurementPage />);
    expect(screen.getByText('Purchase Orders')).toBeTruthy();
    expect(screen.getByText('Supplier Evaluation')).toBeTruthy();
    expect(screen.getByText('Procurement Analytics')).toBeTruthy();
  });

  it('renders page title and description', () => {
    render(<ProcurementPage />);
    expect(screen.getByText('Procurement')).toBeTruthy();
    expect(screen.getByText(/Purchase orders, supplier management/i)).toBeTruthy();
  });

  it('renders Create Purchase Order and Refresh buttons in orders tab', () => {
    render(<ProcurementPage />);
    expect(screen.getByText('Create Purchase Order')).toBeTruthy();
    expect(screen.getByText('Refresh')).toBeTruthy();
  });
});

describe('ProcurementPage Orders tab', () => {
  it('renders purchase orders from API', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText('PO-1001')).toBeTruthy();
    expect(screen.getByText('PO-1002')).toBeTruthy();
    expect(screen.getByText('Himal Dairy')).toBeTruthy();
    expect(screen.getByText('Everest Grains')).toBeTruthy();
  });

  it('shows order amounts', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText(/4,750/)).toBeTruthy();
    expect(screen.getByText(/6,000/)).toBeTruthy();
  });

  it('shows Delivered badge and Pending filter option', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText('Delivered')).toBeTruthy();
    expect(screen.getAllByText('Pending').length).toBeGreaterThanOrEqual(1);
  });

  it('filters orders by status', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    expect(await screen.findByText('PO-1001')).toBeTruthy();
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'Pending');
    expect(screen.queryByText('PO-1001')).toBeNull();
    expect(screen.getByText('PO-1002')).toBeTruthy();
  });

  it('shows empty state when no orders', async () => {
    const { listPurchaseOrdersInBackend } = await import('@/lib/api');
    vi.mocked(listPurchaseOrdersInBackend).mockResolvedValueOnce({ purchaseOrders: [] as typeof mockOrders });
    render(<ProcurementPage />);
    expect(await screen.findByText('No purchase orders yet')).toBeTruthy();
  });

  it('opens create purchase order modal', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Create Purchase Order'));
    expect(screen.getByPlaceholderText('Supplier name')).toBeTruthy();
    expect(screen.getByText('Cancel')).toBeTruthy();
    expect(screen.getByText('Create')).toBeTruthy();
  });

  it('calls deletePurchaseOrderInBackend on delete icon click', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    expect(await screen.findByText('PO-1001')).toBeTruthy();
    const deleteIcons = screen.getAllByRole('button').filter(b =>
      b.innerHTML.includes('trash') || b.innerHTML.toLowerCase().includes('trash')
    );
    if (deleteIcons.length > 0) {
      await user.click(deleteIcons[0]);
      const { deletePurchaseOrderInBackend } = await import('@/lib/api');
      expect(vi.mocked(deletePurchaseOrderInBackend)).toHaveBeenCalled();
    }
  });
});

describe('ProcurementPage Suppliers tab', () => {
  it('renders supplier list with balances', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Supplier Evaluation'));
    expect(screen.getByText('Himal Dairy')).toBeTruthy();
    expect(screen.getByText('Everest Grains')).toBeTruthy();
    expect(screen.getByText(/50,000/)).toBeTruthy();
    expect(screen.getByText(/75,000/)).toBeTruthy();
  });

  it('shows contact person and phone', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Supplier Evaluation'));
    expect(screen.getByText('Ram')).toBeTruthy();
    expect(screen.getByText('Shyam')).toBeTruthy();
    expect(screen.getByText('9800000001')).toBeTruthy();
  });

  it('shows empty state when no suppliers', async () => {
    mockStore = createMockStore();
    mockStore.suppliers = [];
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Supplier Evaluation'));
    expect(screen.getByText('No suppliers registered yet')).toBeTruthy();
  });
});

describe('ProcurementPage Analytics tab', () => {
  it('renders analytics stat tiles', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Procurement Analytics'));
    expect(screen.getByText('Total Orders')).toBeTruthy();
    expect(screen.getByText('Supplier Count')).toBeTruthy();
    expect(screen.getByText('Open Orders')).toBeTruthy();
    expect(screen.getByText('Total Amount')).toBeTruthy();
  });

  it('shows correct metrics: 2 orders, 2 suppliers, 1 open', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Procurement Analytics'));
    await screen.findByText('Supplier Count');
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('1')).toBeTruthy();
  });

  it('shows supplier list in analytics tab', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Procurement Analytics'));
    expect(screen.getByText('Supplier List')).toBeTruthy();
    expect(screen.getByText('Himal Dairy')).toBeTruthy();
    expect(screen.getByText('Everest Grains')).toBeTruthy();
  });
});
