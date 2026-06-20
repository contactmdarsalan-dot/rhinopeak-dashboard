'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, BarChart2, BookOpen, Building2, Calculator,
  CheckCircle2, ChevronDown, CreditCard, LayoutDashboard, Package,
  ReceiptText, Rocket, RotateCcw, ScanLine, ShieldCheck, ShoppingCart,
  Sparkles, Users, WalletCards,
  PlusCircle, BrainCircuit, MessageSquare, ScrollText, TrendingUp,
  DollarSign, Percent, FileSpreadsheet, Archive, BellRing, FileText, Settings,
} from 'lucide-react';
import { Badge, Button, Panel, PanelHeader, StatTile } from '@/components/ui/Primitives';
import { sp, br, fs, grids } from '@/lib/layout';
import { translate } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type StepStatus = 'pending' | 'current' | 'done';

interface Step {
  id: string;
  titleKey: string;
  subtitleKey: string;
  icon: React.ElementType;
  href?: string;
  durationKey: string;
}

const ALL_STEPS = [
  { id: 'welcome', titleKey: 'guide.welcome', subtitleKey: 'guide.welcomeCopy', icon: Rocket, durationKey: 'guide.min1', href: undefined },
  { id: 'profile', titleKey: 'guide.profile', subtitleKey: 'guide.profileCopy', icon: Building2, href: '/settings', durationKey: 'guide.min2' },
  { id: 'inventory', titleKey: 'guide.inventory', subtitleKey: 'guide.inventoryCopy', icon: Package, href: '/inventory', durationKey: 'guide.min5' },
  { id: 'first-sale', titleKey: 'guide.firstSale', subtitleKey: 'guide.firstSaleCopy', icon: ShoppingCart, href: '/sales', durationKey: 'guide.min3' },
  { id: 'expenses', titleKey: 'guide.expenses', subtitleKey: 'guide.expensesCopy', icon: WalletCards, href: '/expenses', durationKey: 'guide.min3' },
  { id: 'purchases', titleKey: 'guide.purchases', subtitleKey: 'guide.purchasesCopy', icon: ReceiptText, href: '/purchases', durationKey: 'guide.min3' },
  { id: 'parties', titleKey: 'guide.parties', subtitleKey: 'guide.partiesCopy', icon: Users, href: '/parties', durationKey: 'guide.min2' },
  { id: 'cash-bank', titleKey: 'guide.cashBank', subtitleKey: 'guide.cashBankCopy', icon: CreditCard, href: '/cash-bank', durationKey: 'guide.min2' },
  { id: 'scanning', titleKey: 'guide.scanning', subtitleKey: 'guide.scanningCopy', icon: ScanLine, href: '/scan-bill', durationKey: 'guide.min5' },
  { id: 'reports', titleKey: 'guide.reports', subtitleKey: 'guide.reportsCopy', icon: BarChart2, href: '/reports', durationKey: 'guide.min2' },
  { id: 'accounting', titleKey: 'guide.accounting', subtitleKey: 'guide.accountingCopy', icon: Calculator, href: '/accounting', durationKey: 'guide.min3' },
  { id: 'team', titleKey: 'guide.team', subtitleKey: 'guide.teamCopy', icon: ShieldCheck, href: '/team', durationKey: 'guide.min5' },
] as const;

const FEATURE_SECTIONS = [
  {
    titleKey: 'guide.sectionGettingStarted',
    stepIds: ['welcome', 'profile'],
  },
  {
    titleKey: 'guide.sectionDailyOps',
    stepIds: ['inventory', 'first-sale', 'expenses', 'purchases'],
  },
  {
    titleKey: 'guide.sectionFinancial',
    stepIds: ['parties', 'cash-bank', 'accounting'],
  },
  {
    titleKey: 'guide.sectionAdvanced',
    stepIds: ['scanning', 'reports', 'team'],
  },
] as const;

