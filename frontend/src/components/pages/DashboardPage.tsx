'use client';
import { useMemo, useState, useCallback } from 'react';
import { DollarSign, FileText, ShoppingBag, TrendingUp, UserPlus, BrainCircuit, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, subDays } from 'date-fns';
import { KpiCard } from '@/components/ui/KpiCard';
import { RevenueChart, TopProductsChart, type RevenuePoint, type TopProductPoint } from '@/components/ui/Charts';
import { RecentSalesTable } from '@/components/ui/RecentSalesTable';
import { AlertsPanel } from '@/components/ui/AlertsPanel';
import { OnboardingWizard } from '@/components/ui/OnboardingWizard';
import { Badge, Panel, PanelHeader, ProgressBar, StatTile } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { uiFormat, uiText } from '@/lib/i18n';
import { planLimits, planLabels, isPaidPlan } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import { sp, br, grids } from '@/lib/layout';
import { formatCurrency, formatPercent } from '@/lib/utils';

function monthKey(value: Date) { return value.toISOString().slice(0, 7); }

function buildRevenueData(completedSales: { date: string; amount: number }[]): RevenuePoint[] {
  const today = new Date();
  const grouped = new Map<string, number>();
  const groupedPrev = new Map<string, number>();
  for (const sale of completedSales) {
    const dayCount = (grouped.get(sale.date) ?? 0) + sale.amount;
    grouped.set(sale.date, dayCount);
  }
  const cutoff = subDays(today, 59);
  for (const sale of completedSales) {
    if (new Date(sale.date) >= cutoff) {
      const prevKey = subDays(new Date(sale.date), 30).toISOString().slice(0, 10);
      groupedPrev.set(prevKey, (groupedPrev.get(prevKey) ?? 0) + sale.amount);
    }
  }
  return Array.from({ length: 30 }, (_, index) => {
    const date = subDays(today, 29 - index);
    const key = date.toISOString().slice(0, 10);
    return {
      date: format(date, 'MMM dd'),
      current: grouped.get(key) ?? 0,
      previous: groupedPrev.get(key) ?? 0,
    };
  });
}

function buildTopProducts(completedSales: { items: { productId: string; productName: string; quantity: number; unitPrice: number; discount: number; tax: number }[] }[], plan: string): TopProductPoint[] {
  const totals = new Map<string, TopProductPoint>();
  for (const sale of completedSales) {
    for (const item of sale.items) {
      const existing = totals.get(item.productId) ?? { name: item.productName, revenue: 0, units: 0 };
      existing.revenue += item.quantity * item.unitPrice - item.discount + item.tax;
      existing.units += item.quantity;
      totals.set(item.productId, existing);
    }
  }
  return Array.from(totals.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, plan === 'free' ? 3 : 10);
}

function computeMetrics(completedSales: { date: string; amount: number }[], allActiveSales: { date: string }[], customers: { lastOrder: string }[]) {
  const current = new Date();
  const today = current.toISOString().slice(0, 10);
  const thisMonth = monthKey(current);
  const previousMonth = monthKey(new Date(current.getFullYear(), current.getMonth() - 1, 1));
  let monthlyRevenue = 0;
  let previousRevenue = 0;
  let todayRevenue = 0;
  let ytdRevenue = 0;
  const currentYear = String(current.getFullYear());
  for (const sale of completedSales) {
    if (sale.date.startsWith(thisMonth)) monthlyRevenue += sale.amount;
    if (sale.date.startsWith(previousMonth)) previousRevenue += sale.amount;
    if (sale.date === today) todayRevenue += sale.amount;
    if (sale.date.startsWith(currentYear)) ytdRevenue += sale.amount;
  }
  const growth = previousRevenue ? ((monthlyRevenue - previousRevenue) / previousRevenue) * 100 : 0;
  const newCustomers = customers.filter((c) => c.lastOrder.startsWith(thisMonth)).length;
  const totalOrders = allActiveSales.length;
  return {
    todayRevenue, monthlyRevenue, newCustomers, totalOrders, growth, ytdRevenue,
    averageOrderValue: monthlyRevenue && allActiveSales.filter((s) => s.date.startsWith(thisMonth)).length
      ? monthlyRevenue / allActiveSales.filter((s) => s.date.startsWith(thisMonth)).length : 0,
  };
}

