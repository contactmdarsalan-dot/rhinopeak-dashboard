'use client';
import {
  AlertTriangle, Banknote, Building2, ContactRound, DollarSign,
  Download, RefreshCcw, Search, Trash2, UserPlus, CheckCircle2,
  Phone, Mail, Calendar, MessageSquare,
} from 'lucide-react';
import { useState, useMemo, type FormEvent } from 'react';
import {
  createPlatformInquiry, createPlatformOrganization,
  patchPlatformInquiry, deletePlatformInquiry,
  type PlatformBootstrap, type PlatformSession, type SubscriptionInquiry,
} from '@/lib/api';
import type { PlatformOrgStatus, PlanType } from '@/lib/domain';
import { usePlansQuery } from '@/lib/hooks/usePlatformQueries';
import { Button, Badge, Field, Modal, ProgressBar, controlStyle } from '@/components/ui/Primitives';
import { formatCurrency, downloadCsv, validateEmail } from '@/lib/utils';
import {
  orgTone, inquiryTone, inquiryStatuses, planOptions, orgStatuses, initials, readableDate,
} from './types';

type SubTab = 'inquiries' | 'revenue';

interface SubscriptionsSectionProps {
  bootstrap: PlatformBootstrap;
  session: PlatformSession;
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

export function SubscriptionsSection({
  bootstrap, session, canManageTenants, isSubmitting, isRefreshing,
  onRefresh, onUpdateCache, onUpdateOrg, onDeleteOrg, onError, onMessage,
}: SubscriptionsSectionProps) {
  const [tab, setTab] = useState<SubTab>('inquiries');
  const plansQuery = usePlansQuery();
  const plans = plansQuery.data ?? [];

  // ── Inquiry state ──────────────────────────────────────────────────────
  const [showCreateInquiry, setShowCreateInquiry] = useState(false);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryCompany, setInquiryCompany] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryPlan, setInquiryPlan] = useState('');
  const [inquiryNotes, setInquiryNotes] = useState('');
  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<'All' | SubscriptionInquiry['status']>('All');

  // ── Create tenant from inquiry ──────────────────────────────────────────
  const [showCreateTenant, setShowCreateTenant] = useState(false);
  const [tenantInquiry, setTenantInquiry] = useState<SubscriptionInquiry | null>(null);
  const [tenantBusinessName, setTenantBusinessName] = useState('');
  const [tenantOwnerName, setTenantOwnerName] = useState('');
  const [tenantOwnerEmail, setTenantOwnerEmail] = useState('');
  const [tenantPassword, setTenantPassword] = useState('');

  // ── Revenue tab state ──────────────────────────────────────────────────
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatus, setTenantStatus] = useState<'All' | PlatformOrgStatus>('All');
  const [tenantPlan, setTenantPlan] = useState<'All' | PlanType>('All');

  const organizations = bootstrap.organizations ?? [];
  const inquiries = bootstrap.inquiries ?? [];
  const metrics = bootstrap.metrics ?? { mrr: 0, arr: 0, tenants: 0, expiredTenants: 0 };

  // ── Derived data ────────────────────────────────────────────────────────

  const planSummary = useMemo(() => {
    const planTypes: PlanType[] = ['free', 'professional', 'enterprise'];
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

  const inquiryStatusCounts = useMemo(() => {
    const counts: Record<string, number> = { New: 0, Contacted: 0, 'Follow-up': 0, Won: 0, Paid: 0, Active: 0 };
    for (const inq of inquiries) {
      if (counts[inq.status] !== undefined) counts[inq.status]++;
    }
    return counts;
  }, [inquiries]);

  const newInquiriesThisMonth = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    return inquiries.filter((inq) => inq.createdAt >= startOfMonth).length;
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const query = inquirySearch.toLowerCase();
    return inquiries
      .filter((inq) => inquiryStatusFilter === 'All' || inq.status === inquiryStatusFilter)
      .filter((inq) => (
        inq.name.toLowerCase().includes(query) ||
        inq.company.toLowerCase().includes(query) ||
        inq.email.toLowerCase().includes(query) ||
        inq.phone.includes(query)
      ));
  }, [inquiries, inquirySearch, inquiryStatusFilter]);

  // ── Inline handlers ─────────────────────────────────────────────────────

  const submitNewInquiry = async (event: FormEvent) => {
    event.preventDefault();
    onError('');
    try {
      const response = await createPlatformInquiry(session.accessToken, {
        name: inquiryName,
        company: inquiryCompany,
        email: inquiryEmail,
        phone: inquiryPhone,
        interestedPlan: inquiryPlan,
        notes: inquiryNotes,
      });
      onUpdateCache(response.bootstrap);
      setShowCreateInquiry(false);
      resetInquiryForm();
      onMessage(`Inquiry from ${inquiryName} recorded.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not create inquiry.');
    }
  };

  const updateInquiryStatus = async (inquiryId: string, status: SubscriptionInquiry['status']) => {
    onError('');
    try {
      const response = await patchPlatformInquiry(session.accessToken, inquiryId, { status });
      onUpdateCache(response.bootstrap);
      onMessage(`Inquiry status updated to ${status}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const markAsPaid = async (inquiry: SubscriptionInquiry) => {
    onError('');
    try {
      const response = await patchPlatformInquiry(session.accessToken, inquiry.id, { status: 'Paid' });
      onUpdateCache(response.bootstrap);
      onMessage(`Payment recorded for ${inquiry.name}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to record payment.');
    }
  };

  const openCreateTenant = (inquiry: SubscriptionInquiry) => {
    setTenantInquiry(inquiry);
    setTenantBusinessName(inquiry.company || inquiry.name);
    setTenantOwnerName(inquiry.name);
    setTenantOwnerEmail(inquiry.email);
    setTenantPassword('');
    setShowCreateTenant(true);
  };

  const submitCreateTenant = async (event: FormEvent) => {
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
        plan: (tenantInquiry?.interestedPlan || 'free') as PlanType,
        status: 'Active',
      });
      if (tenantInquiry) {
        await patchPlatformInquiry(session.accessToken, tenantInquiry.id, {
          status: 'Active',
          convertedOrgId: response.organization?.id ?? '',
        });
      }
      onUpdateCache(response.bootstrap);
      setShowCreateTenant(false);
      setTenantInquiry(null);
      resetTenantForm();
      onMessage(`${response.organization?.name ?? 'Tenant'} created from inquiry.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not create tenant.');
    }
  };

  const removeInquiry = async (inquiry: SubscriptionInquiry) => {
    if (typeof window !== 'undefined' && !window.confirm(`Delete inquiry from ${inquiry.name}?`)) return;
    onError('');
    try {
      const response = await deletePlatformInquiry(session.accessToken, inquiry.id);
      onUpdateCache(response.bootstrap);
      onMessage(`Inquiry from ${inquiry.name} deleted.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const exportInquiries = () => {
    const rows = filteredInquiries.map((inq) => ({
      name: inq.name, company: inq.company, email: inq.email,
      phone: inq.phone, plan: inq.interestedPlan, status: inq.status,
      paidAt: inq.paidAt ?? '', createdAt: inq.createdAt,
    }));
    downloadCsv('inquiries.csv', rows);
  };

  const resetInquiryForm = () => {
    setInquiryName('');
    setInquiryCompany('');
    setInquiryEmail('');
    setInquiryPhone('');
    setInquiryPlan('');
    setInquiryNotes('');
  };

  const resetTenantForm = () => {
    setTenantBusinessName('');
    setTenantOwnerName('');
    setTenantOwnerEmail('');
    setTenantPassword('');
  };

  // ── Revenue tab derived ──────────────────────────────────────────────────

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

  const planSelectOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: string[] = ['All'];
    for (const p of plans) {
      if (!seen.has(p.slug)) {
        seen.add(p.slug);
        options.push(p.slug);
      }
    }
    if (!seen.has('free')) options.push('free');
    if (!seen.has('pro')) options.push('pro');
    return options;
  }, [plans]);

  // ── Shared toolbar component ──────────────────────────────────────────

  const revenueToolbar = (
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
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Subscriptions</p>
          <h1>Customer inquiries, subscriptions, and revenue</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>
            Track leads from initial inquiry through to paid subscription and active tenant.
          </p>
        </div>
        <div className="platform-toolbar" style={{ gap: 6 }}>
          <Button variant="secondary" onClick={() => onRefresh()} disabled={isRefreshing}>
            <RefreshCcw size={14} /> Refresh
          </Button>
        </div>
      </div>

      {/* ── Top-level KPIs ─────────────────────────────────────────────── */}
      <div className="platform-grid">
        <div className="platform-span-3">
          <article className="platform-kpi">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <p className="platform-kpi-label">MRR</p>
              <Banknote size={18} color="var(--accent)" />
            </div>
            <div>
              <p className="platform-kpi-value" style={{ color: 'var(--accent)' }}>{formatCurrency(metrics.mrr)}</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>ARR {formatCurrency(metrics.arr)}</p>
            </div>
          </article>
        </div>
        <div className="platform-span-3">
          <article className="platform-kpi">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <p className="platform-kpi-label">Active Tenants</p>
              <Building2 size={18} color="var(--success)" />
            </div>
            <div>
              <p className="platform-kpi-value" style={{ color: 'var(--success)' }}>{metrics.tenants}</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>{metrics.activeTenants} active, {metrics.trialTenants} trial</p>
            </div>
          </article>
        </div>
        <div className="platform-span-3">
          <article className="platform-kpi">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <p className="platform-kpi-label">New Inquiries</p>
              <ContactRound size={18} color="var(--info)" />
            </div>
            <div>
              <p className="platform-kpi-value" style={{ color: 'var(--info)' }}>{metrics.newInquiries}</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>{newInquiriesThisMonth} this month</p>
            </div>
          </article>
        </div>
        <div className="platform-span-3">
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

      {/* ── Tab bar ────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
        <Button variant={tab === 'inquiries' ? 'primary' : 'secondary'} onClick={() => setTab('inquiries')}>
          <ContactRound size={14} /> Inquiries
        </Button>
        <Button variant={tab === 'revenue' ? 'primary' : 'secondary'} onClick={() => setTab('revenue')}>
          <Banknote size={14} /> Revenue
        </Button>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          TAB: INQUIRIES
          ════════════════════════════════════════════════════════════════════ */}
      {tab === 'inquiries' && (
        <>
          {/* Inquiry status summary cards */}
          <div className="platform-grid">
            {(['New', 'Contacted', 'Follow-up', 'Won', 'Paid', 'Active'] as const).map((status) => {
              const count = inquiryStatusCounts[status] ?? 0;
              const tone = inquiryTone(status);
              const tones: Record<string, string> = {
                info: 'var(--info)', accent: 'var(--accent)', warning: 'var(--warning)',
                success: 'var(--success)', neutral: 'var(--text-muted)',
              };
              return (
                <div key={status} className="platform-span-2">
                  <button
                    onClick={() => setInquiryStatusFilter(inquiryStatusFilter === status ? 'All' : status)}
                    style={{
                      width: '100%', padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                      border: `1px solid ${inquiryStatusFilter === status ? tones[tone] ?? 'var(--accent)' : 'var(--border-subtle)'}`,
                      background: inquiryStatusFilter === status
                        ? `${tones[tone] ?? 'var(--accent)'}10`
                        : 'var(--bg-card)',
                      textAlign: 'left', transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ fontSize: 18, fontWeight: 700, color: tones[tone] ?? 'var(--text-primary)', margin: 0 }}>{count}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, margin: '2px 0 0 0' }}>{status}</div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Inquiries panel */}
          <section className="platform-panel">
            <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 800 }}>Subscription Inquiries</p>
                <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>{filteredInquiries.length} of {inquiries.length} inquiries</p>
              </div>
              <div className="platform-toolbar" style={{ gap: 6, flexWrap: 'wrap' }}>
                <label className="platform-search" style={{ flex: '1 1 180px' }}>
                  <Search size={14} color="var(--text-muted)" />
                  <input value={inquirySearch} onChange={(e) => setInquirySearch(e.target.value)} placeholder="Search inquiries" />
                </label>
                <select value={inquiryStatusFilter} onChange={(e) => setInquiryStatusFilter(e.target.value as 'All' | SubscriptionInquiry['status'])} style={{ ...controlStyle, width: 120 }}>
                  {inquiryStatuses.map((item) => <option key={item}>{item}</option>)}
                </select>
                <Button onClick={() => { resetInquiryForm(); setShowCreateInquiry(true); }}>
                  <UserPlus size={14} /> Add Inquiry
                </Button>
                <Button variant="secondary" onClick={exportInquiries} disabled={!filteredInquiries.length}>
                  <Download size={14} /> CSV
                </Button>
              </div>
            </div>

            <div className="platform-table-wrap">
              <table className="platform-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Contact</th>
                    <th>Notes</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td data-label="Customer">
                        <div className="platform-entity">
                          <span className="platform-avatar">{initials(inq.name)}</span>
                          <div>
                            <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{inq.name}</p>
                            <p className="platform-muted" style={{ fontSize: 12 }}>{inq.company}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Plan">
                        <Badge tone={inq.interestedPlan === 'enterprise' ? 'accent' : inq.interestedPlan === 'free' ? 'neutral' : 'info'}>
                          {inq.interestedPlan || 'Not specified'}
                        </Badge>
                      </td>
                      <td data-label="Status">
                        <select
                          value={inq.status}
                          disabled={isSubmitting}
                          onChange={(e) => updateInquiryStatus(inq.id, e.target.value as SubscriptionInquiry['status'])}
                          style={{ ...controlStyle, minHeight: 32, width: 120, padding: '5px 8px' }}
                        >
                          {inquiryStatuses.filter((s) => s !== 'All').map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Contact" style={{ minWidth: 160 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          {inq.email && (
                            <span style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                              <Mail size={11} /> {inq.email}
                            </span>
                          )}
                          {inq.phone && (
                            <span style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                              <Phone size={11} /> {inq.phone}
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label="Notes" style={{ maxWidth: 200 }}>
                        <p className="platform-muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {inq.notes || '—'}
                        </p>
                      </td>
                      <td data-label="Date">
                        <span className="platform-muted" style={{ fontSize: 12 }}>{readableDate(inq.createdAt)}</span>
                        {inq.paidAt && (
                          <p className="platform-muted" style={{ fontSize: 11, marginTop: 2 }}>
                            <DollarSign size={10} style={{ display: 'inline' }} /> Paid {readableDate(inq.paidAt)}
                          </p>
                        )}
                      </td>
                      <td data-label="Actions">
                        <div style={{ display: 'flex', gap: 4, flexDirection: 'column', alignItems: 'stretch' }}>
                          {inq.status !== 'Paid' && inq.status !== 'Active' && (
                            <Button variant="secondary" disabled={isSubmitting} onClick={() => markAsPaid(inq)} style={{ fontSize: 11, padding: '4px 8px', minHeight: 28 }}>
                              <DollarSign size={11} /> Mark Paid
                            </Button>
                          )}
                          {inq.status === 'Paid' && !inq.convertedOrgId && (
                            <Button disabled={isSubmitting} onClick={() => openCreateTenant(inq)} style={{ fontSize: 11, padding: '4px 8px', minHeight: 28 }}>
                              <Building2 size={11} /> Create Tenant
                            </Button>
                          )}
                          {inq.convertedOrgId && (
                            <span style={{ fontSize: 10, textAlign: 'center', padding: '2px 8px', borderRadius: 6, background: 'color-mix(in srgb, var(--success) 15%, transparent)', color: 'var(--success)', fontWeight: 700 }}>Converted</span>
                          )}
                          <Button variant="danger" disabled={isSubmitting} onClick={() => removeInquiry(inq)} style={{ fontSize: 11, padding: '4px 8px', minHeight: 28 }}>
                            <Trash2 size={11} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!filteredInquiries.length && (
                    <tr>
                      <td colSpan={7}>
                        <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
                          <ContactRound size={28} color="var(--text-muted)" />
                          <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>
                            {inquiries.length ? 'No matching inquiries' : 'No inquiries yet'}
                          </p>
                          <p style={{ fontSize: 13, marginTop: 4 }}>
                            {inquiries.length ? 'Try a different search or status filter.' : 'Add your first customer inquiry.'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TAB: REVENUE (billing KPIs + tenant billing table)
          ════════════════════════════════════════════════════════════════════ */}
      {tab === 'revenue' && (
        <>
          <div className="platform-grid">
            {planSummary.map((item) => (
              <div className="platform-span-4" key={item.plan}>
                <article className="platform-kpi">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <p className="platform-kpi-label">{item.plan} plan</p>
                    <Banknote size={18} color={item.plan === 'professional' ? 'var(--accent)' : 'var(--info)'} />
                  </div>
                  <div>
                    <p className="platform-kpi-value" style={{ color: item.plan === 'professional' ? 'var(--accent)' : 'var(--info)' }}>{formatCurrency(item.mrr)}</p>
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
              {revenueToolbar}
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
      )}

      {/* ── Create Inquiry Modal ────────────────────────────────────────── */}
      {showCreateInquiry && (
        <Modal title="Add Subscription Inquiry" subtitle="Record a new customer lead." onClose={() => { setShowCreateInquiry(false); resetInquiryForm(); }}>
          <form onSubmit={submitNewInquiry} style={{ display: 'grid', gap: 13 }}>
            <Field label="Customer name">
              <input value={inquiryName} onChange={(e) => setInquiryName(e.target.value)} style={controlStyle} required placeholder="Full name" />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label="Company / Business">
                <input value={inquiryCompany} onChange={(e) => setInquiryCompany(e.target.value)} style={controlStyle} placeholder="e.g. Acme Travels" />
              </Field>
              <Field label="Interested plan">
                <select value={inquiryPlan} onChange={(e) => setInquiryPlan(e.target.value)} style={controlStyle}>
                  <option value="">Select plan</option>
                  {plans.filter((p) => p.isActive).map((p) => (
                    <option key={p.id} value={p.slug}>{p.name}</option>
                  ))}
                  {!plans.length && (['free', 'starter', 'professional', 'enterprise'] as const).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label="Email">
                <input type="email" value={inquiryEmail} onChange={(e) => setInquiryEmail(e.target.value)} style={controlStyle} placeholder="email@example.com" />
              </Field>
              <Field label="Phone">
                <input value={inquiryPhone} onChange={(e) => setInquiryPhone(e.target.value)} style={controlStyle} placeholder="+977-98..." />
              </Field>
            </div>
            <Field label="Notes">
              <textarea value={inquiryNotes} onChange={(e) => setInquiryNotes(e.target.value)} style={{ ...controlStyle, minHeight: 70 }} placeholder="How did they hear about us? Any special requirements?" />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" type="button" onClick={() => { setShowCreateInquiry(false); resetInquiryForm(); }}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting || !inquiryName.trim()}>Record Inquiry</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Create Tenant from Inquiry Modal ─────────────────────────────── */}
      {showCreateTenant && tenantInquiry && (
        <Modal title="Create Tenant from Inquiry" subtitle={`Convert ${tenantInquiry.name} to an active tenant.`} onClose={() => { setShowCreateTenant(false); setTenantInquiry(null); }}>
          <form onSubmit={submitCreateTenant} style={{ display: 'grid', gap: 13 }}>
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
              <Button variant="secondary" type="button" onClick={() => { setShowCreateTenant(false); setTenantInquiry(null); }}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>Create Tenant</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
