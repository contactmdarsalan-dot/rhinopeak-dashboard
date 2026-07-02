'use client';
import { AlertTriangle, Banknote, Building2, RefreshCcw, UsersRound } from 'lucide-react';
import type { PlatformBootstrap } from '@/lib/api';
import type { PlatformOrgStatus } from '@/lib/domain';
import { Button, Badge, ProgressBar } from '@/components/ui/Primitives';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { orgTone, readableDate } from './types';
import type { PortalSection } from './types';

interface OverviewSectionProps {
  bootstrap: PlatformBootstrap;
  dataMismatch: boolean;
  rawWorkspaceCount: number;
  displayedOrgCount: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onNavigate: (section: PortalSection) => void;
}

const colorMap: Record<string, string> = {
  neutral: 'var(--text-secondary)', success: 'var(--success)', warning: 'var(--warning)',
  danger: 'var(--danger)', info: 'var(--info)', accent: 'var(--accent)',
};

function KpiCard({ label, value, detail, icon: Icon, tone = 'accent' }: { label: string; value: React.ReactNode; detail: string; icon: React.ComponentType<{ size?: number; color?: string }>; tone?: string }) {
  const color = colorMap[tone] ?? 'var(--accent)';
  return (
    <article className="platform-kpi">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <p className="platform-kpi-label">{label}</p>
        <Icon size={18} color={color} />
      </div>
      <div>
        <p className="platform-kpi-value" style={{ color }}>{value}</p>
        <p className="platform-muted" style={{ fontSize: 12, marginTop: 6 }}>{detail}</p>
      </div>
    </article>
  );
}

function EmptyState({ icon: Icon, title, detail }: { icon: React.ComponentType<{ size?: number; color?: string }>; title: string; detail: string }) {
  return (
    <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
      <Icon size={28} color="var(--text-muted)" />
      <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>{title}</p>
      <p style={{ fontSize: 13, marginTop: 4 }}>{detail}</p>
    </div>
  );
}

