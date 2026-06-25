'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, BarChart2, BookOpen, Building2, Calculator,
  CheckCircle2, ChevronDown, CreditCard, LayoutDashboard, Package,
  ReceiptText, Rocket, RotateCcw, ScanLine, ShieldCheck, ShoppingCart,
  Sparkles, Users, WalletCards, PlusCircle, BrainCircuit, MessageSquare,
  ScrollText, TrendingUp, DollarSign, Percent, FileSpreadsheet, Archive,
  BellRing, FileText, Settings, Truck, RotateCcw as RotateIcon,
  Warehouse, ClipboardCheck, Clock, BarChart3, Globe, Link2,
  NotebookTabs, FileType, Stamp, Factory, Cpu, Home, Lock,
} from 'lucide-react';
import { Badge, Button, Panel, PanelHeader, StatTile } from '@/components/ui/Primitives';
import { sp, br, fs, grids } from '@/lib/layout';
import { translate, TranslationKey } from '@/lib/i18n';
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

const ALL_STEPS: Step[] = [
  { id: 'welcome', titleKey: 'guide.welcome', subtitleKey: 'guide.welcomeCopy', icon: Rocket, durationKey: 'guide.min1' },
  { id: 'dashboard', titleKey: 'guide.dashboard', subtitleKey: 'guide.dashboardCopy', icon: LayoutDashboard, href: '/dashboard', durationKey: 'guide.min2' },
  { id: 'profile', titleKey: 'guide.profile', subtitleKey: 'guide.profileCopy', icon: Building2, href: '/settings', durationKey: 'guide.min2' },
  { id: 'inventory', titleKey: 'guide.inventory', subtitleKey: 'guide.inventoryCopy', icon: Package, href: '/inventory', durationKey: 'guide.min5' },
  { id: 'first-sale', titleKey: 'guide.firstSale', subtitleKey: 'guide.firstSaleCopy', icon: ShoppingCart, href: '/sales', durationKey: 'guide.min3' },
  { id: 'expenses', titleKey: 'guide.expenses', subtitleKey: 'guide.expensesCopy', icon: WalletCards, href: '/expenses', durationKey: 'guide.min3' },
  { id: 'purchases', titleKey: 'guide.purchases', subtitleKey: 'guide.purchasesCopy', icon: ReceiptText, href: '/purchases', durationKey: 'guide.min3' },
  { id: 'parties', titleKey: 'guide.parties', subtitleKey: 'guide.partiesCopy', icon: Users, href: '/parties', durationKey: 'guide.min2' },
  { id: 'customers', titleKey: 'guide.customers', subtitleKey: 'guide.customersCopy', icon: Users, href: '/customers', durationKey: 'guide.min2' },
  { id: 'suppliers', titleKey: 'guide.suppliers', subtitleKey: 'guide.suppliersCopy', icon: Truck, href: '/suppliers', durationKey: 'guide.min2' },
  { id: 'purchase-returns', titleKey: 'guide.purchaseReturns', subtitleKey: 'guide.purchaseReturnsCopy', icon: RotateIcon, href: '/purchase-returns', durationKey: 'guide.min2' },
  { id: 'cash-bank', titleKey: 'guide.cashBank', subtitleKey: 'guide.cashBankCopy', icon: CreditCard, href: '/cash-bank', durationKey: 'guide.min2' },
  { id: 'accounting', titleKey: 'guide.accounting', subtitleKey: 'guide.accountingCopy', icon: Calculator, href: '/accounting', durationKey: 'guide.min3' },
  { id: 'advanced-accounting', titleKey: 'guide.advancedAccounting', subtitleKey: 'guide.advancedAccountingCopy', icon: TrendingUp, href: '/advanced-accounting', durationKey: 'guide.min5' },
  { id: 'bank-reconciliation', titleKey: 'guide.bankReconciliation', subtitleKey: 'guide.bankReconciliationCopy', icon: DollarSign, href: '/bank-reconciliation', durationKey: 'guide.min4' },
  { id: 'bank-feeds', titleKey: 'guide.bankFeeds', subtitleKey: 'guide.bankFeedsCopy', icon: Link2, href: '/bank-feeds', durationKey: 'guide.min4' },
  { id: 'tax-compliance', titleKey: 'guide.taxCompliance', subtitleKey: 'guide.taxComplianceCopy', icon: Percent, href: '/tax-compliance', durationKey: 'guide.min5' },
  { id: 'audit-trail', titleKey: 'guide.auditTrail', subtitleKey: 'guide.auditTrailCopy', icon: FileSpreadsheet, href: '/audit-trail', durationKey: 'guide.min2' },
  { id: 'payroll', titleKey: 'guide.payroll', subtitleKey: 'guide.payrollCopy', icon: DollarSign, href: '/payroll', durationKey: 'guide.min4' },
  { id: 'invoicing', titleKey: 'guide.invoicing', subtitleKey: 'guide.invoicingCopy', icon: ScrollText, href: '/invoicing', durationKey: 'guide.min4' },
  { id: 'credit-notes', titleKey: 'guide.creditNotes', subtitleKey: 'guide.creditNotesCopy', icon: NotebookTabs, href: '/credit-notes', durationKey: 'guide.min2' },
  { id: 'debit-notes', titleKey: 'guide.debitNotes', subtitleKey: 'guide.debitNotesCopy', icon: FileType, href: '/debit-notes', durationKey: 'guide.min2' },
  { id: 'e-invoice', titleKey: 'guide.eInvoice', subtitleKey: 'guide.eInvoiceCopy', icon: Globe, href: '/e-invoice', durationKey: 'guide.min5' },
  { id: 'invoice-templates', titleKey: 'guide.invoiceTemplates', subtitleKey: 'guide.invoiceTemplatesCopy', icon: Stamp, href: '/invoice-templates', durationKey: 'guide.min3' },
  { id: 'scanning', titleKey: 'guide.scanning', subtitleKey: 'guide.scanningCopy', icon: ScanLine, href: '/scan-bill', durationKey: 'guide.min5' },
  { id: 'stock-transfers', titleKey: 'guide.stockTransfers', subtitleKey: 'guide.stockTransfersCopy', icon: Archive, href: '/stock-transfers', durationKey: 'guide.min3' },
  { id: 'wms', titleKey: 'guide.wms', subtitleKey: 'guide.wmsCopy', icon: Warehouse, href: '/wms', durationKey: 'guide.min5' },
  { id: 'procurement', titleKey: 'guide.procurement', subtitleKey: 'guide.procurementCopy', icon: TrendingUp, href: '/procurement', durationKey: 'guide.min5' },
  { id: 'grns', titleKey: 'guide.grns', subtitleKey: 'guide.grnsCopy', icon: ClipboardCheck, href: '/grns', durationKey: 'guide.min3' },
  { id: 'gdns', titleKey: 'guide.gdns', subtitleKey: 'guide.gdnsCopy', icon: ClipboardCheck, href: '/gdns', durationKey: 'guide.min3' },
  { id: 'manufacturing', titleKey: 'guide.manufacturing', subtitleKey: 'guide.manufacturingCopy', icon: Factory, href: '/manufacturing', durationKey: 'guide.min5' },
  { id: 'work-centers', titleKey: 'guide.workCenters', subtitleKey: 'guide.workCentersCopy', icon: Settings, href: '/work-centers', durationKey: 'guide.min3' },
  { id: 'boms', titleKey: 'guide.boms', subtitleKey: 'guide.bomsCopy', icon: FileText, href: '/boms', durationKey: 'guide.min4' },
  { id: 'routings', titleKey: 'guide.routings', subtitleKey: 'guide.routingsCopy', icon: BarChart3, href: '/routings', durationKey: 'guide.min3' },
  { id: 'work-orders', titleKey: 'guide.workOrders', subtitleKey: 'guide.workOrdersCopy', icon: FileText, href: '/work-orders', durationKey: 'guide.min4' },
  { id: 'batch-records', titleKey: 'guide.batchRecords', subtitleKey: 'guide.batchRecordsCopy', icon: Archive, href: '/batch-records', durationKey: 'guide.min4' },
  { id: 'mrp', titleKey: 'guide.mrp', subtitleKey: 'guide.mrpCopy', icon: Cpu, href: '/mrp', durationKey: 'guide.min5' },
  { id: 'cost-cards', titleKey: 'guide.costCards', subtitleKey: 'guide.costCardsCopy', icon: Calculator, href: '/cost-cards', durationKey: 'guide.min3' },
  { id: 'costing-engine', titleKey: 'guide.costingEngine', subtitleKey: 'guide.costingEngineCopy', icon: BarChart3, href: '/costing-engine', durationKey: 'guide.min4' },
  { id: 'qc', titleKey: 'guide.qc', subtitleKey: 'guide.qcCopy', icon: ClipboardCheck, href: '/qc-advanced', durationKey: 'guide.min4' },
  { id: 'qms', titleKey: 'guide.qms', subtitleKey: 'guide.qmsCopy', icon: ShieldCheck, href: '/qms', durationKey: 'guide.min5' },
  { id: 'iso-compliance', titleKey: 'guide.isoCompliance', subtitleKey: 'guide.isoComplianceCopy', icon: FileSpreadsheet, href: '/iso-compliance', durationKey: 'guide.min5' },
  { id: 'ird-compliance', titleKey: 'guide.irdCompliance', subtitleKey: 'guide.irdComplianceCopy', icon: Globe, href: '/ird-compliance', durationKey: 'guide.min4' },
  { id: 'labor-tracking', titleKey: 'guide.laborTracking', subtitleKey: 'guide.laborTrackingCopy', icon: Clock, href: '/labor-tracking', durationKey: 'guide.min4' },
  { id: 'costing-advanced', titleKey: 'guide.costingAdvanced', subtitleKey: 'guide.costingAdvancedCopy', icon: Calculator, href: '/costing-advanced', durationKey: 'guide.min4' },
  { id: 'ai-chat', titleKey: 'guide.aiChat', subtitleKey: 'guide.aiChatCopy', icon: MessageSquare, href: '/ai-chat', durationKey: 'guide.min3' },
  { id: 'iot', titleKey: 'guide.iot', subtitleKey: 'guide.iotCopy', icon: Cpu, href: '/iot-dashboard', durationKey: 'guide.min5' },
  { id: 'anomaly-detection', titleKey: 'guide.anomalyDetection', subtitleKey: 'guide.anomalyDetectionCopy', icon: BrainCircuit, href: '/analytics', durationKey: 'guide.min3' },
  { id: 'reports', titleKey: 'guide.reports', subtitleKey: 'guide.reportsCopy', icon: BarChart2, href: '/reports', durationKey: 'guide.min3' },
  { id: 'analytics', titleKey: 'guide.analytics', subtitleKey: 'guide.analyticsCopy', icon: TrendingUp, href: '/analytics', durationKey: 'guide.min3' },
  { id: 'documents', titleKey: 'guide.documents', subtitleKey: 'guide.documentsCopy', icon: Archive, href: '/documents', durationKey: 'guide.min2' },
  { id: 'reminders', titleKey: 'guide.reminders', subtitleKey: 'guide.remindersCopy', icon: BellRing, href: '/reminders', durationKey: 'guide.min3' },
  { id: 'billing', titleKey: 'guide.billing', subtitleKey: 'guide.billingCopy', icon: CreditCard, href: '/billing', durationKey: 'guide.min3' },
  { id: 'team', titleKey: 'guide.team', subtitleKey: 'guide.teamCopy', icon: ShieldCheck, href: '/team', durationKey: 'guide.min5' },
];

