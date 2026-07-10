'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Archive,
  BarChart2,
  BarChart3,
  BellRing,
  Building2,
  Calculator,
  ClipboardCheck,
  Clock,
  CreditCard,
  DollarSign,
  Factory,
  FileSpreadsheet,
  FileText,
  FileType,
  Globe,
  LayoutDashboard,
  Link2,
  MessageSquare,
  MoreHorizontal,
  NotebookTabs,
  Package,
  Percent,
  PlusCircle,
  Puzzle,
  ReceiptText,
  RotateCcw,
  ScanLine,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Stamp,
  TrendingUp,
  Truck,
  ArrowLeftRight,
  Users,
  WalletCards,
  Warehouse,
  X,
} from 'lucide-react';
import { translate, uiText } from '@/lib/i18n';
import { type ActivePage, useAppStore } from '@/lib/store';
import { getIndustryModules } from '@/lib/industryModules';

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
      { id: 'guide', href: '/guide', labelKey: 'nav.guide', icon: FileText },
      { id: 'quick-add', href: '/quick-add', labelKey: 'nav.quickAdd', icon: PlusCircle },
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
    category: 'Finance & Accounts',
    items: [
      { id: 'expenses', href: '/expenses', labelKey: 'nav.expenses', icon: WalletCards },
      { id: 'cash-bank', href: '/cash-bank', labelKey: 'nav.cashBank', icon: CreditCard },
      { id: 'accounting', href: '/accounting', labelKey: 'nav.accounting', icon: Calculator },
      { id: 'advanced-accounting', href: '/advanced-accounting', labelKey: 'nav.advancedAccounting', icon: TrendingUp },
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
      { id: 'plugins-marketplace', href: '/plugins-marketplace', labelKey: 'nav.pluginsMarketplace', icon: Puzzle },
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
  const { canAccessPage, settings, businesses } = useAppStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useScrollLock(open);
  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);

  const industryModules = useMemo(() => {
    const industry = businesses?.[0]?.category;
    return getIndustryModules(industry);
  }, [businesses]);

  const filterByIndustry = useCallback(
    <T extends { id: string }>(items: readonly T[]): T[] =>
      industryModules ? items.filter((item) => industryModules.includes(item.id as ActivePage)) : [...items],
    [industryModules]
  );

  const visiblePrimary = useMemo(
    () => filterByIndustry(primaryItems).filter((item) => canAccessPage(item.id as ActivePage)),
    [canAccessPage, filterByIndustry]
  );
  const visibleSecondary = useMemo(
    () => secondaryGroups.map((group) => ({
      ...group,
      items: filterByIndustry(group.items).filter((item) => canAccessPage(item.id as ActivePage)),
    })).filter((group) => group.items.length > 0),
    [canAccessPage, filterByIndustry]
  );
  const allSecondaryItems = useMemo(
    () => visibleSecondary.flatMap((g) => g.items),
    [visibleSecondary]
  );
  const secondaryActive = allSecondaryItems.some((item) => pathname.startsWith(item.href + '/') || pathname === item.href);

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
                  const active = pathname.startsWith(href + '/') || pathname === href;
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
          const active = pathname.startsWith(href + '/') || pathname === href;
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
