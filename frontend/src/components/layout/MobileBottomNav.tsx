'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Archive,
  BarChart2,
  BellRing,
  BookOpen,
  Building2,
  Calculator,
  CreditCard,
  Factory,
  FileText,
  LayoutDashboard,
  MessageSquare,
  MoreHorizontal,
  Package,
  PlusCircle,
  ReceiptText,
  ScanLine,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  WalletCards,
  X,
} from 'lucide-react';
import { translate, uiText } from '@/lib/i18n';
import { type ActivePage, useAppStore } from '@/lib/store';

const primaryItems = [
  { id: 'dashboard', href: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { id: 'parties', href: '/parties', labelKey: 'nav.parties', icon: Building2 },
  { id: 'scan-bill', href: '/scan-bill', labelKey: 'nav.scanBill', icon: ScanLine },
  { id: 'inventory', href: '/inventory', labelKey: 'nav.inventory', icon: Package },
] as const;

const secondaryGroups: { category: string; items: { id: string; href: string; labelKey: Parameters<typeof translate>[1]; icon: React.ElementType }[] }[] = [
  {
    category: 'Workspace',
    items: [
      { id: 'guide', href: '/guide', labelKey: 'nav.guide', icon: BookOpen },
      { id: 'manufacturing', href: '/manufacturing', labelKey: 'nav.manufacturing', icon: Factory },
      { id: 'quick-add', href: '/quick-add', labelKey: 'nav.quickAdd', icon: PlusCircle },
      { id: 'analytics', href: '/analytics', labelKey: 'nav.analytics', icon: BarChart2 },
      { id: 'ai-chat', href: '/ai-chat', labelKey: 'nav.aiChat', icon: MessageSquare },
    ],
  },
  {
    category: 'Sales & Inventory',
    items: [
      { id: 'sales', href: '/sales', labelKey: 'nav.sales', icon: ShoppingCart },
      { id: 'purchases', href: '/purchases', labelKey: 'nav.purchases', icon: ReceiptText },
      { id: 'invoicing', href: '/invoicing', labelKey: 'nav.invoicing', icon: FileText },
    ],
  },
  {
    category: 'Finance & Accounts',
    items: [
      { id: 'expenses', href: '/expenses', labelKey: 'nav.expenses', icon: WalletCards },
      { id: 'cash-bank', href: '/cash-bank', labelKey: 'nav.cashBank', icon: CreditCard },
      { id: 'accounting', href: '/accounting', labelKey: 'nav.accounting', icon: Calculator },
      { id: 'advanced-accounting', href: '/advanced-accounting', labelKey: 'nav.advancedAccounting', icon: Calculator },
      { id: 'bank-reconciliation', href: '/bank-reconciliation', labelKey: 'nav.bankReconciliation', icon: CreditCard },
      { id: 'tax-compliance', href: '/tax-compliance', labelKey: 'nav.taxCompliance', icon: FileText },
      { id: 'audit-trail', href: '/audit-trail', labelKey: 'nav.auditTrail', icon: FileText },
    ],
  },
  {
    category: 'Relations',
    items: [
      { id: 'customers', href: '/customers', labelKey: 'nav.customers', icon: Users },
      { id: 'team', href: '/team', labelKey: 'nav.team', icon: ShieldCheck },
    ],
  },
  {
    category: 'Tools',
    items: [
      { id: 'documents', href: '/documents', labelKey: 'nav.documents', icon: Archive },
      { id: 'reminders', href: '/reminders', labelKey: 'nav.reminders', icon: BellRing },
      { id: 'reports', href: '/reports', labelKey: 'nav.reports', icon: FileText },
      { id: 'billing', href: '/billing', labelKey: 'nav.billing', icon: CreditCard },
      { id: 'settings', href: '/settings', labelKey: 'nav.settings', icon: Settings },
    ],
  },
];

function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (locked) {
      document.body.classList.add('no-scroll');
    } else {
      document.body.classList.remove('no-scroll');
    }
    return () => { document.body.classList.remove('no-scroll'); };
  }, [locked]);
}

export function MobileBottomNav() {
  const { canAccessPage, settings } = useAppStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useScrollLock(open);
  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);

  const visiblePrimary = useMemo(
    () => primaryItems.filter((item) => canAccessPage(item.id as ActivePage)),
    [canAccessPage]
  );
  const visibleSecondary = useMemo(
    () => secondaryGroups.map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessPage(item.id as ActivePage)),
    })).filter((group) => group.items.length > 0),
    [canAccessPage]
  );
  const allSecondaryItems = useMemo(
    () => visibleSecondary.flatMap((g) => g.items),
    [visibleSecondary]
  );
  const secondaryActive = allSecondaryItems.some((item) => pathname === item.href);

  return (
    <>
      {open && (
        <div className="mobile-nav-backdrop" onClick={() => setOpen(false)} />
      )}
      <div className={`mobile-more-sheet ${open ? 'open' : ''}`}>
        <div className="mobile-more-header">
          <div>
            <p>{uiText(settings.language, 'More')}</p>
            <span>{uiText(settings.language, 'All workspace modules')}</span>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={18} />
          </Button>
        </div>
        <div className="mobile-more-body">
          {visibleSecondary.map((group) => (
            <div key={group.category} className="mobile-more-group">
              <p className="mobile-more-group-label">{group.category}</p>
              <div className="mobile-more-grid">
                {group.items.map(({ id, href, labelKey, icon: Icon }) => {
                  const active = pathname === href;
                  return (
                    <Link
                      key={id}
                      href={href}
                      className={`mobile-more-item ${active ? 'active' : ''}`}
                      onClick={() => setOpen(false)}
                    >
                      <Icon size={18} />
                      <span>{t(labelKey)}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <nav className="mobile-bottom-nav" aria-label="Mobile workspace navigation">
        {visiblePrimary.map(({ id, href, labelKey, icon: Icon }) => {
          const active = pathname === href;
          const centerAction = id === 'scan-bill';
          return (
            <Link key={id} href={href} className={`mobile-bottom-item ${centerAction ? 'mobile-scan-action' : ''} ${active ? 'active' : ''}`}>
              <span className="mobile-bottom-icon">
                <Icon size={centerAction ? 28 : 20} />
              </span>
              <span>{t(labelKey)}</span>
            </Link>
          );
        })}
        {!!allSecondaryItems.length && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={`mobile-bottom-item ${open || secondaryActive ? 'active' : ''}`}
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
          >
            <span className="mobile-bottom-icon">
              <MoreHorizontal size={20} />
            </span>
            <span>{uiText(settings.language, 'More')}</span>
          </Button>
        )}
      </nav>
    </>
  );
}
