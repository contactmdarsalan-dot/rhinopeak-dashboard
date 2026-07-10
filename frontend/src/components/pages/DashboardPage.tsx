'use client';
import { useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { fetchAdvisorInsights, fetchFraudAlerts, fetchTaxSuggestions, fetchChurnPredictions, fetchForecast } from '@/lib/api';
import type { AdvisorInsight, FraudDetectionResult, TaxSuggestionResult, ChurnPredictionResult, ForecastResult } from '@/lib/api';
import { RetailDashboard } from '@/components/dashboard/RetailDashboard';
import { PharmacyDashboard } from '@/components/dashboard/PharmacyDashboard';
import { RestaurantDashboard } from '@/components/dashboard/RestaurantDashboard';
import { HotelDashboard } from '@/components/dashboard/HotelDashboard';
import { ManufacturingDashboard } from '@/components/dashboard/ManufacturingDashboard';
import { ConstructionDashboard } from '@/components/dashboard/ConstructionDashboard';
import { HospitalDashboard } from '@/components/dashboard/HospitalDashboard';
import {
  KpiCardsRow, useKpiData,
  RevenueChart,
  CashFlowChart,
  FraudAlertWidget,
  TaxSuggestionsWidget,
  ChurnPredictionsWidget,
  ForecastWidget,
  AIInsightsWidget,
  BusinessHealthCard,
  PluginsRecommendationWidget,
  RecentActivityTable,
  QuickActions,
  SalesTargetGauge,
} from '@/components/dashboard/widgets';
import { DashboardGrid, type GridWidget } from '@/components/dashboard/DashboardGrid';

function DefaultDashboard() {
  const sales = useAppStore((s) => s.sales);
  const settings = useAppStore((s) => s.settings);
  const tx = (v: string) => uiText(settings.language, v);

  const kpiData = useKpiData();

  const [insights, setInsights] = useState<AdvisorInsight[]>([]);
  const [fraud, setFraud] = useState<FraudDetectionResult | null>(null);
  const [tax, setTax] = useState<TaxSuggestionResult | null>(null);
  const [churn, setChurn] = useState<ChurnPredictionResult | null>(null);
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      fetchAdvisorInsights().catch(() => [] as AdvisorInsight[]),
      fetchFraudAlerts().catch(() => null),
      fetchTaxSuggestions().catch(() => null),
      fetchChurnPredictions().catch(() => null),
      fetchForecast().catch(() => null),
    ]).then(([ins, f, t, c, fc]) => {
      setInsights(ins);
      if (f && f.alertCount > 0) setFraud(f);
      if (t && t.suggestionCount > 0) setTax(t);
      if (c && c.totalAtRisk > 0) setChurn(c);
      if (fc) setForecast(fc);
    }).finally(() => setLoaded(true));
  }, []);

  const [savedWidgetLayout, setSavedWidgetLayout] = useState<Array<{ i: string; x: number; y: number; w: number; h: number }> | null>(null);

  useEffect(() => {
    import('@/lib/api').then(({ request }) => {
      request<{ layouts: Array<{ id: string; isDefault?: boolean; widgets: Array<{ widgetId: string; x: number; y: number; w: number; h: number }> }> }>('/dashboard/layouts').then((res) => {
        const defaultLayout = res.layouts?.find((l) => l.isDefault !== false);
        if (defaultLayout?.widgets?.length) {
          setSavedWidgetLayout(defaultLayout.widgets.map((w) => ({
            i: w.widgetId,
            x: w.x,
            y: w.y,
            w: w.w,
            h: w.h,
          })));
        }
      }).catch(() => {});
    }).catch(() => {});
  }, []);

  const handleLayoutSave = useCallback((layout: Array<{ i: string; x: number; y: number; w: number; h: number }>) => {
    import('@/lib/api').then(({ request }) => {
      request('/dashboard/layouts', {
        method: 'POST',
        body: JSON.stringify({
          id: 'default',
          name: 'Default Layout',
          role: 'owner',
          isDefault: true,
          widgets: layout.map((l) => ({
            widgetId: l.i,
            x: l.x,
            y: l.y,
            w: l.w,
            h: l.h,
            pinned: false,
            hidden: false,
          })),
        }),
      }).catch(() => {});
    });
  }, []);

  const widgets: GridWidget[] = [
    {
      id: 'business-health',
      component: <BusinessHealthCard />,
      defaultW: 8,
      defaultH: 2,
      title: 'Business Health',
    },
    {
      id: 'plugin-recommendations',
      component: <PluginsRecommendationWidget />,
      defaultW: 4,
      defaultH: 2,
      title: 'AI Recommendations',
    },
    {
      id: 'kpi-cards',
      component: <KpiCardsRow data={kpiData} />,
      defaultW: 12,
      defaultH: 2,
      title: 'KPI Cards',
    },
    {
      id: 'revenue-chart',
      component: <RevenueChart />,
      defaultW: 6,
      defaultH: 3,
      title: 'Revenue Trend',
    },
    {
      id: 'cash-flow',
      component: <CashFlowChart />,
      defaultW: 6,
      defaultH: 3,
      title: 'Cash Flow',
    },
    {
      id: 'quick-actions',
      component: <QuickActions />,
      defaultW: 4,
      defaultH: 2,
      title: 'Quick Actions',
    },
    {
      id: 'sales-target',
      component: <SalesTargetGauge />,
      defaultW: 2,
      defaultH: 2,
      title: 'Sales Target',
    },
    ...(loaded ? [
      ...(fraud?.alertCount ? [{
        id: 'fraud-alerts',
        component: <FraudAlertWidget data={fraud!} />,
        defaultW: 4,
        defaultH: 2,
        title: 'Fraud Alerts',
      }] : []),
      ...(tax?.suggestionCount ? [{
        id: 'tax-suggestions',
        component: <TaxSuggestionsWidget data={tax!} />,
        defaultW: 4,
        defaultH: 2,
        title: 'Tax Suggestions',
      }] : []),
      ...(churn?.totalAtRisk ? [{
        id: 'churn-prediction',
        component: <ChurnPredictionsWidget data={churn!} />,
        defaultW: 4,
        defaultH: 2,
        title: 'Churn Risk',
      }] : []),
      ...(forecast ? [{
        id: 'forecast',
        component: <ForecastWidget data={forecast!} />,
        defaultW: 6,
        defaultH: 3,
        title: 'Forecast',
      }] : []),
      {
        id: 'ai-insights',
        component: <AIInsightsWidget insights={insights} />,
        defaultW: 8,
        defaultH: 2,
        title: 'AI Insights',
      },
      {
        id: 'recent-activity',
        component: <RecentActivityTable />,
        defaultW: 4,
        defaultH: 3,
        title: 'Recent Activity',
      },
    ] as GridWidget[] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{tx('Dashboard')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
      </div>

      <DashboardGrid
        widgets={widgets}
        onLayoutSave={handleLayoutSave}
        savedLayout={savedWidgetLayout ?? undefined}
        rowHeight={130}
      />
    </div>
  );
}

export function DashboardPage() {
  const businesses = useAppStore((s) => s.businesses);
  const industry = businesses?.[0]?.category;

  switch (industry) {
    case 'Retail & Wholesale':
    case 'Mart / Supermarket':
      return <RetailDashboard />;
    case 'Pharmacy':
      return <PharmacyDashboard />;
    case 'Hotel':
      return <HotelDashboard />;
    case 'Restaurant':
      return <RestaurantDashboard />;
    case 'Manufacturing & Production':
      return <ManufacturingDashboard />;
    case 'Construction':
      return <ConstructionDashboard />;
    case 'Hospital & Clinic':
      return <HospitalDashboard />;
    default:
      return <DefaultDashboard />;
  }
}
