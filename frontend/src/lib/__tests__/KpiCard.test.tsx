import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { KpiCard } from '@/components/ui/KpiCard';
import { createMockStore, type MockStore } from './mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => selector ? selector(mockStore) : mockStore,
}));

let mockStore: MockStore;

beforeEach(() => { mockStore = createMockStore(); });

describe('KpiCard', () => {
  it('renders label and currency value', () => {
    render(<KpiCard label="Revenue" value={50000} change={12.5} format="currency" />);
    expect(screen.getByText('Revenue', { exact: false })).toBeTruthy();
    expect(screen.getByText(/NPR/i)).toBeTruthy();
  });
  it('renders label and number value', () => {
    render(<KpiCard label="Count" value={42} change={0} format="number" />);
    expect(screen.getByText('Count', { exact: false })).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
  });
  it('shows positive change percentage', () => {
    render(<KpiCard label="Growth" value={100} change={15} format="currency" />);
    expect(screen.getByText('+15.0%')).toBeTruthy();
  });
  it('shows negative change percentage', () => {
    render(<KpiCard label="Decline" value={50} change={-8} format="currency" />);
    expect(screen.getByText('-8.0%')).toBeTruthy();
  });
  it('renders with icon', () => {
    const { container } = render(<KpiCard label="Sales" value={200} change={0} icon={<span data-testid="icon">$</span>} />);
    expect(container.querySelector('[data-testid="icon"]')).toBeTruthy();
  });
  it('handles zero', () => {
    render(<KpiCard label="Zero" value={0} change={0} format="number" />);
    expect(screen.getByText('0')).toBeTruthy();
  });
  it('handles large values', () => {
    render(<KpiCard label="Big" value={99999999} change={25} format="currency" />);
    expect(screen.getByText('+25.0%')).toBeTruthy();
  });
  it('renders with animation-delay in style', () => {
    const { container } = render(<KpiCard label="D" value={100} change={0} delay={500} />);
    const card = container.firstElementChild;
    expect(card?.className).toContain('animate-fade-in');
    const styleAttr = (card as HTMLElement | null)?.getAttribute('style') ?? '';
    expect(styleAttr).toContain('animation-delay');
  });
});