/* ─── Feature descriptions for the "All Features" grid ─── */
const FEATURE_DESCRIPTIONS: Record<string, Record<string, string>> = {
  en: {
    dashboard: 'Overview of KPIs, revenue charts, and recent activity at a glance.',
    'quick-add': 'Shortcut buttons to record sales, expenses, purchases, or scan bills fast.',
    sales: 'Create, track, and manage all customer sales with payment and tax details.',
    purchases: 'Record supplier bills, auto-update stock, and track payable amounts.',
    expenses: 'Log rent, salary, transport, and other business costs by category.',
    analytics: 'Revenue trends, profit margins, and visual business performance charts.',
    parties: 'Unified view of customers and suppliers with credit and payment history.',
    customers: 'Manage customer profiles, segments, tags, and loyalty tracking.',
    inventory: 'Products catalog with categories, pricing, stock levels, and low-stock alerts.',
    'cash-bank': 'Track cash, bank, and wallet balances with money-in and money-out entries.',
    accounting: 'Double-entry journal, chart of accounts, and VAT compliance summaries.',
    documents: 'Centralized file storage for receipts, invoices, contracts, and attachments.',
    reminders: 'Set payment due-date alerts, follow-ups, and recurring task reminders.',
    reports: 'Generate profit summaries, export CSV data, and schedule automated reports.',
    team: 'Invite members, assign roles, and control feature-level access permissions.',
    billing: 'Manage subscription plans, invoices, and payment method settings.',
    settings: 'Configure business profile, currency, tax rate, language, and preferences.',
    'scan-bill': 'AI-powered scanner that turns paper bills into digital expense or purchase records.',
    'advanced-accounting': 'Trial balance, balance sheet, income statement, and fiscal year close.',
    'bank-reconciliation': 'Match bank statements with recorded transactions for accuracy.',
    'tax-compliance': 'Nepal VAT rules, PAN validation, and government filing checklists.',
    'audit-trail': 'Full activity log of every create, edit, and delete action by users.',
    invoicing: 'Design, generate, and send professional invoices to customers.',
    'ai-chat': 'Ask questions and get instant AI-powered answers about your business data.',
    guide: 'Step-by-step interactive walkthrough to master every dashboard feature.',
  },
  ne: {
    dashboard: 'KPI, आम्दानी चार्ट र हालको गतिविधिको एक नजर सारांश।',
    'quick-add': 'बिक्री, खर्च, खरिद वा बिल स्क्यान छिटो रेकर्ड गर्ने सर्टकट बटन।',
    sales: 'भुक्तानी र कर विवरणसहित ग्राहक बिक्री बनाउनुहोस्, ट्र्याक गर्नुहोस् र व्यवस्थापन गर्नुहोस्।',
    purchases: 'सप्लायर बिल रेकर्ड गर्नुहोस्, स्टक स्वतः अपडेट गर्नुहोस् र तिर्नुपर्ने रकम ट्र्याक गर्नुहोस्।',
    expenses: 'भाडा, तलब, यातायात र अन्य खर्च वर्गअनुसार राख्नुहोस्।',
    analytics: 'आम्दानी प्रवृत्ति, नाफा मार्जिन र व्यवसाय प्रदर्शन चार्टहरू।',
    parties: 'ग्राहक र सप्लायरको उधारो र भुक्तानी इतिहाससहित एकीकृत दृश्य।',
    customers: 'ग्राहक प्रोफाइल, खण्ड, ट्याग र वफादारी ट्र्याकिङ व्यवस्थापन गर्नुहोस्।',
    inventory: 'वर्ग, मूल्य, स्टक स्तर र कम-स्टक अलर्टसहित उत्पादन क्याटलग।',
    'cash-bank': 'नगद, बैंक र वालेट ब्यालेन्स पैसा आउने र जाने प्रविष्टिसहित ट्र्याक गर्नुहोस्।',
    accounting: 'डबल-इन्ट्री जर्नल, खाताको चार्ट र VAT अनुपालन सारांश।',
    documents: 'रसिद, इनभ्वाइस, सम्झौता र संलग्नकहरूको केन्द्रीय फाइल भण्डारण।',
    reminders: 'भुक्तानी म्याद अलर्ट, फलो-अप र दोहोरिने कार्य रिमाइन्डर सेट गर्नुहोस्।',
    reports: 'नाफा सारांश बनाउनुहोस्, CSV डाटा निर्यात गर्नुहोस् र स्वचालित रिपोर्ट तालिका गर्नुहोस्।',
    team: 'सदस्य आमन्त्रण गर्नुहोस्, भूमिका दिनुहोस् र सुविधा-स्तर पहुँच अनुमति नियन्त्रण गर्नुहोस्।',
    billing: 'सदस्यता योजना, इनभ्वाइस र भुक्तानी विधि सेटिङ व्यवस्थापन गर्नुहोस्।',
    settings: 'व्यवसाय प्रोफाइल, मुद्रा, कर दर, भाषा र प्राथमिकता कन्फिगर गर्नुहोस्।',
    'scan-bill': 'AI-सक्षम स्क्यानर जसले कागजी बिललाई डिजिटल खर्च वा खरिद रेकर्डमा बदल्छ।',
    'advanced-accounting': 'परीक्षण शेष, ब्यालेन्स शिट, आय विवरण र आर्थिक वर्ष बन्द।',
    'bank-reconciliation': 'सटीकताका लागि बैंक विवरणलाई रेकर्ड गरिएका कारोबारसँग मिलाउनुहोस्।',
    'tax-compliance': 'नेपाल VAT नियम, PAN प्रमाणीकरण र सरकारी फाइलिङ चेकलिस्ट।',
    'audit-trail': 'प्रयोगकर्ताले गरेका सबै सिर्जना, सम्पादन र मेटाउने कार्यको पूर्ण गतिविधि लग।',
    invoicing: 'व्यावसायिक इनभ्वाइस डिजाइन गर्नुहोस्, बनाउनुहोस् र ग्राहकलाई पठाउनुहोस्।',
    'ai-chat': 'प्रश्न सोध्नुहोस् र आफ्नो व्यवसाय डाटाको AI-सक्षम तुरुन्त उत्तर पाउनुहोस्।',
    guide: 'प्रत्येक ड्यासबोर्ड सुविधामा निपुण बन्न चरणबद्ध अन्तरक्रियात्मक गाइड।',
  },
};

