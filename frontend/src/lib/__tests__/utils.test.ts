import { describe, it, expect } from 'vitest';
import {
  cn,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatCompactCurrency,
  toTitleCase,
  toCsv,
  safeDate,
  daysBetween,
} from '../utils';

describe('cn (className utility)', () => {
  it('merges class names correctly', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('handles conditional classes', () => {
    expect(cn('base', false && 'hidden', 'visible')).toBe('base visible');
  });

  it('handles undefined and null values', () => {
    expect(cn('a', undefined, null, 'b')).toBe('a b');
  });

  it('handles empty inputs', () => {
    expect(cn()).toBe('');
  });

  it('merges Tailwind classes correctly (removes conflicts)', () => {
    expect(cn('px-4', 'px-2')).toBe('px-2');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });
});

describe('formatCurrency', () => {
  it('formats NPR currency correctly', () => {
    const result = formatCurrency(1500, 'NPR');
    // jsdom uses en-US fallback for en-NP locale, so we check for NPR prefix and comma-separated value
    expect(result).toMatch(/NPR/);
    expect(result).toMatch(/1,?500/);
  });

  it('handles zero', () => {
    const result = formatCurrency(0, 'NPR');
    expect(result).toMatch(/NPR\s*0/);
  });

  it('handles negative values', () => {
    const result = formatCurrency(-500, 'NPR');
    expect(result).toMatch(/-/);
    expect(result).toMatch(/500/);
  });

  it('handles large numbers with comma separators', () => {
    const result = formatCurrency(10000000, 'NPR');
    expect(result).toMatch(/NPR/);
    expect(result).toMatch(/10,?000,?000/);
  });

  it('defaults to NPR when no currency specified', () => {
    const result = formatCurrency(100);
    expect(result).toContain('NPR');
  });

  it('handles decimal amounts (rounded to integer)', () => {
    const result = formatCurrency(1500.50, 'NPR');
    expect(result).toMatch(/NPR/);
    // maximumFractionDigits: 0 rounds 1500.50 to 1501
    expect(result).toMatch(/1,?501/);
  });

  it('handles maximum safe integer gracefully', () => {
    const result = formatCurrency(9007199254740991, 'NPR');
    expect(result).toMatch(/NPR/);
  });
});

describe('formatNumber', () => {
  it('formats with comma separators', () => {
    expect(formatNumber(1000)).toBe('1,000');
    expect(formatNumber(1000000)).toBe('1,000,000');
  });

  it('handles zero', () => {
    expect(formatNumber(0)).toBe('0');
  });

  it('handles negative numbers', () => {
    expect(formatNumber(-5000)).toBe('-5,000');
  });
});

describe('formatPercent', () => {
  it('formats positive percentage', () => {
    expect(formatPercent(15.5)).toBe('+15.5%');
  });

  it('formats negative percentage', () => {
    expect(formatPercent(-3.2)).toBe('-3.2%');
  });

  it('handles zero', () => {
    expect(formatPercent(0)).toBe('+0.0%');
  });

  it('formats decimal values with one decimal place', () => {
    expect(formatPercent(7.89)).toBe('+7.9%');
  });
});

describe('formatCompactCurrency', () => {
  it('formats thousands as K', () => {
    const result = formatCompactCurrency(5000);
    expect(result).toMatch(/5K/);
  });

  it('formats millions as M', () => {
    const result = formatCompactCurrency(2500000);
    expect(result).toMatch(/2\.5M/);
  });

  it('formats small values as regular currency', () => {
    const result = formatCompactCurrency(500);
    expect(result).toMatch(/NPR/);
    expect(result).toMatch(/500/);
  });

  it('handles zero', () => {
    const result = formatCompactCurrency(0);
    expect(result).toMatch(/NPR/);
    expect(result).toMatch(/0/);
  });

  it('handles edge case around 1000 boundary', () => {
    const justBelow = formatCompactCurrency(999);
    expect(justBelow).toMatch(/NPR/);
    const justAbove = formatCompactCurrency(1000);
    expect(justAbove).toMatch(/K/);
  });

  it('handles negative values', () => {
    const result = formatCompactCurrency(-5000);
    expect(result).toMatch(/K/);
  });
});

describe('toTitleCase', () => {
  it('converts lowercase to title case', () => {
    expect(toTitleCase('hello world')).toBe('Hello World');
  });

  it('handles mixed case', () => {
    expect(toTitleCase('hELLO WoRLD')).toBe('Hello World');
  });

  it('handles single word', () => {
    expect(toTitleCase('dashboard')).toBe('Dashboard');
  });

  it('handles empty string', () => {
    expect(toTitleCase('')).toBe('');
  });
});

describe('toCsv', () => {
  it('converts rows to CSV string', () => {
    const rows = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ];
    const csv = toCsv(rows);
    expect(csv).toContain('name,age');
    expect(csv).toContain('Alice,30');
    expect(csv).toContain('Bob,25');
  });

  it('escapes commas and quotes in values', () => {
    const rows = [{ name: 'Smith, John', note: 'He said "hello"' }];
    const csv = toCsv(rows);
    expect(csv).toContain('"Smith, John"');
    expect(csv).toContain('"He said ""hello"""');
  });

  it('handles empty array', () => {
    expect(toCsv([])).toBe('');
  });

  it('handles null and undefined values', () => {
    const rows = [{ name: 'Test', value: null, empty: undefined }];
    const csv = toCsv(rows);
    expect(csv).toContain('Test,,');
  });

  it('uses custom headers when provided', () => {
    const rows = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ];
    const h = { name: 'Name', age: 'Age (years)' };
    const csv = toCsv(rows, h);
    expect(csv).toContain('Name,Age (years)');
    expect(csv).toContain('Alice,30');
    expect(csv).toContain('Bob,25');
  });

  it('falls back to data keys for unmapped columns', () => {
    const rows = [{ firstName: 'Alice', lastName: 'Smith' }];
    const h = { firstName: 'First Name' };
    const csv = toCsv(rows, h);
    expect(csv).toContain('First Name,lastName');
    expect(csv).toContain('Alice,Smith');
  });
});

describe('safeDate', () => {
  it('parses valid date string', () => {
    const date = safeDate('2026-06-01');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(5); // 0-indexed
    expect(date.getDate()).toBe(1);
  });

  it('returns current date for invalid input', () => {
    const date = safeDate('not-a-date');
    expect(date.getTime()).toBeGreaterThan(0); // Should be a valid date (today)
  });

  it('handles empty string', () => {
    const date = safeDate('');
    expect(date.getTime()).toBeGreaterThan(0);
  });
});

describe('daysBetween', () => {
  it('calculates days between two dates', () => {
    expect(daysBetween('2026-06-01', '2026-06-10')).toBe(9);
  });

  it('returns at least 1 for same day', () => {
    expect(daysBetween('2026-06-01', '2026-06-01')).toBe(1);
  });

  it('handles dates in different months', () => {
    expect(daysBetween('2026-01-01', '2026-02-01')).toBe(31);
  });
});
