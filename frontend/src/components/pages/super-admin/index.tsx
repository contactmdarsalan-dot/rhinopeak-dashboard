'use client';
import { FormEvent, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useIsMutating } from '@tanstack/react-query';
import {
  LogOut, RefreshCcw,
} from 'lucide-react';
import {
  deletePlatformOrganization, deletePlatformAdmin, deletePlatformSupportTicket,
  getPlatformAuthState, loginPlatformAdmin, logoutPlatformAdmin,
  patchPlatformAdmin, patchPlatformOrganization, patchPlatformSupportTicket,
  PLATFORM_STORAGE_KEY, registerPlatformSessionClear,
  type PlatformAdminUser, type PlatformBootstrap, type PlatformSession,
} from '@/lib/api';
import type { PlatformOrgStatus, PlanType, SupportTicket } from '@/lib/domain';
import { Badge, Button, ConfirmDialog, Field, controlStyle } from '@/components/ui/Primitives';
import { validateEmail } from '@/lib/utils';
import { PlatformPlansManager } from '@/components/pages/PlatformPlansManager';
import { usePlatformBootstrapQuery, useUpdateBootstrapCache } from '@/lib/hooks/usePlatformQueries';
import { OverviewSection } from './OverviewSection';
import { TenantsSection } from './TenantsSection';
import { SubscriptionsSection } from './SubscriptionsSection';
import { AdminsSection } from './AdminsSection';
import { SupportSection } from './SupportSection';
import { FeaturesSection } from './FeaturesSection';
import { SettingsSection } from './SettingsSection';
import { navItems, initials, type PortalSection } from './types';

function readPlatformSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PLATFORM_STORAGE_KEY);
    return raw ? JSON.parse(raw) as PlatformSession : null;
  } catch {
    return null;
  }
}

