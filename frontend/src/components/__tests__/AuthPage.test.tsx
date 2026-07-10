import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthPage } from '@/components/pages/AuthPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: Object.assign(
    (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
    { getState: () => mockStore }
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() })),
  usePathname: vi.fn(() => '/'),
}));

beforeAll(() => {
  globalThis.IntersectionObserver = class IntersectionObserver {
    constructor() { /* noop */ }
    observe() { return null; }
    unobserve() { return null; }
    disconnect() { return null; }
  } as unknown as typeof IntersectionObserver;
});

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('AuthPage login mode (default)', () => {
  it('renders login form', () => {
    render(<AuthPage />);
    expect(screen.getByText('Log in to your workspace')).toBeTruthy();
  });

  it('renders email and password fields', () => {
    render(<AuthPage />);
    expect(screen.getByPlaceholderText('owner@company.com')).toBeTruthy();
    expect(screen.getByPlaceholderText('Enter password')).toBeTruthy();
  });

  it('renders Log in button', () => {
    render(<AuthPage />);
    expect(screen.getAllByRole('button', { name: /log in/i }).length).toBeGreaterThan(0);
  });
});

describe('AuthPage register mode', () => {
  it('renders register form', () => {
    render(<AuthPage initialMode="register" />);
    expect(screen.getByText('Create your business workspace.')).toBeTruthy();
  });

  it('renders form fields', () => {
    render(<AuthPage initialMode="register" />);
    expect(screen.getByPlaceholderText('Owner name')).toBeTruthy();
    expect(screen.getByPlaceholderText('owner@company.com')).toBeTruthy();
  });
});