const FEATURE_SECTIONS = [
  {
    titleKey: 'guide.sectionSetup',
    subtitleKey: 'guide.sectionGettingStarted',
    stepIds: ['welcome', 'dashboard', 'profile'],
  },
  {
    titleKey: 'guide.sectionDailyOps',
    subtitleKey: 'guide.sectionDailyOps',
    stepIds: ['inventory', 'first-sale', 'expenses', 'purchases'],
  },
  {
    titleKey: 'guide.sectionPeople',
    subtitleKey: 'guide.sectionPeopleDetail',
    stepIds: ['parties', 'customers', 'suppliers', 'purchase-returns'],
  },
  {
    titleKey: 'guide.sectionFinance',
    subtitleKey: 'guide.sectionFinanceDetail',
    stepIds: ['cash-bank', 'accounting', 'advanced-accounting', 'bank-reconciliation', 'bank-feeds', 'tax-compliance', 'audit-trail', 'payroll'],
  },
  {
    titleKey: 'guide.sectionBilling',
    subtitleKey: 'guide.sectionBillingDetail',
    stepIds: ['invoicing', 'credit-notes', 'debit-notes', 'e-invoice', 'invoice-templates'],
  },
  {
    titleKey: 'guide.sectionSupplyChain',
    subtitleKey: 'guide.sectionSupplyChainDetail',
    stepIds: ['scanning', 'stock-transfers', 'wms', 'procurement', 'grns', 'gdns'],
  },
  {
    titleKey: 'guide.sectionManufacturing',
    subtitleKey: 'guide.sectionManufacturingDetail',
    stepIds: ['manufacturing', 'work-centers', 'boms', 'routings', 'work-orders', 'batch-records', 'mrp', 'cost-cards', 'costing-engine'],
  },
  {
    titleKey: 'guide.sectionQuality',
    subtitleKey: 'guide.sectionQualityDetail',
    stepIds: ['qc', 'qms', 'iso-compliance', 'ird-compliance'],
  },
  {
    titleKey: 'guide.sectionWorkforce',
    subtitleKey: 'guide.sectionWorkforceDetail',
    stepIds: ['labor-tracking', 'costing-advanced'],
  },
  {
    titleKey: 'guide.sectionAI',
    subtitleKey: 'guide.sectionAIDetail',
    stepIds: ['ai-chat', 'iot', 'anomaly-detection'],
  },
  {
    titleKey: 'guide.sectionReporting',
    subtitleKey: 'guide.sectionReportingDetail',
    stepIds: ['reports', 'analytics', 'documents', 'reminders', 'billing', 'team'],
  },
];