export function PlatformAdminPortalPage() {
  const [activePage, setActivePage] = useState<PortalSection>('overview');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<{ title: string; message: string; onConfirm: () => void; danger?: boolean } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [session, setSession] = useState<PlatformSession | null>(() => readPlatformSession());

  useEffect(() => {
    registerPlatformSessionClear(() => {
      if (typeof window !== 'undefined') window.sessionStorage.removeItem(PLATFORM_STORAGE_KEY);
      setSession(null);
    });
  }, []);

  const authStateQuery = useQuery({
    queryKey: ['platform', 'auth-state'],
    queryFn: getPlatformAuthState,
    staleTime: Infinity,
    retry: 1,
  });

  const ownerExists = authStateQuery.data?.ownerExists ?? true;
  const setupTokenRequired = authStateQuery.data?.setupTokenRequired ?? false;

  const bootstrapQuery = usePlatformBootstrapQuery(session?.accessToken);
  const bootstrap = bootstrapQuery.data ?? null;
  const isMutating = useIsMutating();
  const isLoading = authStateQuery.isLoading || (!!session?.accessToken && bootstrapQuery.isLoading);
  const isRefreshing = bootstrapQuery.isFetching;
  const updateCache = useUpdateBootstrapCache();
  const isSubmitting = isMutating > 0;

  const isPlatformOwner = bootstrap?.admin?.role === 'Platform Owner';
  const canManageTenants = isPlatformOwner || bootstrap?.admin?.role === 'Super Admin';
  const canManageSupport = Boolean(bootstrap);
  const canManageFeatures = canManageTenants;

  const rawWorkspaceCount = bootstrap?.database?.counts?.workspaces ?? 0;
  const displayedOrgCount = bootstrap?.organizations?.length ?? 0;
  const dataMismatch = rawWorkspaceCount > 0 && displayedOrgCount < rawWorkspaceCount;

  const completePlatformAuth = (nextSession: PlatformSession, nextBootstrap: PlatformBootstrap) => {
    setSession(nextSession);
    updateCache(nextSession.accessToken, nextBootstrap);
    if (typeof window !== 'undefined') window.sessionStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(nextSession));
    setMessage(`Welcome, ${nextBootstrap.admin?.name ?? 'platform admin'}.`);
    setError('');
  };

  const refreshBootstrap = useCallback((successMessage = 'Latest platform data loaded.') => {
    void bootstrapQuery.refetch().then((result) => { if (result.data) setMessage(successMessage); });
  }, [bootstrapQuery]);

  const onUpdateCache = useCallback((newBootstrap: PlatformBootstrap) => {
    const token = session?.accessToken;
    if (token) updateCache(token, newBootstrap);
  }, [session, updateCache]);

  const submitAccess = async (event: FormEvent) => {
    event.preventDefault();
    const emailError = validateEmail(email);
    if (emailError) { setError(emailError); return; }
    setLoginSubmitting(true);
    setMessage('');
    setError('');
    try {
      if (!ownerExists) throw new Error('Platform owner registration is disabled through the UI.');
      const response = await loginPlatformAdmin(email, password);
      completePlatformAuth(response.session, response.bootstrap);
      setPassword('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Platform access failed.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const signOut = async () => {
    if (typeof window !== 'undefined') window.sessionStorage.removeItem(PLATFORM_STORAGE_KEY);
    setSession(null);
    setMessage('Signed out.');
    if (session?.accessToken) await logoutPlatformAdmin(session.accessToken).catch(() => undefined);
  };

  // Shared CRUD handlers for child sections
  const updateOrganization = async (orgId: string, patch: { plan?: PlanType; status?: PlatformOrgStatus }) => {
    if (!session?.accessToken) return;
    setError('');
    try {
      const response = await patchPlatformOrganization(session.accessToken, orgId, patch);
      onUpdateCache(response.bootstrap);
      setMessage('Tenant updated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Update failed.');
    }
  };

  const removeOrganization = (orgId: string, orgName: string) => {
    if (!session?.accessToken) return;
    const run = async () => {
      setError('');
      try {
        const response = await deletePlatformOrganization(session.accessToken, orgId);
        onUpdateCache(response.bootstrap);
        setMessage(`${orgName} deleted.`);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Delete failed.');
      }
    };
    setConfirmDelete({ title: 'Delete Tenant', message: `Delete ${orgName}?`, onConfirm: run, danger: true });
  };

  const updateAdmin = async (adminId: string, patch: Partial<PlatformAdminUser> & { password?: string }) => {
    if (!session?.accessToken) return;
    setError('');
    try {
      const response = await patchPlatformAdmin(session.accessToken, adminId, patch);
      onUpdateCache(response.bootstrap);
      setMessage('Admin updated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Admin update failed.');
    }
  };

  const removeAdmin = (admin: PlatformAdminUser) => {
    if (!session?.accessToken) return;
    const run = async () => {
      setError('');
      try {
        const response = await deletePlatformAdmin(session.accessToken, admin.id);
        onUpdateCache(response.bootstrap);
        setMessage(`${admin.email} deleted.`);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Admin delete failed.');
      }
    };
    setConfirmDelete({ title: 'Delete Admin', message: `Delete platform admin ${admin.email}?`, onConfirm: run, danger: true });
  };

  const updateTicket = async (ticketId: string, patch: Partial<SupportTicket>) => {
    if (!session?.accessToken) return;
    setError('');
    try {
      const response = await patchPlatformSupportTicket(session.accessToken, ticketId, patch);
      onUpdateCache(response.bootstrap);
      setMessage('Ticket updated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Ticket update failed.');
    }
  };

  const removeTicket = (ticket: SupportTicket) => {
    if (!session?.accessToken) return;
    const run = async () => {
      setError('');
      try {
        const response = await deletePlatformSupportTicket(session.accessToken, ticket.id);
        onUpdateCache(response.bootstrap);
        setMessage('Ticket deleted.');
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Delete failed.');
      }
    };
    setConfirmDelete({ title: 'Delete Ticket', message: `Delete ticket "${ticket.subject}"?`, onConfirm: run, danger: true });
  };

  // ── Auth / Loading / Bootstrapped states ──

  if (isLoading) {
    return (
      <main className="platform-owner-portal" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)' }}>
          <RefreshCcw size={17} className="animate-spin" />
          Checking platform access...
        </div>
      </main>
    );
  }

  if (!bootstrap) {
    return (
      <main className="platform-owner-portal">
        <div className="platform-auth-shell">
          <section className="platform-auth-copy">
            <div>
              <div className="platform-owner-brand" style={{ padding: 0, border: 0, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
                <img src="/rhinokhata_logo.png" alt="RhinoKhata Logo" style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
                <p className="platform-muted" style={{ fontSize: 12, paddingLeft: 4 }}>SaaS owner console</p>
              </div>
              <div style={{ marginTop: 86 }}>
                <Badge tone="accent">Platform owner portal</Badge>
                <h1 style={{ marginTop: 18 }}>Manage every tenant without entering tenant workspaces.</h1>
                <p style={{ maxWidth: 680, marginTop: 18, color: 'var(--text-secondary)', fontSize: 16, lineHeight: 1.75 }}>
                  Create platform admins, monitor tenant health, control plans, manage support tickets, and keep RhinoKhata operations separate from customer dashboards.
                </p>
              </div>
            </div>
          </section>
          <section className="platform-auth-card">
            <section className="platform-panel" style={{ width: '100%', maxWidth: 440 }}>
              <div style={{ padding: 20, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <p style={{ fontWeight: 900, fontSize: 17 }}>{ownerExists ? 'Platform sign in' : 'Create platform owner'}</p>
                  <p className="platform-muted" style={{ fontSize: 12, marginTop: 3 }}>
                    {ownerExists ? 'Use a platform admin account, not a tenant login.' : 'Registration via UI is disabled.'}
                  </p>
                </div>
              </div>
              {ownerExists ? (
                <form onSubmit={submitAccess} style={{ padding: 20, display: 'grid', gap: 14 }}>
                  <Field label="Email">
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={controlStyle} required />
                  </Field>
                  <Field label="Password">
                    <input type="password" minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} style={controlStyle} required />
                  </Field>
                  <Button type="submit" disabled={loginSubmitting}>
                    {loginSubmitting ? 'Working...' : 'Open owner console'}
                  </Button>
                  {(message || error) && (
                    <p style={{ color: error ? 'var(--danger)' : 'var(--success)', fontSize: 12, lineHeight: 1.5 }}>{error || message}</p>
                  )}
                </form>
              ) : (
                <div style={{ padding: 20, display: 'grid', gap: 14 }}>
                  <div className="platform-locked-notice">
                    <p style={{ fontSize: 13, lineHeight: 1.5, textAlign: 'left', color: 'var(--text-secondary)' }}>
                      To register the initial Platform Owner, run:
                    </p>
                    <code>{`python manage.py create_platform_owner --name "Your Name" --email "owner@example.com" --password "super-secure-password"`}</code>
                    <p style={{ fontSize: 12, marginTop: 12, color: 'var(--text-muted)', textAlign: 'left' }}>
                      Once created, refresh this page to sign in.
                    </p>
                  </div>
                </div>
              )}
            </section>
          </section>
        </div>
      </main>
    );
  }

  // ── Bootstrapped: show portal ──

  const activeNav = navItems.find((item) => item.id === activePage) ?? navItems[0];
  const platformAdmin = bootstrap.admin ?? { id: 'unknown', name: 'Platform admin', email: '', role: 'Support Admin', status: 'Active', lastActive: '', createdBy: '', createdAt: '' };
  const database = bootstrap.database ?? { status: 'offline', name: 'MongoDB', counts: {}, checkedAt: '' };

  const sectionProps = {
    bootstrap,
    session: session!,
    isSubmitting,
    isRefreshing,
    canManageTenants,
    onRefresh: refreshBootstrap,
    onUpdateCache: onUpdateCache,
    onError: setError,
    onMessage: setMessage,
    onUpdateOrg: updateOrganization,
    onDeleteOrg: removeOrganization,
  };

  const pages: Record<PortalSection, ReactNode> = {
    overview: (
      <OverviewSection
        bootstrap={bootstrap}
        dataMismatch={dataMismatch}
        rawWorkspaceCount={rawWorkspaceCount}
        displayedOrgCount={displayedOrgCount}
        isRefreshing={isRefreshing}
        onRefresh={() => refreshBootstrap()}
        onNavigate={setActivePage}
      />
    ),
    tenants: (
      <TenantsSection
        {...sectionProps}
        dataMismatch={dataMismatch}
        rawWorkspaceCount={rawWorkspaceCount}
        displayedOrgCount={displayedOrgCount}
      />
    ),
    subscriptions: (
      <SubscriptionsSection
        bootstrap={bootstrap}
        session={session!}
        canManageTenants={canManageTenants}
        isSubmitting={isSubmitting}
        isRefreshing={isRefreshing}
        onRefresh={refreshBootstrap}
        onUpdateCache={onUpdateCache}
        onUpdateOrg={updateOrganization}
        onDeleteOrg={removeOrganization}
        onError={setError}
        onMessage={setMessage}
      />
    ),
    plans: <PlatformPlansManager accessToken={session?.accessToken ?? ''} />,
    admins: (
      <AdminsSection
        bootstrap={bootstrap}
        session={session!}
        isPlatformOwner={isPlatformOwner}
        isSubmitting={isSubmitting}
        onUpdateCache={onUpdateCache}
        onUpdateAdmin={updateAdmin}
        onDeleteAdmin={removeAdmin}
        onError={setError}
        onMessage={setMessage}
      />
    ),
    support: (
      <SupportSection
        bootstrap={bootstrap}
        session={session!}
        canManageSupport={canManageSupport}
        isSubmitting={isSubmitting}
        onUpdateCache={onUpdateCache}
        onUpdateTicket={updateTicket}
        onDeleteTicket={removeTicket}
        onError={setError}
        onMessage={setMessage}
      />
    ),
    features: (
      <FeaturesSection
        bootstrap={bootstrap}
        session={session!}
        canManageFeatures={canManageFeatures}
        isSubmitting={isSubmitting}
        isRefreshing={isRefreshing}
        onRefresh={refreshBootstrap}
        onUpdateCache={onUpdateCache}
        onError={setError}
        onMessage={setMessage}
      />
    ),
    settings: (
      <SettingsSection
        bootstrap={bootstrap}
        session={session!}
        ownerExists={ownerExists}
        setupTokenRequired={setupTokenRequired}
        dataMismatch={dataMismatch}
        rawWorkspaceCount={rawWorkspaceCount}
        displayedOrgCount={displayedOrgCount}
        isRefreshing={isRefreshing}
        onRefresh={refreshBootstrap}
      />
    ),
  };

  return (
    <main className="platform-owner-portal">
      <div className={`platform-owner-shell${sidebarOpen ? ' sidebar-open' : ''}`}>
        <button type="button" className={`platform-sidebar-overlay${sidebarOpen ? ' open' : ''}`} onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" />

        <aside className={`platform-owner-sidebar${sidebarOpen ? ' open' : ''}`}>
          <div className="platform-owner-brand" style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
            <img src="/rhinokhata_logo.png" alt="RhinoKhata Logo" style={{ height: 32, width: 'auto', objectFit: 'contain' }} />
            <p className="platform-muted" style={{ fontSize: 12, paddingLeft: 4 }}>SaaS owner portal</p>
          </div>
          <nav className="platform-owner-nav" aria-label="Platform owner navigation">
            {navItems.map((item) => (
              <button key={item.id} type="button" className={`platform-nav-button ${activePage === item.id ? 'active' : ''}`} onClick={() => { setActivePage(item.id); setSidebarOpen(false); }}>
                <item.icon size={16} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="platform-owner-user">
            <div className="platform-list-row" style={{ alignItems: 'flex-start' }}>
              <span className="platform-avatar">{initials(platformAdmin.name)}</span>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 850, color: 'var(--text-primary)' }}>{platformAdmin.name}</p>
                <p className="platform-muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>{platformAdmin.email}</p>
                <div style={{ marginTop: 7 }}><Badge tone={isPlatformOwner ? 'accent' : 'info'}>{platformAdmin.role}</Badge></div>
              </div>
            </div>
          </div>
        </aside>

        <section className="platform-owner-main">
          <header className="platform-owner-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <button type="button" className="platform-hamburger" onClick={() => setSidebarOpen((v) => !v)} aria-label="Toggle navigation">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {sidebarOpen
                    ? <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>
                    : <><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></>
                  }
                </svg>
              </button>
              <div>
                <p className="platform-muted" style={{ fontSize: 11 }}>
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 2 }}>
                  <activeNav.icon size={18} color="var(--accent)" />
                  <p style={{ fontWeight: 900, fontSize: 18 }}>{activeNav.label}</p>
                </div>
              </div>
            </div>
            <div className="platform-toolbar" style={{ gap: 6 }}>
              <span className="platform-badge-desktop"><Badge tone={database.status === 'online' ? 'success' : 'danger'}>MongoDB {database.status}</Badge></span>
              <Button variant="secondary" onClick={() => refreshBootstrap()} disabled={isRefreshing}>
                <RefreshCcw size={14} className={isRefreshing ? 'animate-spin' : ''} /> Sync
              </Button>
              <Button variant="secondary" onClick={signOut}><LogOut size={14} /> Sign out</Button>
            </div>
          </header>

          <div className="platform-owner-content" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(message || error) && (
              <div style={{
                border: `1px solid ${error ? 'color-mix(in srgb, var(--danger) 26%, transparent)' : 'color-mix(in srgb, var(--success) 25%, transparent)'}`,
                background: error ? 'color-mix(in srgb, var(--danger) 10%, transparent)' : 'color-mix(in srgb, var(--success) 10%, transparent)',
                borderRadius: 10, padding: '10px 12px', color: error ? 'var(--danger)' : 'var(--success)', fontSize: 13,
              }}>
                {error || message}
                <button
                  onClick={() => { setMessage(''); setError(''); }}
                  style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 14, fontWeight: 700 }}
                  aria-label="Dismiss"
                >
                  &times;
                </button>
              </div>
            )}
            {pages[activePage]}
          </div>
        </section>
      </div>

      {confirmDelete && (
        <ConfirmDialog title={confirmDelete.title} message={confirmDelete.message} onConfirm={confirmDelete.onConfirm} onCancel={() => setConfirmDelete(null)} danger={confirmDelete.danger} />
      )}
    </main>
  );
}


