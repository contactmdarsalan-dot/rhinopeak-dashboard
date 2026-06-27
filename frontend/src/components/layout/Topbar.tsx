'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, ArrowLeftRight, BarChart2, Bell, BookOpen, Building2, Calculator, CreditCard, DollarSign, FileText, FileType, Languages, LayoutDashboard, LogOut, NotebookTabs, Package, PlusCircle, ReceiptText, RotateCcw, ScanLine, Search, Settings, ShieldCheck, ShoppingCart, Stamp, Truck, User, Users, WalletCards, BellRing, X } from 'lucide-react';
import { Badge } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { sp, br } from '@/lib/layout';
import { planLimits, planLabels, isPaidPlan } from '@/lib/domain';
import { languageName, translate, uiFormat, uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useMediaQuery } from '@/lib/hooks';
import type { TranslationKey } from '@/lib/i18n';
import { getIndustryModules } from '@/lib/industryModules';
import type { ActivePage } from '@/lib/store';

const pageTitleKey: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/quick-add': 'Quick Add',
  '/sales': 'Sales',
  '/purchases': 'Purchases',
  '/expenses': 'Expenses',
  '/analytics': 'Analytics',
  '/parties': 'Parties',
  '/customers': 'Customers',
  '/inventory': 'Inventory',
  '/cash-bank': 'Cash & Bank',
  '/accounting': 'Accounting',
  '/advanced-accounting': 'Advanced Accounting',
  '/bank-reconciliation': 'Bank Reconciliation',
  '/tax-compliance': 'Tax Compliance',
  '/audit-trail': 'Audit Trail',
  '/documents': 'Documents',
  '/reminders': 'Reminders',
  '/reports': 'Reports',
  '/team': 'Team',
  '/invoicing': 'Invoicing',
  '/billing': 'Billing',
  '/guide': 'Getting Started',
  '/ai-chat': 'AI Chat',
  '/scan-bill': 'Scan Bill',
  '/wms': 'Warehouse (WMS)',
  '/procurement': 'Procurement',
  '/qc-advanced': 'Quality Control',
  '/labor-tracking': 'Labor Tracking',
  '/costing-advanced': 'Costing Engine',
  '/e-invoice': 'E-Invoicing',
  '/bank-feeds': 'Bank Feeds',
  '/manufacturing': 'Manufacturing',
  '/manufacturing/boms': 'BOMs',
  '/manufacturing/routings': 'Routings',
  '/manufacturing/work-orders': 'Work Orders',
  '/manufacturing/work-centers': 'Work Centers',
  '/manufacturing/batch-records': 'Batch Records',
  '/manufacturing/mrp': 'MRP Planning',
  '/manufacturing/oee-kpi': 'OEE/KPI',
  '/manufacturing/iot-dashboard': 'IoT & Machines',
  '/manufacturing/qms': 'Quality Management',
  '/manufacturing/iso-compliance': 'ISO/GMP Compliance',
  '/manufacturing/production-bi': 'Production BI',
  '/manufacturing/ird-compliance': 'IRD Compliance',
  '/manufacturing/procurement': 'Procurement',
  '/manufacturing/approval-workflow': 'Approval Workflow',
  '/manufacturing/costing-engine': 'Costing Engine',
  '/manufacturing/grns': 'GRNs',
  '/manufacturing/gdns': 'GDNs',
  '/manufacturing/standard-cost-cards': 'Standard Cost Cards',
  '/suppliers': 'Suppliers',
  '/purchase-returns': 'Purchase Returns',
  '/stock-transfers': 'Stock Transfers',
  '/credit-notes': 'Credit Notes',
  '/debit-notes': 'Debit Notes',
  '/invoice-templates': 'Invoice Templates',
  '/payroll': 'Payroll',
  '/settings': 'Settings',
  '/inventory/low-stock': 'Low Stock',
  '/inventory/stock-movements': 'Stock Movements',
  '/inventory/categories': 'Categories',
  '/sales/estimates': 'Estimates',
  '/sales/recurring': 'Recurring Sales',
  '/sales/delivery-challans': 'Delivery Challans',
  '/purchases/orders': 'Purchase Orders',
  '/purchases/goods-receipts': 'Goods Receipts',
  '/purchases/vendor-returns': 'Vendor Returns',
};

const getPageTitle = (pathname: string, language: Parameters<typeof translate>[0]) => {
  const key = pageTitleKey[pathname];
  if (key) return translate(language, key as TranslationKey);
  const segment = pathname.split('/')[1];
  return segment ? segment.charAt(0).toUpperCase() + segment.slice(1) : 'Dashboard';
};

