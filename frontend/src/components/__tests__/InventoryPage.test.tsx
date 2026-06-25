import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InventoryPage } from '@/components/pages/InventoryPage';
import { createMockStore, type MockStore } from '@/lib/__tests__/mockStore';
import type { InventoryProduct } from '@/lib/domain';

vi.mock('@/lib/store', () => ({
  useAppStore: (selector?: (state: MockStore) => unknown) => (selector ? selector(mockStore) : mockStore),
  getStockStatus: (stock: number, reorderLevel: number) => {
    if (stock <= 0) return 'Out of Stock';
    if (stock <= reorderLevel) return 'Low Stock';
    return 'In Stock';
  },
}));

vi.mock('@/lib/api', () => ({
  getEntityDetail: vi.fn(() =>
    Promise.resolve({ entity: 'inventory', kind: 'product', id: 'P1', record: {}, related: {} }),
  ),
}));

let mockStore: MockStore;

const defaultInventory: InventoryProduct[] = [
  { id: 'P1', name: 'Milk', sku: 'MILK-1L', category: 'Dairy', stock: 25, reorderLevel: 5, price: 120, costPrice: 95, supplier: 'Local Dairy', status: 'In Stock', unit: 'ltr' },
  { id: 'P2', name: 'Rice', sku: 'RICE-5KG', category: 'Grocery', stock: 2, reorderLevel: 10, price: 80, costPrice: 60, supplier: 'Wholesale', status: 'Low Stock', unit: 'kg' },
  { id: 'P3', name: 'Soap', sku: 'SOAP-100G', category: 'Household', stock: 0, reorderLevel: 20, price: 25, costPrice: 18, supplier: 'Supplier A', status: 'Out of Stock', unit: 'pcs' },
  { id: 'P4', name: 'Sugar', sku: 'SUGAR-1KG', category: 'Grocery', stock: 50, reorderLevel: 15, price: 90, costPrice: 70, supplier: 'Wholesale', status: 'In Stock', unit: 'kg' },
];

beforeEach(() => {
  mockStore = createMockStore({ inventory: defaultInventory });
});

describe('InventoryPage rendering', () => {
  it('renders stat tiles with correct counts', () => {
    render(<InventoryPage />);
    expect(screen.getByText('4')).toBeTruthy(); // Total Products
  });

  it('renders all product names in the table', () => {
    render(<InventoryPage />);
    expect(screen.getByText('Milk')).toBeTruthy();
    expect(screen.getByText('Rice')).toBeTruthy();
    expect(screen.getByText('Soap')).toBeTruthy();
    expect(screen.getByText('Sugar')).toBeTruthy();
  });

  it('shows free plan banner on free plan', () => {
    render(<InventoryPage />);
    expect(screen.getByText(/Free plan includes 20 products/i)).toBeTruthy();
    expect(screen.getByText('Upgrade')).toBeTruthy();
  });

  it('hides free plan banner on pro plan', () => {
    mockStore = createMockStore({ inventory: defaultInventory, plan: 'pro' });
    render(<InventoryPage />);
    expect(screen.queryByText(/Free plan includes/i)).toBeNull();
  });
});

describe('InventoryPage search filtering', () => {
  it('filters products by name', async () => {
    const user = userEvent.setup();
    render(<InventoryPage />);
    const searchInput = screen.getByPlaceholderText(/Search inventory/i);
    await user.type(searchInput, 'Milk');
    expect(screen.getByText('Milk')).toBeTruthy();
    expect(screen.queryByText('Rice')).toBeNull();
    expect(screen.queryByText('Soap')).toBeNull();
  });

  it('shows all products when search is cleared', async () => {
    const user = userEvent.setup();
    render(<InventoryPage />);
    const searchInput = screen.getByPlaceholderText(/Search inventory/i);
    await user.type(searchInput, 'Milk');
    expect(screen.queryByText('Rice')).toBeNull();
    await user.clear(searchInput);
    expect(screen.getByText('Milk')).toBeTruthy();
    expect(screen.getByText('Rice')).toBeTruthy();
    expect(screen.getByText('Soap')).toBeTruthy();
  });
});

