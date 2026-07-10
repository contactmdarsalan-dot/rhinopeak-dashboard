import { describe, it, expect } from 'vitest';
import {
  type Annex5Response,
  type Annex5Schedule,
  type Annex5Summary,
  type Annex6Response,
  type Annex6Part1,
  type Annex6Part2,
  type Annex6Part3Entry,
  type Annex6Part4Entry,
  type Annex6Part5,
  type ControlAccountValidationResponse,
  type ControlAccountValidationResult,
  type ExpiringBatchInfo,
  type ExpiringBatchesResponse,
} from '../domain';

describe('Annex 5 Response Types', () => {
  it('valid Annex5Response has all required fields', () => {
    const resp: Annex5Response = {
      reportType: 'Annex5',
      fiscalYear: '2081/2082',
      month: 1,
      monthName: 'Baisakh',
      nepaliMonth: 'Baisakh',
      generatedAt: '2026-07-06T00:00:00Z',
      pan: '123456789',
      scheduleA: { entries: [], count: 0, totalTaxable: 0, totalVAT: 0, totalAmount: 0 },
      scheduleB: { entries: [], count: 0, totalTaxable: 0, totalVAT: 0, totalAmount: 0 },
      summary: { outputVAT: 0, inputVAT: 0, netVATPayable: 0, totalSales: 0, totalPurchases: 0, vatRatio: 0 },
      isBalanced: true,
    };
    expect(resp.fiscalYear).toBe('2081/2082');
    expect(resp.month).toBe(1);
    expect(resp.summary.netVATPayable).toBe(0);
  });

  it('Annex5Schedule holds transaction entries', () => {
    const schedule: Annex5Schedule = {
      entries: [
        {
          invoiceNo: 'INV-001',
          memo: 'Test Buyer',
          taxableAmount: 1000,
          vatAmount: 130,
          totalAmount: 1130,
        },
      ],
      count: 1,
      totalTaxable: 1000,
      totalVAT: 130,
      totalAmount: 1130,
    };
    expect(schedule.entries).toHaveLength(1);
    expect(schedule.totalVAT).toBe(130);
  });

  it('empty Annex5Schedule has zero totals', () => {
    const schedule: Annex5Schedule = { entries: [], count: 0, totalTaxable: 0, totalVAT: 0, totalAmount: 0 };
    expect(schedule.totalTaxable).toBe(0);
  });
});

describe('Annex 6 Response Types', () => {
  const part1: Annex6Part1 = { businessName: 'Test Co', pan: '123', vatRegNo: '123456', companyRegNo: 'CR-001', address: 'Kathmandu', phone: '9800000000', email: 'test@co.com', businessType: 'Retail' };
  const part2: Annex6Part2 = { totalRevenue: 120000, totalExpenses: 90000, grossProfit: 30000, netProfit: 25000, totalAssets: 200000, totalLiabilities: 100000, totalEquity: 100000, isBalanced: true };
  const part3: Annex6Part3Entry[] = [{ category: 'Sales', count: 1, totalDebit: 120000, totalCredit: 15600 }];
  const part4: Annex6Part4Entry[] = [{ partyName: 'Related Co', pan: '123456', totalTransactionAmount: 10000, relationship: 'Subsidiary' }];
  const part5: Annex6Part5 = { totalRevenue: 120000, taxableIncome: 25000, applicableTaxRate: 0.25, estimatedTaxLiability: 6250, notes: 'No notes' };

  it('constructs valid Annex6Response', () => {
    const resp: Annex6Response = { reportType: 'Annex6', fiscalYear: '2081/2082', nepaliFiscalYear: '2081/2082', generatedAt: '2026-07-06T00:00:00Z', pan: '123', part1, part2, part3, part4, part5, totalTransactions: 1, status: 'completed' };
    expect(resp.fiscalYear).toBe('2081/2082');
    expect(resp.part1.businessName).toBe('Test Co');
    expect(resp.part5.estimatedTaxLiability).toBe(6250);
  });

  it('part2 gross profit equals income minus expenses', () => {
    expect(part2.grossProfit).toBe(part2.totalRevenue - part2.totalExpenses);
  });

  it('part3 entries have positive totals', () => {
    for (const entry of part3) {
      expect(entry.totalDebit).toBeGreaterThan(0);
    }
  });

  it('part4 entries have relationship', () => {
    for (const entry of part4) {
      expect(entry.relationship).toBeTruthy();
    }
  });
});

describe('Control Account Validation Types', () => {
  it('result shows difference between sub-ledger and GL', () => {
    const result: ControlAccountValidationResult = { accountName: 'Accounts Receivable', subLedgerTotal: 50000, glBalance: 52000, difference: -2000 };
    expect(result.difference).toBe(result.subLedgerTotal - result.glBalance);
  });

  it('response indicates valid when all diffs are zero', () => {
    const resp: ControlAccountValidationResponse = {
      valid: true,
      results: [
        { accountName: 'AR', subLedgerTotal: 10000, glBalance: 10000, difference: 0 },
        { accountName: 'AP', subLedgerTotal: 5000, glBalance: 5000, difference: 0 },
      ],
      errors: [],
    };
    expect(resp.valid).toBe(true);
    expect(resp.errors).toHaveLength(0);
  });

  it('response has errors array', () => {
    const resp: ControlAccountValidationResponse = {
      valid: false,
      results: [],
      errors: ['Failed to fetch sub-ledger for account AP'],
    };
    expect(resp.valid).toBe(false);
    expect(resp.errors).toContain('Failed to fetch sub-ledger for account AP');
  });
});

describe('Expiring Batch Types', () => {
  it('ExpiringBatchesResponse contains batch array', () => {
    const resp: ExpiringBatchesResponse = {
      expiringBatches: [
        { productId: 'P1', productName: 'Milk', batchNo: 'B001', batchId: 'batch-1', expiryDate: '2026-07-01', quantity: 50, daysUntilExpiry: 14 },
        { productId: 'P2', productName: 'Cheese', batchNo: 'B002', batchId: 'batch-2', expiryDate: '2026-06-20', quantity: 20, daysUntilExpiry: 3 },
      ],
      total: 2,
    };
    expect(resp.expiringBatches).toHaveLength(2);
  });

  it('batch with <=7 days shows urgent status', () => {
    const urgent: ExpiringBatchInfo = { productId: 'P1', productName: 'Milk', batchNo: 'B001', batchId: 'batch-1', expiryDate: '2026-06-20', quantity: 50, daysUntilExpiry: 5 };
    expect(urgent.daysUntilExpiry).toBeLessThanOrEqual(7);
  });

  it('expired batch has negative or zero daysUntilExpiry', () => {
    const expired: ExpiringBatchInfo = { productId: 'P1', productName: 'Milk', batchNo: 'B001', batchId: 'batch-1', expiryDate: '2026-05-01', quantity: 10, daysUntilExpiry: -5 };
    expect(expired.daysUntilExpiry).toBeLessThanOrEqual(0);
  });
});
