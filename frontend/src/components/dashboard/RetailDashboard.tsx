'use client';
import { useMemo, useCallback, useState, useEffect } from 'react';
import { DollarSign, TrendingUp, UserPlus, ShoppingBag, BrainCircuit, BarChart2, Plus, Barcode } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';
import { BusinessHealthCard, PluginsRecommendationWidget, AIInsightsWidget, RecentActivityTable, SalesTargetGauge } from '@/components/dashboard/widgets';
import type { ActivePage } from '@/lib/store';
import type { AdvisorInsight } from '@/lib/api';

function KpiCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">{icon}</div>
        </div>
        <div className="text-2xl font-bold">{typeof value === 'number' ? formatCurrency(value) : value}</div>
      </CardContent>
    </Card>
  );
}

export function RetailDashboard() {
  const sales = useAppStore((s) => s.sales);
  const customers = useAppStore((s) => s.customers);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const settings = useAppStore((s) => s.settings);
  const router = useRouter();
  const tx = useCallback((v: string) => uiText(settings.language, v), [settings.language]);

  const activeSales = useMemo(() => sales.filter((s) => !s.deletedAt), [sales]);
  const completedSales = useMemo(() => activeSales.filter((s) => s.status === 'Completed'), [activeSales]);

  const today = new Date().toISOString().slice(0, 10);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const prevMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().slice(0, 7);

  const metrics = useMemo(() => {
    let todayRev = 0, monthRev = 0, prevRev = 0;
    for (const s of completedSales) {
      if (s.date === today) todayRev += s.amount;
      if (s.date.startsWith(thisMonth)) monthRev += s.amount;
      if (s.date.startsWith(prevMonth)) prevRev += s.amount;
    }
    const newCusts = customers.filter((c) => c.lastOrder?.startsWith(thisMonth)).length;
    const growth = prevRev ? ((monthRev - prevRev) / prevRev) * 100 : 0;
    return { todayRev, monthRev, newCusts, totalOrders: activeSales.length, growth };
  }, [completedSales, activeSales, customers]);

  const recentSales = useMemo(() =>
    [...activeSales].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5),
    [activeSales]
  );

  const [insights, setInsights] = useState<AdvisorInsight[]>([]);
  useEffect(() => {
    import('@/lib/api').then(({ fetchAdvisorInsights }) => {
      fetchAdvisorInsights().then(setInsights).catch(() => setInsights([]));
    });
  }, []);

  const goTo = (page: string) => { setActivePage(page as ActivePage); router.push(`/${page}`); };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{tx('Dashboard')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => goTo('pos')}><Barcode className="w-4 h-4 mr-2" />{tx('Open POS')}</Button>
          <Button onClick={() => goTo('scan-bill')}><BrainCircuit className="w-4 h-4 mr-2" />{tx('Scan Bill')}</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <BusinessHealthCard />
        </div>
        <PluginsRecommendationWidget />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label={tx("Today's Revenue")} value={metrics.todayRev} icon={<DollarSign className="w-4 h-4" />} />
        <KpiCard label={tx('Monthly Revenue')} value={metrics.monthRev} icon={<TrendingUp className="w-4 h-4" />} />
        <KpiCard label={tx('New Customers')} value={metrics.newCusts} icon={<UserPlus className="w-4 h-4" />} />
        <KpiCard label={tx('Total Orders')} value={metrics.totalOrders} icon={<ShoppingBag className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <button onClick={() => goTo('pos')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><Barcode className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('New Sale')}</p><p className="text-xs text-muted-foreground mt-1">{tx('POS barcode checkout')}</p></div>
        </button>
        <button onClick={() => goTo('sales')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><Plus className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('Invoice')}</p><p className="text-xs text-muted-foreground mt-1">{tx('Create an invoice')}</p></div>
        </button>
        <button onClick={() => goTo('scan-bill')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><BrainCircuit className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('Scan Bill')}</p><p className="text-xs text-muted-foreground mt-1">{tx('Snap a bill to extract data')}</p></div>
        </button>
        <button onClick={() => goTo('inventory')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><ShoppingBag className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('Inventory')}</p><p className="text-xs text-muted-foreground mt-1">{tx('Manage stock and products')}</p></div>
        </button>
      </div>

      <AIInsightsWidget insights={insights} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <RecentActivityTable />
        <SalesTargetGauge />
      </div>
    </div>
  );
}
