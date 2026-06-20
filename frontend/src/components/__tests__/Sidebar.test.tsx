import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sidebar } from '@/components/layout/Sidebar';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(() => '/dashboard'),
  useRouter: vi.fn(() => ({ push: vi.fn() })),
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('Sidebar rendering', () => {
  it('renders nav categories', () => {
    render(<Sidebar />);
    expect(screen.getByText('Workspace')).toBeTruthy();
    expect(screen.getByText('Sales & Inventory')).toBeTruthy();
    expect(screen.getByText('Finance & Accounts')).toBeTruthy();
    expect(screen.getByText('Relations')).toBeTruthy();
    expect(screen.getByText('Tools')).toBeTruthy();
  });

  it('renders nav items', () => {
    render(<Sidebar />);
    expect(screen.getByText('Dashboard')).toBeTruthy();
    expect(screen.getByText('Sales')).toBeTruthy();
    expect(screen.getByText('Inventory')).toBeTruthy();
    expect(screen.getByText('Accounting')).toBeTruthy();
    expect(screen.getByText('Customers')).toBeTruthy();
    expect(screen.getByText('Reports')).toBeTruthy();
    expect(screen.getByText('Billing')).toBeTruthy();
    expect(screen.getByText('Settings')).toBeTruthy();
  });

  it('renders collapse button', () => {
    render(<Sidebar />);
    const collapseBtn = document.querySelector('button');
    expect(collapseBtn).toBeTruthy();
  });
});

describe('Sidebar collapse', () => {
  it('calls toggleSidebar when collapse button clicked', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);
    const collapseBtn = document.querySelector('button');
    if (collapseBtn) {
      await user.click(collapseBtn);
      expect(mockStore.toggleSidebar).toHaveBeenCalled();
    }
  });

  it('shows collapsed state', () => {
    mockStore = createMockStore();
    mockStore.sidebarCollapsed = true;
    render(<Sidebar />);
    const nav = screen.getByRole('navigation');
    expect(nav).toBeTruthy();
  });
});