const ALL_FEATURES: {
  id: string;
  href: string;
  navKey: string;
  icon: React.ElementType;
  guideStepId?: string;
}[] = [
  { id: 'dashboard', href: '/dashboard', navKey: 'nav.dashboard', icon: LayoutDashboard, guideStepId: 'dashboard' },
  { id: 'guide', href: '/guide', navKey: 'nav.guide', icon: BookOpen, guideStepId: 'welcome' },
  { id: 'quick-add', href: '/quick-add', navKey: 'nav.quickAdd', icon: PlusCircle },
  { id: 'sales', href: '/sales', navKey: 'nav.sales', icon: ShoppingCart, guideStepId: 'first-sale' },
  { id: 'purchases', href: '/purchases', navKey: 'nav.purchases', icon: ReceiptText, guideStepId: 'purchases' },
  { id: 'expenses', href: '/expenses', navKey: 'nav.expenses', icon: WalletCards, guideStepId: 'expenses' },
  { id: 'purchase-returns', href: '/purchase-returns', navKey: 'nav.purchaseReturns', icon: ReceiptText, guideStepId: 'purchase-returns' },
  { id: 'parties', href: '/parties', navKey: 'nav.parties', icon: Building2, guideStepId: 'parties' },
  { id: 'customers', href: '/customers', navKey: 'nav.customers', icon: Users, guideStepId: 'customers' },
  { id: 'suppliers', href: '/suppliers', navKey: 'nav.suppliers', icon: Truck, guideStepId: 'suppliers' },
  { id: 'inventory', href: '/inventory', navKey: 'nav.inventory', icon: Package, guideStepId: 'inventory' },
  { id: 'stock-transfers', href: '/stock-transfers', navKey: 'nav.stockTransfers', icon: Archive, guideStepId: 'stock-transfers' },
  { id: 'cash-bank', href: '/cash-bank', navKey: 'nav.cashBank', icon: CreditCard, guideStepId: 'cash-bank' },
  { id: 'accounting', href: '/accounting', navKey: 'nav.accounting', icon: Calculator, guideStepId: 'accounting' },
  { id: 'advanced-accounting', href: '/advanced-accounting', navKey: 'nav.advancedAccounting', icon: TrendingUp, guideStepId: 'advanced-accounting' },
  { id: 'bank-reconciliation', href: '/bank-reconciliation', navKey: 'nav.bankReconciliation', icon: DollarSign, guideStepId: 'bank-reconciliation' },
  { id: 'bank-feeds', href: '/bank-feeds', navKey: 'nav.bankFeeds', icon: Link2, guideStepId: 'bank-feeds' },
  { id: 'tax-compliance', href: '/tax-compliance', navKey: 'nav.taxCompliance', icon: Percent, guideStepId: 'tax-compliance' },
  { id: 'audit-trail', href: '/audit-trail', navKey: 'nav.auditTrail', icon: FileSpreadsheet, guideStepId: 'audit-trail' },
  { id: 'payroll', href: '/payroll', navKey: 'nav.payroll', icon: DollarSign, guideStepId: 'payroll' },
  { id: 'invoicing', href: '/invoicing', navKey: 'nav.invoicing', icon: ScrollText, guideStepId: 'invoicing' },
  { id: 'credit-notes', href: '/credit-notes', navKey: 'nav.creditNotes', icon: NotebookTabs, guideStepId: 'credit-notes' },
  { id: 'debit-notes', href: '/debit-notes', navKey: 'nav.debitNotes', icon: FileType, guideStepId: 'debit-notes' },
  { id: 'e-invoice', href: '/e-invoice', navKey: 'nav.einvoice', icon: Globe, guideStepId: 'e-invoice' },
  { id: 'invoice-templates', href: '/invoice-templates', navKey: 'nav.invoiceTemplates', icon: Stamp, guideStepId: 'invoice-templates' },
  { id: 'scan-bill', href: '/scan-bill', navKey: 'nav.scanBill', icon: BrainCircuit, guideStepId: 'scanning' },
  { id: 'wms', href: '/wms', navKey: 'nav.wms', icon: Warehouse, guideStepId: 'wms' },
  { id: 'procurement', href: '/procurement', navKey: 'nav.procurement', icon: TrendingUp, guideStepId: 'procurement' },
  { id: 'grns', href: '/grns', navKey: 'nav.grns', icon: ClipboardCheck, guideStepId: 'grns' },
  { id: 'gdns', href: '/gdns', navKey: 'nav.gdns', icon: ClipboardCheck, guideStepId: 'gdns' },
  { id: 'manufacturing', href: '/manufacturing', navKey: 'nav.manufacturing', icon: Factory, guideStepId: 'manufacturing' },
  { id: 'work-centers', href: '/work-centers', navKey: 'nav.workCenters', icon: Settings, guideStepId: 'work-centers' },
  { id: 'boms', href: '/boms', navKey: 'nav.boms', icon: FileText, guideStepId: 'boms' },
  { id: 'routings', href: '/routings', navKey: 'nav.routings', icon: BarChart3, guideStepId: 'routings' },
  { id: 'work-orders', href: '/work-orders', navKey: 'nav.workOrders', icon: FileText, guideStepId: 'work-orders' },
  { id: 'batch-records', href: '/batch-records', navKey: 'nav.batchRecords', icon: Archive, guideStepId: 'batch-records' },
  { id: 'mrp', href: '/mrp', navKey: 'nav.mrp', icon: Cpu, guideStepId: 'mrp' },
  { id: 'cost-cards', href: '/cost-cards', navKey: 'nav.costCards', icon: Calculator, guideStepId: 'cost-cards' },
  { id: 'costing-engine', href: '/costing-engine', navKey: 'nav.costing-engine', icon: BarChart3, guideStepId: 'costing-engine' },
  { id: 'qc-advanced', href: '/qc-advanced', navKey: 'nav.qc', icon: ClipboardCheck, guideStepId: 'qc' },
  { id: 'qms', href: '/qms', navKey: 'nav.qms', icon: ShieldCheck, guideStepId: 'qms' },
  { id: 'iso-compliance', href: '/iso-compliance', navKey: 'nav.iso-compliance', icon: FileSpreadsheet, guideStepId: 'iso-compliance' },
  { id: 'ird-compliance', href: '/ird-compliance', navKey: 'nav.ird-compliance', icon: Globe, guideStepId: 'ird-compliance' },
  { id: 'labor-tracking', href: '/labor-tracking', navKey: 'nav.labor', icon: Clock, guideStepId: 'labor-tracking' },
  { id: 'costing-advanced', href: '/costing-advanced', navKey: 'nav.costing', icon: Calculator, guideStepId: 'costing-advanced' },
  { id: 'ai-chat', href: '/ai-chat', navKey: 'nav.aiChat', icon: MessageSquare, guideStepId: 'ai-chat' },
  { id: 'iot-dashboard', href: '/iot-dashboard', navKey: 'nav.iot-dashboard', icon: Cpu, guideStepId: 'iot' },
  { id: 'analytics', href: '/analytics', navKey: 'nav.analytics', icon: BarChart2, guideStepId: 'analytics' },
  { id: 'reports', href: '/reports', navKey: 'nav.reports', icon: FileText, guideStepId: 'reports' },
  { id: 'documents', href: '/documents', navKey: 'nav.documents', icon: Archive, guideStepId: 'documents' },
  { id: 'reminders', href: '/reminders', navKey: 'nav.reminders', icon: BellRing, guideStepId: 'reminders' },
  { id: 'billing', href: '/billing', navKey: 'nav.billing', icon: CreditCard, guideStepId: 'billing' },
  { id: 'team', href: '/team', navKey: 'nav.team', icon: ShieldCheck, guideStepId: 'team' },
  { id: 'settings', href: '/settings', navKey: 'nav.settings', icon: Settings, guideStepId: 'profile' },
  { id: 'order-to-cash', href: '/order-to-cash', navKey: 'nav.orderToCash', icon: ShoppingCart },
  { id: 'procure-to-pay', href: '/procure-to-pay', navKey: 'nav.procureToPay', icon: ReceiptText },
  { id: 'loan-management', href: '/loan-management', navKey: 'nav.loanManagement', icon: DollarSign },
  { id: 'period-locking', href: '/period-locking', navKey: 'nav.periodLocking', icon: Lock },
  { id: 'oee-kpi', href: '/oee-kpi', navKey: 'nav.oeeKpi', icon: TrendingUp },
  { id: 'production-bi', href: '/production-bi', navKey: 'nav.production-bi', icon: BarChart2 },
  { id: 'standard-cost-cards', href: '/standard-cost-cards', navKey: 'nav.standardCostCards', icon: Calculator },
];

