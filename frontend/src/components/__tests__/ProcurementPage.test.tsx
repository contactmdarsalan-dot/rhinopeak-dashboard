import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProcurementPage } from '@/components/pages/ProcurementPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';
import type { ProcurementProposal } from '@/lib/domain';

const mockProposals: ProcurementProposal[] = [
  { id: 'PP-001', productId: 'P1', productName: 'Milk', sku: 'SKU-MILK-001', suggestedQty: 100, forecastedConsumption: 90, leadTimeDemand: 60, currentStock: 20, reorderPoint: 50, safetyStock: 30, avgDailyDemand: 15, vendorId: 'V1', vendorName: 'Himal Dairy', confidence: 92, status: 'Draft', createdAt: '2026-06-01', updatedAt: '2026-06-01' },
  { id: 'PP-002', productId: 'P2', productName: 'Rice', sku: 'SKU-RICE-001', suggestedQty: 200, forecastedConsumption: 180, leadTimeDemand: 100, currentStock: 10, reorderPoint: 80, safetyStock: 40, avgDailyDemand: 25, vendorId: 'V2', vendorName: 'Everest Grains', confidence: 88, status: 'Approved', createdAt: '2026-06-02', updatedAt: '2026-06-02' },
  { id: 'PP-003', productId: 'P3', productName: 'Cooking Oil', sku: 'SKU-OIL-001', suggestedQty: 50, forecastedConsumption: 45, leadTimeDemand: 25, currentStock: 5, reorderPoint: 30, safetyStock: 15, avgDailyDemand: 8, vendorId: 'V3', vendorName: 'City Oil Supply', confidence: 75, status: 'Rejected', createdAt: '2026-06-03', updatedAt: '2026-06-03' },
  { id: 'PP-004', productId: 'P4', productName: 'Sugar', sku: 'SKU-SUGAR-001', suggestedQty: 150, forecastedConsumption: 140, leadTimeDemand: 80, currentStock: 60, reorderPoint: 100, safetyStock: 50, avgDailyDemand: 20, vendorId: 'V4', vendorName: 'Sugar Mart', confidence: 95, status: 'Placed', createdAt: '2026-06-04', updatedAt: '2026-06-04' },
];

vi.mock('@/lib/api', () => ({
  listProcurementProposalsInBackend: vi.fn((status?: string) => {
    let filtered = [...mockProposals];
    if (status) filtered = filtered.filter(p => p.status === status);
    return Promise.resolve({ proposals: filtered });
  }),
  generateProcurementProposalsInBackend: vi.fn(() => Promise.resolve({ proposals: mockProposals })),
  approveProcurementProposalInBackend: vi.fn(() => Promise.resolve({})),
  rejectProcurementProposalInBackend: vi.fn(() => Promise.resolve({})),
  convertProposalToPoInBackend: vi.fn(() => Promise.resolve({})),
}));

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  vi.clearAllMocks();
  mockStore = createMockStore();
});

describe('ProcurementPage rendering', () => {
  it('renders title and Run AI Analysis button', () => {
    render(<ProcurementPage />);
    expect(screen.getByText('Predictive Procurement')).toBeTruthy();
    expect(screen.getByText('Run AI Analysis')).toBeTruthy();
  });

  it('renders search input and status filter', () => {
    render(<ProcurementPage />);
    expect(screen.getByPlaceholderText('Search proposals...')).toBeTruthy();
    expect(screen.getByRole('combobox')).toBeTruthy();
  });
});

describe('ProcurementPage proposals', () => {
  it('renders proposals from API', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText('Milk')).toBeTruthy();
    expect(screen.getByText('Rice')).toBeTruthy();
    expect(screen.getByText('Cooking Oil')).toBeTruthy();
    expect(screen.getByText('Sugar')).toBeTruthy();
  });

  it('shows proposal details', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText(/100 units/)).toBeTruthy();
    expect(screen.getByText(/Himal Dairy/)).toBeTruthy();
    expect(screen.getByText(/92%/)).toBeTruthy();
  });

  it('shows status badges', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText('Draft')).toBeTruthy();
    expect(screen.getAllByText('Approved').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Rejected').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Placed').length).toBeGreaterThanOrEqual(1);
  });

  it('filters by search query', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    expect(await screen.findByText('Milk')).toBeTruthy();
    const searchInput = screen.getByPlaceholderText('Search proposals...');
    await user.type(searchInput, 'Rice');
    expect(screen.getByText('Rice')).toBeTruthy();
    expect(screen.queryByText('Milk')).toBeNull();
  });

  it('filters by status', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    expect(await screen.findByText('Draft')).toBeTruthy();
    await user.selectOptions(screen.getByRole('combobox'), 'Approved');
    expect(screen.queryAllByText('Draft').length).toBe(1);
  });

  it('shows Approve/Reject buttons for Draft proposals', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText('Approve')).toBeTruthy();
    expect(screen.getByText('Reject')).toBeTruthy();
  });

  it('shows Convert to PO button for Approved proposals', async () => {
    render(<ProcurementPage />);
    expect(await screen.findByText('Convert to PO')).toBeTruthy();
  });

  it('shows empty state when no proposals', async () => {
    const { listProcurementProposalsInBackend } = await import('@/lib/api');
    vi.mocked(listProcurementProposalsInBackend).mockResolvedValueOnce({ proposals: [] as ProcurementProposal[] });
    render(<ProcurementPage />);
    expect(await screen.findByText(/No procurement proposals/)).toBeTruthy();
  });
});

describe('ProcurementPage actions', () => {
  it('calls generate on Run AI Analysis click', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    await user.click(screen.getByText('Run AI Analysis'));
    await user.click(screen.getByText('Generate'));
    const { generateProcurementProposalsInBackend } = await import('@/lib/api');
    expect(vi.mocked(generateProcurementProposalsInBackend)).toHaveBeenCalled();
  });

  it('calls approve on Approve button click', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    expect(await screen.findByText('Approve')).toBeTruthy();
    await user.click(screen.getAllByText('Approve')[0]);
    await user.click(screen.getAllByText('Approve').at(-1)!);
    const { approveProcurementProposalInBackend } = await import('@/lib/api');
    expect(vi.mocked(approveProcurementProposalInBackend)).toHaveBeenCalled();
  });

  it('calls reject on Reject button click', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    expect(await screen.findByText('Reject')).toBeTruthy();
    await user.click(screen.getAllByText('Reject')[0]);
    await user.click(screen.getAllByText('Reject').at(-1)!);
    const { rejectProcurementProposalInBackend } = await import('@/lib/api');
    expect(vi.mocked(rejectProcurementProposalInBackend)).toHaveBeenCalled();
  });

  it('calls convertToPo on Convert to PO button click', async () => {
    const user = userEvent.setup();
    render(<ProcurementPage />);
    expect(await screen.findByText('Convert to PO')).toBeTruthy();
    await user.click(screen.getByText('Convert to PO'));
    await user.click(screen.getByText('Convert'));
    const { convertProposalToPoInBackend } = await import('@/lib/api');
    expect(vi.mocked(convertProposalToPoInBackend)).toHaveBeenCalled();
  });
});
