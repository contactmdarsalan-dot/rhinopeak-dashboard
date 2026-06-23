'use client';
import { useCallback, useMemo, useState } from 'react';
import { Archive, BarChart2, Bell, BookOpen, Building2, Calculator, CreditCard, FileText, Languages, LayoutDashboard, LogOut, Moon, Package, PlusCircle, ReceiptText, ScanLine, Search, Settings, ShieldCheck, ShoppingCart, Sun, User, Users, WalletCards, BellRing, X } from 'lucide-react';
import { Badge } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { sp, br } from '@/lib/layout';
import { planLimits } from '@/lib/domain';
import { languageName, translate, uiFormat, uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useMediaQuery } from '@/lib/hooks';

const pageTitleKey: Record<string, Parameters<typeof translate>[1]> = {
  '/dashboard': 'nav.dashboard',
  '/quick-add': 'nav.quickAdd',
  '/sales': 'nav.sales',
  '/purchases': 'nav.purchases',
  '/expenses': 'nav.expenses',
  '/analytics': 'nav.analytics',
  '/parties': 'nav.parties',
  '/customers': 'nav.customers',
  '/inventory': 'nav.inventory',
  '/cash-bank': 'nav.cashBank',
  '/accounting': 'nav.accounting',
  '/documents': 'nav.documents',
  '/reminders': 'nav.reminders',
  '/reports': 'nav.reports',
  '/team': 'nav.team',
  '/billing': 'nav.billing',
  '/settings': 'nav.settings',
  '/scan-bill': 'nav.scanBill',
};

const getPageTitle = (pathname: string, language: Parameters<typeof translate>[0]) => {
  const key = pageTitleKey[pathname];
  if (key) return translate(language, key);
  const segment = pathname.split('/')[1];
  return segment ? segment.charAt(0).toUpperCase() + segment.slice(1) : 'Dashboard';
};