const FEATURE_DESCRIPTIONS: Record<string, Record<string, string>> = {
  en: {
    dashboard: 'At-a-glance business performance with real-time KPIs',
    guide: 'Interactive walkthrough of all features and workflows',
    'quick-add': 'Quickly create sales, purchases, expenses, and more',
    sales: 'Manage invoices, orders, and sales transactions',
    purchases: 'Record and track purchase orders and bills',
    expenses: 'Log and categorize business expenses',
    'purchase-returns': 'Handle returns and credit from suppliers',
    parties: 'Manage all business contacts in one place',
    customers: 'Customer management, history, and engagement',
    suppliers: 'Supplier management and purchase history',
    inventory: 'Real-time stock tracking across warehouses',
    'stock-transfers': 'Transfer stock between warehouses',
    'cash-bank': 'Cash and bank account management',
    accounting: 'Full double-entry accounting with journal entries',
    'advanced-accounting': 'Advanced accounting with multi-currency support',
    'bank-reconciliation': 'Auto-match bank transactions with records',
    'bank-feeds': 'Automatic bank transaction feeds',
    'tax-compliance': 'Tax calculation, filing, and compliance reports',
    'audit-trail': 'Complete audit log of all system changes',
    payroll: 'Employee salary, deductions, and payment processing',
    invoicing: 'Create and send professional invoices',
    'credit-notes': 'Issue credit notes for returned goods',
    'debit-notes': 'Issue debit notes for additional charges',
    'e-invoice': 'Government-compliant e-invoicing for Nepal (IRD)',
    'invoice-templates': 'Customizable invoice layout templates',
    'scan-bill': 'AI-powered bill and receipt scanning',
    wms: 'Warehouse management with bin locations and picking',
    procurement: 'End-to-end procurement and purchase orders',
    grns: 'Goods receipt notes for incoming inventory',
    gdns: 'Goods dispatch notes for outgoing shipments',
    manufacturing: 'Production management and manufacturing orders',
    'work-centers': 'Define work centers and production resources',
    boms: 'Bill of materials for product manufacturing',
    routings: 'Production routing and process flow definitions',
    'work-orders': 'Create and track production work orders',
    'batch-records': 'Batch-level tracking for traceability',
    mrp: 'Material requirements planning and forecasting',
    'cost-cards': 'Standard cost cards for product costing',
    'costing-engine': 'Real-time cost calculation engine',
    'qc-advanced': 'Quality control inspections and testing',
    qms: 'Quality management system with CAPA and NCR',
    'iso-compliance': 'ISO 9001 / GMP compliance management',
    'ird-compliance': 'IRD Nepal compliance for tax and e-invoice',
    'labor-tracking': 'Employee clock-in/out and attendance',
    'costing-advanced': 'AVCO and FIFO costing methods',
    'ai-chat': 'AI assistant for business insights and help',
    'iot-dashboard': 'IoT device monitoring and sensor data',
    analytics: 'Business analytics and performance dashboards',
    reports: 'Customizable business reports and exports',
    documents: 'Central document storage and management',
    reminders: 'Automated reminders for pending tasks',
    billing: 'Subscription billing and usage management',
    team: 'Team members, roles, and permissions',
    settings: 'Business profile, preferences, and configuration',
    'order-to-cash': 'End-to-end order-to-cash cycle tracking',
    'procure-to-pay': 'Full procure-to-pay cycle management',
    'loan-management': 'Loan tracking, repayment, and interest calculation',
    'period-locking': 'Lock accounting periods to prevent edits',
    'oee-kpi': 'Overall equipment effectiveness and KPI tracking',
    'production-bi': 'Production business intelligence and dashboards',
    'standard-cost-cards': 'Standard cost card creation and variance analysis',
  },
  ne: {
    dashboard: 'व्यवसायको एक नजरमा प्रदर्शन र वास्तविक समय KPIs',
    guide: 'सबै सुविधा र कार्यप्रवाहको अन्तरक्रियात्मक भ्रमण',
    'quick-add': 'बिक्री, खरिद, खर्च र अन्य द्रुत सिर्जना',
    sales: 'इनभ्वाइस, अर्डर र बिक्री लेनदेन व्यवस्थापन',
    purchases: 'खरिद अर्डर र बिल रेकर्ड गर्नुहोस्',
    expenses: 'व्यावसायिक खर्च लग र वर्गीकरण',
    'purchase-returns': 'आपूर्तिकर्ताबाट फिर्ता र क्रेडिट व्यवस्थापन',
    parties: 'एकै ठाउँमा सबै व्यावसायिक सम्पर्क व्यवस्थापन',
    customers: 'ग्राहक व्यवस्थापन, इतिहास र संलग्नता',
    suppliers: 'आपूर्तिकर्ता व्यवस्थापन र खरिद इतिहास',
    inventory: 'गोदामभरि वास्तविक समय स्टक ट्र्याकिङ',
    'stock-transfers': 'गोदामहरू बीच स्टक स्थानान्तरण',
    'cash-bank': 'नगद र बैंक खाता व्यवस्थापन',
    accounting: 'जर्नल प्रविष्टिहरू सहित पूर्ण डबल-एन्ट्री लेखा',
    'advanced-accounting': 'बहु-मुद्रा समर्थन सहित उन्नत लेखा',
    'bank-reconciliation': 'बैंक लेनदेन रेकर्डसँग स्वत: मिलान',
    'bank-feeds': 'स्वचालित बैंक लेनदेन फिड',
    'tax-compliance': 'कर गणना, फाइलिङ र अनुपालन रिपोर्ट',
    'audit-trail': 'सबै प्रणाली परिवर्तनको पूर्ण अडिट लग',
    payroll: 'कर्मचारी तलब, कटौती र भुक्तानी प्रशोधन',
    invoicing: 'व्यावसायिक इनभ्वाइस सिर्जना र पठाउनुहोस्',
    'credit-notes': 'फिर्ता गरिएको सामानको लागि क्रेडिट नोट जारी',
    'debit-notes': 'अतिरिक्त शुल्कको लागि डेबिट नोट जारी',
    'e-invoice': 'नेपाल IRD अनुरूप ई-इनभ्वाइसिङ',
    'invoice-templates': 'अनुकूलन योग्य इनभ्वाइस लेआउट टेम्प्लेट',
    'scan-bill': 'AI-संचालित बिल र रसिद स्क्यानिङ',
    wms: 'बिन स्थान र पिकिङ सहित गोदाम व्यवस्थापन',
    procurement: 'अन्त-देखि-अन्त खरिद र खरिद अर्डर',
    grns: 'आगमन सूचीको लागि माल प्राप्ति नोट',
    gdns: 'बाहिरी ढुवानीको लागि माल पठाइ नोट',
    manufacturing: 'उत्पादन व्यवस्थापन र निर्माण अर्डर',
    'work-centers': 'कार्य केन्द्र र उत्पादन स्रोत परिभाषित गर्नुहोस्',
    boms: 'उत्पादन निर्माणको लागि सामग्रीको बिल',
    routings: 'उत्पादन रुटिङ र प्रक्रिया प्रवाह परिभाषा',
    'work-orders': 'उत्पादन कार्य आदेश सिर्जना र ट्र्याक',
    'batch-records': 'ट्रेसेबिलिटीको लागि ब्याच-स्तर ट्र्याकिङ',
    mrp: 'सामग्री आवश्यकता योजना र पूर्वानुमान',
    'cost-cards': 'उत्पादन लागतको लागि मानक लागत कार्ड',
    'costing-engine': 'वास्तविक समय लागत गणना इन्जिन',
    'qc-advanced': 'गुणस्तर नियन्त्रण निरीक्षण र परीक्षण',
    qms: 'CAPA र NCR सहित गुणस्तर व्यवस्थापन प्रणाली',
    'iso-compliance': 'ISO 9001 / GMP अनुपालन व्यवस्थापन',
    'ird-compliance': 'कर र ई-इनभ्वाइसको लागि IRD नेपाल अनुपालन',
    'labor-tracking': 'कर्मचारी क्लक-इन/आउट र उपस्थिति',
    'costing-advanced': 'AVCO र FIFO लागत विधिहरू',
    'ai-chat': 'व्यावसायिक अन्तर्दृष्टि र सहायताको लागि AI सहायक',
    'iot-dashboard': 'IoT उपकरण निगरानी र सेन्सर डेटा',
    analytics: 'व्यावसायिक विश्लेषण र प्रदर्शन ड्यासबोर्ड',
    reports: 'अनुकूलन योग्य व्यावसायिक रिपोर्ट र निर्यात',
    documents: 'केन्द्रीय कागजात भण्डारण र व्यवस्थापन',
    reminders: 'पेन्डिङ कार्यहरूको लागि स्वचालित रिमाइन्डर',
    billing: 'सदस्यता बिलिङ र प्रयोग व्यवस्थापन',
    team: 'टोली सदस्य, भूमिका र अनुमतिहरू',
    settings: 'व्यवसाय प्रोफाइल, प्राथमिकता र कन्फिगरेसन',
    'order-to-cash': 'अर्बर-देखि-भुक्तानी चक्र ट्र्याकिङ',
    'procure-to-pay': 'पूर्ण खरिद-देखि-भुक्तानी चक्र व्यवस्थापन',
    'loan-management': 'ऋण ट्र्याकिङ, भुक्तानी र ब्याज गणना',
    'period-locking': 'सम्पादन रोक्न लेखा अवधि लक गर्नुहोस्',
    'oee-kpi': 'समग्र उपकरण प्रभावकारिता र KPI ट्र्याकिङ',
    'production-bi': 'उत्पादन व्यावसायिक बुद्धिमत्ता र ड्यासबोर्ड',
    'standard-cost-cards': 'मानक लागत कार्ड सिर्जना र भिन्नता विश्लेषण',
  },
};