function SectionPanel({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="platform-panel">
      <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <p style={{ fontSize: 14, fontWeight: 800 }}>{title}</p>
          {subtitle && <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function OverviewSection({ bootstrap, dataMismatch, rawWorkspaceCount, displayedOrgCount, isRefreshing, onRefresh, onNavigate }: OverviewSectionProps) {
  const organizations = bootstrap.organizations ?? [];
  const supportTickets = bootstrap.supportTickets ?? [];
  const platformAdmins = bootstrap.admins ?? [];
  const featureFlags = bootstrap.featureFlags ?? [];
  const database = bootstrap.database ?? { status: 'offline', name: 'MongoDB', counts: {}, checkedAt: '' };

  const metrics = bootstrap.metrics ?? {
    mrr: 0, arr: 0, tenants: 0, activeTenants: 0, trialTenants: 0,
    riskTenants: 0, expiredTenants: 0, users: 0, salesEntries: 0,
    openTickets: 0, enabledFlags: 0,
  };

  const openTickets = supportTickets.filter((t) => t.status !== 'Resolved');
  const enabledFlags = featureFlags.filter((f) => f.enabled).length;

  return (
    <>
      <div className="platform-page-heading">
        <div>
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Overview</p>
          <h1>Platform health, revenue, and tenant risk</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>A single operating view for the SaaS owner team.</p>
        </div>
        <Button variant="secondary" onClick={onRefresh} disabled={isRefreshing}><RefreshCcw size={14} /> Refresh</Button>
      </div>

      {dataMismatch && (
        <div style={{ border: '1px solid var(--warning)', borderRadius: 10, padding: '12px 16px', background: 'color-mix(in srgb, var(--warning) 10%, transparent)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <AlertTriangle size={18} color="var(--warning)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ fontWeight: 800, fontSize: 13 }}>Data sync warning</p>
            <p style={{ fontSize: 12, marginTop: 2, color: 'var(--text-secondary)' }}>
              MongoDB has <strong>{rawWorkspaceCount}</strong> workspaces but only <strong>{displayedOrgCount}</strong> are displayed.
              Some workspaces may have missing data or errors. Check Settings &gt; Database for details.
            </p>
          </div>
        </div>
      )}

      <div className="platform-grid">
        <div className="platform-span-3">
          <KpiCard icon={Banknote} label="MRR" value={formatCurrency(metrics.mrr)} detail={`ARR ${formatCurrency(metrics.arr)}`} />
        </div>
        <div className="platform-span-3">
          <KpiCard icon={Building2} label="Tenants" value={metrics.tenants} detail={`${metrics.activeTenants} active, ${metrics.trialTenants} trial`} tone="success" />
        </div>
        <div className="platform-span-3">
          <KpiCard icon={AlertTriangle} label="Needs attention" value={metrics.riskTenants + openTickets.length} detail={`${metrics.riskTenants} at risk, ${openTickets.length} open tickets`} tone={(metrics.riskTenants || openTickets.length) ? 'warning' : 'success'} />
        </div>
        <div className="platform-span-3">
          <KpiCard icon={UsersRound} label="Total users" value={formatNumber(metrics.users)} detail={`${platformAdmins.length} platform admins`} tone="info" />
        </div>
      </div>

      <div className="platform-split">
        <SectionPanel title="Tenant health" subtitle="Lowest health scores first" action={<Button variant="ghost" onClick={() => onNavigate('tenants')}>Open tenants</Button>}>
          <div className="platform-panel-pad platform-list">
            {[...organizations].sort((a, b) => a.healthScore - b.healthScore).slice(0, 5).map((org) => (
              <div className="platform-list-row" key={org.id}>
                <div className="platform-entity">
                  <span className="platform-avatar"><Building2 size={15} /></span>
                  <div>
                    <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{org.name}</p>
                    <p className="platform-muted" style={{ fontSize: 12 }}>{org.owner || 'No owner'} &middot; {org.users} users</p>
                  </div>
                </div>
                <div style={{ minWidth: 160 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                    <Badge tone={orgTone(org.status)}>{org.status}</Badge>
                    <span style={{ fontWeight: 800 }}>{org.healthScore}</span>
                  </div>
                  <ProgressBar value={org.healthScore} tone={org.healthScore < 55 ? 'danger' : org.healthScore < 75 ? 'warning' : 'success'} />
                </div>
              </div>
            ))}
            {!organizations.length && <EmptyState icon={Building2} title="No tenants yet" detail="New workspace registrations will appear here automatically." />}
          </div>
        </SectionPanel>

        <SectionPanel title="Today in operations" subtitle="Open work across support and rollouts">
          <div className="platform-panel-pad platform-list">
            <div className="platform-list-row">
              <div>
                <p style={{ fontWeight: 800 }}>Support load</p>
                <p className="platform-muted" style={{ fontSize: 12 }}>{openTickets.length} unresolved tickets</p>
              </div>
              <Button variant="secondary" onClick={() => onNavigate('support')}>Review</Button>
            </div>
            <div className="platform-list-row">
              <div>
                <p style={{ fontWeight: 800 }}>Feature rollout</p>
                <p className="platform-muted" style={{ fontSize: 12 }}>{enabledFlags} enabled flags</p>
              </div>
              <Button variant="secondary" onClick={() => onNavigate('features')}>Control</Button>
            </div>
            <div className="platform-list-row">
              <div>
                <p style={{ fontWeight: 800 }}>Database</p>
                <p className="platform-muted" style={{ fontSize: 12 }}>{database.name} is {database.status} &middot; {rawWorkspaceCount} workspaces, {displayedOrgCount} shown</p>
              </div>
              <Badge tone={database.status === 'online' ? 'success' : 'danger'}>{database.status}</Badge>
            </div>
          </div>
        </SectionPanel>
      </div>
    </>
  );
}
