'use client';

import { useEffect } from 'react';
import type { ComponentType } from 'react';
import { registerWidgetComponent, WidgetComponentProps } from '@/components/dashboard/DashboardBuilder';
import { BusinessHealthCard } from './BusinessHealthCard';
import { PluginsRecommendationWidget } from './PluginsRecommendationWidget';
import { RecentActivityTable } from './RecentActivityTable';
import { QuickActions } from './QuickActions';
import { SalesTargetGauge } from './SalesTargetGauge';
import { AIInsightsWidget } from './AIInsightsWidget';

/**
 * Registers all widget components with the DashboardBuilder.
 * Call this once at the app root or dashboard layout level.
 */
export function useRegisterWidgets() {
  useEffect(() => {
    registerWidgetComponent('business-health', BusinessHealthCard as unknown as ComponentType<WidgetComponentProps>);
    registerWidgetComponent('plugin-recommendations', PluginsRecommendationWidget as unknown as ComponentType<WidgetComponentProps>);
    registerWidgetComponent('recent-activity', RecentActivityTable as unknown as ComponentType<WidgetComponentProps>);
    registerWidgetComponent('quick-actions', QuickActions as unknown as ComponentType<WidgetComponentProps>);
    registerWidgetComponent('sales-target', SalesTargetGauge as unknown as ComponentType<WidgetComponentProps>);
    registerWidgetComponent('ai-insights', AIInsightsWidget as unknown as ComponentType<WidgetComponentProps>);
  }, []);
}