function GuidePageContent() {
  const router = useRouter();
  const { settings, sales, expenses, inventory, purchases, parties, customers } = useAppStore();
  const tx = (key: string) => translate(settings.language, key as TranslationKey);
  const lang = settings.language ?? 'en';
  const [activeStep, setActiveStep] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  const stepStatus = (id: string): StepStatus => {
    if (completedSteps.has(id)) return 'done';
    if (activeStep === id) return 'current';
    return 'pending';
  };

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
  const hasData = liveStats.sales > 0 || liveStats.products > 0 || liveStats.expenses > 0 || liveStats.purchases > 0 || liveStats.parties > 0;

  return (
    <>
      <style>{`
        @media (max-width: 640px) {
          .guide-hero { padding: 20px 16px !important; }
          .guide-hero h1 { font-size: 22px !important; }
          .guide-hero-icon { width: 40px !important; height: 40px !important; border-radius: 10px !important; }
          .guide-hero-icon svg { width: 18px !important; height: 18px !important; }
          .guide-step-btn { padding: 12px 14px !important; gap: 12px !important; }
          .guide-step-circle { width: 24px !important; height: 24px !important; }
          .guide-step-circle svg { width: 12px !important; height: 12px !important; }
          .guide-step-detail { padding-left: calc(24px + 24px + 12px) !important; }
          .guide-duration-badge { display: none !important; }
          .guide-feature-card { padding: 12px !important; }
        }
        @media (max-width: 480px) {
          :root { --show-step-desc: none; }
          .guide-step-detail { padding-left: calc(24px + 20px + 12px) !important; }
          .guide-step-detail > div:first-child { padding: 12px !important; font-size: 12px !important; }
          .guide-step-detail > div:first-child p { font-size: 13px !important; }
          .guide-step-detail > div:first-child ul { padding-left: 16px !important; }
        }
        @keyframes guideFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .guide-step-detail { animation: guideFadeUp 0.25s ease; }
      `}</style>
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['3xl'] }}>

      {/* ── Hero Section ── */}
      <div className="guide-hero" style={{
        background: 'linear-gradient(135deg, oklch(0.524 0.097 174.2 / 0.12), oklch(0.55 0.12 175 / 0.06))',
        border: '1px solid var(--border)',
        borderRadius: br['3xl'],
        padding: `${sp['4xl']}px ${sp['5xl']}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: sp['2xl'],
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.xl }}>
          <div className="guide-hero-icon" style={{
            width: 48, height: 48, borderRadius: br['2xl'],
            background: 'linear-gradient(135deg, oklch(0.50 0.14 170), oklch(0.55 0.12 175))',
            display: 'grid', placeItems: 'center',
            boxShadow: '0 0 20px oklch(0.48 0.15 170 / 0.3)',
          }}>
            <BookOpen size={22} color="#fff" />
          </div>
          <div>
            <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.5, margin: 0 }}>
              {tx('guide.badge')}
            </p>
            <h1 style={{ color: 'var(--text-primary)', fontSize: 26, fontWeight: 900, lineHeight: 1.2, letterSpacing: '-0.02em', margin: `${sp.xs}px 0 0` }}>
              {tx('guide.title')}
            </h1>
          </div>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: fs['2xl'], lineHeight: 1.6, maxWidth: 600, margin: 0 }}>
          {tx('guide.hero')}
        </p>

        {/* Progress */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.md }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: fs.xl, fontWeight: 600 }}>
                {tx('guide.yourProgress')}
              </span>
              <span style={{ fontSize: fs['4xl'], fontWeight: 900, color: 'var(--accent)', lineHeight: 1 }}>
                {progress}%
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: fs.lg, display: 'flex', alignItems: 'center', gap: sp.sm }}>
                <CheckCircle2 size={15} color="var(--accent)" />
                {completedSteps.size}/{ALL_STEPS.length} {tx('guide.completed')}
              </span>
            </div>
            {completedSteps.size > 0 && (
              <Button onClick={() => setCompletedSteps(new Set())} variant="ghost" size="sm">
                <RotateCcw size={12} /> {tx('guide.reset')}
              </Button>
            )}
          </div>
          <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{
              width: `${progress}%`, height: '100%',
              background: 'linear-gradient(90deg, var(--accent), oklch(0.62 0.10 175))',
              borderRadius: 999, transition: 'width 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
            }} />
          </div>
        </div>
      </div>

      {/* ── Live Stats ── */}
      <div style={{ display: 'grid', gridTemplateColumns: grids.statTiles, gap: sp.md }}>
        <StatTile label={tx('guide.statSales')} value={liveStats.sales} tone={liveStats.sales > 0 ? 'success' : 'neutral'} />
        <StatTile label={tx('guide.statProducts')} value={liveStats.products} tone={liveStats.products > 0 ? 'success' : 'neutral'} />
        <StatTile label={tx('guide.statPurchases')} value={liveStats.purchases} tone={liveStats.purchases > 0 ? 'accent' : 'neutral'} />
        <StatTile label={tx('guide.statExpenses')} value={liveStats.expenses} tone={liveStats.expenses > 0 ? 'warning' : 'neutral'} />
        <StatTile label={tx('guide.statRelations')} value={liveStats.parties} tone={liveStats.parties > 0 ? 'accent' : 'neutral'} />
      </div>

      {/* ── Step-by-Step Guide ── */}
      {FEATURE_SECTIONS.map((section) => {
        const sectionSteps = section.stepIds.map((id) => ALL_STEPS.find((s) => s.id === id)!).filter(Boolean);
        const doneCount = sectionSteps.filter((s) => stepStatus(s.id) === 'done').length;
        return (
          <Panel key={section.titleKey}>
            <PanelHeader
              title={`${tx(section.titleKey)}${doneCount > 0 ? ` \u00B7 ${doneCount}/${sectionSteps.length}` : ''}`}
              subtitle={tx(section.subtitleKey)}
            />
            <div style={{ display: 'grid', gap: 0 }}>
              {sectionSteps.map((step, idx) => {
                const status = stepStatus(step.id);
                const isLast = idx === sectionSteps.length - 1;
                const isOpen = activeStep === step.id;

                return (
                  <div
                    key={step.id}
                    className="guide-step-row"
                    style={{
                      borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                      transition: 'background 0.2s ease',
                    }}
                  >
                    <button
                      onClick={() => setActiveStep(isOpen ? null : step.id)}
                      className="guide-step-btn"
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: sp.xl,
                        padding: `14px ${sp['2xl']}px`,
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
                      <div className="guide-step-circle" style={{
                        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                        display: 'grid', placeItems: 'center',
                        background: status === 'done' ? 'var(--accent)' : 'var(--bg-card-hover)',
                        border: `2px solid ${status === 'done' ? 'var(--accent)' : 'var(--border)'}`,
                        color: status === 'done' ? '#fff' : 'var(--text-muted)',
                        transition: 'all 0.2s ease',
                      }}>
                        {status === 'done' ? <CheckCircle2 size={14} /> : <step.icon size={14} />}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          fontWeight: status === 'done' ? 500 : 600,
                          fontSize: fs.xl,
                          color: status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)',
                          margin: 0,
                        }}>
                          {tx(step.titleKey)}
                        </p>
                        <p style={{ color: 'var(--text-muted)', fontSize: fs.md, margin: `${sp.xs}px 0 0`, display: 'var(--show-step-desc, block)' }}>
                          {tx(step.subtitleKey)}
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, flexShrink: 0 }}>
                        <span className="guide-duration-badge" style={{ fontSize: fs.sm, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {tx(step.durationKey)}
                        </span>
                        <ChevronDown size={16} style={{
                          transform: isOpen ? 'rotate(180deg)' : 'none',
                          transition: 'transform 0.25s ease',
                          color: 'var(--text-muted)',
                        }} />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="guide-step-detail" style={{
                        padding: `0 ${sp['2xl']}px ${sp['2xl']}px`,
                        paddingLeft: `calc(28px + ${sp.xl * 2}px + ${sp.xl}px)`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: sp.xl,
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
                              <Button size="sm">
                                <ArrowRight size={13} /> {tx('guide.openModule')}
                              </Button>
                            </Link>
                          )}
                          <Button size="sm" variant="secondary" onClick={() => markDone(step.id)}>
                            <CheckCircle2 size={13} /> {status === 'done' ? 'Redo' : tx('guide.markDone')}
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

      {/* ── Feature Grid ── */}
      <Panel>
        <PanelHeader title={tx('guide.allFeatures')} subtitle={tx('guide.allFeaturesCopy')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: sp.md, padding: sp['2xl'] }}>
          {ALL_FEATURES.map((feature) => {
            const status = getFeatureStatus(feature);
            const description = FEATURE_DESCRIPTIONS[lang]?.[feature.id] ?? FEATURE_DESCRIPTIONS.en[feature.id] ?? '';
            const FeatureIcon = feature.icon;
            return (
              <Link
                key={feature.id}
                href={feature.href}
                className="guide-feature-card"
                style={{
                  textDecoration: 'none',
                  padding: `${sp.xl}px ${sp.xl}px`,
                  borderRadius: br.xl,
                  border: `1px solid ${status === 'done' ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  background: status === 'done' ? 'var(--accent-glow)' : 'var(--bg-card)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: sp.sm,
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px var(--accent-glow)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = status === 'done' ? 'var(--accent)' : 'var(--border-subtle)';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: br.md,
                    background: 'var(--accent-glow)', color: 'var(--accent)',
                    display: 'grid', placeItems: 'center',
                  }}>
                    <FeatureIcon size={18} />
                  </div>
                  {status === 'done' && <CheckCircle2 size={14} color="var(--accent)" />}
                </div>
                <p style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: fs.xl, margin: 0 }}>
                  {tx(feature.navKey as Parameters<typeof translate>[1])}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.sm, margin: 0, lineHeight: 1.5 }}>
                  {description}
                </p>
              </Link>
            );
          })}
        </div>
      </Panel>

      {/* ── CTA ── */}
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
          <p style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: fs['4xl'], display: 'flex', alignItems: 'center', gap: sp.md, margin: 0 }}>
            <Sparkles size={22} color="var(--accent)" /> {tx('guide.readyTitle')}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.xl, margin: `${sp.sm}px 0 0`, maxWidth: 480 }}>
            {tx('guide.readyCopy')}
          </p>
        </div>
        <Link href="/dashboard">
          <Button style={{ minHeight: 44, padding: `${sp.lg}px ${sp['3xl']}px`, fontSize: fs['2xl'] }}>
            <LayoutDashboard size={17} /> {tx('guide.openDashboard')}
          </Button>
        </Link>
      </div>
    </div>
    </>
  );
}

