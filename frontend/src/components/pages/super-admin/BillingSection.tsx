'use client';
import { AlertTriangle, Banknote, Building2, RefreshCcw, Search, Trash2 } from 'lucide-react';
import { useState, useMemo } from 'react';
import type { PlatformBootstrap, PlatformSession } from '@/lib/api';
import type { PlatformOrgStatus, PlanType } from '@/lib/domain';
import { Button, ProgressBar, Badge, controlStyle } from '@/components/ui/Primitives';
import { formatCurrency } from '@/lib/utils';
import { orgTone, planOptions, orgStatuses, initials } from './types';

interface BillingSectionProps {
  bootstrap: PlatformBootstrap;
  session: PlatformSession;
  canManageTenants: boolean;
  isSubmitting: boolean;
  isRefreshing: boolean;
  onRefresh: (msg?: string) => void;
  onUpdateOrg: (orgId: string, patch: { plan?: PlanType; status?: PlatformOrgStatus }) => Promise<void>;
  onDeleteOrg: (orgId: string, orgName: string) => void;
}

export function BillingSection({
  bootstrap, session, canManageTenants, isSubmitting, isRefreshing,
  onRefresh, onUpdateOrg, onDeleteOrg,
}: BillingSectionProps) {
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatus, setTenantStatus] = useState<'All' | PlatformOrgStatus>('All');
  const [tenantPlan, setTenantPlan] = useState<'All' | PlanType>('All');

  const organizations = bootstrap.organizations ?? [];
  const metrics = bootstrap.metrics ?? { mrr: 0, arr: 0, tenants: 0, expiredTenants: 0 };

  const planSummary = useMemo(() => {
    const planTypes: PlanType[] = ['free', 'starter', 'professional', 'enterprise'];
    return planTypes.map((plan) => {
      const tenants = organizations.filter((org) => org.plan === plan);
      return {
        plan,
        tenants: tenants.length,
        mrr: tenants.reduce((sum, org) => sum + org.mrr, 0),
        users: tenants.reduce((sum, org) => sum + org.users, 0),
      };
    });
  }, [organizations]);

  const filteredOrgs = useMemo(() => {
    const query = tenantSearch.toLowerCase();
    return organizations
      .filter((org) => tenantStatus === 'All' || org.status === tenantStatus)
      .filter((org) => tenantPlan === 'All' || org.plan === tenantPlan)
      .filter((org) => (
        (org.name ?? '').toLowerCase().includes(query) ||
        (org.owner ?? '').toLowerCase().includes(query) ||
        (org.email ?? '').toLowerCase().includes(query)
      ))
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  }, [organizations, tenantPlan, tenantSearch, tenantStatus]);

  const tenantToolbar = (
    <div className="platform-toolbar" style={{ flexWrap: 'wrap', gap: 6 }}>
      <label className="platform-search" style={{ flex: '1 1 180px' }}>
        <Search size={14} color="var(--text-muted)" />
        <input value={tenantSearch} onChange={(e) => setTenantSearch(e.target.value)} placeholder="Search tenants" />
      </label>
      <select value={tenantPlan} onChange={(e) => setTenantPlan(e.target.value as 'All' | PlanType)} style={{ ...controlStyle, width: 100 }}>
        {['All', 'free', 'pro'].map((item) => <option key={item}>{item}</option>)}
      </select>
      <select value={tenantStatus} onChange={(e) => setTenantStatus(e.target.value as 'All' | PlatformOrgStatus)} style={{ ...controlStyle, width: 120 }}>
        {orgStatuses.map((item) => <option key={item}>{item}</option>)}
      </select>
    </div>
  );

  return (
    <>
      <div className="platform-page-heading">
        <div>
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Billing</p>
          <h1>Plans, subscriptions, and revenue</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>Keep plan assignment and tenant status aligned before automated billing is connected.</p>
        </div>
        <Button variant="secondary" onClick={() => onRefresh()} disabled={isRefreshing}><RefreshCcw size={14} /> Refresh</Button>
      </div>

      <div className="platform-grid">
        {planSummary.map((item) => (
          <div className="platform-span-4" key={item.plan}>
            <article className="platform-kpi">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <p className="platform-kpi-label">{item.plan} plan</p>
                <Banknote size={18} color={item.plan === 'pro' ? 'var(--accent)' : 'var(--info)'} />
              </div>
              <div>
                <p className="platform-kpi-value" style={{ color: item.plan === 'pro' ? 'var(--accent)' : 'var(--info)' }}>{formatCurrency(item.mrr)}</p>
                <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>{item.tenants} tenants, {item.users} users</p>
              </div>
            </article>
          </div>
        ))}
        <div className="platform-span-4">
          <article className="platform-kpi">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <p className="platform-kpi-label">Expired</p>
              <AlertTriangle size={18} color={metrics.expiredTenants ? 'var(--danger)' : 'var(--success)'} />
            </div>
            <div>
              <p className="platform-kpi-value" style={{ color: metrics.expiredTenants ? 'var(--danger)' : 'var(--success)' }}>{metrics.expiredTenants}</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>Expired subscriptions</p>
            </div>
          </article>
        </div>
      </div>

      <section className="platform-panel">
        <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 800 }}>Tenant billing</p>
            <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>Assign plan and status per tenant</p>
          </div>
          {tenantToolbar}
        </div>
        <div className="platform-table-wrap">
          <table className="platform-table">
            <thead>
              <tr>
                <th>Tenant</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Revenue</th>
                <th>Health</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrgs.map((org) => (
                <tr key={org.id}>
                  <td data-label="Tenant">
                    <div className="platform-entity">
                      <span className="platform-avatar">{initials(org.name)}</span>
                      <div>
                        <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{org.name}</p>
                        <p className="platform-muted" style={{ fontSize: 12 }}>{org.owner || 'No owner'}{org.email ? ` - ${org.email}` : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td data-label="Plan">
                    {canManageTenants ? (
                      <select value={org.plan} disabled={isSubmitting} onChange={(e) => onUpdateOrg(org.id, { plan: e.target.value as PlanType })} style={{ ...controlStyle, minHeight: 32, width: 96, padding: '5px 8px' }}>
                        {planOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    ) : (
                      <Badge tone="info">{org.plan}</Badge>
                    )}
                  </td>
                  <td data-label="Status">
                    {canManageTenants ? (
                      <select value={org.status} disabled={isSubmitting} onChange={(e) => onUpdateOrg(org.id, { status: e.target.value as PlatformOrgStatus })} style={{ ...controlStyle, minHeight: 32, width: 120, padding: '5px 8px' }}>
                        {orgStatuses.filter((s) => s !== 'All').map((item) => <option key={item}>{item}</option>)}
                      </select>
                    ) : (
                      <Badge tone={orgTone(org.status)}>{org.status}</Badge>
                    )}
                  </td>
                  <td data-label="Revenue" style={{ minWidth: 140 }}>
                    <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{formatCurrency(org.mrr)}</p>
                    <p className="platform-muted" style={{ fontSize: 12 }}>{org.subscriptionStatus ?? 'trial'} subscription</p>
                  </td>
                  <td data-label="Health" style={{ minWidth: 140 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Badge tone={orgTone(org.status)}>{org.healthScore}</Badge>
                      <ProgressBar value={org.healthScore} tone={org.healthScore < 55 ? 'danger' : org.healthScore < 75 ? 'warning' : 'success'} />
                    </div>
                  </td>
                  <td data-label="Actions">
                    <Button variant="danger" disabled={!canManageTenants || isSubmitting} onClick={() => onDeleteOrg(org.id, org.name)}>
                      <Trash2 size={14} /> Delete
                    </Button>
                  </td>
                </tr>
              ))}
              {!filteredOrgs.length && (
                <tr>
                  <td colSpan={6}>
                    <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
                      <Building2 size={28} color="var(--text-muted)" />
                      <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>No matching tenants</p>
                      <p style={{ fontSize: 13, marginTop: 4 }}>Try a different search, plan, or status filter.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