/** All 25 workspace modules for the feature grid */
const ALL_FEATURES: {
  id: string;
  href: string;
  navKey: string;
  icon: React.ElementType;
  guideStepId?: string; // links to ALL_STEPS.id if the feature has a guide step
}[] = [
  { id: 'dashboard', href: '/dashboard', navKey: 'nav.dashboard', icon: LayoutDashboard },
  { id: 'quick-add', href: '/quick-add', navKey: 'nav.quickAdd', icon: PlusCircle },
  { id: 'sales', href: '/sales', navKey: 'nav.sales', icon: ShoppingCart, guideStepId: 'first-sale' },
  { id: 'purchases', href: '/purchases', navKey: 'nav.purchases', icon: ReceiptText, guideStepId: 'purchases' },
  { id: 'expenses', href: '/expenses', navKey: 'nav.expenses', icon: WalletCards, guideStepId: 'expenses' },
  { id: 'analytics', href: '/analytics', navKey: 'nav.analytics', icon: BarChart2 },
  { id: 'parties', href: '/parties', navKey: 'nav.parties', icon: Building2, guideStepId: 'parties' },
  { id: 'customers', href: '/customers', navKey: 'nav.customers', icon: Users },
  { id: 'inventory', href: '/inventory', navKey: 'nav.inventory', icon: Package, guideStepId: 'inventory' },
  { id: 'cash-bank', href: '/cash-bank', navKey: 'nav.cashBank', icon: CreditCard, guideStepId: 'cash-bank' },
  { id: 'accounting', href: '/accounting', navKey: 'nav.accounting', icon: Calculator, guideStepId: 'accounting' },
  { id: 'advanced-accounting', href: '/advanced-accounting', navKey: 'nav.advancedAccounting', icon: TrendingUp },
  { id: 'bank-reconciliation', href: '/bank-reconciliation', navKey: 'nav.bankReconciliation', icon: DollarSign },
  { id: 'tax-compliance', href: '/tax-compliance', navKey: 'nav.taxCompliance', icon: Percent },
  { id: 'audit-trail', href: '/audit-trail', navKey: 'nav.auditTrail', icon: FileSpreadsheet },
  { id: 'invoicing', href: '/invoicing', navKey: 'nav.invoicing', icon: ScrollText },
  { id: 'scan-bill', href: '/scan-bill', navKey: 'nav.scanBill', icon: BrainCircuit, guideStepId: 'scanning' },
  { id: 'documents', href: '/documents', navKey: 'nav.documents', icon: Archive },
  { id: 'reminders', href: '/reminders', navKey: 'nav.reminders', icon: BellRing },
  { id: 'reports', href: '/reports', navKey: 'nav.reports', icon: FileText, guideStepId: 'reports' },
  { id: 'team', href: '/team', navKey: 'nav.team', icon: ShieldCheck, guideStepId: 'team' },
  { id: 'billing', href: '/billing', navKey: 'nav.billing', icon: CreditCard },
  { id: 'settings', href: '/settings', navKey: 'nav.settings', icon: Settings, guideStepId: 'profile' },
  { id: 'ai-chat', href: '/ai-chat', navKey: 'nav.aiChat', icon: MessageSquare },
  { id: 'guide', href: '/guide', navKey: 'nav.guide', icon: BookOpen },
];

