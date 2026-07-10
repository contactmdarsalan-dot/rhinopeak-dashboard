'use client';
import {
  LayoutDashboard, ShoppingCart, BarChart2, Calculator,
  Package, FileText, Settings, ChevronLeft, CreditCard,
  ReceiptText, WalletCards, Building2, Truck,
  BrainCircuit, MessageSquare, Brain, Users, Search, ChevronDown,
  Archive, Bell, Puzzle,
} from 'lucide-react';
import { sp, br } from '@/lib/layout';
import { type ActivePage, useAppStore } from '@/lib/store';
import { translate } from '@/lib/i18n';
import { getIndustryModules } from '@/lib/industryModules';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useMemo } from 'react';

type NavItem = { id: string; href: string; labelKey: string; icon: React.ElementType };
type NavGroup = { category: string; items: NavItem[] };

const GROUPS: NavGroup[] = [
  {
    category: 'Core',
    items: [
      { id: 'dashboard', href: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
      { id: 'scan-bill', href: '/scan-bill', labelKey: 'nav.scanBill', icon: BrainCircuit },
      { id: 'pos', href: '/pos', labelKey: 'nav.pos', icon: ShoppingCart },
      { id: 'sales', href: '/sales', labelKey: 'nav.sales', icon: ShoppingCart },
      { id: 'expenses', href: '/expenses', labelKey: 'nav.expenses', icon: WalletCards },
      { id: 'analytics', href: '/analytics', labelKey: 'nav.analytics', icon: BarChart2 },
      { id: 'ai-chat', href: '/ai-chat', labelKey: 'nav.aiChat', icon: MessageSquare },
      { id: 'advisor', href: '/advisor', labelKey: 'nav.advisor', icon: Brain },
      { id: 'documents', href: '/documents', labelKey: 'nav.documents', icon: Archive },
    ],
  },
  {
    category: 'Commerce',
    items: [
      { id: 'inventory', href: '/inventory', labelKey: 'nav.inventory', icon: Package },
      { id: 'purchases', href: '/purchases', labelKey: 'nav.purchases', icon: ReceiptText },
      { id: 'suppliers', href: '/suppliers', labelKey: 'nav.suppliers', icon: Truck },
      { id: 'customers', href: '/customers', labelKey: 'nav.customers', icon: Users },
      { id: 'invoicing', href: '/invoicing', labelKey: 'nav.invoicing', icon: FileText },
    ],
  },
  {
    category: 'Finance',
    items: [
      { id: 'accounting', href: '/accounting', labelKey: 'nav.accounting', icon: Calculator },
      { id: 'cash-bank', href: '/cash-bank', labelKey: 'nav.cashBank', icon: CreditCard },
      { id: 'reports', href: '/reports', labelKey: 'nav.reports', icon: BarChart2 },
      { id: 'billing', href: '/billing', labelKey: 'nav.billing', icon: CreditCard },
    ],
  },
  {
    category: 'Admin',
    items: [
      { id: 'team', href: '/team', labelKey: 'nav.team', icon: Users },
      { id: 'notifications', href: '/notifications', labelKey: 'nav.notifications', icon: Bell },
      { id: 'settings', href: '/settings', labelKey: 'nav.settings', icon: Settings },
    ],
  },
  {
    category: 'Extend',
    items: [
      { id: 'plugins-marketplace', href: '/plugins-marketplace', labelKey: 'nav.pluginsMarketplace', icon: Puzzle },
    ],
  },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, plan, canAccessPage, settings, businesses } = useAppStore();
  const pathname = usePathname();
  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);
  const [searchQuery, setSearchQuery] = useState('');

  const industry = businesses?.[0]?.category;
  const industryPages = useMemo(() => getIndustryModules(industry), [industry]);

  const filteredGroups = useMemo(() => {
    let groups = GROUPS;
    // Filter by industry modules if available
    if (industryPages) {
      groups = groups.map(group => ({
        ...group,
        items: group.items.filter(item => industryPages.includes(item.id as ActivePage)),
      })).filter(group => group.items.length > 0);
    }
    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      groups = groups.map(group => ({
        ...group,
        items: group.items.filter(item =>
          t(item.labelKey as Parameters<typeof translate>[1]).toLowerCase().includes(q)
        ),
      })).filter(group => group.items.length > 0);
    }
    return groups;
  }, [searchQuery, settings.language, industryPages]);

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 64 : 220 }}
      transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
      style={{
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', height: '100vh',
        position: 'sticky', top: 0, zIndex: 40, flexShrink: 0, overflow: 'hidden',
      }}
    >
      <div style={{ padding: `${sp['2xl']}px ${sidebarCollapsed ? sp.xl : sp['2xl']}px`, borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: sp.lg, minHeight: 64 }}>
        {sidebarCollapsed ? (
          <Image src="/favicon.png" alt="Logo" width={28} height={28} style={{ objectFit: 'contain' }} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Image src="/rhinokhata_logo.png" alt="RhinoKhata Logo" width={110} height={28} style={{ objectFit: 'contain' }} />
            <span style={{ color: plan === 'pro' ? 'var(--success)' : 'var(--warning)', fontSize: 10, fontWeight: 700, paddingLeft: 4 }}>
              {plan === 'pro' ? 'Pro' : 'Free'}
            </span>
          </div>
        )}
      </div>

      {!sidebarCollapsed && (
        <div style={{ padding: `${sp.lg}px ${sp.md}px 0` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md, padding: '7px 10px', transition: 'border-color 0.2s' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} type="text" placeholder="Search..." style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 12, width: '100%' }} />
          </div>
        </div>
      )}

      <nav style={{ flex: 1, padding: `${sp.lg}px ${sp.md}px`, overflowY: 'auto' }}>
        {filteredGroups.map((group) => {
          const visibleItems = group.items.filter(item => canAccessPage(item.id as ActivePage));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.category} style={{ marginBottom: sidebarCollapsed ? sp.md : sp.xl }}>
              {!sidebarCollapsed && (
                <div style={{ padding: `4px ${sp.lg}px`, marginBottom: sp.sm, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-muted)' }}>
                  {group.category}
                </div>
              )}
              {visibleItems.map(({ id, href, labelKey, icon: Icon }) => {
                const active = pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
                const label = t(labelKey as Parameters<typeof translate>[1]);
                return (
                  <Link
                    key={id}
                    href={href}
                    title={sidebarCollapsed ? label : undefined}
                    style={{
                      display: 'flex', alignItems: 'center', gap: sp.lg,
                      width: '100%', padding: sidebarCollapsed ? '10px 0' : `8px ${sp.lg}px`,
                      justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                      borderRadius: br.lg, marginBottom: 2,
                      background: active ? 'var(--accent-glow)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      textDecoration: 'none', position: 'relative',
                    }}
                  >
                    <Icon size={18} strokeWidth={active ? 2.5 : 1.5} style={{ flexShrink: 0, color: active ? 'var(--accent)' : 'inherit' }} />
                    {!sidebarCollapsed && (
                      <span style={{ fontSize: 13, fontWeight: active ? 600 : 450, whiteSpace: 'nowrap' }}>{label}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div style={{ padding: sp.md, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Button variant="ghost" size={sidebarCollapsed ? 'icon' : 'sm'} onClick={toggleSidebar} style={{ color: 'var(--text-muted)', justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}>
          <ChevronLeft size={18} style={{ transform: sidebarCollapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.25s' }} />
          {!sidebarCollapsed && <span style={{ fontSize: 13 }}>Collapse</span>}
        </Button>
      </div>
    </motion.aside>
  );
}
