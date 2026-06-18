import { describe, it, expect } from 'vitest';
import {
  getStockStatus,
  canUseProFeature,
  permissionsForRole,
  roleCan,
} from '../store';
import { systemWorkspaceRoles, allPermissions } from '../domain';

describe('getStockStatus', () => {
  it('returns "Out of Stock" when stock is zero', () => {
    expect(getStockStatus(0, 5)).toBe('Out of Stock');
  });

  it('returns "Out of Stock" when stock is negative', () => {
    expect(getStockStatus(-1, 5)).toBe('Out of Stock');
  });

  it('returns "Low Stock" when stock is at reorder level', () => {
    expect(getStockStatus(5, 5)).toBe('Low Stock');
  });

  it('returns "Low Stock" when stock is below reorder level', () => {
    expect(getStockStatus(3, 5)).toBe('Low Stock');
  });

  it('returns "In Stock" when stock is above reorder level', () => {
    expect(getStockStatus(10, 5)).toBe('In Stock');
  });

  it('handles zero reorder level with positive stock', () => {
    expect(getStockStatus(1, 0)).toBe('In Stock');
  });

  it('handles very large stock values', () => {
    expect(getStockStatus(999999, 5)).toBe('In Stock');
  });
});

describe('canUseProFeature', () => {
  it('returns true for "pro" plan', () => {
    expect(canUseProFeature('pro')).toBe(true);
  });

  it('returns false for "free" plan', () => {
    expect(canUseProFeature('free')).toBe(false);
  });
});

describe('permissionsForRole', () => {
  it('returns all permissions for Owner role', () => {
    const perms = permissionsForRole(systemWorkspaceRoles, 'Owner');
    expect(perms).toEqual(allPermissions);
  });

  it('returns correct permissions for Staff role', () => {
    const perms = permissionsForRole(systemWorkspaceRoles, 'Staff');
    expect(perms).toContain('sales.create');
    expect(perms).not.toContain('sales.delete');
    expect(perms).not.toContain('billing.manage');
  });

  it('returns only view permissions for Viewer role', () => {
    const perms = permissionsForRole(systemWorkspaceRoles, 'Viewer');
    expect(perms.length).toBeGreaterThan(0);
    for (const perm of perms) {
      expect(perm.endsWith('.view')).toBe(true);
    }
  });

  it('returns empty array for unknown role', () => {
    const perms = permissionsForRole(systemWorkspaceRoles, 'UnknownRole');
    expect(perms).toEqual([]);
  });

  it('returns empty array for empty role definitions', () => {
    const perms = permissionsForRole([], 'Owner');
    expect(perms).toEqual([]);
  });
});

describe('roleCan', () => {
  it('Owner can do anything', () => {
    expect(roleCan(systemWorkspaceRoles, 'Owner', 'account.delete')).toBe(true);
    expect(roleCan(systemWorkspaceRoles, 'Owner', 'billing.manage')).toBe(true);
    expect(roleCan(systemWorkspaceRoles, 'Owner', 'settings.manage')).toBe(true);
  });

  it('Staff cannot manage billing', () => {
    expect(roleCan(systemWorkspaceRoles, 'Staff', 'billing.manage')).toBe(false);
  });

  it('Viewer cannot create sales', () => {
    expect(roleCan(systemWorkspaceRoles, 'Viewer', 'sales.create')).toBe(false);
  });

  it('Manager can manage expenses', () => {
    expect(roleCan(systemWorkspaceRoles, 'Manager', 'expenses.manage')).toBe(true);
  });

  it('returns false for unknown role', () => {
    expect(roleCan(systemWorkspaceRoles, 'Ghost', 'dashboard.view')).toBe(false);
  });
});
