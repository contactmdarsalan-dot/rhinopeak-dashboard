import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: Object.assign(
    (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
    { getState: () => mockStore }
  ),
}));

vi.mock('@/lib/api', () => ({
  markAllNotificationsRead: vi.fn(() => Promise.resolve()),
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn() })),
  usePathname: vi.fn(() => '/notifications'),
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('NotificationsPage', () => {
  it('renders title and mark all as read button', async () => {
    const Page = (await import('@/app/(dashboard)/notifications/page')).default;
    render(<Page />);
    expect(screen.getByText('Notifications')).toBeTruthy();
    expect(screen.getByRole('button', { name: /mark all as read/i })).toBeTruthy();
  });

  it('calls markAllNotificationsRead on button click', async () => {
    const { markAllNotificationsRead } = await import('@/lib/api');
    const user = userEvent.setup();
    const Page = (await import('@/app/(dashboard)/notifications/page')).default;
    render(<Page />);
    await user.click(screen.getByRole('button', { name: /mark all as read/i }));
    expect(markAllNotificationsRead).toHaveBeenCalled();
  });
});
