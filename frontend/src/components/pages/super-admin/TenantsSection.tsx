'use client';
import { AlertTriangle, Building2, Download, RefreshCcw, Search, Trash2, UserPlus } from 'lucide-react';
import { useState, useMemo, type FormEvent } from 'react';
import { createPlatformOrganization, type PlatformBootstrap, type PlatformSession } from '@/lib/api';
import type { FeatureFlag, PlatformOrgStatus, PlanType, SupportPriority, SupportTicket } from '@/lib/domain';
import { usePlansQuery } from '@/lib/hooks/usePlatformQueries';
import { Button, Field, Modal, ProgressBar, Badge, controlStyle } from '@/components/ui/Primitives';
import { downloadCsv, formatCurrency, validateEmail } from '@/lib/utils';
import { orgTone, planOptions, orgStatuses, initials } from './types';

interface TenantsSectionProps {
  bootstrap: PlatformBootstrap;
  session: PlatformSession;
  dataMismatch: boolean;
  rawWorkspaceCount: number;
  displayedOrgCount: number;
  canManageTenants: boolean;
  isSubmitting: boolean;
  isRefreshing: boolean;
  onRefresh: (msg?: string) => void;
  onUpdateCache: (bootstrap: PlatformBootstrap) => void;
  onUpdateOrg: (orgId: string, patch: { plan?: PlanType; status?: PlatformOrgStatus }) => Promise<void>;
  onDeleteOrg: (orgId: string, orgName: string) => void;
  onError: (msg: string) => void;
  onMessage: (msg: string) => void;
}

