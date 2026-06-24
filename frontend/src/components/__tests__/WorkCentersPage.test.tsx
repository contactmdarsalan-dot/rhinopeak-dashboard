import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkCentersPage } from '@/components/pages/WorkCentersPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  vi.clearAllMocks();
  mockStore = createMockStore();
});

describe('WorkCentersPage', () => {
  it('renders page title and description', () => {
    render(<WorkCentersPage />);
    expect(screen.getByText('Work Centers')).toBeTruthy();
    expect(screen.getByText(/Manage machines, workstations/)).toBeTruthy();
  });

  it('renders Add Work Center button', () => {
    render(<WorkCentersPage />);
    expect(screen.getByText('Add Work Center')).toBeTruthy();
  });

  it('renders total work centers stat tile', () => {
    render(<WorkCentersPage />);
    expect(screen.getByText('Total Work Centers')).toBeTruthy();
    const fives = screen.getAllByText('5');
    expect(fives.length).toBeGreaterThanOrEqual(1);
  });

  it('renders departments count stat tile', () => {
    render(<WorkCentersPage />);
    expect(screen.getByText('Departments')).toBeTruthy();
    const fives = screen.getAllByText('5');
    expect(fives.length).toBeGreaterThanOrEqual(1);
  });

  it('renders preset work center names in table', () => {
    render(<WorkCentersPage />);
    expect(screen.getByText('Injection Molding Machine #1')).toBeTruthy();
    expect(screen.getByText('Assembly Line #1')).toBeTruthy();
  });

  it('renders codes in table', () => {
    render(<WorkCentersPage />);
    expect(screen.getByText('WC-INJ01')).toBeTruthy();
    expect(screen.getByText('WC-ASM01')).toBeTruthy();
  });

  it('renders at least one department name', () => {
    render(<WorkCentersPage />);
    const moldings = screen.getAllByText('Molding');
    expect(moldings.length).toBeGreaterThanOrEqual(1);
  });

  it('renders capacity values', () => {
    render(<WorkCentersPage />);
    expect(screen.getByText('240 cycles')).toBeTruthy();
    const eightHours = screen.getAllByText('8 hours');
    expect(eightHours.length).toBeGreaterThanOrEqual(1);
  });

  it('filters work centers by search', async () => {
    const user = userEvent.setup();
    render(<WorkCentersPage />);
    const searchInput = screen.getByPlaceholderText(/Search work centers/i);
    await user.type(searchInput, 'Assembly');
    expect(screen.getByText('Assembly Line #1')).toBeTruthy();
    expect(screen.queryByText('Injection Molding Machine #1')).toBeNull();
  });

  it('shows empty state when search matches nothing', async () => {
    const user = userEvent.setup();
    render(<WorkCentersPage />);
    const searchInput = screen.getByPlaceholderText(/Search work centers/i);
    await user.type(searchInput, 'ZZZNOTFOUND');
    expect(screen.getByText('No work centers found')).toBeTruthy();
  });

  it('filters by department', async () => {
    const user = userEvent.setup();
    render(<WorkCentersPage />);
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'Assembly');
    expect(screen.getByText('Assembly Line #1')).toBeTruthy();
    expect(screen.queryByText('Injection Molding Machine #1')).toBeNull();
  });

  it('opens modal on Add Work Center click', async () => {
    const user = userEvent.setup();
    render(<WorkCentersPage />);
    await user.click(screen.getByText('Add Work Center'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByPlaceholderText(/Injection Molding Machine/)).toBeTruthy();
  });

  it('Cancel button closes modal', async () => {
    const user = userEvent.setup();
    render(<WorkCentersPage />);
    await user.click(screen.getByText('Add Work Center'));
    expect(screen.getByPlaceholderText(/Injection Molding Machine/)).toBeTruthy();
    await user.click(screen.getByText('Cancel'));
    expect(screen.queryByPlaceholderText(/Injection Molding Machine/)).toBeNull();
  });

  it('creates a new work center via form', async () => {
    const user = userEvent.setup();
    render(<WorkCentersPage />);
    await user.click(screen.getByText('Add Work Center'));
    const nameInput = screen.getByPlaceholderText(/Injection Molding Machine/);
    await user.clear(nameInput);
    await user.type(nameInput, 'Test Work Center');
    await user.click(screen.getByText('Create'));
    expect(screen.getByText('Test Work Center')).toBeTruthy();
    const sixes = screen.getAllByText('6');
    expect(sixes.length).toBeGreaterThanOrEqual(1);
  });

  it('deletes a work center via delete icon', async () => {
    const user = userEvent.setup();
    render(<WorkCentersPage />);
    expect(screen.getByText('Injection Molding Machine #1')).toBeTruthy();
    const rows = screen.getAllByRole('row');
    const dataRows = rows.filter(r => r.querySelector('td'));
    if (dataRows.length > 0) {
      const deleteBtn = dataRows[0].querySelector('button:last-child');
      if (deleteBtn) await user.click(deleteBtn);
    }
    expect(screen.queryByText('Injection Molding Machine #1')).toBeNull();
  });
});
