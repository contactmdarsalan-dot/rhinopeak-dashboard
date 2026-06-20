import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPage } from '@/components/pages/SettingsPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
}));

let mockStore: MockStore;

beforeEach(() => {
  mockStore = createMockStore();
});

describe('SettingsPage rendering', () => {
  it('renders business profile panel', () => {
    render(<SettingsPage />);
    expect(screen.getByText('Business Profile')).toBeTruthy();
  });

  it('renders setting fields', () => {
    render(<SettingsPage />);
    expect(screen.getByText('PAN / VAT No.')).toBeTruthy();
    expect(screen.getByText('Business Name')).toBeTruthy();
    expect(screen.getByText('Currency')).toBeTruthy();
    expect(screen.getByText('Language')).toBeTruthy();
    expect(screen.getByText('Timezone')).toBeTruthy();
  });

  it('renders Appearance panel', () => {
    render(<SettingsPage />);
    expect(screen.getByText('Compact Tables')).toBeTruthy();
  });

  it('renders Security panel', () => {
    render(<SettingsPage />);
    expect(screen.getByText('Low Stock Alerts')).toBeTruthy();
    expect(screen.getByText('Two-Factor Authentication')).toBeTruthy();
  });

  it('renders Account Data panel with export and delete', () => {
    render(<SettingsPage />);
    expect(screen.getByText('Account Data')).toBeTruthy();
    expect(screen.getByText('Export Data')).toBeTruthy();
    expect(screen.getByText('Delete Account')).toBeTruthy();
  });
});

describe('SettingsPage interactions', () => {
  it('renders currency select with NPR option', () => {
    render(<SettingsPage />);
    expect(screen.getByText('NPR')).toBeTruthy();
    expect(screen.getByText('USD')).toBeTruthy();
    expect(screen.getByText('EUR')).toBeTruthy();
  });

  it('shows Add Business modal', async () => {
    const user = userEvent.setup();
    mockStore = createMockStore({ plan: 'pro' });
    render(<SettingsPage />);
    await user.click(screen.getByRole('button', { name: /Add Business/ }));
    expect(screen.getByText('Category')).toBeTruthy();
  });

  it('renders Export Data and Delete Account buttons', () => {
    render(<SettingsPage />);
    expect(screen.getByText('Export Data')).toBeTruthy();
    expect(screen.getByText('Delete Account')).toBeTruthy();
  });
});
