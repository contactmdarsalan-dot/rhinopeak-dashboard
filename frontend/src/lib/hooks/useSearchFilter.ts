'use client';
import { useMemo, useState } from 'react';

export interface FilterOption {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

export function useSearchFilter<T extends Record<string, unknown>>(
  items: T[],
  searchFields: (keyof T)[],
  filters?: FilterOption[]
) {
  const [search, setSearch] = useState('');
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});

  const setFilter = (key: string, value: string) => {
    setActiveFilters(prev => {
      if (value === '' || value === 'All') {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: value };
    });
  };

  const resetFilters = () => {
    setSearch('');
    setActiveFilters({});
  };

  const filtered = useMemo(() => {
    let result = items;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(item =>
        searchFields.some(field => {
          const val = item[field];
          return val != null && String(val).toLowerCase().includes(q);
        })
      );
    }

    for (const [key, value] of Object.entries(activeFilters)) {
      if (value && value !== 'All') {
        result = result.filter(item => String(item[key] ?? '') === value);
      }
    }

    return result;
  }, [items, search, activeFilters, searchFields]);

  const activeFilterCount = Object.keys(activeFilters).length + (search.trim() ? 1 : 0);

  return {
    search,
    setSearch,
    activeFilters,
    setFilter,
    resetFilters,
    filtered,
    activeFilterCount,
  };
}