function renderStepDetail(
  step: Step,
  tx: (key: Parameters<typeof translate>[1]) => string,
  stats: { sales: number; expenses: number; products: number; purchases: number; parties: number }
) {
  const detailKey = `guide.detail${step.id.charAt(0).toUpperCase()}${step.id.slice(1).replace(/-([a-z])/g, (_, c) => c.toUpperCase())}`;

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
    case 'dashboard':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailDashboard')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>KPI cards show sales, revenue, products, stock alerts, and receivables</li>
            <li>Revenue trend chart for the last 30 days with profit margin overlay</li>
            <li>Quick action buttons for adding sales, expenses, purchases, or scanning bills</li>
            <li>Recent activity feed and latest transaction timeline</li>
            <li>Top products, low stock alerts, and business performance summaries</li>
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
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailInventory')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Add products with categories, units (pcs, kg, liter), prices, and barcodes</li>
            <li>Track stock levels, valuation, and batch/lot tracking with expiry dates</li>
            <li>Set low-stock thresholds for automatic alerts</li>
            <li>Record stock movements, adjustments, and transfers between godowns</li>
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
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailSales')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Create sales with customer, products, quantities, and auto-calculated totals</li>
            <li>Choose payment method: Cash, Card, eSewa, Khalti, FonePay, or Credit</li>
            <li>Apply discounts, VAT/GST, and track sale status (paid, pending, overdue)</li>
            <li>Print invoices, share via WhatsApp/email, or download PDF</li>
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
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailExpenses')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Categorize expenses (Rent, Salary, Fuel, Transport, Utilities, etc.)</li>
            <li>Add expense with amount, vendor, payment method, and tax details</li>
            <li>Attach receipt images and track recurring expense templates</li>
          </ul>
        </div>
      );
    case 'purchases':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailPurchases')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Record supplier bills with or without purchase order reference</li>
            <li>Auto-update inventory stock and cost prices on completion</li>
            <li>Track payable amounts, payment due dates, and partial payments</li>
          </ul>
        </div>
      );
    case 'parties':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailParties')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Unified customers & suppliers with contact, PAN/VAT, and credit limits</li>
            <li>Full party ledger showing all transactions (sales, payments, returns)</li>
            <li>Credit clearing flow with confirmation receipt</li>
          </ul>
        </div>
      );
    case 'customers':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailCustomers')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Manage customer profiles with segments, tags, and loyalty tracking</li>
            <li>Track customer lifetime value (LTV) and purchase history</li>
            <li>Set individual credit limits and monitor receivables</li>
          </ul>
        </div>
      );
    case 'suppliers':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailSuppliers')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Supplier profiles with phone, PAN/VAT, address, and contact info</li>
            <li>Track payable balances, purchase history, and payment due dates</li>
            <li>Quick access to supplier bill images and statements</li>
          </ul>
        </div>
      );
    case 'purchase-returns':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailPurchases')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Handle purchase returns with damaged stock adjustment</li>
            <li>Auto-credit supplier account and adjust inventory quantities</li>
            <li>Track return reasons and approval workflow</li>
          </ul>
        </div>
      );
    case 'cash-bank':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailCashBank')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Create accounts for cash drawer, bank accounts, and mobile wallets</li>
            <li>Record money-in (deposits, receipts) and money-out (payments, transfers)</li>
            <li>View full account ledger with running balance and transaction history</li>
          </ul>
        </div>
      );
    case 'accounting':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailAccounting')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Automated double-entry journal from every sale, purchase, and payment</li>
            <li>Chart of accounts with groups, cost centers, and branch dimensions</li>
            <li>VAT input/output summary and compliance checklist</li>
          </ul>
        </div>
      );
    case 'advanced-accounting':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailAdvancedAccounting')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Trial Balance, Profit & Loss, Balance Sheet, and Cash Flow statements</li>
            <li>Fund flow analysis, ratio analysis, and ageing analysis</li>
            <li>Budget vs actual variance, cost center tracking, and period locking</li>
            <li>Comparative balance sheets, drill-down, and financial statement details</li>
          </ul>
        </div>
      );
    case 'bank-reconciliation':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailBankReconciliation')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Import bank statements (PDF/CSV) and parse transaction data</li>
            <li>Auto-match bank transactions with recorded entries</li>
            <li>Manual matching and reconciliation summary reports</li>
          </ul>
        </div>
      );
    case 'bank-feeds':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailBankFeeds')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Connect bank feeds via MT940 format import</li>
            <li>Fuzzy auto-reconciliation with transaction matching algorithms</li>
            <li>Bank feed connection management and sync status</li>
          </ul>
        </div>
      );
    case 'tax-compliance':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailTaxCompliance')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>VAT summary, filing reports, and liability calculation</li>
            <li>TDS entry management and TDS summary reports</li>
            <li>PAN/VAT validation and Nepal government filing checklists</li>
          </ul>
        </div>
      );
    case 'audit-trail':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailAuditTrail')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Complete activity log of every create, edit, and delete operation</li>
            <li>User, timestamp, IP address, and action details for each change</li>
            <li>Search and filter audit entries by date range, user, or entity</li>
          </ul>
        </div>
      );
    case 'payroll':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailPayroll')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Process payroll with salary, allowances, deductions, and taxes</li>
            <li>Auto-generate accounting journal entries for each payroll run</li>
            <li>View payroll history, per-employee summaries, and reports</li>
          </ul>
        </div>
      );
    case 'invoicing':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailInvoicing')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Generate professional invoices with your business logo and details</li>
            <li>Support for normal, tax invoice, abbreviated tax invoice, and receipt types</li>
            <li>Print, download PDF, share via WhatsApp, or email directly</li>
          </ul>
        </div>
      );
    case 'credit-notes':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailCreditDebitNotes')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Issue credit notes for returned goods or billing corrections</li>
            <li>Auto-adjust inventory and accounting entries</li>
            <li>Track credit note status and reference original invoices</li>
          </ul>
        </div>
      );
    case 'debit-notes':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailCreditDebitNotes')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Issue debit notes for additional charges or corrections</li>
            <li>Auto-update accounting and party ledger entries</li>
            <li>Reference original invoices with full audit trail</li>
          </ul>
        </div>
      );
    case 'e-invoice':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailEInvoice')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Queue invoices for e-invoice submission to government portals</li>
            <li>Track dispatch status, failure logs, and webhook notifications</li>
            <li>Forex valuation for foreign currency transactions</li>
          </ul>
        </div>
      );
    case 'invoice-templates':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailInvoiceTemplates')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Customize invoice layouts with logo, business info, and branding</li>
            <li>Set invoice numbering rules (prefix, fiscal year, sequence)</li>
            <li>Choose from modern, VAT, restaurant, and retail template variants</li>
          </ul>
        </div>
      );
    case 'scanning':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailBillScanning')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Take a photo or upload receipt, supplier bill, or invoice</li>
            <li>AI extracts vendor, date, items, amounts, and tax information</li>
            <li>Review and correct fields, then save directly as expense or purchase</li>
          </ul>
        </div>
      );
    case 'stock-transfers':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailStockTransfers')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Transfer stock between godowns, warehouses, or locations</li>
            <li>Track transfer status (draft, in-transit, received)</li>
            <li>Auto-update inventory quantities at both source and destination</li>
          </ul>
        </div>
      );
    case 'wms':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailWMS')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Multi-warehouse with zones, aisles, and bin locations</li>
            <li>FIFO/FEFO allocation for batch-tracked products</li>
            <li>Bin transfers, cycle counting, and inventory accuracy reports</li>
          </ul>
        </div>
      );
    case 'procurement':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailProcurement')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>AI-driven reorder analysis based on sales velocity and lead times</li>
            <li>Create procurement proposals with approval workflow</li>
            <li>Convert approved proposals directly into purchase orders</li>
          </ul>
        </div>
      );
    case 'grns':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailGRNGDN')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Record goods received from suppliers against purchase orders</li>
            <li>Perform quality inspection and accept/reject items</li>
            <li>Auto-update inventory on GRN confirmation</li>
          </ul>
        </div>
      );
    case 'gdns':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailGRNGDN')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Record goods dispatched to customers or production</li>
            <li>Generate dispatch notes with item details and quantities</li>
            <li>Auto-update inventory on GDN confirmation</li>
          </ul>
        </div>
      );
    case 'manufacturing':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailManufacturing')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>End-to-end production tracking from raw materials to finished goods</li>
            <li>Work centers, BOMs, routings, work orders, and batch records</li>
            <li>OEE/KPI monitoring, downtime tracking, and production BI dashboards</li>
          </ul>
        </div>
      );
    case 'work-centers':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailWorkCenters')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Define work centers with capacity, efficiency, and cost rates</li>
            <li>Track machine and labor availability for production scheduling</li>
            <li>View work center utilization and performance metrics</li>
          </ul>
        </div>
      );
    case 'boms':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailBOMs')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Create multi-level bills of materials with quantities and scrap</li>
            <li>Automatic cost roll-up and where-used analysis</li>
            <li>BOM versioning and approval workflow</li>
          </ul>
        </div>
      );
    case 'routings':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailRoutings')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Define production routings with sequence of operations</li>
            <li>Assign work centers, setup times, and run times per operation</li>
            <li>Calculate total production lead time and cost</li>
          </ul>
        </div>
      );
    case 'work-orders':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailWorkOrders')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Create work orders from sales orders or production plans</li>
            <li>Track status through release, in-progress, completed, and closed</li>
            <li>View material requirements, labor, and overhead costs per order</li>
          </ul>
        </div>
      );
    case 'batch-records':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailBatchRecords')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Record batch-level manufacturing with complete genealogy trace</li>
            <li>Track raw material lots, in-process checks, and finished goods</li>
            <li>Full batch genealogy for recall and compliance purposes</li>
          </ul>
        </div>
      );
    case 'mrp':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailMRP')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Calculate material requirements based on production plan and BOMs</li>
            <li>Capacity planning to identify bottlenecks</li>
            <li>Auto-generate purchase requisitions for raw materials</li>
          </ul>
        </div>
      );
    case 'cost-cards':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailCostCards')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Define standard cost cards with material, labor, and overhead</li>
            <li>Compare actual vs standard costs for variance analysis</li>
            <li>Roll up costs from BOMs and routings automatically</li>
          </ul>
        </div>
      );
    case 'costing-engine':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailCostingEngine')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Marginal costing, absorption costing, and variance analysis</li>
            <li>Break-even analysis and scrap/byproduct cost allocation</li>
            <li>Product profitability reports and cost driver analysis</li>
          </ul>
        </div>
      );
    case 'qc':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailQC')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Create QC tickets for incoming, in-process, and final inspection</li>
            <li>Record inspection results (pass/fail) and defect details</li>
            <li>Disposition failed items (return, rework, scrap)</li>
          </ul>
        </div>
      );
    case 'qms':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailQMS')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Non-Conformance Reports (NCR) with root cause analysis</li>
            <li>Corrective and Preventive Actions (CAPA) tracking</li>
            <li>Inspection plans and quality management dashboard</li>
          </ul>
        </div>
      );
    case 'iso-compliance':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailISO')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Document control for ISO/GMP compliance</li>
            <li>E-signatures for approvals and audit trails</li>
            <li>Compliance checklists and audit result tracking</li>
          </ul>
        </div>
      );
    case 'ird-compliance':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailIRD')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Nepal IRD sales and purchase reports for tax filing</li>
            <li>Generate Annex 5 (Sales) and Annex 6 (Purchases) reports</li>
            <li>VAT return summary and TDS certificate generation</li>
          </ul>
        </div>
      );
    case 'labor-tracking':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailLaborTracking')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Clock in/out tracking for employees and workers</li>
            <li>Machine run logs and labor cost per work order</li>
            <li>Labor cost summaries and efficiency reports</li>
          </ul>
        </div>
      );
    case 'costing-advanced':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailCostingAdvanced')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>AVCO (Average Cost) and FIFO cost layer management</li>
            <li>Automated cost valuation on stock movements and sales</li>
            <li>Cost layer traceability and valuation reports</li>
          </ul>
        </div>
      );
    case 'ai-chat':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailAIChat')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Ask business questions in plain English or Nepali</li>
            <li>AI interprets commands to create sales, expenses, or purchases</li>
            <li>Get instant answers about sales, inventory, and financial data</li>
          </ul>
        </div>
      );
    case 'iot':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailIoT')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Register and monitor IoT machines and sensors</li>
            <li>Ingest sensor data, track production counters in real-time</li>
            <li>View IoT dashboard with machine status and alerts</li>
          </ul>
        </div>
      );
    case 'anomaly-detection':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailAnomalyDetection')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>AI-driven detection of unusual financial transactions</li>
            <li>Automated alerts for suspicious activity</li>
            <li>Review flagged anomalies and mark as valid/invalid</li>
          </ul>
        </div>
      );
    case 'reports':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailReports')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Generate profit summaries, expense breakdowns, and revenue reports</li>
            <li>Export data as CSV, HTML, or print-friendly formats</li>
            <li>Schedule automatic monthly email reports (Pro feature)</li>
          </ul>
        </div>
      );
    case 'analytics':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailAnalytics')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Revenue trends, profit margins, and sales performance charts</li>
            <li>Customer LTV analysis and heatmaps</li>
            <li>Product performance ranking and category analysis</li>
          </ul>
        </div>
      );
    case 'documents':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailDocuments')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Centralized file storage for receipts, invoices, and contracts</li>
            <li>Upload images, PDFs, and attachments linked to records</li>
            <li>Preview, download, and manage document metadata</li>
          </ul>
        </div>
      );
    case 'reminders':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailReminders')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Set payment due-date reminders for customers and suppliers</li>
            <li>Recurring task reminders for regular activities</li>
            <li>WhatsApp deep-link sharing and SMS provider abstraction</li>
          </ul>
        </div>
      );
    case 'billing':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailBilling')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>View current plan (Free/Pro) and available features</li>
            <li>Upgrade to Pro for unlimited transactions and advanced features</li>
            <li>Manage payment methods and view billing history</li>
          </ul>
        </div>
      );
    case 'team':
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx('guide.detailTeamRoles')}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Invite team members by email with role-based access</li>
            <li>Pre-built roles: Admin, Manager, Staff, Accountant, Viewer</li>
            <li>Create custom roles with exact feature-level permissions</li>
            <li>View activity log for security and audit trail</li>
          </ul>
        </div>
      );
    default:
      return (
        <div style={{ display: 'grid', gap: sp.md }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: fs['2xl'] }}>{tx(detailKey as Parameters<typeof translate>[1]) || 'Learn how this module works to streamline your business operations.'}</p>
          <ul style={{ paddingLeft: 20, display: 'grid', gap: sp.sm, color: 'var(--text-secondary)' }}>
            <li>Click "Open Module" to access this feature</li>
            <li>Explore the interface and available actions</li>
            <li>Mark as done when you're familiar with it</li>
          </ul>
        </div>
      );
  }
}

export default function GuidePage() {
  return <GuidePageContent />;
}
