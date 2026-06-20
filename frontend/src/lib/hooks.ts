import { useState, useEffect, useRef, useMemo, useCallback, type SetStateAction, type Dispatch, type DependencyList } from 'react';
import { useAppStore } from '@/lib/store';
import { planLimits } from '@/lib/domain';

export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useSearch<T>(
  items: T[],
  fields: (keyof T)[],
  initial = '',
  debounceMs = 250,
) {
  const [query, setQuery] = useState(initial);
  const debouncedQuery = useDebounce(query, debounceMs);
  const searchLower = debouncedQuery.toLowerCase();

  const filtered = useMemo(
    () => {
      if (!searchLower) return items;
      return items.filter((item) =>
        fields.some((field) => {
          const value = item[field];
          if (typeof value === 'string') return value.toLowerCase().includes(searchLower);
          if (typeof value === 'number') return String(value).includes(searchLower);
          if (Array.isArray(value)) return value.some((v) => String(v).toLowerCase().includes(searchLower));
          return false;
        }),
      );
    },
    [items, searchLower, fields],
  );

  return { query, setQuery, filtered, debouncedQuery };
}

export function usePagination<T>(items: T[], pageSize = 10) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  const clampedPage = Math.min(currentPage, totalPages);
  const startIndex = (clampedPage - 1) * pageSize;
  const paginatedItems = useMemo(
    () => items.slice(startIndex, startIndex + pageSize),
    [items, startIndex, pageSize],
  );

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  return {
    currentPage: clampedPage,
    setCurrentPage,
    totalPages,
    paginatedItems,
    startIndex,
    endIndex: Math.min(startIndex + pageSize, items.length),
    totalItems: items.length,
    hasNext: clampedPage < totalPages,
    hasPrev: clampedPage > 1,
    next: () => setCurrentPage((p) => Math.min(totalPages, p + 1)),
    prev: () => setCurrentPage((p) => Math.max(1, p - 1)),
    goTo: setCurrentPage,
  };
}

export function usePlanGate(feature: string, page: string) {
  const plan = useAppStore((s) => s.plan);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const canPro = plan === 'pro';

  const gate = useCallback(() => {
    if (!canPro) {
      setActivePage(page as never);
      return false;
    }
    return true;
  }, [canPro, page, setActivePage]);

  return { canPro, gate, plan };
}

export function useFreeLimit(key: keyof typeof planLimits, count: number) {
  const plan = useAppStore((s) => s.plan);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const limit = plan === 'pro' ? Infinity : planLimits[key];
  const isLimited = plan === 'free' && count >= limit;

  const checkLimit = useCallback(() => {
    if (isLimited) {
      setActivePage('billing' as never);
      return false;
    }
    return true;
  }, [isLimited, setActivePage]);

  return { limit, isLimited, checkLimit };
}

export function useKeyboardShortcut(key: string, handler: () => void, deps: DependencyList = []) {
  const stableHandler = useCallback(handler, deps);
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === key) {
        event.preventDefault();
        stableHandler();
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [key, stableHandler]);
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

export function useMemoCompare<T>(factory: () => T, deps: DependencyList, compare: (a: T, b: T) => boolean): T {
  const ref = useRef<{ value: T; deps: DependencyList }>(null as unknown as { value: T; deps: DependencyList });
  const value = useMemo(factory, deps);
  if (!ref.current || !compare(ref.current.value, value) || !deps.every((d, i) => Object.is(d, ref.current.deps[i]))) {
    ref.current = { value, deps };
  }
  return ref.current.value;
}

export function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);
  useEffect(() => { savedCallback.current = callback; });
  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

export function useSetState<S extends Record<string, unknown>>(initial: S): [S, (patch: Partial<S> | ((prev: S) => Partial<S>)) => void] {
  const [state, setState] = useState<S>(initial);
  const setPartial = useCallback((patch: Partial<S> | ((prev: S) => Partial<S>)) => {
    setState((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }));
  }, []);
  return [state, setPartial];
}

export interface SortConfig<T> {
  key: keyof T;
  direction: 'asc' | 'desc';
}

export function useSort<T>(items: T[], defaultKey: keyof T, defaultDir: 'asc' | 'desc' = 'asc') {
  const [sort, setSort] = useState<SortConfig<T>>({ key: defaultKey, direction: defaultDir });

  const sorted = useMemo(() => {
    const sortedItems = [...items];
    sortedItems.sort((a, b) => {
      const aVal = a[sort.key];
      const bVal = b[sort.key];
      let cmp = 0;
      if (typeof aVal === 'number' && typeof bVal === 'number') cmp = aVal - bVal;
      else if (typeof aVal === 'string' && typeof bVal === 'string') cmp = aVal.localeCompare(bVal);
      else cmp = String(aVal).localeCompare(String(bVal));
      return sort.direction === 'desc' ? -cmp : cmp;
    });
    return sortedItems;
  }, [items, sort]);

  const toggleSort = useCallback((key: keyof T) => {
    setSort((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  return { sorted, sort, toggleSort };
}
