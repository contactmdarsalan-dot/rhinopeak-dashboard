import { describe, it, expect } from 'vitest';
import { reverseJournalEntry } from '../store/slices/dataSlice';
import type { JournalEntry } from '../domain';

describe('reverseJournalEntry', () => {
  const baseEntry: JournalEntry = {
    id: 'JRN-001-xxxx',
    date: '2026-06-01',
    source: 'Sale',
    sourceId: 'ORD-001',
    memo: 'Sale to Customer ABC - Rs 1000',
    locked: false,
    createdBy: 'Test User',
    createdAt: '2026-06-01, 10:00:00',
    lines: [
      { accountId: 'acct-cash', accountName: 'Cash / Bank', debit: 1000, credit: 0 },
      { accountId: 'acct-sales', accountName: 'Sales Revenue', debit: 0, credit: 1000 },
    ],
  };

  it('swaps debit and credit on each line', () => {
    const result = reverseJournalEntry(baseEntry, 'Refund');
    expect(result.lines[0].debit).toBe(0);
    expect(result.lines[0].credit).toBe(1000);
    expect(result.lines[1].debit).toBe(1000);
    expect(result.lines[1].credit).toBe(0);
  });

  it('prefixes memo with REVERSAL and reason', () => {
    const result = reverseJournalEntry(baseEntry, 'Refund');
    expect(result.memo).toContain('REVERSAL: Refund');
    expect(result.memo).toContain(baseEntry.memo);
  });

  it('preserves source and sourceId', () => {
    const result = reverseJournalEntry(baseEntry, 'Void');
    expect(result.source).toBe('Sale');
    expect(result.sourceId).toBe('ORD-001');
  });

  it('is unlocked', () => {
    const result = reverseJournalEntry(baseEntry, 'Void');
    expect(result.locked).toBe(false);
  });

  it('generates a new JRN id', () => {
    const result = reverseJournalEntry(baseEntry, 'Void');
    expect(result.id).toMatch(/^JRN-/);
    expect(result.id).not.toBe(baseEntry.id);
  });

  it('handles empty lines array', () => {
    const empty = { ...baseEntry, lines: [] };
    const result = reverseJournalEntry(empty, 'Void');
    expect(result.lines).toEqual([]);
  });

  it('handles multiple lines with mixed debits/credits', () => {
    const multi: JournalEntry = {
      ...baseEntry,
      lines: [
        { accountId: 'acct-cash', accountName: 'Cash', debit: 500, credit: 0 },
        { accountId: 'acct-ar', accountName: 'AR', debit: 300, credit: 0 },
        { accountId: 'acct-sales', accountName: 'Sales', debit: 0, credit: 800 },
      ],
    };
    const result = reverseJournalEntry(multi, 'Reverse');
    expect(result.lines[0]).toEqual({ accountId: 'acct-cash', accountName: 'Cash', debit: 0, credit: 500 });
    expect(result.lines[1]).toEqual({ accountId: 'acct-ar', accountName: 'AR', debit: 0, credit: 300 });
    expect(result.lines[2]).toEqual({ accountId: 'acct-sales', accountName: 'Sales', debit: 800, credit: 0 });
  });

  it('sets reversal date to today', () => {
    const today = new Date().toISOString().slice(0, 10);
    const result = reverseJournalEntry(baseEntry, 'Refund');
    expect(result.date).toBe(today);
  });

  it('preserves createdBy from original', () => {
    const result = reverseJournalEntry(baseEntry, 'Refund');
    expect(result.createdBy).toBe('Test User');
  });
});
