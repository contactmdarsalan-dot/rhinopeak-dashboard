'use client';

import { Brain, DollarSign, TrendingUp, Package, Users, ShoppingCart, FileText, AlertTriangle, BarChart3, Calendar, Clock, Activity, Target, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface WidgetDefinition {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  sizes: Array<'small' | 'medium' | 'large' | 'full'>;
  defaultSize: 'small' | 'medium' | 'large' | 'full';
  minW: number;
  minH: number;
  industries: string[];
  permissions: string[];
  refreshInterval: number;
  component: string;
}

const ALL_INDUSTRIES = ['*'] as const;

export const WIDGET_REGISTRY: WidgetDefinition[] = [
  {
    id: 'business-health',
    title: 'Business Health Score',
    description: 'Overall business health gauge with component breakdown',
    icon: Activity,
    sizes: ['small', 'medium'],
    defaultSize: 'medium',
    minW: 2,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 300000,
    component: 'BusinessHealthCard',
  },
  {
    id: 'kpi-cards',
    title: 'KPI Cards',
    description: 'Today\'s revenue, profit, outstanding, cash, orders, customers',
    icon: DollarSign,
    sizes: ['full'],
    defaultSize: 'full',
    minW: 4,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 60000,
    component: 'KpiCardsRow',
  },
  {
    id: 'revenue-chart',
    title: 'Revenue Trend',
    description: 'Line chart showing revenue over time',
    icon: TrendingUp,
    sizes: ['medium', 'large', 'full'],
    defaultSize: 'large',
    minW: 3,
    minH: 3,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 300000,
    component: 'RevenueChart',
  },
  {
    id: 'cash-flow',
    title: 'Cash Flow',
    description: 'Cash in/out chart with running balance',
    icon: BarChart3,
    sizes: ['medium', 'large', 'full'],
    defaultSize: 'large',
    minW: 3,
    minH: 3,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 300000,
    component: 'CashFlowChart',
  },
  {
    id: 'ai-insights',
    title: 'AI Insights',
    description: 'Top AI-generated business insights',
    icon: Brain,
    sizes: ['medium', 'large', 'full'],
    defaultSize: 'large',
    minW: 3,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 60000,
    component: 'AIInsightsWidget',
  },
  {
    id: 'plugin-recommendations',
    title: 'AI Plugin Recommendations',
    description: 'Recommended plugins with ROI estimates',
    icon: Zap,
    sizes: ['small', 'medium'],
    defaultSize: 'medium',
    minW: 2,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 60000,
    component: 'PluginsRecommendationWidget',
  },
  {
    id: 'fraud-alerts',
    title: 'Fraud Alerts',
    description: 'Anomalous transaction alerts',
    icon: AlertTriangle,
    sizes: ['small', 'medium'],
    defaultSize: 'small',
    minW: 2,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 60000,
    component: 'FraudAlertWidget',
  },
  {
    id: 'tax-suggestions',
    title: 'Tax Suggestions',
    description: 'Tax optimization suggestions',
    icon: FileText,
    sizes: ['small', 'medium'],
    defaultSize: 'small',
    minW: 2,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 300000,
    component: 'TaxSuggestionsWidget',
  },
  {
    id: 'churn-prediction',
    title: 'Customer Churn Risk',
    description: 'Customers at risk of churning',
    icon: Users,
    sizes: ['medium', 'large'],
    defaultSize: 'medium',
    minW: 2,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 300000,
    component: 'ChurnPredictionsWidget',
  },
  {
    id: 'forecast',
    title: 'Revenue Forecast',
    description: '30-day revenue and demand forecast',
    icon: TrendingUp,
    sizes: ['medium', 'large', 'full'],
    defaultSize: 'large',
    minW: 3,
    minH: 3,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 300000,
    component: 'ForecastWidget',
  },
  {
    id: 'recent-activity',
    title: 'Recent Activity',
    description: 'Latest sales, invoices, and transactions',
    icon: Clock,
    sizes: ['medium', 'large'],
    defaultSize: 'medium',
    minW: 2,
    minH: 2,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 60000,
    component: 'RecentActivityTable',
  },
  {
    id: 'quick-actions',
    title: 'Quick Actions',
    description: 'Shortcut buttons for common tasks',
    icon: Zap,
    sizes: ['small', 'medium'],
    defaultSize: 'small',
    minW: 2,
    minH: 1,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 0,
    component: 'QuickActions',
  },
  {
    id: 'sales-target',
    title: 'Sales Target Progress',
    description: 'Progress rings for monthly targets',
    icon: Target,
    sizes: ['small', 'medium'],
    defaultSize: 'small',
    minW: 1,
    minH: 1,
    industries: ['*'] as unknown as string[],
    permissions: ['dashboard.view'],
    refreshInterval: 300000,
    component: 'SalesTargetGauge',
  },
  // --- Blueprint widget aliases (map to generic components) ---
  // Hotel
  { id: 'occupancy_rate', title: 'Occupancy Rate', description: 'Hotel room occupancy rate', icon: BarChart3, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'today_revenue', title: "Today's Revenue", description: 'Revenue for today', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'active_bookings', title: 'Active Bookings', description: 'Currently active bookings', icon: Calendar, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'housekeeping_status', title: 'Housekeeping Status', description: 'Room housekeeping status', icon: Activity, sizes: ['small', 'medium'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'revenue_trend', title: 'Revenue Trend', description: 'Revenue trend over time', icon: TrendingUp, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 3, minH: 3, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'RevenueChart' },
  { id: 'booking_channel', title: 'Bookings by Channel', description: 'Booking distribution by channel', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  // Restaurant
  { id: 'today_sales', title: "Today's Sales", description: 'Sales for today', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'active_orders', title: 'Active Orders', description: 'Currently active orders', icon: ShoppingCart, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'table_occupancy', title: 'Table Occupancy', description: 'Restaurant table occupancy', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'kitchen_queue', title: 'Kitchen Queue', description: 'Orders in the kitchen queue', icon: Clock, sizes: ['small', 'medium'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 30000, component: 'KpiCardsRow' },
  { id: 'top_items', title: 'Top Selling Items', description: 'Best-selling menu items', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'SalesTargetGauge' },
  { id: 'sales_trend', title: 'Sales Trend', description: 'Sales trend over time', icon: TrendingUp, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 3, minH: 3, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'RevenueChart' },
  // Pharmacy
  { id: 'expiring_medicines', title: 'Expiring Medicines', description: 'Medicines expiring soon', icon: AlertTriangle, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'today_prescriptions', title: "Today's Prescriptions", description: 'Prescriptions filled today', icon: FileText, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'low_stock', title: 'Low Stock Alerts', description: 'Items below reorder threshold', icon: Package, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'top_medicines', title: 'Top Medicines', description: 'Best-selling medicines', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'SalesTargetGauge' },
  { id: 'expiry_calendar', title: 'Expiry Calendar', description: 'Upcoming medicine expiry dates', icon: Calendar, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  // Manufacturing
  { id: 'oee', title: 'OEE', description: 'Overall Equipment Effectiveness', icon: Activity, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'production_target', title: 'Production vs Target', description: 'Production progress against target', icon: Target, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'quality_pass_rate', title: 'Quality Pass Rate', description: 'Product quality pass rate', icon: Activity, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'downtime', title: 'Machine Downtime', description: 'Machine downtime tracking', icon: Clock, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'production_trend', title: 'Production Trend', description: 'Production output over time', icon: TrendingUp, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 3, minH: 3, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'RevenueChart' },
  { id: 'inventory_status', title: 'Raw Material Status', description: 'Raw material inventory levels', icon: Package, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  // Construction
  { id: 'active_projects', title: 'Active Projects', description: 'Currently active construction projects', icon: Target, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'budget_vs_actual', title: 'Budget vs Actual', description: 'Budget comparison with actual spend', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'material_alerts', title: 'Material Alerts', description: 'Material shortage or overstock alerts', icon: AlertTriangle, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'site_attendance', title: 'Site Attendance', description: 'Worker attendance on site', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'project_timeline', title: 'Project Timeline', description: 'Project milestones and timeline', icon: Calendar, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'cost_breakdown', title: 'Cost Breakdown', description: 'Project cost breakdown analysis', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 3, minH: 3, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  // General / Service Company
  { id: 'pending_invoices', title: 'Pending Invoices', description: 'Unpaid invoices requiring action', icon: FileText, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'team_availability', title: 'Team Availability', description: 'Team member availability status', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'billable_hours', title: 'Billable Hours', description: 'Billable hours tracked this period', icon: Clock, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'this_month_income', title: 'This Month Income', description: 'Income for the current month', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'tax_estimate', title: 'Tax Estimate', description: 'Estimated tax liability', icon: FileText, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'mrr', title: 'Monthly Recurring Revenue', description: 'MRR tracking for subscription businesses', icon: TrendingUp, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'burn_rate', title: 'Burn Rate', description: 'Monthly cash burn rate', icon: BarChart3, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'cash_balance', title: 'Cash Balance', description: 'Current cash balance', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'active_customers', title: 'Active Customers', description: 'Currently active customer count', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'team_count', title: 'Team Count', description: 'Total team members', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'expense_breakdown', title: 'Expense Breakdown', description: 'Expense category breakdown', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'pending_orders', title: 'Pending Orders', description: 'Orders awaiting processing', icon: ShoppingCart, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'revenue', title: 'Revenue', description: 'Current revenue', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  // Agriculture
  { id: 'today_production', title: "Today's Production", description: 'Agricultural production today', icon: Package, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'crop_status', title: 'Crop Status', description: 'Current crop health and growth status', icon: Activity, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'livestock_health', title: 'Livestock Health', description: 'Livestock health monitoring', icon: Activity, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'inventory_alerts', title: 'Inventory Alerts', description: 'Farm inventory alerts', icon: AlertTriangle, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'yield_trend', title: 'Yield Trend', description: 'Crop yield trend over time', icon: TrendingUp, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 3, minH: 3, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'RevenueChart' },
  // Automobile
  { id: 'vehicle_stock', title: 'Vehicle Stock', description: 'Current vehicle inventory', icon: Package, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'pending_service', title: 'Pending Service', description: 'Vehicles pending service', icon: Clock, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'service_revenue', title: 'Service Revenue', description: 'Revenue from services', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  // E-commerce
  { id: 'today_orders', title: "Today's Orders", description: 'Orders received today', icon: ShoppingCart, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'pending_shipments', title: 'Pending Shipments', description: 'Orders awaiting shipment', icon: Package, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'abandoned_carts', title: 'Abandoned Carts', description: 'Shopping carts not converted', icon: ShoppingCart, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'top_products', title: 'Top Products', description: 'Best-selling products', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'SalesTargetGauge' },
  // Education
  { id: 'total_students', title: 'Total Students', description: 'Enrolled student count', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'today_attendance', title: "Today's Attendance", description: 'Student attendance today', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'fee_collection', title: 'Fee Collection', description: 'Fee collection status', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'upcoming_exams', title: 'Upcoming Exams', description: 'Scheduled examinations', icon: Calendar, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'class_performance', title: 'Class Performance', description: 'Academic performance metrics', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'enrollment_trend', title: 'Enrollment Trend', description: 'Student enrollment over time', icon: TrendingUp, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 3, minH: 3, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'RevenueChart' },
  // Hospital
  { id: 'today_appointments', title: "Today's Appointments", description: 'Appointments scheduled today', icon: Calendar, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'admitted_patients', title: 'Admitted Patients', description: 'Currently admitted patients', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'pharmacy_alerts', title: 'Pharmacy Alerts', description: 'Pharmacy stock and expiry alerts', icon: AlertTriangle, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'doctor_availability', title: 'Doctor Availability', description: 'On-duty doctor status', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'department_queue', title: 'Department Queue', description: 'Patient queue per department', icon: Clock, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 30000, component: 'KpiCardsRow' },
  // Logistics
  { id: 'active_shipments', title: 'Active Shipments', description: 'Currently active shipments', icon: Package, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'fleet_status', title: 'Fleet Status', description: 'Fleet vehicle status overview', icon: Activity, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'deliveries_today', title: 'Deliveries Today', description: 'Deliveries completed today', icon: Package, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'fleet_utilization', title: 'Fleet Utilization', description: 'Fleet usage and efficiency', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'delivery_performance', title: 'Delivery Performance', description: 'On-time delivery metrics', icon: Activity, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  // NGO
  { id: 'donor_count', title: 'Donor Count', description: 'Total donor count', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'funds_raised', title: 'Funds Raised', description: 'Total funds raised', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'volunteer_count', title: 'Volunteer Count', description: 'Active volunteer count', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'project_budget', title: 'Project Budget', description: 'Project budget allocation', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'impact_metrics', title: 'Impact Metrics', description: 'Social impact KPIs', icon: Activity, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  // Real Estate
  { id: 'active_listings', title: 'Active Listings', description: 'Currently active property listings', icon: Package, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'pending_deals', title: 'Pending Deals', description: 'Deals in negotiation', icon: FileText, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'this_month_revenue', title: 'This Month Revenue', description: 'Revenue for this month', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'client_inquiries', title: 'Client Inquiries', description: 'New client inquiries', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'sales_pipeline', title: 'Sales Pipeline', description: 'Deal pipeline stages', icon: TrendingUp, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'commission_forecast', title: 'Commission Forecast', description: 'Expected commission earnings', icon: DollarSign, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'ForecastWidget' },
  // Travel
  { id: 'upcoming_tours', title: 'Upcoming Tours', description: 'Scheduled tours and packages', icon: Calendar, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'KpiCardsRow' },
  { id: 'pending_payments', title: 'Pending Payments', description: 'Payments awaiting confirmation', icon: DollarSign, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'booking_trend', title: 'Booking Trend', description: 'Booking trend over time', icon: TrendingUp, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 3, minH: 3, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'RevenueChart' },
  { id: 'popular_destinations', title: 'Popular Destinations', description: 'Top travel destinations', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'SalesTargetGauge' },
  // Service Industry (Salon, Gym, Coworking, Consultancy, Freelancer, Startup)
  { id: 'staff_availability', title: 'Staff Availability', description: 'Staff availability status', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'customer_walkins', title: 'Walk-ins Today', description: 'Customer walk-ins today', icon: Users, sizes: ['small', 'medium'], defaultSize: 'small', minW: 1, minH: 1, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 60000, component: 'KpiCardsRow' },
  { id: 'popular_services', title: 'Popular Services', description: 'Most requested services', icon: BarChart3, sizes: ['medium', 'large'], defaultSize: 'medium', minW: 2, minH: 2, industries: ['*'] as unknown as string[], permissions: ['dashboard.view'], refreshInterval: 300000, component: 'SalesTargetGauge' },
];

export function getWidgetsForIndustry(industrySlug: string): WidgetDefinition[] {
  return WIDGET_REGISTRY.filter(
    (w) => w.industries.includes('*') || w.industries.includes(industrySlug)
  );
}

export function getWidgetDef(id: string): WidgetDefinition | undefined {
  return WIDGET_REGISTRY.find((w) => w.id === id);
}
