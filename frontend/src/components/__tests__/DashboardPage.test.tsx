import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardPage } from '@/components/pages/DashboardPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
  })),
  usePathname: vi.fn(() => '/dashboard'),
}));

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
  getStockStatus: (stock: number, reorderLevel: number) => {
    if (stock <= 0) return 'Out of Stock';
    if (stock <= reorderLevel) return 'Low Stock';
    return 'In Stock';
  },
}));

// Mock localStorage for the component's onboarding check
const localStorageMock = (() => {
  const store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((key) => delete store[key]); },
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, configurable: true });

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
  localStorageMock.clear();
});

// ── Rendering ──────────────────────────────────────────────────────────

describe('DashboardPage rendering', () => {
  it('renders all 4 KPI cards with correct labels', () => {
    render(<DashboardPage />);
    expect(screen.getByText("Today's Revenue")).toBeTruthy();
    expect(screen.getByText('Monthly Revenue')).toBeTruthy();
    expect(screen.getByText('New Customers')).toBeTruthy();
    expect(screen.getByText('Total Orders')).toBeTruthy();
  });

  it('renders stat tiles', () => {
    render(<DashboardPage />);
    expect(screen.getByText(/Year-to-date revenue/i)).toBeTruthy();
    expect(screen.getByText(/Average order value/i)).toBeTruthy();
    expect(screen.getByText(/Stock alerts/i)).toBeTruthy();
  });

  it('renders revenue chart', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Revenue Trend')).toBeTruthy();
    expect(screen.getByText('Last 30 days')).toBeTruthy();
  });

  it('renders top products chart', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Top Products')).toBeTruthy();
    // On free plan, subtitle shows "Top 3 on Free plan"
    expect(screen.getByText(/Top 3 on Free/i)).toBeTruthy();
  });

  it('renders recent sales table', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Recent Sales')).toBeTruthy();
    expect(screen.getByText('Test Customer')).toBeTruthy();
  });

  it('renders alerts panel', () => {
    render(<DashboardPage />);
    // With default inventory (3 items, 2 non-In-Stock), alerts show
    expect(screen.getByText('Alerts & Notifications')).toBeTruthy();
  });

  it('renders executive snapshot', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Executive Snapshot')).toBeTruthy();
    expect(screen.getByText('Open Analytics')).toBeTruthy();
  });

  it('renders AI bill scanner panel', () => {
    render(<DashboardPage />);
    expect(screen.getByText('AI Smart Bill Scanner')).toBeTruthy();
    expect(screen.getByText(/Scan Bill/i)).toBeTruthy();
  });
});

// ── Plan banners ──────────────────────────────────────────────────────

describe('DashboardPage plan banners', () => {
  it('shows free plan usage banner on free plan', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Free plan usage')).toBeTruthy();
    expect(screen.getByText(/Upgrade to Pro/i)).toBeTruthy();
  });

  it('hides free plan usage banner on pro plan', () => {
    mockStore = createMockStore({ plan: 'pro' });
    render(<DashboardPage />);
    expect(screen.queryByText('Free plan usage')).toBeNull();
  });
});

// ── Interactions ──────────────────────────────────────────────────────

describe('DashboardPage interactions', () => {
  it('Upgrade to Pro button calls setActivePage with billing', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);
    await user.click(screen.getByText(/Upgrade to Pro/i));
    expect(mockStore.setActivePage).toHaveBeenCalledWith('billing');
  });

  it('Scan Bill button calls setActivePage with scan-bill', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);
    await user.click(screen.getByText(/Scan Bill/i));
    expect(mockStore.setActivePage).toHaveBeenCalledWith('scan-bill');
  });

  it('Open Analytics button calls setActivePage with analytics', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);
    await user.click(screen.getByText('Open Analytics'));
    expect(mockStore.setActivePage).toHaveBeenCalledWith('analytics');
  });
});

// ── Executive snapshot badges ─────────────────────────────────────────

describe('DashboardPage plan badges', () => {
  it('shows Free badge on free plan', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Free')).toBeTruthy();
  });

  it('shows Pro badge on pro plan', () => {
    mockStore = createMockStore({ plan: 'pro' });
    render(<DashboardPage />);
    expect(screen.getByText('Pro')).toBeTruthy();
  });
});
