import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSearchFilter } from '../hooks/useSearchFilter';

interface TestItem {
  id: string;
  name: string;
  category: string;
  status: string;
  [key: string]: unknown;
}

const items: TestItem[] = [
  { id: '1', name: 'Milk', category: 'Dairy', status: 'Active' },
  { id: '2', name: 'Cheese', category: 'Dairy', status: 'Active' },
  { id: '3', name: 'Rice', category: 'Grocery', status: 'Inactive' },
  { id: '4', name: 'Sugar', category: 'Grocery', status: 'Active' },
  { id: '5', name: 'Bread', category: 'Bakery', status: 'Inactive' },
];

describe('useSearchFilter', () => {
  it('returns all items when no search or filters', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name']));
    expect(result.current.filtered).toHaveLength(5);
    expect(result.current.activeFilterCount).toBe(0);
  });

  it('filters by search term across specified fields', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name']));
    act(() => result.current.setSearch('milk'));
    expect(result.current.filtered).toHaveLength(1);
    expect(result.current.filtered[0].name).toBe('Milk');
  });

  it('search is case-insensitive', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name']));
    act(() => result.current.setSearch('MILK'));
    expect(result.current.filtered).toHaveLength(1);
  });

  it('searches across multiple fields', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name', 'category']));
    act(() => result.current.setSearch('grocery'));
    expect(result.current.filtered).toHaveLength(2);
  });

  it('filters by category', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name'], [
      { key: 'category', label: 'Category', options: [{ value: 'Dairy', label: 'Dairy' }] },
    ]));
    act(() => result.current.setFilter('category', 'Dairy'));
    expect(result.current.filtered).toHaveLength(2);
    expect(result.current.activeFilterCount).toBe(1);
  });

  it('combines search and filter', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name'], [
      { key: 'category', label: 'Category', options: [{ value: 'Dairy', label: 'Dairy' }] },
    ]));
    act(() => result.current.setSearch('cheese'));
    act(() => result.current.setFilter('category', 'Dairy'));
    expect(result.current.filtered).toHaveLength(1);
    expect(result.current.activeFilterCount).toBe(2);
  });

  it('resetFilters clears both search and filters', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name']));
    act(() => result.current.setSearch('milk'));
    act(() => result.current.resetFilters());
    expect(result.current.filtered).toHaveLength(5);
    expect(result.current.search).toBe('');
    expect(result.current.activeFilterCount).toBe(0);
  });

  it('removing filter by setting to empty string', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name'], [
      { key: 'category', label: 'Category', options: [{ value: 'Dairy', label: 'Dairy' }] },
    ]));
    act(() => result.current.setFilter('category', 'Dairy'));
    expect(result.current.activeFilterCount).toBe(1);
    act(() => result.current.setFilter('category', 'All'));
    expect(result.current.activeFilterCount).toBe(0);
  });

  it('returns empty array when nothing matches', () => {
    const { result } = renderHook(() => useSearchFilter(items, ['name']));
    act(() => result.current.setSearch('xyznonexistent'));
    expect(result.current.filtered).toHaveLength(0);
  });

  it('works with empty items array', () => {
    const { result } = renderHook(() => useSearchFilter([], ['name']));
    expect(result.current.filtered).toHaveLength(0);
  });
});
