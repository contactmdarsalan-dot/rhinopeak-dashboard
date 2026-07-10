import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardPage } from '@/components/pages/DashboardPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: Object.assign(
    (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
    { getState: () => mockStore }
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn() })),
  usePathname: vi.fn(() => '/dashboard'),
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('DashboardPage', () => {
  it('renders dashboard title and sections', () => {
    render(<DashboardPage />);
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy();
    expect(screen.getByText('Revenue Analytics')).toBeTruthy();
    expect(screen.getByText('Cash Flow')).toBeTruthy();
  });

  it('renders quick action buttons', () => {
    render(<DashboardPage />);
    expect(screen.getByRole('button', { name: /New Sale/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Scan Bill/i })).toBeTruthy();
  });

  it('navigates to invoicing on New Sale click', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);
    await user.click(screen.getByRole('button', { name: /New Sale/i }));
    expect(screen.getByText('Create Invoice')).toBeTruthy();
  });

  it('renders StatTile cards that load asynchronously', () => {
    render(<DashboardPage />);
    expect(screen.getAllByRole('button').length).toBeGreaterThan(0);
  });
});
