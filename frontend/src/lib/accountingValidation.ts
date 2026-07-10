import type { FiscalPeriod, JournalEntry, JournalLine } from './domain';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateJournalEntry(
  entry: JournalEntry,
  fiscalPeriods: FiscalPeriod[],
): ValidationResult {
  const errors: string[] = [];

  const totalDebit = entry.lines.reduce((s: number, l: JournalLine) => s + (l.debit || 0), 0);
  const totalCredit = entry.lines.reduce((s: number, l: JournalLine) => s + (l.credit || 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    errors.push(`Journal ${entry.id} is unbalanced: Dr ${totalDebit} ≠ Cr ${totalCredit}`);
  }

  if (totalDebit === 0 && totalCredit === 0) {
    errors.push(`Journal ${entry.id} has zero amounts on all lines`);
  }

  const period = fiscalPeriods.find((p: FiscalPeriod) =>
    entry.date >= p.startDate && entry.date <= p.endDate
  );
  if (period && period.status === 'Closed') {
    errors.push(`Cannot post to closed period "${period.label}" (${period.startDate} to ${period.endDate})`);
  }

  const emptyLines = entry.lines.filter((l: JournalLine) => !l.accountId);
  if (emptyLines.length > 0) {
    errors.push(`Journal ${entry.id} has lines with missing account`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateAccountBalance(
  debit: number,
  credit: number,
): ValidationResult {
  const errors: string[] = [];
  if (debit < 0) errors.push('Debit amount cannot be negative');
  if (credit < 0) errors.push('Credit amount cannot be negative');
  if (debit > 0 && credit > 0) {
    errors.push('A journal line cannot have both debit and credit');
  }
  return { valid: errors.length === 0, errors };
}

export function validateFiscalPeriod(
  startDate: string,
  endDate: string,
  existingPeriods: FiscalPeriod[],
): ValidationResult {
  const errors: string[] = [];
  if (startDate >= endDate) {
    errors.push('Period start date must be before end date');
  }
  for (const p of existingPeriods) {
    if (startDate <= p.endDate && endDate >= p.startDate) {
      errors.push(`Period overlaps with existing period "${p.label}"`);
    }
  }
  return { valid: errors.length === 0, errors };
}