function SearchResults({ query, onNavigate, t }: { query: string; onNavigate: () => void; t: (key: Parameters<typeof translate>[1]) => string }) {
  const router = useRouter();

  const results = useMemo(() => {
    const items: Array<{ label: string; href: string; icon: React.ElementType; section: string }> = [
      { label: t('nav.guide'), href: '/guide', icon: BookOpen, section: 'Getting Started' },
      { label: t('nav.dashboard'), href: '/dashboard', icon: LayoutDashboard, section: 'Navigation' },
      { label: t('nav.quickAdd'), href: '/quick-add', icon: PlusCircle, section: 'Navigation' },
      { label: t('nav.sales'), href: '/sales', icon: ShoppingCart, section: 'Navigation' },
      { label: t('nav.purchases'), href: '/purchases', icon: ReceiptText, section: 'Navigation' },
      { label: t('nav.expenses'), href: '/expenses', icon: WalletCards, section: 'Navigation' },
      { label: t('nav.analytics'), href: '/analytics', icon: BarChart2, section: 'Navigation' },
      { label: t('nav.parties'), href: '/parties', icon: Building2, section: 'Navigation' },
      { label: t('nav.customers'), href: '/customers', icon: Users, section: 'Navigation' },
      { label: t('nav.inventory'), href: '/inventory', icon: Package, section: 'Navigation' },
      { label: t('nav.cashBank'), href: '/cash-bank', icon: CreditCard, section: 'Navigation' },
      { label: t('nav.accounting'), href: '/accounting', icon: Calculator, section: 'Navigation' },
      { label: t('nav.scanBill'), href: '/scan-bill', icon: ScanLine, section: 'Navigation' },
      { label: t('nav.reports'), href: '/reports', icon: FileText, section: 'Navigation' },
      { label: t('nav.team'), href: '/team', icon: ShieldCheck, section: 'Navigation' },
      { label: t('nav.settings'), href: '/settings', icon: Settings, section: 'Navigation' },
      { label: t('nav.documents'), href: '/documents', icon: Archive, section: 'Navigation' },
      { label: t('nav.reminders'), href: '/reminders', icon: BellRing, section: 'Navigation' },
      { label: t('nav.invoicing'), href: '/invoicing', icon: FileText, section: 'Navigation' },
    ];

    return items
      .filter((item) => item.label.toLowerCase().includes(query))
      .slice(0, 8);
  }, [query, t]);

  if (!results.length) return null;

  return (
    <div>
      {results.map(({ label, href, icon: Icon }) => (
        <Button
          variant="ghost"
          size="sm"
          key={href}
          onClick={() => {
            router.push(href);
            onNavigate();
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          style={{ width: '100%', justifyContent: 'flex-start', gap: sp.md, color: 'var(--text-primary)', fontSize: 13 }}
        >
          <Icon size={15} color="var(--text-muted)" />
          <span>{label}</span>
        </Button>
      ))}
    </div>
  );
}

export function Topbar() {
  const {
    inventory,
    sales,
    plan,
    businesses,
    activeBusinessId,
    switchBusiness,
    settings,
    updateSettings,
    currentUser,
    backendStatus,
    backendMessage,
    logout,
    globalSearch,
    setGlobalSearch,
  } = useAppStore();
  
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const isMobile = useMediaQuery('(max-width: 760px)');
  const pathname = usePathname();
  const router = useRouter();
  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);
  const tx = useCallback((value: string) => uiText(settings.language, value), [settings.language]);

  const notifications = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    const usage = sales.filter((sale) => !sale.deletedAt && sale.date.startsWith(month)).length;
    const stock = inventory
      .filter((product) => product.status !== 'In Stock')
      .map((product) => ({
        id: product.id,
        severity: product.status === 'Out of Stock' ? 'critical' : 'warning',
        message: uiFormat(settings.language, '{name}: {stock} units left, threshold {threshold}.', {
          name: tx(product.name),
          stock: product.stock,
          threshold: product.reorderLevel,
        }),
      }));
    const planUsage = plan === 'free' && usage >= planLimits.salesEntries * 0.8
      ? [{
          id: 'usage',
          severity: 'info',
          message: uiFormat(settings.language, '{count} of {limit} monthly sales entries used. Pro removes usage limits and unlocks reports, team roles, and comparison tools.', {
            count: usage,
            limit: planLimits.salesEntries,
          }),
        }]
      : [];
    return [...stock, ...planUsage];
  }, [inventory, plan, sales, settings.language, tx]);

  const activeBusiness = businesses.find((business) => business.id === activeBusinessId) ?? businesses[0];

  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);

  const breadcrumbs = useMemo(() => {
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length <= 1) return null;
    const resolved: { label: string; href: string }[] = [];
    let href = '';
    for (const part of parts) {
      href += `/${part}`;
      const titleKey = pageTitleKey[href as keyof typeof pageTitleKey];
      resolved.push({
        label: titleKey ? translate(settings.language, titleKey) : part.charAt(0).toUpperCase() + part.slice(1),
        href,
      });
    }
    return resolved.slice(0, -1);
  }, [pathname, settings.language]);

  const nextTheme = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';

  return (
    <header
      className="app-topbar"
      style={{
        minHeight: 64,
        background: 'var(--bg-glass)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: `10px ${sp['2xl']}px`,
        gap: sp.xl,
        position: 'sticky',
        top: 0,
        zIndex: 30,
        flexWrap: 'wrap',
        transition: 'background 0.3s ease, border-color 0.3s ease',
      }}
    >
      <div className="topbar-title" style={{ flex: '1 1 180px', minWidth: 160 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: sp.xs, flexWrap: 'wrap' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 600, letterSpacing: '-0.3px' }}>RhinoKhata</span>
          <span style={{ color: 'var(--border)', fontSize: 9 }}>/</span>
          <span style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 700 }}>{activeBusiness.name}</span>
          {breadcrumbs?.map((crumb, i) => (
            <span key={crumb.href} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ color: 'var(--border)', fontSize: 9 }}>/</span>
              <span style={{ color: i === breadcrumbs.length - 1 ? 'var(--text-secondary)' : 'var(--text-muted)', fontSize: 11, fontWeight: 500 }}>{crumb.label}</span>
            </span>
          ))}
        </div>
        <motion.h1 
          key={pathname}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 18, letterSpacing: -0.3 }}
        >
          {getPageTitle(pathname, settings.language)}
        </motion.h1>
      </div>

      <label
        className="topbar-business"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: sp.md,
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: br.md,
          padding: '7px 10px',
          minWidth: 190,
          flex: '0 1 260px',
          transition: 'border-color 0.2s ease',
        }}
        onFocus={(e) => e.currentTarget.style.borderColor = 'var(--accent)'}
        onBlur={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
      >
        <Building2 size={14} color="var(--text-muted)" />
        <select
          value={activeBusiness?.id ?? ''}
          onChange={(event) => switchBusiness(event.target.value)}
          disabled={!businesses.length}
          style={{
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontSize: 12,
            width: '100%',
            cursor: 'pointer',
          }}
        >
          {!businesses.length && <option value="">{t('topbar.noWorkspace')}</option>}
          {businesses.map((business) => (
            <option key={business.id} value={business.id}>
              {business.name}
            </option>
          ))}
        </select>
      </label>

      <label
        className="topbar-search"
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: sp.md,
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: br.md,
          padding: '7px 10px',
          minWidth: 180,
          flex: '0 1 260px',
          transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = 'var(--accent)';
          e.currentTarget.style.boxShadow = '0 0 0 2px var(--accent-glow)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = 'var(--border)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        <Search size={14} color="var(--text-muted)" />
        <input
          value={globalSearch}
          onChange={(event) => setGlobalSearch(event.target.value)}
          type="text"
          placeholder={t('topbar.search')}
          style={{
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontSize: 13,
            width: '100%',
          }}
        />
        {globalSearch.trim() && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '100%',
              marginTop: 4,
              background: 'var(--bg-glass)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              boxShadow: 'var(--shadow-popover)',
              zIndex: 100,
              overflow: 'hidden',
              minWidth: 240,
            }}
          >
            <SearchResults query={globalSearch.trim().toLowerCase()} onNavigate={() => setGlobalSearch('')} t={t} />
          </div>
        )}
      </label>

      <span className="topbar-plan-badge">
        <Badge tone={plan === 'pro' ? 'success' : 'warning'}>{plan === 'pro' ? tx('Pro') : tx('Free')}</Badge>
      </span>
      <span className="topbar-db-badge" title={backendMessage}>
        <Badge tone={backendStatus === 'online' ? 'success' : backendStatus === 'offline' ? 'danger' : 'info'}>
          {backendStatus === 'online' ? t('topbar.dbOnline') : backendStatus === 'offline' ? t('topbar.dbOffline') : t('topbar.dbCheck')}
        </Badge>
      </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => updateSettings({ language: settings.language === 'ne' ? 'en' : 'ne' })}
          className="topbar-language"
          title={languageName(settings.language)}
          style={{ minWidth: 72, padding: '7px 14px', gap: 6 }}
        >
          <Languages size={15} />
          {settings.language === 'ne' ? 'NE' : 'EN'}
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="topbar-icon-button"
          onClick={() => setTheme(nextTheme)}
          title={`Theme: ${theme}`}
        >
          {theme === 'dark' ? <Sun size={15} /> : theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </Button>



      <div className="topbar-menu-anchor" style={{ position: 'relative' }}>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setShowNotifs(!showNotifs)}
          className="topbar-icon-button"
          style={{ position: 'relative' }}
        >
          <Bell size={16} />
          {notifications.length > 0 && (
            <span
              style={{
                position: 'absolute',
                top: 6,
                right: 6,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--danger)',
                border: '2px solid var(--bg-secondary)',
              }}
            />
          )}
        </Button>

        <AnimatePresence>
          {showNotifs && (
            isMobile ? (
              <>
                <motion.div
                  className="topbar-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setShowNotifs(false)}
                />
                <motion.div
                  className="topbar-bottom-sheet"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                >
                  <div className="bottom-sheet-handle" />
                  <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 15 }}>{t('topbar.notifications')}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{notifications.length} {t('topbar.activeAlerts')}</p>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowNotifs(false)}>
                      <X size={14} />
                    </Button>
                  </div>
                  <div style={{ overflowY: 'auto', maxHeight: 'calc(85dvh - 60px)' }}>
                    {notifications.length ? notifications.map((alert) => (
                      <div key={alert.id} style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 12 }}>
                        <div
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            marginTop: 5,
                            flexShrink: 0,
                            background: alert.severity === 'critical' ? 'var(--danger)' : alert.severity === 'warning' ? 'var(--warning)' : 'var(--info)',
                          }}
                        />
                        <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5 }}>{alert.message}</p>
                      </div>
                    )) : (
                      <div style={{ padding: '20px', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{t('topbar.noNotifications')}</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              </>
            ) : (
              <motion.div
                className="topbar-popover topbar-notification-popover"
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 44,
                  width: 330,
                  background: 'var(--bg-glass)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 16,
                  boxShadow: 'var(--shadow-popover)',
                  zIndex: 100,
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{t('topbar.notifications')}</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{notifications.length} {t('topbar.activeAlerts')}</p>
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={() => setShowNotifs(false)}>
                    <X size={14} />
                  </Button>
                </div>
                {notifications.length ? notifications.map((alert) => (
                  <div key={alert.id} style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 10 }}>
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        marginTop: 5,
                        flexShrink: 0,
                        background: alert.severity === 'critical' ? 'var(--danger)' : alert.severity === 'warning' ? 'var(--warning)' : 'var(--info)',
                      }}
                    />
                    <p style={{ color: 'var(--text-secondary)', fontSize: 12, lineHeight: 1.5 }}>{alert.message}</p>
                  </div>
                )) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: 12, padding: 16 }}>{t('topbar.noNotifications')}</p>
                )}
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>

      <div className="topbar-menu-anchor" style={{ position: 'relative' }}>
        <Button
          variant="default"
          size="icon"
          onClick={() => setShowProfile(!showProfile)}
          className="topbar-icon-button"
          title={tx('Profile')}
          style={{
            background: 'linear-gradient(135deg, oklch(0.50 0.14 170), oklch(0.55 0.12 175))',
          }}
        >
          <User size={16} color="#fff" />
        </Button>
        <AnimatePresence>
          {showProfile && (
            isMobile ? (
              <>
                <motion.div
                  className="topbar-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setShowProfile(false)}
                />
                <motion.div
                  className="topbar-bottom-sheet"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                >
                  <div className="bottom-sheet-handle" />
                  <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 700 }}>{currentUser.name}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{tx(currentUser.role)}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>{currentUser.email}</p>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowProfile(false)}>
                      <X size={14} />
                    </Button>
                  </div>
                  <div style={{ padding: '12px 16px', display: 'grid', gap: 6 }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        router.push('/settings');
                        setShowProfile(false);
                      }}
                      className="w-full justify-start"
                      style={{ fontSize: 14, padding: '12px 14px', borderRadius: 12 }}
                    >
                      <Settings size={16} style={{ marginRight: 10 }} />
                      {t('topbar.accountSettings')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={logout}
                      className="w-full justify-start"
                      style={{ fontSize: 14, padding: '12px 14px', borderRadius: 12, color: 'var(--danger)' }}
                    >
                      <LogOut size={16} style={{ marginRight: 10 }} /> {t('topbar.logout')}
                    </Button>
                  </div>
                </motion.div>
              </>
            ) : (
              <motion.div
                className="topbar-popover topbar-profile-popover"
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 44,
                  width: 240,
                  background: 'var(--bg-glass)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 16,
                  boxShadow: 'var(--shadow-popover)',
                  overflow: 'hidden',
                  zIndex: 100,
                }}
              >
                <div style={{ padding: 14, borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 700 }}>{currentUser.name}</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{tx(currentUser.role)} - {currentUser.email}</p>
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={() => setShowProfile(false)}>
                    <X size={14} />
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    router.push('/settings');
                    setShowProfile(false);
                  }}
                  className="w-full justify-start"
                >
                  {t('topbar.accountSettings')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={logout}
                  className="w-full justify-start text-[var(--danger)] hover:bg-[var(--danger-glow)]"
                >
                  <LogOut size={14} /> {t('topbar.logout')}
                </Button>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
