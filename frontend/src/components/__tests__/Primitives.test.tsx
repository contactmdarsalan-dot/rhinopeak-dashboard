import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Panel, PanelHeader, Button, Badge, StatTile, Modal, ProgressBar, Field, ProGate } from '@/components/ui/Primitives';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => selector ? selector(mockStore) : mockStore,
}));

let mockStore: MockStore;
beforeEach(() => { mockStore = createMockStore(); });

describe('Panel', () => {
  it('renders children', () => {
    render(<Panel><p>Hello</p></Panel>);
    expect(screen.getByText('Hello')).toBeTruthy();
  });
  it('applies custom style and className', () => {
    const { container } = render(<Panel style={{ padding: 99 }} className="my-class"><p>Styled</p></Panel>);
    expect(container.firstElementChild?.getAttribute('style')?.includes('padding: 99px')).toBe(true);
    expect(container.firstElementChild?.className).toContain('my-class');
  });
});

describe('PanelHeader', () => {
  it('renders title and optional subtitle', () => {
    render(<PanelHeader title="My Title" subtitle="Sub text" />);
    expect(screen.getByText('My Title')).toBeTruthy();
    expect(screen.getByText('Sub text')).toBeTruthy();
  });
  it('renders action element', () => {
    render(<PanelHeader title="T" action={<button>Action</button>} />);
    expect(screen.getByText('Action')).toBeTruthy();
  });
});

describe('Button', () => {
  it('fires onClick and respects disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Press</Button>);
    await user.click(screen.getByText('Press'));
    expect(onClick).toHaveBeenCalledOnce();
    rerender(<Button onClick={onClick} disabled>Press</Button>);
    await user.click(screen.getByText('Press'));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('renders all 4 variants', () => {
    const variants = ['primary', 'secondary', 'danger', 'ghost'] as const;
    variants.forEach((variant) => {
      const { container } = render(<Button variant={variant}>{variant}</Button>);
      expect(container.querySelector('button')).toBeTruthy();
    });
  });
  it('sets type and title attributes', () => {
    render(<Button type="submit" title="Tooltip">Submit</Button>);
    const btn = screen.getByText('Submit').closest('button') as HTMLButtonElement;
    expect(btn.type).toBe('submit');
    expect(btn.title).toBe('Tooltip');
  });
});

describe('Badge', () => {
  it('renders children with neutral default', () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText('Active')).toBeTruthy();
  });
  it('renders all 6 tones', () => {
    const tones = ['neutral', 'success', 'warning', 'danger', 'info', 'accent'] as const;
    tones.forEach((tone) => {
      const { container } = render(<Badge tone={tone}>{tone}</Badge>);
      expect(container.textContent).toContain(tone);
    });
  });
});

describe('StatTile', () => {
  it('renders label, value, and detail', () => {
    render(<StatTile label="Revenue" value="NPR 5000" detail="This month" />);
    expect(screen.getByText('Revenue', { exact: false })).toBeTruthy();
    expect(screen.getByText('NPR 5000')).toBeTruthy();
    expect(screen.getByText('This month')).toBeTruthy();
  });
  it('renders with accent and danger tones', () => {
    const { container: a } = render(<StatTile label="A" value="1" tone="accent" />);
    const { container: b } = render(<StatTile label="B" value="2" tone="danger" />);
    expect(a.textContent).toContain('1');
    expect(b.textContent).toContain('2');
  });
});

describe('Modal', () => {
  it('renders title, subtitle, and children', () => {
    render(<Modal title="My Modal" subtitle="Sub" onClose={vi.fn()}><p>Content</p></Modal>);
    expect(screen.getByText('My Modal')).toBeTruthy();
    expect(screen.getByText('Sub')).toBeTruthy();
    expect(screen.getByText('Content')).toBeTruthy();
  });
  it('calls onClose on overlay click but not body click', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(<Modal title="M" onClose={onClose}><p>Body</p></Modal>);
    await user.click(container.firstElementChild!);
    expect(onClose).toHaveBeenCalledTimes(1);
    onClose.mockClear();
    await user.click(screen.getByText('Body'));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('ProgressBar', () => {
  function innerWidth(c: HTMLElement): string | null {
    const outer = c.firstElementChild;
    return outer ? ((outer.firstElementChild as HTMLElement | null)?.getAttribute('style') ?? null) : null;
  }
  it('renders value and clamps between 0-100', () => {
    const { container: c1 } = render(<ProgressBar value={50} />);
    const { container: c2 } = render(<ProgressBar value={-10} />);
    const { container: c3 } = render(<ProgressBar value={150} />);
    expect(innerWidth(c1)).toContain('width: 50%');
    expect(innerWidth(c2)).toContain('width: 0%');
    expect(innerWidth(c3)).toContain('width: 100%');
  });
  it('renders all 4 tones', () => {
    const tones = ['accent', 'warning', 'danger', 'success'] as const;
    tones.forEach((tone) => {
      const { container } = render(<ProgressBar value={50} tone={tone} />);
      expect(innerWidth(container)).toContain('width: 50%');
    });
  });
});

describe('Field', () => {
  it('renders label, hint, and children', () => {
    render(<Field label="User Name" hint="Enter your name"><input data-testid="inp" /></Field>);
    expect(screen.getByText('User Name', { exact: false })).toBeTruthy();
    expect(screen.getByText('Enter your name')).toBeTruthy();
    expect(screen.getByTestId('inp')).toBeTruthy();
  });
});

describe('ProGate', () => {
  it('renders message and calls onUpgrade', async () => {
    const user = userEvent.setup();
    const onUpgrade = vi.fn();
    render(<ProGate message="Pro feature only" onUpgrade={onUpgrade} />);
    expect(screen.getByText('Pro feature only')).toBeTruthy();
    await user.click(screen.getByText('Upgrade'));
    expect(onUpgrade).toHaveBeenCalledOnce();
  });
});
