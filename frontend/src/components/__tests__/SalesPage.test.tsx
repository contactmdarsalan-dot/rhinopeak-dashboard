import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalesPage } from '@/components/pages/SalesPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
  paymentMethods: ['Cash', 'Card', 'eSewa', 'FonePay', 'Khalti', 'Bank', 'Credit'],
  saleStatuses: ['Completed', 'Pending', 'Refunded'],
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('SalesPage rendering', () => {
  it('renders stat tiles', () => {
    render(<SalesPage />);
    expect(screen.getByText('Period total')).toBeTruthy();
    expect(screen.getByText('Average order value')).toBeTruthy();
    expect(screen.getByText('Refund rate')).toBeTruthy();
    expect(screen.getByText('Search results')).toBeTruthy();
  });

  it('renders action buttons', () => {
    render(<SalesPage />);
    expect(screen.getByText('New Sale')).toBeTruthy();
    expect(screen.getByText('Export')).toBeTruthy();
  });

  it('renders search input', () => {
    render(<SalesPage />);
    expect(screen.getByPlaceholderText('Search orders, customers, products...')).toBeTruthy();
  });

  it('renders sales table with columns', () => {
    render(<SalesPage />);
    expect(screen.getByText('Order')).toBeTruthy();
    expect(screen.getByText('Customer')).toBeTruthy();
    expect(screen.getByText('Products')).toBeTruthy();
    expect(screen.getByText('Amount')).toBeTruthy();
    expect(screen.getByText('Payment')).toBeTruthy();
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.getByText('Date')).toBeTruthy();
  });

  it('renders default sales data', () => {
    render(<SalesPage />);
    expect(screen.getByText('Test Customer')).toBeTruthy();
    expect(screen.getByText('Credit Customer')).toBeTruthy();
  });

  it('shows free plan banner on free plan', () => {
    render(<SalesPage />);
    expect(screen.getByText(/Free plan supports/i)).toBeTruthy();
  });

  it('hides free plan banner on pro plan', () => {
    mockStore = createMockStore({ plan: 'pro' });
    render(<SalesPage />);
    expect(screen.queryByText(/Free plan supports/i)).toBeNull();
  });
});

describe('SalesPage search filtering', () => {
  it('filters sales by customer name', async () => {
    const user = userEvent.setup();
    render(<SalesPage />);
    const input = screen.getByPlaceholderText('Search orders, customers, products...');
    await user.type(input, 'Credit');
    await waitFor(() => expect(screen.queryByText('Test Customer')).toBeNull());
    expect(screen.getByText('Credit Customer')).toBeTruthy();
  });

  it('shows all when search is cleared', async () => {
    const user = userEvent.setup();
    render(<SalesPage />);
    const input = screen.getByPlaceholderText('Search orders, customers, products...');
    await user.type(input, 'Credit');
    await user.clear(input);
    await waitFor(() => expect(screen.getByText('Test Customer')).toBeTruthy());
    expect(screen.getByText('Credit Customer')).toBeTruthy();
  });
});

describe('SalesPage sale selection', () => {
  it('shows sale detail panel when clicking a sale', async () => {
    const user = userEvent.setup();
    render(<SalesPage />);
    await user.click(screen.getByText('Test Customer'));
    expect(screen.getByText('Sale Detail')).toBeTruthy();
  });

  it('shows action buttons in detail panel', async () => {
    const user = userEvent.setup();
    render(<SalesPage />);
    await user.click(screen.getByText('Test Customer'));
    expect(screen.getByText('Open details')).toBeTruthy();
    expect(screen.getByText('Print bill')).toBeTruthy();
    expect(screen.getByText('Download PDF')).toBeTruthy();
  });
});

describe('SalesPage modal', () => {
  it('opens add sale modal with New Sale button', async () => {
    const user = userEvent.setup();
    render(<SalesPage />);
    await user.click(screen.getByText('New Sale'));
    expect(screen.getByText('Add Sale')).toBeTruthy();
  });

  it('modal has Confirm Sale and Cancel buttons', async () => {
    const user = userEvent.setup();
    render(<SalesPage />);
    await user.click(screen.getByText('New Sale'));
    expect(screen.getByText('Confirm Sale')).toBeTruthy();
    expect(screen.getByText('Cancel')).toBeTruthy();
  });

  it('submits sale via addSale', async () => {
    const user = userEvent.setup();
    const addFn = vi.fn(() => true);
    mockStore.addSale = addFn;
    render(<SalesPage />);
    await user.click(screen.getByText('New Sale'));
    const form = screen.getByText('Confirm Sale').closest('form');
    if (!form) throw new Error('Form not found');
    fireEvent.submit(form);
    await user.click(screen.getByText('Create'));
    expect(addFn).toHaveBeenCalled();
  });
});

describe('SalesPage delete', () => {
  it('delete button calls softDeleteSale', async () => {
    const user = userEvent.setup();
    const deleteFn = vi.fn(() => true);
    mockStore.softDeleteSale = deleteFn;
    render(<SalesPage />);
    const deleteButtons = screen.getAllByText('Delete');
    await user.click(deleteButtons[0]);
    await user.click(screen.getAllByText('Delete').at(-1)!);
    expect(deleteFn).toHaveBeenCalled();
  });
});
