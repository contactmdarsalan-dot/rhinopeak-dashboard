'use client';

import { useMemo, useCallback, useState, useEffect } from 'react';
import { HardHat, DollarSign, AlertTriangle, Users, Calendar, PieChart, BrainCircuit, Plus, ShoppingBag, ClipboardList } from 'lucide-react';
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

function KpiCard({ label, value, icon, tone }: { label: string; value: string | number; icon: React.ReactNode; tone?: 'danger' | 'warning' | '' }) {
  const colorMap: Record<string, string> = {
    danger: 'bg-red-50 text-red-500',
    warning: 'bg-amber-50 text-amber-500',
  };
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tone ? colorMap[tone] : 'bg-primary/10 text-primary'}`}>{icon}</div>
        </div>
        <div className="text-2xl font-bold">{typeof value === 'number' ? formatCurrency(value) : value}</div>
      </CardContent>
    </Card>
  );
}

export function ConstructionDashboard() {
  const sales = useAppStore((s) => s.sales);
  const customers = useAppStore((s) => s.customers);
  const inventory = useAppStore((s) => s.inventory);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const settings = useAppStore((s) => s.settings);
  const router = useRouter();
  const tx = useCallback((v: string) => uiText(settings.language, v), [settings.language]);

  const activeSales = useMemo(() => sales.filter((s) => !s.deletedAt), [sales]);
  const completedSales = useMemo(() => activeSales.filter((s) => s.status === 'Completed'), [activeSales]);

  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthRev = useMemo(() =>
    completedSales.filter((s) => s.date.startsWith(thisMonth)).reduce((sum, s) => sum + s.amount, 0),
    [completedSales]
  );

  const materialAlerts = useMemo(() => inventory.filter((p) => p.status === 'Out of Stock' || p.status === 'Low Stock').length, [inventory]);
  const activeProjects = customers.length;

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
          <h1 className="text-2xl font-bold tracking-tight">{tx('Construction Dashboard')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => goTo('sales')}>
            <Plus className="w-4 h-4 mr-2" />{tx('New Project')}
          </Button>
          <Button onClick={() => goTo('scan-bill')}>
            <BrainCircuit className="w-4 h-4 mr-2" />{tx('Scan Bill')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <BusinessHealthCard />
        </div>
        <PluginsRecommendationWidget />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label={tx('Active Projects')} value={activeProjects} icon={<HardHat className="w-4 h-4" />} />
        <KpiCard label={tx('Monthly Spend')} value={monthRev} icon={<DollarSign className="w-4 h-4" />} />
        <KpiCard label={tx('Material Alerts')} value={materialAlerts} icon={<AlertTriangle className="w-4 h-4" />} tone={materialAlerts > 0 ? 'danger' : ''} />
        <KpiCard label={tx('Site Workers')} value={customers.length > 0 ? Math.ceil(customers.length * 3.5) : 0} icon={<Users className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <button onClick={() => goTo('sales')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><HardHat className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('Projects')}</p><p className="text-xs text-muted-foreground mt-1">{tx('Manage construction projects')}</p></div>
        </button>
        <button onClick={() => goTo('inventory')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><ShoppingBag className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('Materials')}</p><p className="text-xs text-muted-foreground mt-1">{tx('Track construction materials')}</p></div>
        </button>
        <button onClick={() => goTo('purchases')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><ClipboardList className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('Procurement')}</p><p className="text-xs text-muted-foreground mt-1">{tx('Supplier orders and payments')}</p></div>
        </button>
        <button onClick={() => goTo('calendar')} className="flex flex-col items-center gap-3 p-6 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent/5 transition-all">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><Calendar className="w-6 h-6 text-primary" /></div>
          <div className="text-center"><p className="font-semibold text-sm">{tx('Timeline')}</p><p className="text-xs text-muted-foreground mt-1">{tx('Project milestones and deadlines')}</p></div>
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