const searchItems = (t: (key: Parameters<typeof translate>[1]) => string): Array<{ label: string; href: string; icon: React.ElementType; pageId: string }> => [
  { label: t('nav.guide'), href: '/guide', icon: BookOpen, pageId: 'guide' },
  { label: t('nav.dashboard'), href: '/dashboard', icon: LayoutDashboard, pageId: 'dashboard' },
  { label: t('nav.quickAdd'), href: '/quick-add', icon: PlusCircle, pageId: 'quick-add' },
  { label: t('nav.sales'), href: '/sales', icon: ShoppingCart, pageId: 'sales' },
  { label: t('nav.purchases'), href: '/purchases', icon: ReceiptText, pageId: 'purchases' },
  { label: t('nav.expenses'), href: '/expenses', icon: WalletCards, pageId: 'expenses' },
  { label: t('nav.analytics'), href: '/analytics', icon: BarChart2, pageId: 'analytics' },
  { label: t('nav.parties'), href: '/parties', icon: Building2, pageId: 'parties' },
  { label: t('nav.customers'), href: '/customers', icon: Users, pageId: 'customers' },
  { label: t('nav.inventory'), href: '/inventory', icon: Package, pageId: 'inventory' },
  { label: t('nav.cashBank'), href: '/cash-bank', icon: CreditCard, pageId: 'cash-bank' },
  { label: t('nav.accounting'), href: '/accounting', icon: Calculator, pageId: 'accounting' },
  { label: t('nav.scanBill'), href: '/scan-bill', icon: ScanLine, pageId: 'scan-bill' },
  { label: t('nav.reports'), href: '/reports', icon: FileText, pageId: 'reports' },
  { label: t('nav.team'), href: '/team', icon: ShieldCheck, pageId: 'team' },
  { label: t('nav.settings'), href: '/settings', icon: Settings, pageId: 'settings' },
  { label: t('nav.documents'), href: '/documents', icon: Archive, pageId: 'documents' },
  { label: t('nav.reminders'), href: '/reminders', icon: BellRing, pageId: 'reminders' },
  { label: t('nav.invoicing'), href: '/invoicing', icon: FileText, pageId: 'invoicing' },
  { label: t('nav.suppliers'), href: '/suppliers', icon: Truck, pageId: 'suppliers' },
  { label: t('nav.purchaseReturns'), href: '/purchase-returns', icon: RotateCcw, pageId: 'purchase-returns' },
  { label: t('nav.stockTransfers'), href: '/stock-transfers', icon: ArrowLeftRight, pageId: 'stock-transfers' },
  { label: t('nav.creditNotes'), href: '/credit-notes', icon: NotebookTabs, pageId: 'credit-notes' },
  { label: t('nav.debitNotes'), href: '/debit-notes', icon: FileType, pageId: 'debit-notes' },
  { label: t('nav.invoiceTemplates'), href: '/invoice-templates', icon: Stamp, pageId: 'invoice-templates' },
  { label: t('nav.payroll'), href: '/payroll', icon: DollarSign, pageId: 'payroll' },
];