function GuidePageContent() {
  const router = useRouter();
  const { settings, sales, expenses, inventory, purchases, parties, customers } = useAppStore();
  const tx = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);
  const lang = settings.language ?? 'en';
  const [activeStep, setActiveStep] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  const stepStatus = (id: string): StepStatus => {
    if (completedSteps.has(id)) return 'done';
    if (activeStep === id) return 'current';
    return 'pending';
  };

  /** Resolve the completion status for a feature in the grid */
  const getFeatureStatus = (feature: typeof ALL_FEATURES[number]): StepStatus => {
    if (!feature.guideStepId) return 'pending';
    return stepStatus(feature.guideStepId);
  };

  const markDone = (id: string) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (activeStep === id) setActiveStep(null);
  };

  const progress = Math.round((completedSteps.size / ALL_STEPS.length) * 100);
  const allDone = completedSteps.size === ALL_STEPS.length;

  // Auto-redirect to dashboard with tour complete message when all steps are done
  useEffect(() => {
    if (!allDone) return;
    const timer = setTimeout(() => {
      useAppStore.setState({
        lastNotice: '🎉 Tour complete! You now know how to use every feature of your business dashboard. Head to the dashboard to start running your business.'
      });
      router.push('/dashboard');
    }, 1500);
    return () => clearTimeout(timer);
  }, [allDone, router]);

  const liveStats = useMemo(() => ({
    sales: sales.filter((s) => !s.deletedAt).length,
    expenses: expenses.length,
    products: inventory.length,
    purchases: purchases.length,
    parties: parties.length + customers.length,
  }), [sales, expenses, inventory, purchases, parties, customers]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['3xl'] }}>
      {/* ── Hero Header ── */}
      <div style={{
        background: 'linear-gradient(135deg, oklch(0.524 0.097 174.2 / 0.12), oklch(0.55 0.12 175 / 0.06))',
        border: '1px solid var(--border)',
        borderRadius: br['3xl'],
        padding: `${sp['4xl']}px ${sp['5xl']}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: sp.xl,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg }}>
          <div style={{
            width: 56, height: 56, borderRadius: br['2xl'],
            background: 'linear-gradient(135deg, oklch(0.50 0.14 170), oklch(0.55 0.12 175))',
            display: 'grid', placeItems: 'center',
            boxShadow: '0 0 24px oklch(0.48 0.15 170 / 0.3)',
          }}>
            <BookOpen size={28} color="#fff" />
          </div>
          <div>
            <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>{tx('guide.badge')}</p>
            <h1 style={{ color: 'var(--text-primary)', fontSize: 28, fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.02em', margin: `${sp.xs}px 0 0` }}>
              {tx('guide.title')}
            </h1>
          </div>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: fs['2xl'], lineHeight: 1.6, maxWidth: 680 }}>
          {tx('guide.hero')}
        </p>

        {/* ── Progress section — labels row + bar below ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {/* Top row: label, percentage badge, done count, reset button — all on one line */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.md }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: fs.lg, fontWeight: 600 }}>{tx('guide.yourProgress')}</span>
              <Badge tone="accent">{progress}%</Badge>
              <span style={{ color: 'var(--text-muted)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.sm }}>
                <CheckCircle2 size={16} color="var(--accent)" /> {completedSteps.size}/{ALL_STEPS.length} {tx('guide.completed')}
              </span>
            </div>
            <Button onClick={() => setCompletedSteps(new Set())} variant="secondary">
              <RotateCcw size={14} /> {tx('guide.reset')}
            </Button>
          </div>
          {/* Full-width progress bar */}
          <div style={{ width: '100%', height: 8, background: 'var(--border)', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent), oklch(0.60 0.10 175))', borderRadius: 999, transition: 'width 0.5s ease' }} />
          </div>
        </div>
      </div>

      {/* ── Live Stats Row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: grids.kpis, gap: sp.xl }}>
        <StatTile label={tx('guide.statSales')} value={liveStats.sales} tone={liveStats.sales > 0 ? 'success' : 'neutral'} />
        <StatTile label={tx('guide.statProducts')} value={liveStats.products} tone={liveStats.products > 0 ? 'success' : 'neutral'} />
        <StatTile label={tx('guide.statExpenses')} value={liveStats.expenses} tone={liveStats.expenses > 0 ? 'warning' : 'neutral'} />
        <StatTile label={tx('guide.statRelations')} value={liveStats.parties} tone={liveStats.parties > 0 ? 'accent' : 'neutral'} />
      </div>

      {/* ── Step-by-Step Guide ── */}
      {FEATURE_SECTIONS.map((section) => {
        const sectionSteps = section.stepIds.map((id) => ALL_STEPS.find((s) => s.id === id)!).filter(Boolean);
        return (
          <Panel key={section.titleKey}>
            <PanelHeader title={tx(section.titleKey)} />
            <div style={{ display: 'grid', gap: 0 }}>
              {sectionSteps.map((step, idx) => {
                const status = stepStatus(step.id);
                const isLast = idx === sectionSteps.length - 1;
                const isOpen = activeStep === step.id;

                return (
                  <div
                    key={step.id}
                    style={{
                      borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                      transition: 'background 0.2s ease',
                    }}
                  >
                    {/* Step header (always visible) */}
                    <button
                      onClick={() => setActiveStep(isOpen ? null : step.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: sp.xl,
                        padding: `${sp.xl}px ${sp['2xl']}px`,
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        color: 'var(--text-primary)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* Status indicator */}
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                        display: 'grid', placeItems: 'center',
                        background: status === 'done' ? 'var(--accent)' : status === 'current' ? 'var(--accent-glow)' : 'var(--bg-card-hover)',
                        border: `2px solid ${status === 'done' ? 'var(--accent)' : status === 'current' ? 'var(--accent)' : 'var(--border)'}`,
                        color: status === 'done' ? 'var(--accent-contrast)' : status === 'current' ? 'var(--accent)' : 'var(--text-muted)',
                      }}>
                        {status === 'done' ? <CheckCircle2 size={16} /> : <step.icon size={16} />}
                      </div>

                      {/* Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: status === 'done' ? 600 : 700, fontSize: fs.xl, color: status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                          {tx(step.titleKey)}
                        </p>
                        <p style={{ color: 'var(--text-muted)', fontSize: fs.md, marginTop: sp.xs }}>{tx(step.subtitleKey)}</p>
                      </div>

                      {/* Duration + expand */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, flexShrink: 0 }}>
                        <Badge tone="neutral">{tx(step.durationKey)}</Badge>
                        {status === 'done' && <CheckCircle2 size={18} color="var(--accent)" />}
                        <ChevronDown size={18} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', color: 'var(--text-muted)' }} />
                      </div>
                    </button>

                    {/* Expanded content */}
                    {isOpen && (
                      <div style={{
                        padding: `0 ${sp['2xl']}px ${sp['2xl']}px`,
                        paddingLeft: 32 + sp.xl * 2 + 32,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: sp.xl,
                        animation: 'fadeInUp 0.3s ease',
                      }}>
                        <div style={{
                          padding: sp.xl,
                          background: 'var(--bg-primary)',
                          borderRadius: br.xl,
                          border: '1px solid var(--border-subtle)',
                          fontSize: fs.lg,
                          color: 'var(--text-secondary)',
                          lineHeight: 1.7,
                        }}>
                          {renderStepDetail(step, tx, liveStats)}
                        </div>
                        <div style={{ display: 'flex', gap: sp.md, flexWrap: 'wrap' }}>
                          {step.href && (
                            <Link href={step.href}>
                              <Button>
                                <ArrowRight size={14} /> {tx('guide.openModule')}
                              </Button>
                            </Link>
                          )}
                          <Button variant="secondary" onClick={() => markDone(step.id)}>
                            <CheckCircle2 size={14} /> {tx('guide.markDone')}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>
        );
      })}

      {/* ── Feature Overview Grid — All 25 Modules ── */}
      <Panel>
        <PanelHeader title={tx('guide.allFeatures')} subtitle={tx('guide.allFeaturesCopy')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: sp.xl, padding: sp['2xl'] }}>
          {ALL_FEATURES.map((feature) => {
            const status = getFeatureStatus(feature);
            const description = FEATURE_DESCRIPTIONS[lang]?.[feature.id] ?? FEATURE_DESCRIPTIONS.en[feature.id] ?? '';
            const FeatureIcon = feature.icon;
            return (
              <Link
                key={feature.id}
                href={feature.href}
                style={{
                  textDecoration: 'none',
                  padding: sp.xl,
                  borderRadius: br.xl,
                  border: `1px solid ${status === 'done' ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  background: status === 'done' ? 'var(--accent-glow)' : 'var(--bg-card)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: sp.md,
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 24px var(--accent-glow)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = status === 'done' ? 'var(--accent)' : 'var(--border-subtle)';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: br.lg,
                    background: 'var(--accent-glow)', color: 'var(--accent)',
                    display: 'grid', placeItems: 'center',
                  }}>
                    <FeatureIcon size={20} />
                  </div>
                  {status === 'done' && <CheckCircle2 size={16} color="var(--accent)" />}
                </div>
                <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs.xl, margin: 0 }}>
                  {tx(feature.navKey as Parameters<typeof translate>[1])}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.md, margin: 0, lineHeight: 1.5 }}>
                  {description}
                </p>
              </Link>
            );
          })}
        </div>
      </Panel>

      {/* ── Next Actions ── */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: br['3xl'],
        padding: sp['3xl'],
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: sp.xl,
        flexWrap: 'wrap',
      }}>
        <div>
          <p style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: fs['3xl'], display: 'flex', alignItems: 'center', gap: sp.md }}>
            <Sparkles size={24} color="var(--accent)" /> {tx('guide.readyTitle')}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.xl, marginTop: sp.sm, maxWidth: 520 }}>
            {tx('guide.readyCopy')}
          </p>
        </div>
        <Link href="/dashboard">
          <Button style={{ minHeight: 48, padding: `${sp.lg}px ${sp['3xl']}px`, fontSize: fs.xl }}>
            <LayoutDashboard size={18} /> {tx('guide.openDashboard')}
          </Button>
        </Link>
      </div>
    </div>
  );
}