export function TenantsSection({
  bootstrap, session, dataMismatch, rawWorkspaceCount, displayedOrgCount,
  canManageTenants, isSubmitting, isRefreshing, onRefresh, onUpdateCache,
  onUpdateOrg, onDeleteOrg, onError, onMessage,
}: TenantsSectionProps) {
  const [showCreateTenant, setShowCreateTenant] = useState(false);
  const [tenantBusinessName, setTenantBusinessName] = useState('');
  const [tenantOwnerName, setTenantOwnerName] = useState('');
  const [tenantOwnerEmail, setTenantOwnerEmail] = useState('');
  const [tenantPassword, setTenantPassword] = useState('');
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatus, setTenantStatus] = useState<'All' | PlatformOrgStatus>('All');
  const [tenantPlan, setTenantPlan] = useState<'All' | PlanType>('All');

  const plansQuery = usePlansQuery();
  const plans = plansQuery.data ?? [];

  const planSelectOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: Array<'All' | PlanType> = ['All'];
    for (const p of plans) {
      if (!seen.has(p.slug)) {
        seen.add(p.slug);
        options.push(p.slug as PlanType);
      }
    }
    if (!seen.has('free')) options.push('free');
    if (!seen.has('pro')) options.push('pro');
    return options;
  }, [plans]);

  const organizations = bootstrap.organizations ?? [];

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

  const exportRows = filteredOrgs.map((org) => ({
    id: org.id, name: org.name, owner: org.owner, email: org.email,
    plan: org.plan, status: org.status, mrr: org.mrr, users: org.users,
    salesEntries: org.salesEntries, healthScore: org.healthScore, lastSeen: org.lastSeen,
  }));

  const submitNewTenant = async (event: FormEvent) => {
    event.preventDefault();
    const emailError = validateEmail(tenantOwnerEmail);
    if (emailError) { onError(emailError); return; }
    onError('');
    try {
      const response = await createPlatformOrganization(session.accessToken, {
        businessName: tenantBusinessName,
        ownerName: tenantOwnerName,
        ownerEmail: tenantOwnerEmail,
        password: tenantPassword,
        plan: 'free',
        status: 'Trial',
      });
      onUpdateCache(response.bootstrap);
      setShowCreateTenant(false);
      setTenantBusinessName('');
      setTenantOwnerName('');
      setTenantOwnerEmail('');
      setTenantPassword('');
      onMessage(`${response.organization?.name ?? 'Tenant'} created.`);
    } catch (requestError) {
      onError(requestError instanceof Error ? requestError.message : 'Could not create tenant.');
    }
  };

  const tenantToolbar = (
    <div className="platform-toolbar" style={{ flexWrap: 'wrap', gap: 6 }}>
      <label className="platform-search" style={{ flex: '1 1 180px' }}>
        <Search size={14} color="var(--text-muted)" />
        <input value={tenantSearch} onChange={(e) => setTenantSearch(e.target.value)} placeholder="Search tenants" />
      </label>
      <select value={tenantPlan} onChange={(e) => setTenantPlan(e.target.value as 'All' | PlanType)} style={{ ...controlStyle, width: 100 }}>
        {planSelectOptions.map((item) => <option key={item}>{item}</option>)}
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
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Tenants</p>
          <h1>Manage tenant workspaces</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>Change tenant plan and lifecycle status from the owner portal.</p>
        </div>
        <div className="platform-toolbar" style={{ gap: 6 }}>
          {canManageTenants && <Button onClick={() => setShowCreateTenant(true)}><UserPlus size={14} /> Create tenant</Button>}
          <Button variant="secondary" onClick={() => downloadCsv('tenants.csv', exportRows)} disabled={!exportRows.length}><Download size={14} /> CSV</Button>
          <Button variant="secondary" onClick={() => onRefresh()} disabled={isRefreshing}><RefreshCcw size={14} /> Refresh</Button>
        </div>
      </div>

      {dataMismatch && (
        <div style={{ border: '1px solid var(--warning)', borderRadius: 8, padding: '10px 14px', background: 'color-mix(in srgb, var(--warning) 8%, transparent)', display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
          <AlertTriangle size={14} color="var(--warning)" />
          <span>DB has <strong>{rawWorkspaceCount}</strong> workspaces, showing <strong>{displayedOrgCount}</strong>. Click Sync to refresh or check Settings for discrepancies.</span>
        </div>
      )}

      <section className="platform-panel">
        <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 800 }}>Tenant directory</p>
            <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>{filteredOrgs.length} of {organizations.length} tenants shown</p>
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
                <th>Usage</th>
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
                  <td data-label="Usage" style={{ minWidth: 140 }}>
                    <p>{org.salesEntries} sales, {org.users} users</p>
                    <ProgressBar value={Math.min(100, org.salesEntries / 5)} tone={org.salesEntries > 450 ? 'warning' : 'accent'} />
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
                      <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>
                        {organizations.length ? 'No matching tenants' : 'No tenants yet'}
                      </p>
                      <p style={{ fontSize: 13, marginTop: 4 }}>
                        {organizations.length ? 'Try a different search, plan, or status filter.' : 'Create a tenant or wait for user registrations.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showCreateTenant && (
        <Modal title="Create Tenant" subtitle="Create a workspace owner and initial tenant." onClose={() => setShowCreateTenant(false)} width={500}>
          <form onSubmit={submitNewTenant} style={{ display: 'grid', gap: 13 }}>
            <Field label="Business name">
              <input value={tenantBusinessName} onChange={(e) => setTenantBusinessName(e.target.value)} style={controlStyle} required placeholder="e.g. Acme Corp" />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label="Owner name">
                <input value={tenantOwnerName} onChange={(e) => setTenantOwnerName(e.target.value)} style={controlStyle} required />
              </Field>
              <Field label="Owner email">
                <input type="email" value={tenantOwnerEmail} onChange={(e) => setTenantOwnerEmail(e.target.value)} style={controlStyle} required />
              </Field>
            </div>
            <Field label="Temporary password" hint="Min 10 characters. Owner can change after login.">
              <input type="password" minLength={10} value={tenantPassword} onChange={(e) => setTenantPassword(e.target.value)} style={controlStyle} required />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowCreateTenant(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>Create tenant</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