function SearchResults({ query, onNavigate, t, allowedPages }: { query: string; onNavigate: () => void; t: (key: Parameters<typeof translate>[1]) => string; allowedPages: ActivePage[] | null }) {
  const router = useRouter();

  const results = useMemo(() => {
    const items = allowedPages
      ? searchItems(t).filter((item) => allowedPages.includes(item.pageId as ActivePage))
      : searchItems(t);

    return items
      .filter((item) => item.label.toLowerCase().includes(query))
      .slice(0, 8);
  }, [query, t, allowedPages]);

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

  useEffect(() => {
    if (isMobile && (showNotifs || showProfile)) {
      document.body.classList.add('no-scroll');
    } else {
      document.body.classList.remove('no-scroll');
    }
    return () => { document.body.classList.remove('no-scroll'); };
  }, [isMobile, showNotifs, showProfile]);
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
    const planUsage = plan === 'free' && usage >= planLimits[plan].salesEntries * 0.8
      ? [{
          id: 'usage',
          severity: 'info',
          message: uiFormat(settings.language, '{count} of {limit} monthly sales entries used. Pro removes usage limits and unlocks reports, team roles, and comparison tools.', {
            count: usage,
            limit: planLimits[plan].salesEntries,
          }),
        }]
      : [];
    return [...stock, ...planUsage];
  }, [inventory, plan, sales, settings.language, tx]);

  const activeBusiness = businesses.find((business) => business.id === activeBusinessId) ?? businesses[0];

  const breadcrumbs = useMemo(() => {
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length <= 1) return null;
    const resolved: { label: string; href: string }[] = [];
    let href = '';
    for (const part of parts) {
      href += `/${part}`;
      const titleKey = pageTitleKey[href as keyof typeof pageTitleKey];
      resolved.push({
        label: titleKey ? translate(settings.language, titleKey as TranslationKey) : part.charAt(0).toUpperCase() + part.slice(1),
        href,
      });
    }
    return resolved.slice(0, -1);
  }, [pathname, settings.language]);

  return (
    <>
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
            <SearchResults
              query={globalSearch.trim().toLowerCase()}
              onNavigate={() => setGlobalSearch('')}
              t={t}
              allowedPages={businesses?.[0]?.category ? getIndustryModules(businesses[0].category) : null}
            />
          </div>
        )}
      </label>

      <span className="topbar-plan-badge">
        <Badge tone={isPaidPlan(plan) ? 'success' : 'warning'}>{planLabels[plan] || tx('Free')}</Badge>
      </span>
      <span
        className="topbar-db-badge"
        title={backendMessage || (backendStatus === 'online' ? t('topbar.dbOnline') : backendStatus === 'offline' ? t('topbar.dbOffline') : t('topbar.dbCheck'))}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 8px',
          borderRadius: 6,
          background: backendStatus === 'online' ? 'rgba(34,197,94,0.08)' : backendStatus === 'offline' ? 'rgba(239,68,68,0.08)' : 'rgba(234,179,8,0.08)',
          fontSize: 11,
          fontWeight: 500,
          color: backendStatus === 'online' ? 'rgb(22,163,74)' : backendStatus === 'offline' ? 'rgb(220,38,38)' : 'rgb(161,98,7)',
          cursor: 'help',
          transition: 'background 0.3s ease',
          whiteSpace: 'nowrap',
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: backendStatus === 'online' ? 'rgb(34,197,94)' : backendStatus === 'offline' ? 'rgb(239,68,68)' : 'rgb(234,179,8)',
            flexShrink: 0,
            animation: backendStatus === 'offline' ? 'pulse 2s infinite' : 'none',
          }}
        />
        <span>
          {backendStatus === 'online' ? t('topbar.dbOnline') : backendStatus === 'offline' ? t('topbar.dbOffline') : t('topbar.dbCheck')}
        </span>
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
          {showNotifs && !isMobile && (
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
          {showProfile && !isMobile && (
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
          )}
        </AnimatePresence>
      </div>
    </header>

    <AnimatePresence>
      {isMobile && showNotifs && (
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
            className="topbar-fullscreen"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          >
            <div className="topbar-fullscreen-header">
              <div>
                <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 17 }}>{t('topbar.notifications')}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{notifications.length} {t('topbar.activeAlerts')}</p>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setShowNotifs(false)}>
                <X size={20} />
              </Button>
            </div>
            <div className="topbar-fullscreen-body">
              {notifications.length ? notifications.map((alert) => (
                <div key={alert.id} style={{ padding: '16px 0', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 12 }}>
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      marginTop: 4,
                      flexShrink: 0,
                      background: alert.severity === 'critical' ? 'var(--danger)' : alert.severity === 'warning' ? 'var(--warning)' : 'var(--info)',
                    }}
                  />
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>{alert.message}</p>
                </div>
              )) : (
                <div style={{ padding: '24px', textAlign: 'center' }}>
                  <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{t('topbar.noNotifications')}</p>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {isMobile && showProfile && (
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
            className="topbar-fullscreen"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          >
            <div className="topbar-fullscreen-header">
              <div>
                <p style={{ color: 'var(--text-primary)', fontSize: 17, fontWeight: 700 }}>{currentUser.name}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>{tx(currentUser.role)}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>{currentUser.email}</p>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setShowProfile(false)}>
                <X size={20} />
              </Button>
            </div>
            <div className="topbar-fullscreen-body" style={{ display: 'grid', gap: 8 }}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  router.push('/settings');
                  setShowProfile(false);
                }}
                className="w-full justify-start"
                style={{ fontSize: 15, padding: '14px 16px', borderRadius: 12 }}
              >
                <Settings size={18} style={{ marginRight: 12 }} />
                {t('topbar.accountSettings')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="w-full justify-start"
                style={{ fontSize: 15, padding: '14px 16px', borderRadius: 12, color: 'var(--danger)' }}
              >
                <LogOut size={18} style={{ marginRight: 12 }} /> {t('topbar.logout')}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
    </>
  );
}