function renderStepDetail(
  step: Step,
  tx: (key: Parameters<typeof translate>[1]) => string,
  stats: { sales: number; expenses: number; products: number; purchases: number; parties: number }
) {
  switch (step.id) {
    case 'welcome':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.welcomeDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.welcomeLi1')}</li>
            <li>{tx('guide.welcomeLi2')}</li>
            <li>{tx('guide.welcomeLi3')}</li>
            <li>{tx('guide.welcomeLi4')}</li>
            <li>{tx('guide.welcomeLi5')}</li>
          </ul>
        </div>
      );
    case 'profile':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.profileDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.profileLi1')}</li>
            <li>{tx('guide.profileLi2')}</li>
            <li>{tx('guide.profileLi3')}</li>
            <li>{tx('guide.profileLi4')}</li>
          </ul>
        </div>
      );
    case 'inventory':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.inventoryDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.inventoryLi1')}</li>
            <li>{tx('guide.inventoryLi2')}</li>
            <li>{tx('guide.inventoryLi3')}</li>
            <li>{tx('guide.inventoryLi4')}</li>
          </ul>
          {stats.products > 0 && (
            <p style={{ marginTop: sp.sm, color: 'var(--accent)', fontWeight: 700 }}>
              <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 6 }} />
              {tx('guide.inventoryCount').replace('{count}', String(stats.products))}
            </p>
          )}
        </div>
      );
    case 'first-sale':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.saleDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.saleLi1')}</li>
            <li>{tx('guide.saleLi2')}</li>
            <li>{tx('guide.saleLi3')}</li>
            <li>{tx('guide.saleLi4')}</li>
          </ul>
          {stats.sales > 0 && (
            <p style={{ marginTop: sp.sm, color: 'var(--success)', fontWeight: 700 }}>
              <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 6 }} />
              {tx('guide.saleCount').replace('{count}', String(stats.sales))}
            </p>
          )}
        </div>
      );
    case 'expenses':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.expenseDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.expenseLi1')}</li>
            <li>{tx('guide.expenseLi2')}</li>
            <li>{tx('guide.expenseLi3')}</li>
          </ul>
        </div>
      );
    case 'purchases':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.purchaseDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.purchaseLi1')}</li>
            <li>{tx('guide.purchaseLi2')}</li>
            <li>{tx('guide.purchaseLi3')}</li>
          </ul>
        </div>
      );
    case 'parties':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.partyDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.partyLi1')}</li>
            <li>{tx('guide.partyLi2')}</li>
            <li>{tx('guide.partyLi3')}</li>
          </ul>
        </div>
      );
    case 'cash-bank':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.cashBankDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.cashBankLi1')}</li>
            <li>{tx('guide.cashBankLi2')}</li>
            <li>{tx('guide.cashBankLi3')}</li>
          </ul>
        </div>
      );
    case 'scanning':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.scanDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.scanLi1')}</li>
            <li>{tx('guide.scanLi2')}</li>
            <li>{tx('guide.scanLi3')}</li>
          </ul>
        </div>
      );
    case 'reports':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.reportDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.reportLi1')}</li>
            <li>{tx('guide.reportLi2')}</li>
            <li>{tx('guide.reportLi3')}</li>
          </ul>
        </div>
      );
    case 'accounting':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.accountingDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.accountingLi1')}</li>
            <li>{tx('guide.accountingLi2')}</li>
            <li>{tx('guide.accountingLi3')}</li>
          </ul>
        </div>
      );
    case 'team':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.teamDetail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>{tx('guide.teamLi1')}</li>
            <li>{tx('guide.teamLi2')}</li>
            <li>{tx('guide.teamLi3')}</li>
            <li>{tx('guide.teamLi4')}</li>
          </ul>
        </div>
      );
    default:
      return null;
  }
}

export default function GuidePage() {
  return <GuidePageContent />;
}
