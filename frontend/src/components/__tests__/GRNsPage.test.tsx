import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GRNsPage } from '@/components/pages/GRNsPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

const mockGRNs = vi.hoisted(() => [
  { id: 'GRN-001', grnNo: 'GRN-1001', poReference: 'PO-001', supplierId: 'SUP-001', supplierName: 'Himal Dairy', receivedDate: '2026-06-10', receivedBy: 'Ram', status: 'Completed', inspectionStatus: 'Passed', items: [{ itemId: 'I1', itemName: 'Milk', orderedQty: 50, receivedQty: 50, acceptedQty: 48, rejectedQty: 2, unit: 'ltr' }], notes: '' },
  { id: 'GRN-002', grnNo: 'GRN-1002', poReference: 'PO-002', supplierId: 'SUP-002', supplierName: 'Everest Grains', receivedDate: '2026-06-12', receivedBy: 'Shyam', status: 'Pending', inspectionStatus: 'Pending', items: [{ itemId: 'I2', itemName: 'Rice', orderedQty: 100, receivedQty: 100, acceptedQty: 0, rejectedQty: 0, unit: 'kg' }], notes: '' },
]);

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  vi.clearAllMocks();
  mockStore = createMockStore();
  mockStore.grns = [...mockGRNs];
});

describe('GRNsPage', () => {
  it('renders page title', () => {
    render(<GRNsPage />);
    expect(screen.getByText('Goods Received Notes')).toBeTruthy();
  });

  it('renders New GRN button', () => {
    render(<GRNsPage />);
    expect(screen.getByText('New GRN')).toBeTruthy();
  });

  it('renders KPI stat tiles', () => {
    render(<GRNsPage />);
    expect(screen.getByText('Total Items Received')).toBeTruthy();
    expect(screen.getByText('Accepted')).toBeTruthy();
    expect(screen.getByText('Rejected')).toBeTruthy();
    expect(screen.getByText('Pending Inspection')).toBeTruthy();
  });

  it('shows total received quantity', () => {
    render(<GRNsPage />);
    expect(screen.getByText('150')).toBeTruthy();
  });

  it('shows rejected quantity', () => {
    render(<GRNsPage />);
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('renders GRN numbers in table', () => {
    render(<GRNsPage />);
    expect(screen.getByText('GRN-1001')).toBeTruthy();
    expect(screen.getByText('GRN-1002')).toBeTruthy();
  });

  it('renders supplier names in table', () => {
    render(<GRNsPage />);
    expect(screen.getByText('Himal Dairy')).toBeTruthy();
    expect(screen.getByText('Everest Grains')).toBeTruthy();
  });

  it('renders PO references', () => {
    render(<GRNsPage />);
    expect(screen.getByText('PO-001')).toBeTruthy();
    expect(screen.getByText('PO-002')).toBeTruthy();
  });

  it('renders status badges', () => {
    render(<GRNsPage />);
    expect(screen.getByText('Completed')).toBeTruthy();
    const pendings = screen.getAllByText('Pending');
    expect(pendings.length).toBeGreaterThanOrEqual(1);
  });

  it('renders inspection status badge', () => {
    render(<GRNsPage />);
    expect(screen.getByText('Passed')).toBeTruthy();
  });

  it('filters GRNs by search', async () => {
    const user = userEvent.setup();
    render(<GRNsPage />);
    const searchInput = screen.getByPlaceholderText(/Search GRNs/i);
    await user.type(searchInput, '1001');
    expect(screen.getByText('GRN-1001')).toBeTruthy();
    expect(screen.queryByText('GRN-1002')).toBeNull();
  });

  it('shows empty state when search matches nothing', async () => {
    const user = userEvent.setup();
    render(<GRNsPage />);
    const searchInput = screen.getByPlaceholderText(/Search GRNs/i);
    await user.type(searchInput, 'ZZZNOTFOUND');
    expect(screen.getByText('No GRNs yet')).toBeTruthy();
  });

  it('opens new GRN modal', async () => {
    const user = userEvent.setup();
    render(<GRNsPage />);
    await user.click(screen.getByText('New GRN'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Save GRN')).toBeTruthy();
  });

  it('Cancel button closes modal', async () => {
    const user = userEvent.setup();
    render(<GRNsPage />);
    await user.click(screen.getByText('New GRN'));
    expect(screen.getByText('Save GRN')).toBeTruthy();
    await user.click(screen.getByText('Cancel'));
    expect(screen.queryByText('Save GRN')).toBeNull();
  });

  it('calls addGRN on form submit', async () => {
    const user = userEvent.setup();
    render(<GRNsPage />);
    await user.click(screen.getByText('New GRN'));
    const grnNoField = screen.getAllByText('GRN No.').find(el => el.tagName === 'SPAN')?.nextElementSibling as HTMLInputElement;
    if (grnNoField) await user.type(grnNoField, 'GRN-1003');
    const supplierField = screen.getAllByText('Supplier Name').find(el => el.tagName === 'SPAN')?.nextElementSibling as HTMLInputElement;
    if (supplierField) await user.type(supplierField, 'Test Supplier');
    await user.click(screen.getByText('Save GRN'));
    expect(mockStore.addGRN).toHaveBeenCalled();
  });

  it('calls deleteGRN on delete icon click', async () => {
    const user = userEvent.setup();
    render(<GRNsPage />);
    const rows = screen.getAllByRole('row');
    const dataRows = rows.filter(r => r.querySelector('td'));
    if (dataRows.length > 0) {
      const cell = dataRows[0].querySelector('td:last-child');
      if (cell) {
        const deleteBtn = cell.querySelector('button:last-child');
        if (deleteBtn) await user.click(deleteBtn);
      }
    }
    expect(mockStore.deleteGRN).toHaveBeenCalledWith('GRN-001');
  });
});
