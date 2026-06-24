import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoutingsPage } from '@/components/pages/RoutingsPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  vi.clearAllMocks();
  mockStore = createMockStore();
});

describe('RoutingsPage', () => {
  it('renders page title and description', () => {
    render(<RoutingsPage />);
    expect(screen.getByText('Routings')).toBeTruthy();
    expect(screen.getByText(/Define sequenced operations/)).toBeTruthy();
  });

  it('renders Add Routing button', () => {
    render(<RoutingsPage />);
    expect(screen.getByText('Add Routing')).toBeTruthy();
  });

  it('renders total routings stat tile', () => {
    render(<RoutingsPage />);
    expect(screen.getByText('Total Routings')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('renders total run time stat tile', () => {
    render(<RoutingsPage />);
    expect(screen.getByText('Total Run Time')).toBeTruthy();
    expect(screen.getByText('435 min')).toBeTruthy();
  });

  it('renders preset routing names in table', () => {
    render(<RoutingsPage />);
    expect(screen.getByText('Assembly Routing A')).toBeTruthy();
    expect(screen.getByText('Milling Route')).toBeTruthy();
    expect(screen.getByText('Packaging Route')).toBeTruthy();
  });

  it('renders product names in table', () => {
    render(<RoutingsPage />);
    expect(screen.getByText('Assembly A')).toBeTruthy();
    expect(screen.getByText('Engine Block')).toBeTruthy();
    expect(screen.getByText('Finished Good C')).toBeTruthy();
  });

  it('renders version numbers', () => {
    render(<RoutingsPage />);
    const ones = screen.getAllByText('1.0');
    expect(ones.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('2.0')).toBeTruthy();
  });

  it('filters routings by search', async () => {
    const user = userEvent.setup();
    render(<RoutingsPage />);
    const searchInput = screen.getByPlaceholderText(/Search routings/i);
    await user.type(searchInput, 'Milling');
    expect(screen.getByText('Milling Route')).toBeTruthy();
    expect(screen.queryByText('Assembly Routing A')).toBeNull();
  });

  it('shows empty state when search matches nothing', async () => {
    const user = userEvent.setup();
    render(<RoutingsPage />);
    const searchInput = screen.getByPlaceholderText(/Search routings/i);
    await user.type(searchInput, 'ZZZNOTFOUND');
    expect(screen.getByText('No routings found')).toBeTruthy();
  });

  it('opens Add Routing modal on button click', async () => {
    const user = userEvent.setup();
    render(<RoutingsPage />);
    await user.click(screen.getByText('Add Routing'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByPlaceholderText('Assembly Route')).toBeTruthy();
  });

  it('Cancel button closes modal', async () => {
    const user = userEvent.setup();
    render(<RoutingsPage />);
    await user.click(screen.getByText('Add Routing'));
    expect(screen.getByPlaceholderText('Assembly Route')).toBeTruthy();
    await user.click(screen.getByText('Cancel'));
    expect(screen.queryByPlaceholderText('Assembly Route')).toBeNull();
  });

  it('creates a new routing via modal form', async () => {
    const user = userEvent.setup();
    render(<RoutingsPage />);
    await user.click(screen.getByText('Add Routing'));
    await user.type(screen.getByPlaceholderText('Assembly Route'), 'Test Route');
    await user.type(screen.getByPlaceholderText('P001'), 'T001');
    await user.click(screen.getByText('Create'));
    expect(screen.getByText('Test Route')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
  });

  it('deletes a routing via delete icon', async () => {
    const user = userEvent.setup();
    render(<RoutingsPage />);
    expect(screen.getByText('Assembly Routing A')).toBeTruthy();
    const deleteBtn = screen.getAllByRole('button').filter(b =>
      b.querySelector('.lucide-trash2') || b.innerHTML.toLowerCase().includes('trash2')
    );
    if (deleteBtn.length > 0) await user.click(deleteBtn[0]);
    expect(screen.queryByText('Assembly Routing A')).toBeNull();
  });
});
