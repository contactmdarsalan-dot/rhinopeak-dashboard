'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, BarChart2, BellRing, BookOpen, Building2, Calculator,
  CheckCircle2, ChevronDown, CreditCard, LayoutDashboard, Package,
  ReceiptText, Rocket, RotateCcw, ScanLine, ShieldCheck, ShoppingCart,
  Sparkles, Users, WalletCards,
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

function GuidePageContent() {
  const router = useRouter();
  const { settings, sales, expenses, inventory, purchases, parties, customers } = useAppStore();
  const tx = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);
  const [activeStep, setActiveStep] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  const stepStatus = (id: string): StepStatus => {
    if (completedSteps.has(id)) return 'done';
    if (activeStep === id) return 'current';
    return 'pending';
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

        {/* Progress bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.xl, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 280px', minWidth: 200 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: sp.sm }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: fs.lg, fontWeight: 600 }}>{tx('guide.yourProgress')}</span>
              <span style={{ color: 'var(--accent)', fontSize: fs.lg, fontWeight: 800 }}>{progress}%</span>
            </div>
            <div style={{ width: '100%', height: 8, background: 'var(--border)', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent), oklch(0.60 0.10 175))', borderRadius: 999, transition: 'width 0.5s ease' }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.sm }}>
              <CheckCircle2 size={16} color="var(--accent)" /> {completedSteps.size}/{ALL_STEPS.length} {tx('guide.completed')}
            </span>
            <Button onClick={() => setCompletedSteps(new Set())} variant="secondary">
              <RotateCcw size={14} /> {tx('guide.reset')}
            </Button>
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

      {/* ── Feature Overview Grid ── */}
      <Panel>
        <PanelHeader title={tx('guide.allFeatures')} subtitle={tx('guide.allFeaturesCopy')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: sp.xl, padding: sp['2xl'] }}>
          {ALL_STEPS.filter((s) => s.href).map((step) => {
            const status = stepStatus(step.id);
            return (
              <Link
                key={step.id}
                href={step.href!}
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
                    <step.icon size={20} />
                  </div>
                  {status === 'done' && <CheckCircle2 size={16} color="var(--accent)" />}
                </div>
                <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs.xl, margin: 0 }}>
                  {tx(step.titleKey)}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.md, margin: 0, lineHeight: 1.5 }}>
                  {tx(step.subtitleKey)}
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
