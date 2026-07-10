import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BillingPage } from '@/components/pages/BillingPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('BillingPage rendering', () => {
  it('renders plan panels', () => {
    render(<BillingPage />);
    expect(screen.getByText('Free Plan')).toBeTruthy();
    expect(screen.getByText('Pro Plan')).toBeTruthy();
  });

  it('renders pricing', () => {
    render(<BillingPage />);
    expect(screen.getByText('NPR 0')).toBeTruthy();
    expect(screen.getByText('NPR 1,499')).toBeTruthy();
  });

  it('renders billing history panel', () => {
    render(<BillingPage />);
    expect(screen.getByText('Billing History')).toBeTruthy();
  });
});

describe('BillingPage Pro features', () => {
  it('renders payment buttons', () => {
    render(<BillingPage />);
    expect(screen.getByText('Pay with eSewa')).toBeTruthy();
    expect(screen.getByText('Pay with Khalti')).toBeTruthy();
    expect(screen.getByText('Card (Annual)')).toBeTruthy();
  });
});
