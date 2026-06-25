'use client';
import {
  LayoutDashboard, ShoppingCart, BarChart2, Users, Calculator,
  Package, FileText, Settings, ChevronLeft, CreditCard, ShieldCheck,
  PlusCircle, ReceiptText, WalletCards, Archive, BellRing, Building2,
  BrainCircuit, MessageSquare, TrendingUp, DollarSign, Percent, FileSpreadsheet, ScrollText, Factory,
  Warehouse, ClipboardCheck, BarChart3, Cpu, Globe, Link2, Clock,
  Truck, RotateCcw, FileType, NotebookTabs, ArrowLeftRight, Stamp,
  Search, ChevronDown,
} from 'lucide-react';
import { sp, br } from '@/lib/layout';
import { type ActivePage, useAppStore } from '@/lib/store';
import { translate } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useMemo } from 'react';
import { getIndustryModules } from '@/lib/industryModules';

type NavCategory = { category: string; items: { id: string; href: string; labelKey: string; icon: React.ElementType }[] };

const NAV_GROUPS: NavCategory[] = [
  {
    category: 'Dashboard & Tools',
    items: [
      { id: 'dashboard', href: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
      { id: 'quick-add', href: '/quick-add', labelKey: 'nav.quickAdd', icon: PlusCircle },
      { id: 'scan-bill', href: '/scan-bill', labelKey: 'nav.scanBill', icon: BrainCircuit },
      { id: 'analytics', href: '/analytics', labelKey: 'nav.analytics', icon: BarChart2 },
      { id: 'ai-chat', href: '/ai-chat', labelKey: 'nav.aiChat', icon: MessageSquare },
    ],
  },
  {
    category: 'Commerce',
    items: [
      { id: 'sales', href: '/sales', labelKey: 'nav.sales', icon: ShoppingCart },
      { id: 'purchases', href: '/purchases', labelKey: 'nav.purchases', icon: ReceiptText },
      { id: 'suppliers', href: '/suppliers', labelKey: 'nav.suppliers', icon: Truck },
      { id: 'purchase-returns', href: '/purchase-returns', labelKey: 'nav.purchaseReturns', icon: RotateCcw },
      { id: 'invoicing', href: '/invoicing', labelKey: 'nav.invoicing', icon: ScrollText },
      { id: 'inventory', href: '/inventory', labelKey: 'nav.inventory', icon: Package },
      { id: 'stock-transfers', href: '/stock-transfers', labelKey: 'nav.stockTransfers', icon: ArrowLeftRight },
      { id: 'wms', href: '/wms', labelKey: 'nav.wms', icon: Warehouse },
    ],
  },
  {
    category: 'Manufacturing & QC',
    items: [
      { id: 'manufacturing', href: '/manufacturing', labelKey: 'nav.manufacturing', icon: Factory },
      { id: 'qc-advanced', href: '/qc-advanced', labelKey: 'nav.qc', icon: ClipboardCheck },
      { id: 'labor-tracking', href: '/labor-tracking', labelKey: 'nav.labor', icon: Clock },
      { id: 'procurement', href: '/procurement', labelKey: 'nav.procurement', icon: TrendingUp },
      { id: 'costing-advanced', href: '/costing-advanced', labelKey: 'nav.costing', icon: BarChart3 },
    ],
  },
  {
    category: 'Finance',
    items: [
      { id: 'accounting', href: '/accounting', labelKey: 'nav.accounting', icon: Calculator },
      { id: 'advanced-accounting', href: '/advanced-accounting', labelKey: 'nav.advancedAccounting', icon: TrendingUp },
      { id: 'expenses', href: '/expenses', labelKey: 'nav.expenses', icon: WalletCards },
      { id: 'cash-bank', href: '/cash-bank', labelKey: 'nav.cashBank', icon: CreditCard },
      { id: 'bank-reconciliation', href: '/bank-reconciliation', labelKey: 'nav.bankReconciliation', icon: DollarSign },
      { id: 'bank-feeds', href: '/bank-feeds', labelKey: 'nav.bankFeeds', icon: Link2 },
      { id: 'e-invoice', href: '/e-invoice', labelKey: 'nav.einvoice', icon: Globe },
      { id: 'credit-notes', href: '/credit-notes', labelKey: 'nav.creditNotes', icon: NotebookTabs },
      { id: 'debit-notes', href: '/debit-notes', labelKey: 'nav.debitNotes', icon: FileType },
      { id: 'invoice-templates', href: '/invoice-templates', labelKey: 'nav.invoiceTemplates', icon: Stamp },
      { id: 'tax-compliance', href: '/tax-compliance', labelKey: 'nav.taxCompliance', icon: Percent },
      { id: 'audit-trail', href: '/audit-trail', labelKey: 'nav.auditTrail', icon: FileSpreadsheet },
      { id: 'payroll', href: '/payroll', labelKey: 'nav.payroll', icon: DollarSign },
    ],
  },
  {
    category: 'People',
    items: [
      { id: 'parties', href: '/parties', labelKey: 'nav.parties', icon: Building2 },
      { id: 'customers', href: '/customers', labelKey: 'nav.customers', icon: Users },
      { id: 'team', href: '/team', labelKey: 'nav.team', icon: ShieldCheck },
    ],
  },
  {
    category: 'Utilities',
    items: [
      { id: 'guide', href: '/guide', labelKey: 'nav.guide', icon: FileText },
      { id: 'documents', href: '/documents', labelKey: 'nav.documents', icon: Archive },
      { id: 'reminders', href: '/reminders', labelKey: 'nav.reminders', icon: BellRing },
      { id: 'reports', href: '/reports', labelKey: 'nav.reports', icon: FileText },
      { id: 'billing', href: '/billing', labelKey: 'nav.billing', icon: CreditCard },
    ]
  }
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, plan, canAccessPage, settings, businesses } = useAppStore();
  const pathname = usePathname();
  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const industryModules = useMemo(() => {
    const industry = businesses?.[0]?.category;
    return getIndustryModules(industry);
  }, [businesses]);

  const toggleGroup = (category: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const filteredGroups = useMemo(() => {
    let groups = NAV_GROUPS;
    if (industryModules) {
      groups = groups.map(group => ({
        ...group,
        items: group.items.filter(item => industryModules.includes(item.id as ActivePage)),
      })).filter(group => group.items.length > 0);
    }
    if (!searchQuery.trim()) return groups;
    const q = searchQuery.toLowerCase();
    return groups.map(group => ({
      ...group,
      items: group.items.filter(item => t(item.labelKey as Parameters<typeof translate>[1]).toLowerCase().includes(q)),
    })).filter(group => group.items.length > 0);
  }, [searchQuery, settings.language, industryModules]);

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 64 : 240 }}
      transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
      style={{
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        boxShadow: '1px 0 12px rgba(0,0,0,0.02)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: sidebarCollapsed ? `${sp['2xl']}px ${sp.xl}px` : `${sp['2xl']}px ${sp['2xl']}px`,
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: sp.lg,
          minHeight: 64,
        }}
      >
        {sidebarCollapsed ? (
          <Image src="/favicon.png" alt="Logo Icon" width={28} height={28} style={{ objectFit: 'contain' }} />
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
          >
            <Image src="/rhinokhata_logo.png" alt="RhinoKhata Logo" width={120} height={32} style={{ objectFit: 'contain' }} />
            <p style={{ color: plan === 'pro' ? 'var(--success)' : 'var(--warning)', fontSize: 10, whiteSpace: 'nowrap', fontWeight: 700, paddingLeft: 4 }}>
              {plan === 'pro' ? t('workspace.pro') : t('workspace.free')}
            </p>
          </motion.div>
        )}
      </div>

      {!sidebarCollapsed && (
        <div style={{ padding: `${sp.lg}px ${sp.md}px 0` }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: sp.md,
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: br.md,
              padding: '7px 10px',
              transition: 'border-color 0.2s ease',
            }}
            onFocus={(e) => e.currentTarget.style.borderColor = 'var(--accent)'}
            onBlur={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <Search size={14} color="var(--text-muted)" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              type="text"
              placeholder={t('nav.search')}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: 12,
                width: '100%',
              }}
            />
          </label>
        </div>
      )}

      <nav style={{ flex: 1, padding: `${sp.lg}px ${sp.md}px`, overflowY: 'auto' }}>
        {filteredGroups.map((group) => {
          const visibleItems = group.items.filter(item => canAccessPage(item.id as ActivePage));
          if (visibleItems.length === 0) return null;
          const isCollapsed = collapsedGroups.has(group.category);

          return (
            <div key={group.category} style={{ marginBottom: sidebarCollapsed ? sp.md : sp.xl }}>
              <AnimatePresence>
                {!sidebarCollapsed && (
                  <motion.button
                    key={group.category}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => toggleGroup(group.category)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      padding: `4px ${sp.lg}px`,
                      marginBottom: sp.sm,
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      color: 'var(--text-muted)',
                      overflow: 'hidden',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      borderRadius: br.sm,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-card-hover)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <span>{group.category}</span>
                    <motion.span
                      animate={{ rotate: isCollapsed ? -90 : 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <ChevronDown size={12} />
                    </motion.span>
                  </motion.button>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {(!isCollapsed || sidebarCollapsed) && visibleItems.map(({ id, href, labelKey, icon: Icon }) => {
                  const active = pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
                  const label = t(labelKey as Parameters<typeof translate>[1]);
                  return (
                    <motion.div
                      key={id}
                      initial={false}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <Link
                        href={href}
                        title={sidebarCollapsed ? label : undefined}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: sp.lg,
                          width: '100%',
                          padding: sidebarCollapsed ? `10px ${sp.xl}px` : `8px ${sp.lg}px`,
                          borderRadius: br.lg,
                          border: 'none',
                          cursor: 'pointer',
                          marginBottom: 1,
                          background: active ? 'var(--accent-glow)' : 'transparent',
                          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                          justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                          textDecoration: 'none',
                          position: 'relative',
                          boxShadow: active ? '0 1px 3px rgba(0,0,0,0.05)' : 'none',
                        }}
                        onMouseEnter={(e) => {
                          if (!active) {
                            (e.currentTarget as HTMLAnchorElement).style.background = 'var(--bg-card-hover)';
                            (e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-primary)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!active) {
                            (e.currentTarget as HTMLAnchorElement).style.background = 'transparent';
                            (e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-secondary)';
                          }
                        }}
                      >
                        {active && (
                          <motion.div layoutId="sidebar-active-indicator" style={{
                            position: 'absolute',
                            left: -8,
                            width: 4,
                            height: 20,
                            background: 'var(--accent)',
                            borderRadius: '0 4px 4px 0',
                          }} />
                        )}
                        <Icon size={18} strokeWidth={active ? 2.5 : 1.5} style={{ flexShrink: 0, color: active ? 'var(--accent)' : 'inherit' }} />
                        <AnimatePresence mode="wait">
                          {!sidebarCollapsed && (
                            <motion.span
                              key="label"
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -8 }}
                              transition={{ duration: 0.12 }}
                              style={{ fontSize: 13, fontWeight: active ? 650 : 500, whiteSpace: 'nowrap' }}
                            >
                              {label}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </Link>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      <div style={{ padding: sp.md, borderTop: '1px solid var(--border)' }}>
        {canAccessPage('settings') && (
        <Link
          href="/settings"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            width: '100%',
            padding: sidebarCollapsed ? '10px 16px' : '10px 12px',
            borderRadius: 8,
            border: 'none',
            cursor: 'pointer',
            marginBottom: 4,
            background: pathname === '/settings' ? 'var(--accent-glow)' : 'transparent',
            color: pathname === '/settings' ? 'var(--accent)' : 'var(--text-secondary)',
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
            transition: 'all 0.15s ease',
            textDecoration: 'none',
          }}
          onMouseEnter={(e) => {
            if (pathname !== '/settings') {
              (e.currentTarget as HTMLAnchorElement).style.background = 'var(--border-subtle)';
              (e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-primary)';
            }
          }}
          onMouseLeave={(e) => {
            if (pathname !== '/settings') {
              (e.currentTarget as HTMLAnchorElement).style.background = 'transparent';
              (e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-secondary)';
            }
          }}
        >
          <Settings size={18} strokeWidth={1.5} />
          {!sidebarCollapsed && <span style={{ fontSize: 13 }}>{t('nav.settings')}</span>}
        </Link>
        )}
        <Button
          variant="ghost"
          size={sidebarCollapsed ? 'icon' : 'sm'}
          onClick={toggleSidebar}
          className="w-full justify-start"
          style={{ color: 'var(--text-muted)' }}
        >
          <ChevronLeft
            size={18}
            style={{
              transform: sidebarCollapsed ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.25s ease',
            }}
          />
          {!sidebarCollapsed && <span style={{ fontSize: 13 }}>{t('nav.collapse')}</span>}
        </Button>
      </div>
    </motion.aside>
  );
}
