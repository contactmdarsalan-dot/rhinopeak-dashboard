'use client';
import { useCallback, useMemo, useState } from 'react';
import { Archive, BarChart2, Bell, BookOpen, Building2, Calculator, CreditCard, FileText, Languages, LayoutDashboard, LogOut, Package, PlusCircle, ReceiptText, ScanLine, Search, Settings, ShieldCheck, ShoppingCart, User, Users, WalletCards, BellRing } from 'lucide-react';
import { Badge } from '@/components/ui/Primitives';
import { sp, br } from '@/lib/layout';
import { planLimits } from '@/lib/domain';
import { languageName, translate, uiFormat, uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';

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
      {results.map(({ label, href, icon: Icon, section }) => (
        <button
          key={href}
          onClick={() => {
            router.push(href);
            onNavigate();
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: sp.md,
            padding: '10px 14px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            textAlign: 'left',
            color: 'var(--text-primary)',
            fontSize: 13,
            transition: 'background 0.15s ease',
          }}
        >
          <Icon size={15} color="var(--text-muted)" />
          <span>{label}</span>
        </button>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.sm, marginBottom: sp.xs }}>
           <span style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 600, fontFamily: "'Segoe UI', system-ui, sans-serif", letterSpacing: '-0.3px' }}>RhinoKhata</span>
           <span style={{ color: 'var(--border-strong)', fontSize: 10 }}>/</span>
           <span style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 700 }}>{activeBusiness.name}</span>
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

      <motion.button
        className="topbar-icon-button topbar-language"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => updateSettings({ language: settings.language === 'ne' ? 'en' : 'ne' })}
        style={{
          minWidth: 58,
          height: 36,
          borderRadius: br.md,
          border: '1px solid var(--border)',
          background: 'var(--bg-card)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: sp.sm,
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          fontSize: 12,
          fontWeight: 700,
        }}
        title={languageName(settings.language)}
      >
        <Languages size={15} />
        {settings.language === 'ne' ? 'NE' : 'EN'}
      </motion.button>



      <div className="topbar-menu-anchor" style={{ position: 'relative' }}>
        <motion.button
          className="topbar-icon-button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowNotifs(!showNotifs)}
          style={{
            width: 36,
            height: 36,
            borderRadius: br.md,
            border: '1px solid var(--border)',
            background: 'var(--bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            position: 'relative',
          }}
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
        </motion.button>

        <AnimatePresence>
          {showNotifs && (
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
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
                <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{t('topbar.notifications')}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{notifications.length} {t('topbar.activeAlerts')}</p>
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
          )}
        </AnimatePresence>
      </div>

      <div className="topbar-menu-anchor" style={{ position: 'relative' }}>
        <motion.button
          className="topbar-icon-button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowProfile(!showProfile)}
          style={{
            width: 36,
            height: 36,
            borderRadius: br.md,
            border: 'none',
            background: 'linear-gradient(135deg, oklch(0.50 0.14 170), oklch(0.55 0.12 175))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
          title={tx('Profile')}
        >
          <User size={16} color="#fff" />
        </motion.button>
        <AnimatePresence>
          {showProfile && (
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
              <div style={{ padding: 14, borderBottom: '1px solid var(--border)' }}>
                <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 700 }}>{currentUser.name}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{tx(currentUser.role)} - {currentUser.email}</p>
              </div>
              <button
                onClick={() => {
                  router.push('/settings');
                  setShowProfile(false);
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--border-subtle)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                style={{ width: '100%', padding: '10px 14px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', textAlign: 'left', cursor: 'pointer', fontSize: 13, transition: 'background 0.2s ease' }}
              >
                {t('topbar.accountSettings')}
              </button>
              <button
                onClick={logout}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--danger-glow)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                style={{ width: '100%', padding: '10px 14px', background: 'transparent', border: 'none', color: 'var(--danger)', textAlign: 'left', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, transition: 'background 0.2s ease' }}
              >
                <LogOut size={14} /> {t('topbar.logout')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
