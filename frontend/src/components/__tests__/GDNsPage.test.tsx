import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GDNsPage } from '@/components/pages/GDNsPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

const mockGDNs = vi.hoisted(() => [
  { id: 'GDN-001', gdnNo: 'GDN-1001', referenceNo: 'REF-001', dispatchType: 'To Customer' as const, customerId: 'CUST-001', customerName: 'Test Customer', workOrderRef: 'WO-001', dispatchDate: '2026-06-01', dispatchedBy: 'Ram', status: 'Dispatched' as const, items: [{ itemId: 'I1', itemName: 'Item A', quantity: 10, unit: 'pcs', batchNo: 'B001' }], notes: '' },
  { id: 'GDN-002', gdnNo: 'GDN-1002', referenceNo: 'REF-002', dispatchType: 'To Production' as const, customerId: 'CUST-002', customerName: 'Internal', workOrderRef: 'WO-002', dispatchDate: '2026-06-05', dispatchedBy: 'Shyam', status: 'Delivered' as const, items: [{ itemId: 'I2', itemName: 'Item B', quantity: 5, unit: 'kg', batchNo: 'B002' }], notes: '' },
]);

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  vi.clearAllMocks();
  mockStore = createMockStore();
  mockStore.gdns = [...mockGDNs];
});

describe('GDNsPage', () => {
  it('renders page title', () => {
    render(<GDNsPage />);
    expect(screen.getByText('Goods Dispatch Notes')).toBeTruthy();
  });

  it('renders New GDN button', () => {
    render(<GDNsPage />);
    expect(screen.getByText('New GDN')).toBeTruthy();
  });

  it('renders KPI stat tiles', () => {
    render(<GDNsPage />);
    expect(screen.getByText('Total Quantity Dispatched')).toBeTruthy();
    const delivered = screen.getAllByText('Delivered');
    expect(delivered.length).toBeGreaterThanOrEqual(1);
    const pending = screen.getAllByText('Pending');
    expect(pending.length).toBeGreaterThanOrEqual(1);
  });

  it('shows total dispatched quantity', () => {
    render(<GDNsPage />);
    expect(screen.getByText('15')).toBeTruthy();
  });

  it('renders GDN numbers in table', () => {
    render(<GDNsPage />);
    expect(screen.getByText('GDN-1001')).toBeTruthy();
    expect(screen.getByText('GDN-1002')).toBeTruthy();
  });

  it('renders customer names in table', () => {
    render(<GDNsPage />);
    expect(screen.getByText('Test Customer')).toBeTruthy();
  });

  it('renders dispatch types', () => {
    render(<GDNsPage />);
    expect(screen.getByText('To Customer')).toBeTruthy();
    expect(screen.getByText('To Production')).toBeTruthy();
  });

  it('renders status badge', () => {
    render(<GDNsPage />);
    expect(screen.getByText('Dispatched')).toBeTruthy();
  });

  it('filters GDNs by search', async () => {
    const user = userEvent.setup();
    render(<GDNsPage />);
    const searchInput = screen.getByPlaceholderText(/Search GDNs/i);
    await user.type(searchInput, '1001');
    expect(screen.getByText('GDN-1001')).toBeTruthy();
    expect(screen.queryByText('GDN-1002')).toBeNull();
  });

  it('shows empty state when search matches nothing', async () => {
    const user = userEvent.setup();
    render(<GDNsPage />);
    const searchInput = screen.getByPlaceholderText(/Search GDNs/i);
    await user.type(searchInput, 'ZZZNOTFOUND');
    expect(screen.getByText('No GDNs yet')).toBeTruthy();
  });

  it('opens new GDN modal', async () => {
    const user = userEvent.setup();
    render(<GDNsPage />);
    await user.click(screen.getByText('New GDN'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Save GDN')).toBeTruthy();
  });

  it('Cancel button closes modal', async () => {
    const user = userEvent.setup();
    render(<GDNsPage />);
    await user.click(screen.getByText('New GDN'));
    expect(screen.getByText('Save GDN')).toBeTruthy();
    await user.click(screen.getByText('Cancel'));
    expect(screen.queryByText('Save GDN')).toBeNull();
  });

  it('calls addGDN on form submit', async () => {
    const user = userEvent.setup();
    render(<GDNsPage />);
    await user.click(screen.getByText('New GDN'));
    const gdnNoField = screen.getAllByText('GDN No.').find(el => el.tagName === 'SPAN')?.nextElementSibling as HTMLInputElement;
    if (gdnNoField) await user.type(gdnNoField, 'GDN-1003');
    await user.click(screen.getByText('Save GDN'));
    expect(mockStore.addGDN).toHaveBeenCalled();
  });

  it('calls deleteGDN on delete icon click', async () => {
    const user = userEvent.setup();
    render(<GDNsPage />);
    const rows = screen.getAllByRole('row');
    const dataRows = rows.filter(r => r.querySelector('td'));
    if (dataRows.length > 0) {
      const cell = dataRows[0].querySelector('td:last-child');
      if (cell) {
        const deleteBtn = cell.querySelector('button:last-child');
        if (deleteBtn) await user.click(deleteBtn);
      }
    }
    expect(mockStore.deleteGDN).toHaveBeenCalledWith('GDN-001');
  });
});
