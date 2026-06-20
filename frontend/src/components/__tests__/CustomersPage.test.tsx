import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CustomersPage } from '@/components/pages/CustomersPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
  paymentMethods: ['Cash', 'Card', 'Mobile Payment', 'Bank', 'Credit'],
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('CustomersPage rendering', () => {
  it('renders customer names from store', () => {
    render(<CustomersPage />);
    expect(screen.getByText('Test Customer')).toBeTruthy();
    expect(screen.getByText('Credit Customer')).toBeTruthy();
  });

  it('renders add customer button', () => {
    render(<CustomersPage />);
    expect(screen.getByText('Add Customer')).toBeTruthy();
  });

  it('renders export button', () => {
    render(<CustomersPage />);
    expect(screen.getByText('Export')).toBeTruthy();
  });
});

describe('CustomersPage search', () => {
  it('filters customers by name', async () => {
    const user = userEvent.setup();
    render(<CustomersPage />);
    const searchInput = screen.getByPlaceholderText('Search customers, tags, email, phone...');
    await user.type(searchInput, 'Credit');
    expect(screen.getByText('Credit Customer')).toBeTruthy();
    expect(screen.queryByText('Test Customer')).toBeNull();
  });

  it('shows all when search is cleared', async () => {
    const user = userEvent.setup();
    render(<CustomersPage />);
    const searchInput = screen.getByPlaceholderText('Search customers, tags, email, phone...');
    await user.type(searchInput, 'Credit');
    await user.clear(searchInput);
    expect(screen.getByText('Test Customer')).toBeTruthy();
    expect(screen.getByText('Credit Customer')).toBeTruthy();
  });

  it('hides all customers when search matches nothing', async () => {
    const user = userEvent.setup();
    render(<CustomersPage />);
    const searchInput = screen.getByPlaceholderText('Search customers, tags, email, phone...');
    await user.type(searchInput, 'NonexistentXYZ');
    expect(screen.queryByText('Test Customer')).toBeNull();
    expect(screen.queryByText('Credit Customer')).toBeNull();
  });
});

describe('CustomersPage customer selection', () => {
  it('shows customer detail when clicked', async () => {
    const user = userEvent.setup();
    render(<CustomersPage />);
    await user.click(screen.getByText('Test Customer'));
    expect(screen.getByText('Credit Timeline')).toBeTruthy();
    expect(screen.getByText('Purchase Timeline')).toBeTruthy();
  });
});
