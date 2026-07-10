import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Footer } from '@/components/landing/Footer';

beforeAll(() => {
  globalThis.IntersectionObserver = class IntersectionObserver {
    constructor() { /* noop */ }
    observe() { return null; }
    unobserve() { return null; }
    disconnect() { return null; }
  } as unknown as typeof IntersectionObserver;
  globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true } as Response));
});

describe('Footer', () => {
  it('renders brand and links', () => {
    render(<Footer />);
    expect(screen.getByText('Less admin, more business.')).toBeTruthy();
    expect(screen.getByText('Quick Links')).toBeTruthy();
    expect(screen.getByText('Company')).toBeTruthy();
    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('Contact Us')).toBeTruthy();
  });

  it('renders newsletter form', () => {
    render(<Footer />);
    expect(screen.getByPlaceholderText('Enter your email')).toBeTruthy();
    expect(screen.getByRole('button', { name: /subscribe/i })).toBeTruthy();
  });

  it('shows error when subscription fails', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>) = vi.fn(() => Promise.resolve({ ok: false } as Response));
    render(<Footer />);
    const input = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(input, { target: { value: 'user@example.com' } });
    fireEvent.submit(input.closest('form')!);
    expect(await screen.findByText(/Could not subscribe/i)).toBeTruthy();
  });

  it('shows success after valid submission', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>) = vi.fn(() => Promise.resolve({ ok: true } as Response));
    render(<Footer />);
    const input = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(input, { target: { value: 'user@example.com' } });
    fireEvent.submit(input.closest('form')!);
    expect(await screen.findByText(/subscribed/i)).toBeTruthy();
  });
});