describe('InventoryPage product selection and detail panel', () => {
  it('clicking a product row shows detail panel', async () => {
    const user = userEvent.setup();
    render(<InventoryPage />);
    await user.click(screen.getByText('Milk'));
    expect(screen.getByText('Stock Value')).toBeTruthy();
  });

  it('detail panel shows edit and delete buttons', async () => {
    const user = userEvent.setup();
    render(<InventoryPage />);
    await user.click(screen.getByText('Milk'));
    const editBtns = screen.getAllByRole('button', { name: /Edit/i });
    expect(editBtns.length).toBeGreaterThan(0);
    const deleteBtns = screen.getAllByRole('button', { name: /Delete/i });
    expect(deleteBtns.length).toBeGreaterThan(0);
  });

  it('delete button calls deleteInventoryProduct', async () => {
    const user = userEvent.setup();
    const deleteFn = vi.fn(() => true);
    mockStore.deleteInventoryProduct = deleteFn;
    render(<InventoryPage />);
    await user.click(screen.getByText('Milk'));
    const deleteBtns = screen.getAllByRole('button', { name: /Delete/i });
    await user.click(deleteBtns[deleteBtns.length - 1]);
    await user.click(screen.getAllByText('Delete').at(-1)!);
    expect(deleteFn).toHaveBeenCalledWith('P1');
  });
});

describe('InventoryPage add product modal', () => {
  it('opens add product modal with Add Product button', async () => {
    const user = userEvent.setup();
    render(<InventoryPage />);
    await user.click(screen.getByRole('button', { name: /Add Product/i }));
    expect(screen.getByText('Save item')).toBeTruthy();
  });

  it('disables action buttons without inventory.manage permission', () => {
    mockStore = createMockStore({
      inventory: defaultInventory,
      hasPermission: (p: string) => p !== 'inventory.manage',
    });
    render(<InventoryPage />);
    const addProductBtn = screen.getByRole('button', { name: /Add Product/i });
    expect(addProductBtn).toBeDisabled();
  });
});

describe('InventoryPage category management', () => {
  it('opens category modal', async () => {
    const user = userEvent.setup();
    render(<InventoryPage />);
    await user.click(screen.getByRole('button', { name: /Categories/i }));
    expect(screen.getByText('Manage categories')).toBeTruthy();
  });

  it('adds a new category', async () => {
    const user = userEvent.setup();
    const addCategoryFn = vi.fn(() => true);
    mockStore.addInventoryCategory = addCategoryFn;
    render(<InventoryPage />);
    await user.click(screen.getByRole('button', { name: /Categories/i }));
    const addInput = screen.getByPlaceholderText(/Example: Dairy/i) as HTMLInputElement;
    await user.type(addInput, 'Snacks');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    await user.click(screen.getByText('Create'));
    expect(addCategoryFn).toHaveBeenCalledWith('Snacks');
  });
});

describe('InventoryPage stock movement recording', () => {
  it('opens stock movement modal', async () => {
    const user = userEvent.setup();
    render(<InventoryPage />);
    await user.click(screen.getByRole('button', { name: /Stock Movement/i }));
    expect(screen.getByText('Record Stock Movement')).toBeTruthy();
  });

  it('submits a stock movement', async () => {
    const user = userEvent.setup();
    const recordFn = vi.fn(() => true);
    mockStore.recordStockMovement = recordFn;
    render(<InventoryPage />);
    await user.click(screen.getByRole('button', { name: /Stock Movement/i }));
    await user.click(screen.getByRole('button', { name: /Save Movement/i }));
    await user.click(screen.getByText('Record'));
    expect(recordFn).toHaveBeenCalled();
  });
});

describe('InventoryPage export', () => {
  it('renders export button', () => {
    render(<InventoryPage />);
    const exportBtn = screen.getByRole('button', { name: /Export/i });
    expect(exportBtn).toBeTruthy();
  });
});