export function DashboardPage() {
  const sales = useAppStore((s) => s.sales);
  const customers = useAppStore((s) => s.customers);
  const inventory = useAppStore((s) => s.inventory);
  const plan = useAppStore((s) => s.plan);
  const settings = useAppStore((s) => s.settings);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const invoiceTemplates = useAppStore((s) => s.invoiceTemplates);
  const priceLevels = useAppStore((s) => s.priceLevels);
  const exchangeRates = useAppStore((s) => s.exchangeRates);
  const router = useRouter();
  const tx = useCallback((value: string) => uiText(settings.language, value), [settings.language]);

  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem('rhinopeak_onboarding_done') && sales.length === 0 && inventory.length === 0;
  });

  const activeSales = useMemo(() => {
    let result: typeof sales = sales;
    for (let i = 0; i < sales.length; i++) {
      if (sales[i].deletedAt) { result = sales.filter((s) => !s.deletedAt); break; }
    }
    return result;
  }, [sales]);

  const completedSales = useMemo(() => {
    let result: typeof activeSales = activeSales;
    for (let i = 0; i < activeSales.length; i++) {
      if (activeSales[i].status !== 'Completed') { result = activeSales.filter((s) => s.status === 'Completed'); break; }
    }
    return result;
  }, [activeSales]);

  const metrics = useMemo(() => computeMetrics(completedSales, activeSales, customers), [completedSales, activeSales, customers]);
  const revenueData = useMemo(() => buildRevenueData(completedSales), [completedSales]);
  const topProducts = useMemo(() => buildTopProducts(completedSales, plan), [completedSales, plan]);
  const activeMonthSales = useMemo(() => activeSales.filter((s) => s.date.startsWith(new Date().toISOString().slice(0, 7))).length, [activeSales]);
  const lowStock = useMemo(() => inventory.filter((p) => p.status !== 'In Stock'), [inventory]);

  const limit = planLimits[plan]?.salesEntries;
  const usage = limit && limit > 0 ? Math.round((activeMonthSales / limit) * 100) : 0;

  const dismissOnboarding = useCallback(() => {
    setShowOnboarding(false);
    localStorage.setItem('rhinopeak_onboarding_done', '1');
  }, []);

  const goToScanBill = useCallback(() => {
    setActivePage('scan-bill');
    router.push('/scan-bill');
  }, [setActivePage, router]);

  const goToBilling = useCallback(() => {
    setActivePage('billing');
    router.push('/billing');
  }, [setActivePage, router]);

  const goToAnalytics = useCallback(() => {
    setActivePage('analytics');
    router.push('/analytics');
  }, [setActivePage, router]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      {showOnboarding && <OnboardingWizard onClose={dismissOnboarding} />}

      <div style={{ display: 'grid', gridTemplateColumns: grids.kpis, gap: sp.xl }}>
        <KpiCard label={tx("Today's Revenue")} value={metrics.todayRevenue} change={0} format="currency" icon={<DollarSign size={15} />} delay={0} />
        <KpiCard label={tx('Monthly Revenue')} value={metrics.monthlyRevenue} change={metrics.growth} format="currency" icon={<TrendingUp size={15} />} delay={80} />
        <KpiCard label={tx('New Customers')} value={metrics.newCustomers} change={0} format="number" icon={<UserPlus size={15} />} delay={160} />
        <KpiCard label={tx('Total Orders')} value={metrics.totalOrders} change={0} format="number" icon={<ShoppingBag size={15} />} delay={240} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: grids.content, gap: sp.xl }}>
        <RevenueChart data={revenueData} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <StatTile label={tx('Year-to-date revenue')} value={formatCurrency(metrics.ytdRevenue)} detail={isPaidPlan(plan) ? tx('Included in Pro KPI set') : tx('Preview from current data')} tone="accent" />
          <StatTile label={tx('Average order value')} value={formatCurrency(metrics.averageOrderValue)} detail={tx('Completed sales only')} tone="success" />
          <StatTile label={tx('Stock alerts')} value={lowStock.length} detail={tx('Products below threshold')} tone={lowStock.length ? 'danger' : 'success'} />
        </div>
      </div>

      <Panel style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg }}>
            <div style={{ width: 40, height: 40, borderRadius: br.lg, background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BrainCircuit size={20} color="var(--accent)" />
            </div>
            <div>
              <p style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 15, margin: 0 }}>{tx('AI Smart Bill Scanner')}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 12, margin: '2px 0 0 0' }}>{tx('Instantly extract and post expense receipts, supplier bills, or sales invoices with custom character-level GPT.')}</p>
            </div>
          </div>
          <Button variant="default" onClick={goToScanBill}><BrainCircuit size={15} /> {tx('Scan Bill')}</Button>
        </div>
      </Panel>

      <Panel style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg }}>
            <div style={{ width: 40, height: 40, borderRadius: br.lg, background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={20} color="var(--accent)" />
            </div>
            <div>
              <p style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 15, margin: 0 }}>{tx('Invoicing & Billing')}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 12, margin: '2px 0 0 0' }}>{tx('Professional invoices with multi-currency, price levels, and WhatsApp sharing.')}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: sp.md }}>
            <Button variant="outline" onClick={() => { setActivePage('sales'); router.push('/sales'); }}>{tx('New Invoice')}</Button>
            <Button variant="default" onClick={() => { setActivePage('settings'); router.push('/settings'); }}>{tx('Templates')}</Button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: sp.xl, marginTop: sp.lg, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><FileText size={14} /> {invoiceTemplates.length} {tx('templates')}</span>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><DollarSign size={14} /> {priceLevels.length} {tx('price levels')}</span>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><RefreshCw size={14} /> {exchangeRates.length} {tx('exchange rates')}</span>
        </div>
      </Panel>

      {plan === 'free' && (
        <Panel style={{ padding: sp.xl }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp['3xl'], marginBottom: sp.lg, flexWrap: 'wrap' }}>
            <div>
              <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 14 }}>{tx('Free plan usage')}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                {uiFormat(settings.language, '{count} of {limit} monthly sales entries used. Pro removes usage limits and unlocks reports, team roles, and comparison tools.', { count: activeMonthSales, limit: planLimits[plan].salesEntries })}
              </p>
            </div>
            <Button variant="default" onClick={goToBilling}>{tx('Upgrade to Pro')}</Button>
          </div>
          <ProgressBar value={usage} tone={usage >= 85 ? 'warning' : 'accent'} />
        </Panel>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: grids.content, gap: sp.xl }}>
        <RecentSalesTable />
        <TopProductsChart data={topProducts} subtitle={plan === 'free' ? 'Top 3 on Free plan' : 'Top products by revenue'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: grids.sidePanel, gap: sp.xl }}>
        <AlertsPanel />
        <Panel>
          <PanelHeader title={tx('Executive Snapshot')} subtitle={tx('Current operating status')} />
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: sp.lg }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{tx('Week-over-week growth')}</span>
              <Badge tone={metrics.growth >= 0 ? 'success' : 'danger'}>{formatPercent(metrics.growth)}</Badge>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{tx('Plan')}</span>
              <Badge tone={isPaidPlan(plan) ? 'success' : 'warning'}>{planLabels[plan] || tx('Free')}</Badge>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{tx('Low stock items')}</span>
              <Badge tone={lowStock.length ? 'danger' : 'success'}>{lowStock.length}</Badge>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: sp.sm }}>
              <Button variant="outline" onClick={goToAnalytics}>{tx('Open Analytics')}</Button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
