import { describe, it, expect } from 'vitest';
import {
  allPermissions,
  permissionCatalog,
  systemWorkspaceRoles,
  planLimits,
  emptySettings,
} from '../domain';

describe('Permission Catalog', () => {
  it('contains all defined permission keys', () => {
    const expectedKeys = [
      'dashboard.view',
      'sales.view',
      'sales.create',
      'sales.update',
      'sales.delete',
      'parties.view',
      'parties.manage',
      'purchases.view',
      'purchases.manage',
      'expenses.view',
      'expenses.manage',
      'customers.view',
      'customers.manage',
      'inventory.view',
      'inventory.manage',
      'cashbank.view',
      'cashbank.manage',
      'accounting.view',
      'analytics.view',
      'reports.view',
      'reports.generate',
      'documents.view',
      'documents.manage',
      'reminders.manage',
      'sync.manage',
      'team.view',
      'users.invite',
      'users.manage',
      'roles.manage',
      'billing.manage',
      'settings.manage',
      'manufacturing.view',
      'manufacturing.manage',
      'account.delete',
    ];

    expect(allPermissions).toEqual(expect.arrayContaining(expectedKeys));
    expect(allPermissions.length).toBe(expectedKeys.length);
  });

  it('each permission has a unique key', () => {
    const keys = permissionCatalog.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('each permission has label, area, and description', () => {
    for (const permission of permissionCatalog) {
      expect(permission.label).toBeTruthy();
      expect(permission.area).toBeTruthy();
      expect(permission.description).toBeTruthy();
    }
  });

  it('all permissions in allPermissions exist in catalog', () => {
    const catalogKeys = new Set(permissionCatalog.map((p) => p.key));
    for (const key of allPermissions) {
      expect(catalogKeys.has(key)).toBe(true);
    }
  });
});

describe('System Workspace Roles', () => {
  it('contains all four system roles', () => {
    const roleNames = systemWorkspaceRoles.map((r) => r.name);
    expect(roleNames).toContain('Owner');
    expect(roleNames).toContain('Manager');
    expect(roleNames).toContain('Staff');
    expect(roleNames).toContain('Viewer');
  });

  it('all system roles are marked as systemRole', () => {
    for (const role of systemWorkspaceRoles) {
      expect(role.systemRole).toBe(true);
    }
  });

  it('Owner has all permissions', () => {
    const owner = systemWorkspaceRoles.find((r) => r.name === 'Owner');
    expect(owner?.permissions).toEqual(allPermissions);
  });

  it('Viewer has no management permissions', () => {
    const viewer = systemWorkspaceRoles.find((r) => r.name === 'Viewer');
    const viewerPermissions = viewer?.permissions ?? [];
    const managePermissions = viewerPermissions.filter((p) => p.endsWith('.manage'));
    expect(managePermissions.length).toBe(0);
  });

  it('Staff has sales.create but not sales.update or sales.delete', () => {
    const staff = systemWorkspaceRoles.find((r) => r.name === 'Staff');
    expect(staff?.permissions).toContain('sales.create');
    expect(staff?.permissions).not.toContain('sales.update');
    expect(staff?.permissions).not.toContain('sales.delete');
  });

  it('each role has unique name and id', () => {
    const names = systemWorkspaceRoles.map((r) => r.name);
    const ids = systemWorkspaceRoles.map((r) => r.id);
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('Plan Limits', () => {
  it('free plan has 100 sales entries limit', () => {
    expect(planLimits.free.salesEntries).toBe(100);
  });

  it('free plan has 50 customer profiles limit', () => {
    expect(planLimits.free.customerProfiles).toBe(50);
  });

  it('free plan has 20 products limit', () => {
    expect(planLimits.free.products).toBe(20);
  });

  it('free plan has 1 team seat', () => {
    expect(planLimits.free.teamSeats).toBe(1);
  });

  it('all limits for free plan are positive numbers', () => {
    expect(planLimits.free.salesEntries).toBeGreaterThan(0);
    expect(planLimits.free.customerProfiles).toBeGreaterThan(0);
    expect(planLimits.free.products).toBeGreaterThan(0);
    expect(planLimits.free.teamSeats).toBeGreaterThan(0);
  });

  it('starter plan has 500 sales entries limit', () => {
    expect(planLimits.starter.salesEntries).toBe(500);
  });

  it('professional plan has unlimited (-1) entries', () => {
    expect(planLimits.professional.salesEntries).toBe(-1);
  });

  it('enterprise plan has unlimited (-1) entries', () => {
    expect(planLimits.enterprise.salesEntries).toBe(-1);
  });

  it('pro (backward compat) matches professional limits', () => {
    expect(planLimits.pro.salesEntries).toBe(planLimits.professional.salesEntries);
    expect(planLimits.pro.teamSeats).toBe(planLimits.professional.teamSeats);
  });
});

describe('Empty Settings Defaults', () => {
  it('defaults to NPR currency', () => {
    expect(emptySettings.currency).toBe('NPR');
  });

  it('defaults to English language', () => {
    expect(emptySettings.language).toBe('en');
  });

  it('defaults to Asia/Kathmandu timezone', () => {
    expect(emptySettings.timezone).toBe('Asia/Kathmandu');
  });

  it('defaults to Cash payment method', () => {
    expect(emptySettings.defaultPaymentMethod).toBe('Cash');
  });

  it('defaults to 13% tax rate (Nepal VAT)', () => {
    expect(emptySettings.taxRate).toBe(13);
  });

  it('defaults to RP invoice prefix', () => {
    expect(emptySettings.invoicePrefix).toBe('RP');
  });

  it('has a non-empty receipt footer', () => {
    expect(emptySettings.receiptFooter.length).toBeGreaterThan(0);
  });

  it('has low stock alerts enabled by default', () => {
    expect(emptySettings.lowStockAlerts).toBe(true);
  });

  it('has compact tables disabled by default', () => {
    expect(emptySettings.compactTables).toBe(false);
  });
});
