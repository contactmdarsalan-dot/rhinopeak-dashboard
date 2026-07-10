import type { AppLanguage, CustomerSegment, PaymentMethod, SaleStatus, StockStatus } from '@/lib/domain';

export type TranslationKey =
  | 'app.subtitle'
  | 'workspace.free'
  | 'workspace.pro'
  | 'nav.dashboard'
  | 'nav.quickAdd'
  | 'nav.sales'
  | 'nav.purchases'
  | 'nav.expenses'
  | 'nav.analytics'
  | 'nav.parties'
  | 'nav.customers'
  | 'nav.inventory'
  | 'nav.cashBank'
  | 'nav.accounting'
  | 'nav.documents'
  | 'nav.pos'
  | 'nav.notifications'
  | 'nav.reminders'
  | 'nav.reports'
  | 'nav.team'
  | 'nav.billing'
  | 'nav.settings'
  | 'nav.scanBill'
  | 'nav.advancedAccounting'
  | 'nav.bankReconciliation'
  | 'nav.taxCompliance'
  | 'nav.auditTrail'
  | 'nav.invoicing'
  | 'nav.aiChat'
  | 'nav.advisor'
  | 'nav.guide'
  | 'nav.manufacturing'
  | 'nav.wms'
  | 'nav.procurement'
  | 'nav.qc'
  | 'nav.labor'
  | 'nav.costing'
  | 'nav.bankFeeds'
  | 'nav.einvoice'
  | 'nav.workCenters'
  | 'nav.boms'
  | 'nav.routings'
  | 'nav.workOrders'
  | 'nav.batchRecords'
  | 'nav.costCards'
  | 'nav.grns'
  | 'nav.gdns'
  | 'nav.payroll'
  | 'nav.collapse'
  | 'topbar.noWorkspace'
  | 'topbar.search'
  | 'topbar.dbOnline'
  | 'topbar.dbOffline'
  | 'topbar.dbCheck'
  | 'topbar.notifications'
  | 'topbar.activeAlerts'
  | 'topbar.noNotifications'
  | 'topbar.accountSettings'
  | 'topbar.logout'
  | 'settings.businessProfile'
  | 'settings.businessProfileCopy'
  | 'settings.businessName'
  | 'settings.currency'
  | 'settings.language'
  | 'settings.languageCopy'
  | 'settings.timezone'
  | 'settings.fiscalYear'
  | 'settings.taxRate'
  | 'settings.invoicePrefix'
  | 'settings.receiptFooter'
  | 'settings.defaultPayment'
  | 'settings.appearance'
  | 'settings.appearanceCopy'
  | 'settings.compactTables'
  | 'settings.security'
  | 'settings.securityCopy'
  | 'settings.twoFactor'
  | 'settings.lowStock'
  | 'settings.dailySales'
  | 'settings.newCustomer'
  | 'settings.scheduledReports'
  | 'settings.accountData'
  | 'settings.accountDataCopy'
  | 'settings.exportData'
  | 'settings.deleteAccount'
  | 'auth.loginTitle'
  | 'auth.registerTitle'
  | 'auth.resetTitle'
  | 'auth.loginCopy'
  | 'auth.registerCopy'
  | 'auth.resetCopy'
  | 'auth.login'
  | 'auth.register'
  | 'auth.reset'
  | 'auth.email'
  | 'auth.password'
  | 'auth.newPassword'
  | 'auth.ownerName'
  | 'auth.businessName'
  | 'auth.resetCode'
  | 'auth.sendCode'
  | 'auth.working'
  | 'auth.signIn'
  | 'auth.createWorkspace'
  | 'auth.resetPassword'
  | 'auth.footnote'
  | 'nav.guide'
  | 'guide.badge'
  | 'guide.title'
  | 'guide.hero'
  | 'guide.yourProgress'
  | 'guide.completed'
  | 'guide.reset'
  | 'guide.openModule'
  | 'guide.markDone'
  | 'guide.min1'
  | 'guide.min2'
  | 'guide.min3'
  | 'guide.min5'
  | 'guide.min4'
  | 'guide.min10'
  | 'guide.sectionGettingStarted'
  | 'guide.sectionDailyOps'
  | 'guide.allFeatures'
  | 'guide.allFeaturesCopy'
  | 'guide.readyTitle'
  | 'guide.readyCopy'
  | 'guide.openDashboard'
  | 'guide.sectionSetup'
  | 'guide.sectionDailyOps'
  | 'guide.sectionPeople'
  | 'guide.sectionFinance'
  | 'guide.sectionBilling'
  | 'guide.sectionSupplyChain'
  | 'guide.sectionManufacturing'
  | 'guide.sectionQuality'
  | 'guide.sectionWorkforce'
  | 'guide.sectionAI'
  | 'guide.sectionReporting'
  | 'guide.statSales'
  | 'guide.statProducts'
  | 'guide.statExpenses'
  | 'guide.statRelations'
  | 'guide.statPurchases'
  | 'guide.statAccounting'
  | 'guide.welcome'
  | 'guide.profile'
  | 'guide.inventory'
  | 'guide.firstSale'
  | 'guide.expenses'
  | 'guide.purchases'
  | 'guide.parties'
  | 'guide.cashBank'
  | 'guide.scanning'
  | 'guide.reports'
  | 'guide.accounting'
  | 'guide.team'
  | 'guide.dashboard'
  | 'guide.advancedAccounting'
  | 'guide.bankReconciliation'
  | 'guide.bankFeeds'
  | 'guide.taxCompliance'
  | 'guide.auditTrail'
  | 'guide.payroll'
  | 'guide.invoicing'
  | 'guide.creditNotes'
  | 'guide.debitNotes'
  | 'guide.eInvoice'
  | 'guide.invoiceTemplates'
  | 'guide.stockTransfers'
  | 'guide.wms'
  | 'guide.procurement'
  | 'guide.grns'
  | 'guide.gdns'
  | 'guide.manufacturing'
  | 'guide.workCenters'
  | 'guide.boms'
  | 'guide.routings'
  | 'guide.workOrders'
  | 'guide.batchRecords'
  | 'guide.mrp'
  | 'guide.costCards'
  | 'guide.costingEngine'
  | 'guide.qc'
  | 'guide.qms'
  | 'guide.isoCompliance'
  | 'guide.irdCompliance'
  | 'guide.laborTracking'
  | 'guide.costingAdvanced'
  | 'guide.aiChat'
  | 'guide.iot'
  | 'guide.anomalyDetection'
  | 'guide.analytics'
  | 'guide.documents'
  | 'guide.reminders'
  | 'guide.billing'
  | 'guide.customers'
  | 'guide.suppliers'
  | 'guide.purchaseReturns'
  | 'guide.sectionManufacturingDetail'
  | 'guide.sectionSupplyChainDetail'
  | 'guide.sectionQualityDetail'
  | 'guide.sectionWorkforceDetail'
  | 'guide.sectionAIDetail'
  | 'guide.sectionReportingDetail'
  | 'guide.sectionFinanceDetail'
  | 'guide.sectionBillingDetail'
  | 'guide.sectionPeopleDetail'
  | 'guide.welcomeCopy'
  | 'guide.profileCopy'
  | 'guide.inventoryCopy'
  | 'guide.firstSaleCopy'
  | 'guide.expensesCopy'
  | 'guide.purchasesCopy'
  | 'guide.partiesCopy'
  | 'guide.cashBankCopy'
  | 'guide.scanningCopy'
  | 'guide.reportsCopy'
  | 'guide.accountingCopy'
  | 'guide.teamCopy'
  | 'guide.dashboardCopy'
  | 'guide.advancedAccountingCopy'
  | 'guide.bankReconciliationCopy'
  | 'guide.bankFeedsCopy'
  | 'guide.taxComplianceCopy'
  | 'guide.auditTrailCopy'
  | 'guide.payrollCopy'
  | 'guide.invoicingCopy'
  | 'guide.creditNotesCopy'
  | 'guide.debitNotesCopy'
  | 'guide.eInvoiceCopy'
  | 'guide.invoiceTemplatesCopy'
  | 'guide.stockTransfersCopy'
  | 'guide.wmsCopy'
  | 'guide.procurementCopy'
  | 'guide.grnsCopy'
  | 'guide.gdnsCopy'
  | 'guide.manufacturingCopy'
  | 'guide.workCentersCopy'
  | 'guide.bomsCopy'
  | 'guide.routingsCopy'
  | 'guide.workOrdersCopy'
  | 'guide.batchRecordsCopy'
  | 'guide.mrpCopy'
  | 'guide.costCardsCopy'
  | 'guide.costingEngineCopy'
  | 'guide.qcCopy'
  | 'guide.qmsCopy'
  | 'guide.isoComplianceCopy'
  | 'guide.irdComplianceCopy'
  | 'guide.laborTrackingCopy'
  | 'guide.costingAdvancedCopy'
  | 'guide.aiChatCopy'
  | 'guide.iotCopy'
  | 'guide.anomalyDetectionCopy'
  | 'guide.analyticsCopy'
  | 'guide.documentsCopy'
  | 'guide.remindersCopy'
  | 'guide.billingCopy'
  | 'guide.customersCopy'
  | 'guide.suppliersCopy'
  | 'guide.purchaseReturnsCopy'
  | 'guide.detailInventory'
  | 'guide.detailSales'
  | 'guide.detailPurchases'
  | 'guide.detailExpenses'
  | 'guide.detailParties'
  | 'guide.detailCashBank'
  | 'guide.detailAccounting'
  | 'guide.detailAdvancedAccounting'
  | 'guide.detailBankReconciliation'
  | 'guide.detailBankFeeds'
  | 'guide.detailTaxCompliance'
  | 'guide.detailAuditTrail'
  | 'guide.detailPayroll'
  | 'guide.detailInvoicing'
  | 'guide.detailCreditDebitNotes'
  | 'guide.detailEInvoice'
  | 'guide.detailInvoiceTemplates'
  | 'guide.detailStockTransfers'
  | 'guide.detailWMS'
  | 'guide.detailProcurement'
  | 'guide.detailGRNGDN'
  | 'guide.detailManufacturing'
  | 'guide.detailWorkCenters'
  | 'guide.detailBOMs'
  | 'guide.detailRoutings'
  | 'guide.detailWorkOrders'
  | 'guide.detailBatchRecords'
  | 'guide.detailMRP'
  | 'guide.detailCostCards'
  | 'guide.detailCostingEngine'
  | 'guide.detailQMS'
  | 'guide.detailQC'
  | 'guide.detailISO'
  | 'guide.detailIRD'
  | 'guide.detailLaborTracking'
  | 'guide.detailCostingAdvanced'
  | 'guide.detailBillScanning'
  | 'guide.detailAIChat'
  | 'guide.detailIoT'
  | 'guide.detailAnomalyDetection'
  | 'guide.detailAnalytics'
  | 'guide.detailReports'
  | 'guide.detailDocuments'
  | 'guide.detailReminders'
  | 'guide.detailTeamRoles'
  | 'guide.detailBilling'
  | 'guide.detailCustomers'
  | 'guide.detailSuppliers'
  | 'guide.detailDashboard'
  | 'guide.welcomeDetail'
  | 'guide.welcomeLi1'
  | 'guide.welcomeLi2'
  | 'guide.welcomeLi3'
  | 'guide.welcomeLi4'
  | 'guide.welcomeLi5'
  | 'guide.profileDetail'
  | 'guide.profileLi1'
  | 'guide.profileLi2'
  | 'guide.profileLi3'
  | 'guide.profileLi4'
  | 'guide.inventoryDetail'
  | 'guide.inventoryLi1'
  | 'guide.inventoryLi2'
  | 'guide.inventoryLi3'
  | 'guide.inventoryLi4'
  | 'guide.inventoryCount'
  | 'guide.saleDetail'
  | 'guide.saleLi1'
  | 'guide.saleLi2'
  | 'guide.saleLi3'
  | 'guide.saleLi4'
  | 'guide.saleCount'
  | 'guide.expenseDetail'
  | 'guide.expenseLi1'
  | 'guide.expenseLi2'
  | 'guide.expenseLi3'
  | 'guide.purchaseDetail'
  | 'guide.purchaseLi1'
  | 'guide.purchaseLi2'
  | 'guide.purchaseLi3'
  | 'guide.partyDetail'
  | 'guide.partyLi1'
  | 'guide.partyLi2'
  | 'guide.partyLi3'
  | 'guide.cashBankDetail'
  | 'guide.cashBankLi1'
  | 'guide.cashBankLi2'
  | 'guide.cashBankLi3'
  | 'guide.scanDetail'
  | 'guide.scanLi1'
  | 'guide.scanLi2'
  | 'guide.scanLi3'
  | 'guide.reportDetail'
  | 'guide.reportLi1'
  | 'guide.reportLi2'
  | 'guide.reportLi3'
  | 'guide.accountingDetail'
  | 'guide.accountingLi1'
  | 'guide.accountingLi2'
  | 'guide.accountingLi3'
  | 'guide.teamDetail'
  | 'guide.teamLi1'
  | 'guide.teamLi2'
  | 'guide.teamLi3'
  | 'guide.teamLi4'
  | 'nav.costing-engine'
  | 'nav.mrp'
  | 'nav.production-bi'
  | 'nav.qms'
  | 'nav.procurement'
  | 'nav.iso-compliance'
  | 'nav.iot-dashboard'
  | 'nav.suppliers'
  | 'nav.purchaseReturns'
  | 'nav.stockTransfers'
  | 'nav.creditNotes'
  | 'nav.debitNotes'
  | 'nav.invoiceTemplates'
  | 'nav.orderToCash'
  | 'nav.procureToPay'
  | 'nav.loanManagement'
  | 'nav.periodLocking'
  | 'nav.oeeKpi'
  | 'nav.standardCostCards'
  | 'nav.ird-compliance'
  | 'nav.pluginsMarketplace'
  | 'nav.search';

const translations: Record<AppLanguage, Record<TranslationKey, string>> = {
  en: {
    'app.subtitle': 'Business Dashboard',
    'workspace.free': 'Free workspace',
    'workspace.pro': 'Pro workspace',
    'nav.dashboard': 'Dashboard',
    'nav.quickAdd': 'Quick Add',
    'nav.sales': 'Sales',
    'nav.purchases': 'Purchases',
    'nav.expenses': 'Expenses',
    'nav.analytics': 'Analytics',
    'nav.parties': 'Parties',
    'nav.customers': 'Customers',
    'nav.inventory': 'Inventory',
    'nav.cashBank': 'Cash & Bank',
    'nav.accounting': 'Accounting',
    'nav.documents': 'Documents',
    'nav.pos': 'POS',
    'nav.notifications': 'Notifications',
    'nav.reminders': 'Reminders',
    'nav.reports': 'Reports',
    'nav.team': 'Team & Roles',
    'nav.billing': 'Billing',
    'nav.settings': 'Settings',
    'nav.scanBill': 'Scan Bill',
    'nav.advancedAccounting': 'Advanced Accounting',
    'nav.bankReconciliation': 'Bank Recon',
    'nav.taxCompliance': 'Tax Compliance',
    'nav.auditTrail': 'Audit Trail',
    'nav.invoicing': 'Invoicing',
    'nav.guide': 'Getting Started',
    'nav.manufacturing': 'Manufacturing',
    'nav.wms': 'Warehouse (WMS)',
    'nav.qc': 'Quality Control',
    'nav.labor': 'Labor Tracking',
    'nav.costing': 'Costing Engine',
    'nav.bankFeeds': 'Bank Feeds',
    'nav.einvoice': 'E-Invoicing',
    'nav.workCenters': 'Work Centers',
    'nav.boms': 'Bills of Materials',
    'nav.routings': 'Routings',
    'nav.workOrders': 'Work Orders',
    'nav.batchRecords': 'Batch Records',
    'nav.costCards': 'Cost Cards',
    'nav.grns': 'Goods Received',
    'nav.gdns': 'Goods Dispatch',
    'nav.aiChat': 'AI Chat',
    'nav.advisor': 'AI Advisor',
    'nav.payroll': 'Payroll',
    'nav.collapse': 'Collapse',
    'nav.costing-engine': 'Costing Engine',
    'nav.mrp': 'MRP Planning',
    'nav.production-bi': 'Production BI',
    'nav.qms': 'Quality Management',
    'nav.procurement': 'Procurement',
    'nav.iso-compliance': 'ISO/GMP Compliance',
    'nav.iot-dashboard': 'IoT & Machines',
    'nav.suppliers': 'Suppliers',
    'nav.purchaseReturns': 'Purchase Returns',
    'nav.stockTransfers': 'Stock Transfers',
    'nav.creditNotes': 'Credit Notes',
    'nav.debitNotes': 'Debit Notes',
    'nav.invoiceTemplates': 'Invoice Templates',
    'nav.orderToCash': 'Order to Cash',
    'nav.procureToPay': 'Procure to Pay',
    'nav.loanManagement': 'Loan Management',
    'nav.periodLocking': 'Period Locking',
    'nav.oeeKpi': 'OEE / KPI',
    'nav.standardCostCards': 'Standard Cost Cards',
    'nav.ird-compliance': 'IRD Compliance',
    'nav.pluginsMarketplace': 'Plugins Marketplace',
    'nav.search': 'Search nav…',
    'topbar.noWorkspace': 'No workspace',
    'topbar.search': 'Search modules...',
    'topbar.dbOnline': 'DB online',
    'topbar.dbOffline': 'DB offline',
    'topbar.dbCheck': 'DB check',
    'topbar.notifications': 'Notifications',
    'topbar.activeAlerts': 'active alerts',
    'topbar.noNotifications': 'No notifications.',
    'topbar.accountSettings': 'Account settings',
    'topbar.logout': 'Logout',
    'settings.businessProfile': 'Business Profile',
    'settings.businessProfileCopy': 'Used in reports, exports, invoices, and organization switching',
    'settings.businessName': 'Business Name',
    'settings.currency': 'Currency',
    'settings.language': 'Language',
    'settings.languageCopy': 'Switch the main portal shell between English and Nepali',
    'settings.timezone': 'Timezone',
    'settings.fiscalYear': 'Fiscal Year Start',
    'settings.taxRate': 'Default VAT / Tax Rate',
    'settings.invoicePrefix': 'Invoice Prefix',
    'settings.receiptFooter': 'Receipt Footer',
    'settings.defaultPayment': 'Default Payment Method',
    'settings.appearance': 'Appearance & Memory',
    'settings.appearanceCopy': 'Browser preference storage and UI density',
    'settings.compactTables': 'Compact Tables',
    'settings.security': 'Security & Notifications',
    'settings.securityCopy': '2FA, reminders, and operational alerts',
    'settings.twoFactor': 'Two-Factor Authentication',
    'settings.lowStock': 'Low Stock Alerts',
    'settings.dailySales': 'Daily Sales Summary',
    'settings.newCustomer': 'New Customer Signup',
    'settings.scheduledReports': 'Scheduled Reports',
    'settings.accountData': 'Account Data',
    'settings.accountDataCopy': 'GDPR export and account deletion workflow',
    'settings.exportData': 'Export Data',
    'settings.deleteAccount': 'Delete Account',
    'auth.loginTitle': 'Sign in to RhinoKhata',
    'auth.registerTitle': 'Create your workspace',
    'auth.resetTitle': 'Reset your password',
    'auth.loginCopy': 'Use your workspace email and password to continue.',
    'auth.registerCopy': 'Set up the first owner account and start with a clean company workspace.',
    'auth.resetCopy': 'Request a secure reset code and choose a new password.',
    'auth.login': 'Login',
    'auth.register': 'Register',
    'auth.reset': 'Reset',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.newPassword': 'New password',
    'auth.ownerName': 'Owner name',
    'auth.businessName': 'Business name',
    'auth.resetCode': 'Reset code',
    'auth.sendCode': 'Send code',
    'auth.working': 'Working...',
    'auth.signIn': 'Sign in',
    'auth.createWorkspace': 'Create workspace',
    'auth.resetPassword': 'Reset password',
    'auth.footnote': 'New installation? Register first. The database starts empty and creates your owner workspace on signup.',

    // ─── Getting Started Guide ──────────────────────────────────────────────
    'guide.badge': 'Getting Started Guide',
    'guide.title': 'Master Your Business Dashboard',
    'guide.hero': 'Walk through every feature step by step. Learn how to manage sales, inventory, expenses, and more — just like the pros.',
    'guide.yourProgress': 'Your Progress',
    'guide.completed': 'completed',
    'guide.reset': 'Reset Progress',
    'guide.openModule': 'Open Module',
    'guide.markDone': 'Mark as Done',
    'guide.min1': '~1 min',
    'guide.min2': '~2 min',
    'guide.min3': '~3 min',
    'guide.min5': '~5 min',
    'guide.min4': '~4 min',
    'guide.min10': '~10 min',
    'guide.sectionGettingStarted': 'Getting Started',
    'guide.sectionSetup': '1. Setup & Overview',
    'guide.sectionDailyOps': '2. Daily Operations',
    'guide.sectionPeople': '3. People & Relationships',
    'guide.sectionFinance': '4. Finance & Accounting',
    'guide.sectionBilling': '5. Billing & Documents',
    'guide.sectionSupplyChain': '6. Supply Chain & Warehouse',
    'guide.sectionManufacturing': '7. Manufacturing & Production',
    'guide.sectionQuality': '8. Quality & Compliance',
    'guide.sectionWorkforce': '9. Workforce & Costing',
    'guide.sectionAI': '10. AI & Automation',
    'guide.sectionReporting': '11. Reports & Admin',
    'guide.sectionManufacturingDetail': 'Production planning, BOMs, work orders, batch tracking, and MRP.',
    'guide.sectionSupplyChainDetail': 'Multi-warehouse, procurement engine, and goods receipt/dispatch.',
    'guide.sectionQualityDetail': 'QC inspections, NCR/CAPA, ISO/GMP, and IRD Nepal compliance.',
    'guide.sectionWorkforceDetail': 'Labor clock-in/out and AVCO/FIFO costing methods.',
    'guide.sectionAIDetail': 'Smart bill scanning, AI chat assistant, and IoT integration.',
    'guide.sectionReportingDetail': 'Analytics, reports, documents, reminders, team, and billing.',
    'guide.sectionFinanceDetail': 'Accounting, bank tools, tax compliance, payroll, and audit.',
    'guide.sectionBillingDetail': 'Invoicing, e-invoice gateway, credit/debit notes, and templates.',
    'guide.sectionPeopleDetail': 'Customers, suppliers, parties, and team role management.',
    'guide.allFeatures': 'All Features',
    'guide.allFeaturesCopy': 'Quick access to every module in the workspace.',
    'guide.readyTitle': 'Ready to Go?',
    'guide.readyCopy': 'You now know how to use every feature. Open the dashboard and start running your business like a pro.',
    'guide.openDashboard': 'Open Dashboard',
    'guide.statSales': 'Sales',
    'guide.statProducts': 'Products',
    'guide.statPurchases': 'Purchases',
    'guide.statExpenses': 'Expenses',
    'guide.statRelations': 'Relations',
    'guide.statAccounting': 'Journal Entries',
    'guide.welcome': 'Welcome & Overview',
    'guide.dashboard': 'Dashboard Tour',
    'guide.profile': 'Business Profile',
    'guide.inventory': 'Inventory Setup',
    'guide.firstSale': 'First Sale',
    'guide.expenses': 'Track Expenses',
    'guide.purchases': 'Manage Purchases',
    'guide.parties': 'Parties & Contacts',
    'guide.customers': 'Customer Management',
    'guide.suppliers': 'Supplier Management',
    'guide.purchaseReturns': 'Purchase Returns',
    'guide.cashBank': 'Cash & Bank',
    'guide.accounting': 'Accounting Basics',
    'guide.advancedAccounting': 'Advanced Accounting',
    'guide.bankReconciliation': 'Bank Reconciliation',
    'guide.bankFeeds': 'Auto Bank Feeds',
    'guide.taxCompliance': 'Tax Compliance',
    'guide.auditTrail': 'Audit Trail',
    'guide.payroll': 'Payroll Processing',
    'guide.invoicing': 'Invoicing',
    'guide.creditNotes': 'Credit Notes',
    'guide.debitNotes': 'Debit Notes',
    'guide.eInvoice': 'E-Invoice Gateway',
    'guide.invoiceTemplates': 'Invoice Templates',
    'guide.scanning': 'Bill Scanning',
    'guide.stockTransfers': 'Stock Transfers',
    'guide.wms': 'Warehouse (WMS)',
    'guide.procurement': 'Procurement Engine',
    'guide.grns': 'Goods Receipt (GRN)',
    'guide.gdns': 'Goods Dispatch (GDN)',
    'guide.manufacturing': 'Manufacturing',
    'guide.workCenters': 'Work Centers',
    'guide.boms': 'Bills of Materials',
    'guide.routings': 'Routings',
    'guide.workOrders': 'Work Orders',
    'guide.batchRecords': 'Batch Records',
    'guide.mrp': 'MRP Planning',
    'guide.costCards': 'Cost Cards',
    'guide.costingEngine': 'Costing Engine',
    'guide.qc': 'Quality Control',
    'guide.qms': 'Quality Management',
    'guide.isoCompliance': 'ISO/GMP Compliance',
    'guide.irdCompliance': 'IRD Nepal Compliance',
    'guide.laborTracking': 'Labor Tracking',
    'guide.costingAdvanced': 'AVCO/FIFO Costing',
    'guide.aiChat': 'AI Chat Assistant',
    'guide.iot': 'IoT & Machines',
    'guide.anomalyDetection': 'Anomaly Detection',
    'guide.reports': 'Reports',
    'guide.analytics': 'Analytics & Charts',
    'guide.documents': 'Documents',
    'guide.reminders': 'Reminders',
    'guide.billing': 'Billing & Plans',
    'guide.team': 'Team & Roles',
    'guide.welcomeCopy': 'Get familiar with the dashboard layout and key features.',
    'guide.dashboardCopy': 'See your KPIs, revenue charts, alerts, and recent activity at a glance.',
    'guide.profileCopy': 'Set up your business name, currency, tax rate, and preferences.',
    'guide.inventoryCopy': 'Add products with categories, units, prices, and stock quantities.',
    'guide.firstSaleCopy': 'Record your first sale with customer, product, payment, and tax details.',
    'guide.expensesCopy': 'Log rent, salary, transport, and other business costs by category.',
    'guide.purchasesCopy': 'Record supplier bills, update stock, and track payable amounts.',
    'guide.partiesCopy': 'Manage customers, suppliers, credit, and payment history in one place.',
    'guide.customersCopy': 'Segment customers, track lifetime value, and manage credit limits.',
    'guide.suppliersCopy': 'Manage supplier profiles, PAN details, and payable balances.',
    'guide.purchaseReturnsCopy': 'Handle purchase returns and damaged stock adjustments.',
    'guide.cashBankCopy': 'Track cash, bank, and wallet balances with money-in and money-out entries.',
    'guide.accountingCopy': 'View double-entry journal entries, VAT summaries, and the compliance checklist.',
    'guide.advancedAccountingCopy': 'Trial balance, P&L, balance sheet, cash flow, and ratio analysis.',
    'guide.bankReconciliationCopy': 'Match bank statements with your recorded transactions.',
    'guide.bankFeedsCopy': 'Auto-import MT940 bank feeds and fuzzy-match transactions.',
    'guide.taxComplianceCopy': 'Nepal VAT rules, TDS entries, PAN validation, and filing reports.',
    'guide.auditTrailCopy': 'Full activity log of every create, edit, and delete action.',
    'guide.payrollCopy': 'Process payroll with salary, deductions, and accounting entries.',
    'guide.invoicingCopy': 'Design, generate, and send professional invoices to customers.',
    'guide.creditNotesCopy': 'Issue credit notes for returned goods or billing corrections.',
    'guide.debitNotesCopy': 'Issue debit notes for additional charges or corrections.',
    'guide.eInvoiceCopy': 'Send e-invoices to government portals and track dispatch status.',
    'guide.invoiceTemplatesCopy': 'Create custom invoice layouts with your branding.',
    'guide.scanningCopy': 'Use AI to scan paper bills and auto-extract data into expenses or purchases.',
    'guide.stockTransfersCopy': 'Transfer stock between godowns and locations.',
    'guide.wmsCopy': 'Manage warehouses, zones, aisles, bins, and FIFO/FEFO allocation.',
    'guide.procurementCopy': 'AI-driven reorder analysis with proposal and approval workflow.',
    'guide.grnsCopy': 'Record goods received from suppliers with quality checks.',
    'guide.gdnsCopy': 'Record goods dispatched to customers or production.',
    'guide.manufacturingCopy': 'End-to-end production tracking from BOM to finished goods.',
    'guide.workCentersCopy': 'Define work centers with capacity, efficiency, and cost rates.',
    'guide.bomsCopy': 'Create bills of materials with cost roll-up and where-used analysis.',
    'guide.routingsCopy': 'Define production routings with operation steps and timelines.',
    'guide.workOrdersCopy': 'Create and track production work orders from release to completion.',
    'guide.batchRecordsCopy': 'Record batch-level manufacturing with full genealogy trace.',
    'guide.mrpCopy': 'Calculate material requirements and capacity planning automatically.',
    'guide.costCardsCopy': 'Define standard cost cards for products with material, labor, and overhead.',
    'guide.costingEngineCopy': 'Marginal, absorption, variance costing, and break-even analysis.',
    'guide.qcCopy': 'QC ticket creation, inspection, pass/fail, and disposition.',
    'guide.qmsCopy': 'NCR, CAPA, inspection plans, and quality dashboard.',
    'guide.isoComplianceCopy': 'ISO/GMP document control, e-signatures, and audit checklists.',
    'guide.irdComplianceCopy': 'Nepal IRD sales/purchase reports, Annex 5/6, and VAT returns.',
    'guide.laborTrackingCopy': 'Clock in/out tracking, machine run logs, and labor cost analysis.',
    'guide.costingAdvancedCopy': 'AVCO and FIFO cost layer management with automated valuation.',
    'guide.aiChatCopy': 'Ask business questions and get instant AI-powered answers.',
    'guide.iotCopy': 'Connect IoT sensors, monitor machines, and track production counters.',
    'guide.anomalyDetectionCopy': 'AI-driven financial anomaly detection and alerts.',
    'guide.reportsCopy': 'Generate profit summaries, export data, and schedule automated reports.',
    'guide.analyticsCopy': 'Revenue trends, profit margins, LTV, and visual business charts.',
    'guide.documentsCopy': 'Centralized storage for receipts, invoices, contracts, and attachments.',
    'guide.remindersCopy': 'Set payment due-date alerts, follow-ups, and recurring reminders.',
    'guide.billingCopy': 'Manage subscription plans, invoices, and payment methods.',
    'guide.teamCopy': 'Invite team members, assign roles, and control feature-level permissions.',
    'guide.welcomeDetail': 'Here is what you will find in your business dashboard:',
    'guide.welcomeLi1': 'KPI cards showing your sales, revenue, products, and stock alerts at a glance',
    'guide.welcomeLi2': 'A revenue chart tracking your last 30 days of performance',
    'guide.welcomeLi3': 'Quick action buttons to add sales, expenses, purchases, or scan bills',
    'guide.welcomeLi4': 'Recent activity feed showing your latest transactions',
    'guide.welcomeLi5': 'AI assistant for voice or text commands to manage your business',
    'guide.profileDetail': 'Setting up your business profile ensures everything looks professional:',
    'guide.profileLi1': 'Enter your business name and select your primary currency (e.g., NPR, USD)',
    'guide.profileLi2': 'Set your language preference between English and Nepali',
    'guide.profileLi3': 'Configure default tax rate, invoice prefix, and receipt footer',
    'guide.profileLi4': 'Enable notifications and security features like two-factor authentication',
    'guide.inventoryDetail': 'Building your product catalog is the foundation of tracking sales and stock:',
    'guide.inventoryLi1': 'Add products with names, categories (Dairy, Grocery, etc.), and units (Liters, Pieces, etc.)',
    'guide.inventoryLi2': 'Set selling price and buying cost to automatically calculate profit margins',
    'guide.inventoryLi3': 'Define low stock thresholds to get alerts before items run out',
    'guide.inventoryLi4': 'Record stock movements when new shipments arrive or items are removed',
    'guide.inventoryCount': 'You have {count} products in your catalog. Great start!',
    'guide.saleDetail': 'Recording a sale is the most important daily task. Here is how:',
    'guide.saleLi1': 'Select or create a customer (walk-in, regular, or credit customer)',
    'guide.saleLi2': 'Pick products from your inventory — quantities and prices auto-fill',
    'guide.saleLi3': 'Choose payment method (Cash, Card, eSewa, Khalti, FonePay, or Credit)',
    'guide.saleLi4': 'Review totals, discounts, and VAT before confirming the sale',
    'guide.saleCount': 'You have recorded {count} sales. Keep going!',
    'guide.expenseDetail': 'Tracking every expense keeps your profit calculations accurate:',
    'guide.expenseLi1': 'Choose an expense category (Rent, Salary, Fuel, Transport, etc.)',
    'guide.expenseLi2': 'Enter the amount, vendor name, and payment method',
    'guide.expenseLi3': 'Attach a receipt photo or bill for your records',
    'guide.purchaseDetail': 'Managing supplier bills correctly keeps your stock and payable accurate:',
    'guide.purchaseLi1': 'Select or add a supplier with their contact and PAN details',
    'guide.purchaseLi2': 'Choose products and quantities being purchased — stock updates automatically',
    'guide.purchaseLi3': 'Set payment terms, due date, and whether VAT applies',
    'guide.partyDetail': 'Parties are your customers and suppliers in one unified view:',
    'guide.partyLi1': 'Add customers with contact info, tags, and credit limits',
    'guide.partyLi2': 'Manage suppliers with phone, PAN, address, and payable balance',
    'guide.partyLi3': 'Track credit history, clear payments, and view the full ledger',
    'guide.cashBankDetail': 'Keep a real-time view of your cash flow across all accounts:',
    'guide.cashBankLi1': 'Create accounts for cash drawer, bank accounts, and mobile wallets',
    'guide.cashBankLi2': 'Record money-in (sales deposits, receipts) and money-out (expenses, transfers)',
    'guide.cashBankLi3': 'View the full account ledger with transaction history',
    'guide.scanDetail': 'The AI Bill Scanner turns paper into digital records automatically:',
    'guide.scanLi1': 'Take a photo or upload a receipt, supplier bill, or invoice',
    'guide.scanLi2': 'AI extracts vendor, date, items, amounts, and tax information',
    'guide.scanLi3': 'Review and correct the extracted fields, then save directly to expenses or purchases',
    'guide.reportDetail': 'Reports give you the big picture of your business health:',
    'guide.reportLi1': 'Generate revenue summaries, expense breakdowns, and profit estimates',
    'guide.reportLi2': 'Export data as CSV for your accountant or tax filings',
    'guide.reportLi3': 'Schedule automatic monthly email reports (Pro feature)',
    'guide.accountingDetail': 'Understand the financial backbone of your business:',
    'guide.accountingLi1': 'View the automated double-entry journal from every sale and payment',
    'guide.accountingLi2': 'Track output VAT (collected from sales) and input VAT (paid on expenses)',
    'guide.accountingLi3': 'Use the compliance checklist to ensure Nepal VAT and invoice rules are followed',
    'guide.teamDetail': 'Collaborate with your team while keeping data secure:',
    'guide.teamLi1': 'Invite team members by email with temporary passwords',
    'guide.teamLi2': 'Assign pre-built roles (Admin, Manager, Staff, Accountant, Viewer)',
    'guide.teamLi3': 'Create custom roles with exact feature-level permissions',
    'guide.teamLi4': 'View the activity log for security and access audit trail',
    'guide.detailDashboard': 'Dashboard Overview',
    'guide.detailInventory': 'Inventory Management',
    'guide.detailSales': 'Sales Transactions',
    'guide.detailPurchases': 'Purchase Management',
    'guide.detailExpenses': 'Expense Tracking',
    'guide.detailParties': 'Party Management',
    'guide.detailCustomers': 'Customer Management',
    'guide.detailSuppliers': 'Supplier Management',
    'guide.detailCashBank': 'Cash & Bank',
    'guide.detailAccounting': 'Accounting',
    'guide.detailAdvancedAccounting': 'Advanced Accounting',
    'guide.detailBankReconciliation': 'Bank Reconciliation',
    'guide.detailBankFeeds': 'Bank Feeds',
    'guide.detailTaxCompliance': 'Tax Compliance',
    'guide.detailAuditTrail': 'Audit Trail',
    'guide.detailPayroll': 'Payroll',
    'guide.detailInvoicing': 'Invoicing',
    'guide.detailCreditDebitNotes': 'Credit / Debit Notes',
    'guide.detailEInvoice': 'E-Invoice',
    'guide.detailInvoiceTemplates': 'Invoice Templates',
    'guide.detailStockTransfers': 'Stock Transfers',
    'guide.detailWMS': 'Warehouse (WMS)',
    'guide.detailProcurement': 'Procurement',
    'guide.detailGRNGDN': 'Goods Receipt / Dispatch',
    'guide.detailManufacturing': 'Manufacturing',
    'guide.detailWorkCenters': 'Work Centers',
    'guide.detailBOMs': 'Bills of Materials',
    'guide.detailRoutings': 'Routings',
    'guide.detailWorkOrders': 'Work Orders',
    'guide.detailBatchRecords': 'Batch Records',
    'guide.detailMRP': 'MRP Planning',
    'guide.detailCostCards': 'Cost Cards',
    'guide.detailCostingEngine': 'Costing Engine',
    'guide.detailQC': 'Quality Control',
    'guide.detailQMS': 'Quality Management (QMS)',
    'guide.detailISO': 'ISO / GMP Compliance',
    'guide.detailIRD': 'IRD Nepal Compliance',
    'guide.detailLaborTracking': 'Labor Tracking',
    'guide.detailCostingAdvanced': 'AVCO / FIFO Costing',
    'guide.detailBillScanning': 'Bill Scanning',
    'guide.detailAIChat': 'AI Chat',
    'guide.detailIoT': 'IoT & Machine Monitoring',
    'guide.detailAnomalyDetection': 'Anomaly Detection',
    'guide.detailAnalytics': 'Analytics',
    'guide.detailReports': 'Reports',
    'guide.detailDocuments': 'Documents',
    'guide.detailReminders': 'Reminders',
    'guide.detailTeamRoles': 'Team & Roles',
    'guide.detailBilling': 'Billing',
  },
  ne: {
    'app.subtitle': 'व्यवसाय ड्यासबोर्ड',
    'workspace.free': 'निःशुल्क कार्यक्षेत्र',
    'workspace.pro': 'प्रो कार्यक्षेत्र',
    'nav.dashboard': 'ड्यासबोर्ड',
    'nav.quickAdd': 'छिटो थप्नुहोस्',
    'nav.sales': 'बिक्री',
    'nav.purchases': 'खरिद',
    'nav.expenses': 'खर्च',
    'nav.analytics': 'विश्लेषण',
    'nav.parties': 'पार्टीहरू',
    'nav.customers': 'ग्राहक',
    'nav.inventory': 'स्टक',
    'nav.cashBank': 'नगद र बैंक',
    'nav.accounting': 'लेखा',
    'nav.documents': 'कागजात',
    'nav.pos': 'POS (बिक्री काउन्टर)',
    'nav.notifications': 'सूचनाहरू',
    'nav.reminders': 'रिमाइन्डर',
    'nav.reports': 'रिपोर्ट',
    'nav.team': 'टोली र भूमिका',
    'nav.billing': 'बिलिङ',
    'nav.settings': 'सेटिङ',
    'nav.scanBill': 'बिल स्क्यान',
    'nav.advancedAccounting': 'उन्नत लेखा',
    'nav.bankReconciliation': 'बैंक मिलान',
    'nav.taxCompliance': 'कर अनुपालन',
    'nav.auditTrail': 'अडिट ट्रेल',
    'nav.invoicing': 'इनभ्वाइसिङ',
    'nav.guide': 'सुरुवात गाइड',
    'nav.manufacturing': 'उत्पादन',
    'nav.wms': 'गोदाम (WMS)',
    'nav.qc': 'गुणस्तर नियन्त्रण',
    'nav.labor': 'श्रम ट्र्याकिङ',
    'nav.costing': 'लागत इन्जिन',
    'nav.bankFeeds': 'बैंक फीड',
    'nav.einvoice': 'ई-इनभ्वाइस',
    'nav.workCenters': 'कार्य केन्द्र',
    'nav.boms': 'सामग्री सूची',
    'nav.routings': 'मार्गनिर्देशन',
    'nav.workOrders': 'कार्य आदेश',
    'nav.batchRecords': 'ब्याच रेकर्ड',
    'nav.costCards': 'लागत कार्ड',
    'nav.grns': 'सामान प्राप्ति',
    'nav.gdns': 'सामान पठाइ',
    'nav.aiChat': 'AI च्याट',
    'nav.advisor': 'AI सल्लाहकार',
    'nav.payroll': 'पेरोल',
    'nav.collapse': 'खुम्च्याउनुहोस्',
    'nav.costing-engine': 'लागत इन्जिन',
    'nav.mrp': 'MRP योजना',
    'nav.production-bi': 'उत्पादन BI',
    'nav.qms': 'गुणस्तर व्यवस्थापन',
    'nav.procurement': 'खरिद व्यवस्थापन',
    'nav.iso-compliance': 'ISO/GMP अनुपालन',
    'nav.iot-dashboard': 'IoT र मेशिनहरू',
    'nav.suppliers': 'आपूर्तिकर्ताहरू',
    'nav.purchaseReturns': 'खरिद फिर्ता',
    'nav.stockTransfers': 'स्टक स्थानान्तरण',
    'nav.creditNotes': 'क्रेडिट नोट',
    'nav.debitNotes': 'डेबिट नोट',
    'nav.invoiceTemplates': 'इनभ्वाइस टेम्प्लेट',
    'nav.orderToCash': 'अर्डर-देखि-भुक्तानी',
    'nav.procureToPay': 'खरिद-देखि-भुक्तानी',
    'nav.loanManagement': 'ऋण व्यवस्थापन',
    'nav.periodLocking': 'अवधि लक',
    'nav.oeeKpi': 'OEE / KPI',
    'nav.standardCostCards': 'मानक लागत कार्ड',
    'nav.ird-compliance': 'IRD अनुपालन',
    'nav.pluginsMarketplace': 'प्लगइन बजार',
    'nav.search': 'नेभ खोज्नुहोस्…',
    'topbar.noWorkspace': 'कार्यस्थल छैन',
    'topbar.search': 'मोड्युल खोज्नुहोस्...',
    'topbar.dbOnline': 'DB अनलाइन',
    'topbar.dbOffline': 'DB अफलाइन',
    'topbar.dbCheck': 'DB जाँच',
    'topbar.notifications': 'सूचनाहरू',
    'topbar.activeAlerts': 'सक्रिय अलर्ट',
    'topbar.noNotifications': 'सूचना छैन।',
    'topbar.accountSettings': 'खाता सेटिङ',
    'topbar.logout': 'लग आउट',
    'settings.businessProfile': 'व्यवसाय प्रोफाइल',
    'settings.businessProfileCopy': 'रिपोर्ट, निर्यात, इनभ्वाइस र संस्था स्विचमा प्रयोग हुन्छ',
    'settings.businessName': 'व्यवसायको नाम',
    'settings.currency': 'मुद्रा',
    'settings.language': 'भाषा',
    'settings.languageCopy': 'मुख्य पोर्टल अंग्रेजी वा नेपालीमा चलाउनुहोस्',
    'settings.timezone': 'समय क्षेत्र',
    'settings.fiscalYear': 'आर्थिक वर्ष सुरु',
    'settings.taxRate': 'पूर्वनिर्धारित VAT / कर दर',
    'settings.invoicePrefix': 'इनभ्वाइस प्रिफिक्स',
    'settings.receiptFooter': 'रसिद फुटर',
    'settings.defaultPayment': 'पूर्वनिर्धारित भुक्तानी',
    'settings.appearance': 'रूप र मेमोरी',
    'settings.appearanceCopy': 'ब्राउजर प्राथमिकता र UI घनत्व',
    'settings.compactTables': 'कम्प्याक्ट तालिका',
    'settings.security': 'सुरक्षा र सूचना',
    'settings.securityCopy': '२FA, रिमाइन्डर र सञ्चालन अलर्ट',
    'settings.twoFactor': 'दुई-चरण प्रमाणीकरण',
    'settings.lowStock': 'कम स्टक अलर्ट',
    'settings.dailySales': 'दैनिक बिक्री सारांश',
    'settings.newCustomer': 'नयाँ ग्राहक सूचना',
    'settings.scheduledReports': 'तालिकाबद्ध रिपोर्ट',
    'settings.accountData': 'खाता डाटा',
    'settings.accountDataCopy': 'डाटा निर्यात र खाता मेटाउने प्रक्रिया',
    'settings.exportData': 'डाटा निर्यात',
    'settings.deleteAccount': 'खाता मेटाउनुहोस्',
    'auth.loginTitle': 'RhinoKhata मा साइन इन गर्नुहोस्',
    'auth.registerTitle': 'आफ्नो कार्यक्षेत्र बनाउनुहोस्',
    'auth.resetTitle': 'पासवर्ड रिसेट गर्नुहोस्',
    'auth.loginCopy': 'जारी राख्न आफ्नो कार्यक्षेत्र इमेल र पासवर्ड प्रयोग गर्नुहोस्।',
    'auth.registerCopy': 'पहिलो मालिक खाता बनाएर सफा कम्पनी कार्यक्षेत्र सुरु गर्नुहोस्।',
    'auth.resetCopy': 'सुरक्षित रिसेट कोड माग्नुहोस् र नयाँ पासवर्ड राख्नुहोस्।',
    'auth.login': 'लग इन',
    'auth.register': 'दर्ता',
    'auth.reset': 'रिसेट',
    'auth.email': 'इमेल',
    'auth.password': 'पासवर्ड',
    'auth.newPassword': 'नयाँ पासवर्ड',
    'auth.ownerName': 'मालिकको नाम',
    'auth.businessName': 'व्यवसायको नाम',
    'auth.resetCode': 'रिसेट कोड',
    'auth.sendCode': 'कोड पठाउनुहोस्',
    'auth.working': 'काम हुँदैछ...',
    'auth.signIn': 'साइन इन',
    'auth.createWorkspace': 'कार्यक्षेत्र बनाउनुहोस्',
    'auth.resetPassword': 'पासवर्ड रिसेट',
    'auth.footnote': 'नयाँ स्थापना हो? पहिले दर्ता गर्नुहोस्। डाटाबेस खाली सुरु हुन्छ र साइनअप गर्दा मालिक कार्यक्षेत्र बनाउँछ।',

    // ─── Getting Started Guide ──────────────────────────────────────────────
    'guide.badge': 'सुरुवात गाइड',
    'guide.title': 'आफ्नो व्यवसाय ड्यासबोर्डमा निपुण बन्नुहोस्',
    'guide.hero': 'प्रत्येक सुविधा चरणबद्ध रूपमा सिक्नुहोस्। बिक्री, स्टक, खर्च, र अरू कसरी व्यवस्थापन गर्ने — प्रोहरू जस्तै।',
    'guide.yourProgress': 'तपाईंको प्रगति',
    'guide.completed': 'पूरा भयो',
    'guide.reset': 'प्रगति रिसेट',
    'guide.openModule': 'मोड्युल खोल्नुहोस्',
    'guide.markDone': 'पूरा भएको चिन्ह लगाउनुहोस्',
    'guide.min1': '~१ मिनेट',
    'guide.min2': '~२ मिनेट',
    'guide.min3': '~३ मिनेट',
    'guide.min5': '~५ मिनेट',
    'guide.min4': '~४ मिनेट',
    'guide.min10': '~१० मिनेट',
    'guide.sectionGettingStarted': 'सुरुवात',
    'guide.sectionSetup': '१. सुरुवात र सारांश',
    'guide.sectionDailyOps': '२. दैनिक सञ्चालन',
    'guide.sectionPeople': '३. व्यक्ति र सम्बन्ध',
    'guide.sectionFinance': '४. वित्त र लेखा',
    'guide.sectionBilling': '५. बिलिङ र कागजात',
    'guide.sectionSupplyChain': '६. आपूर्ति श्रृंखला र गोदाम',
    'guide.sectionManufacturing': '७. उत्पादन र निर्माण',
    'guide.sectionQuality': '८. गुणस्तर र अनुपालन',
    'guide.sectionWorkforce': '९. कर्मचारी र लागत',
    'guide.sectionAI': '१०. AI र स्वचालन',
    'guide.sectionReporting': '११. रिपोर्ट र प्रशासन',
    'guide.sectionManufacturingDetail': 'उत्पादन योजना, BOM, कार्य आदेश, ब्याच ट्र्याकिङ र MRP।',
    'guide.sectionSupplyChainDetail': 'बहु-गोदाम, खरिद इन्जिन, र माल प्राप्ति/पठाइ।',
    'guide.sectionQualityDetail': 'QC निरीक्षण, NCR/CAPA, ISO/GMP र IRD नेपाल अनुपालन।',
    'guide.sectionWorkforceDetail': 'कर्मचारी समय ट्र्याकिङ र AVCO/FIFO लागत विधि।',
    'guide.sectionAIDetail': 'स्मार्ट बिल स्क्यानिङ, AI च्याट सहायक र IoT एकीकरण।',
    'guide.sectionReportingDetail': 'विश्लेषण, रिपोर्ट, कागजात, रिमाइन्डर, टोली र बिलिङ।',
    'guide.sectionFinanceDetail': 'लेखा, बैंक उपकरण, कर अनुपालन, पेरोल र अडिट।',
    'guide.sectionBillingDetail': 'इनभ्वाइसिङ, ई-इनभ्वाइस गेटवे, क्रेडिट/डेबिट नोट र टेम्प्लेट।',
    'guide.sectionPeopleDetail': 'ग्राहक, आपूर्तिकर्ता, पार्टी र टोली भूमिका व्यवस्थापन।',
    'guide.allFeatures': 'सबै सुविधाहरू',
    'guide.allFeaturesCopy': 'कार्यक्षेत्रको हरेक मोड्युलमा द्रुत पहुँच।',
    'guide.readyTitle': 'जान तयार हुनुहुन्छ?',
    'guide.readyCopy': 'तपाईंले अब हरेक सुविधा प्रयोग गर्न जान्नुभयो। ड्यासबोर्ड खोल्नुहोस् र व्यवसाय प्रो जस्तै चलाउन सुरु गर्नुहोस्।',
    'guide.openDashboard': 'ड्यासबोर्ड खोल्नुहोस्',
    'guide.statSales': 'बिक्री',
    'guide.statProducts': 'उत्पादन',
    'guide.statPurchases': 'खरिद',
    'guide.statExpenses': 'खर्च',
    'guide.statRelations': 'सम्बन्ध',
    'guide.statAccounting': 'जर्नल प्रविष्टि',
    'guide.welcome': 'स्वागत र सारांश',
    'guide.dashboard': 'ड्यासबोर्ड भ्रमण',
    'guide.profile': 'व्यवसाय प्रोफाइल',
    'guide.inventory': 'स्टक सेटअप',
    'guide.firstSale': 'पहिलो बिक्री',
    'guide.expenses': 'खर्च ट्र्याक गर्नुहोस्',
    'guide.purchases': 'खरिद व्यवस्थापन',
    'guide.parties': 'पार्टी र सम्पर्क',
    'guide.customers': 'ग्राहक व्यवस्थापन',
    'guide.suppliers': 'आपूर्तिकर्ता व्यवस्थापन',
    'guide.purchaseReturns': 'खरिद फिर्ता',
    'guide.cashBank': 'नगद र बैंक',
    'guide.accounting': 'लेखा आधारभूत',
    'guide.advancedAccounting': 'उन्नत लेखा',
    'guide.bankReconciliation': 'बैंक मिलान',
    'guide.bankFeeds': 'स्वचालित बैंक फिड',
    'guide.taxCompliance': 'कर अनुपालन',
    'guide.auditTrail': 'अडिट ट्रेल',
    'guide.payroll': 'पेरोल प्रशोधन',
    'guide.invoicing': 'इनभ्वाइसिङ',
    'guide.creditNotes': 'क्रेडिट नोट',
    'guide.debitNotes': 'डेबिट नोट',
    'guide.eInvoice': 'ई-इनभ्वाइस',
    'guide.invoiceTemplates': 'इनभ्वाइस टेम्प्लेट',
    'guide.scanning': 'बिल स्क्यानिङ',
    'guide.stockTransfers': 'स्टक स्थानान्तरण',
    'guide.wms': 'गोदाम व्यवस्थापन',
    'guide.procurement': 'खरिद इन्जिन',
    'guide.grns': 'माल प्राप्ति (GRN)',
    'guide.gdns': 'माल पठाइ (GDN)',
    'guide.manufacturing': 'उत्पादन',
    'guide.workCenters': 'कार्य केन्द्र',
    'guide.boms': 'सामग्री सूची',
    'guide.routings': 'उत्पादन मार्ग',
    'guide.workOrders': 'कार्य आदेश',
    'guide.batchRecords': 'ब्याच रेकर्ड',
    'guide.mrp': 'MRP योजना',
    'guide.costCards': 'लागत कार्ड',
    'guide.costingEngine': 'लागत इन्जिन',
    'guide.qc': 'गुणस्तर नियन्त्रण',
    'guide.qms': 'गुणस्तर व्यवस्थापन',
    'guide.isoCompliance': 'ISO/GMP अनुपालन',
    'guide.irdCompliance': 'IRD नेपाल अनुपालन',
    'guide.laborTracking': 'कर्मचारी ट्र्याकिङ',
    'guide.costingAdvanced': 'AVCO/FIFO लागत',
    'guide.aiChat': 'AI च्याट सहायक',
    'guide.iot': 'IoT र मेशिन',
    'guide.anomalyDetection': 'विसंगति पत्ता लगाउने',
    'guide.reports': 'रिपोर्ट',
    'guide.analytics': 'विश्लेषण र चार्ट',
    'guide.documents': 'कागजात',
    'guide.reminders': 'रिमाइन्डर',
    'guide.billing': 'बिलिङ र योजना',
    'guide.team': 'टोली र भूमिका',
    'guide.welcomeCopy': 'ड्यासबोर्ड लेआउट र मुख्य सुविधाहरूसँग परिचित हुनुहोस्।',
    'guide.dashboardCopy': 'KPI, आम्दानी चार्ट, अलर्ट र हालको गतिविधि एक नजरमा हेर्नुहोस्।',
    'guide.profileCopy': 'व्यवसायको नाम, मुद्रा, कर दर र प्राथमिकताहरू सेट गर्नुहोस्।',
    'guide.inventoryCopy': 'वर्ग, इकाइ, मूल्य र स्टक मात्रासहित उत्पादन थप्नुहोस्।',
    'guide.firstSaleCopy': 'ग्राहक, उत्पादन, भुक्तानी र कर विवरणसहित पहिलो बिक्री रेकर्ड गर्नुहोस्।',
    'guide.expensesCopy': 'भाडा, तलब, यातायात र अन्य खर्च वर्गअनुसार राख्नुहोस्।',
    'guide.purchasesCopy': 'सप्लायर बिल रेकर्ड गर्नुहोस्, स्टक अपडेट गर्नुहोस् र तिर्नुपर्ने रकम ट्र्याक गर्नुहोस्।',
    'guide.partiesCopy': 'ग्राहक, सप्लायर, उधारो र भुक्तानी इतिहास एउटै ठाउँमा व्यवस्थापन गर्नुहोस्।',
    'guide.customersCopy': 'ग्राहक खण्डीकरण, आजीवन मूल्य र उधारो सीमा व्यवस्थापन गर्नुहोस्।',
    'guide.suppliersCopy': 'आपूर्तिकर्ता प्रोफाइल, PAN विवरण र तिर्नुपर्ने ब्यालेन्स व्यवस्थापन।',
    'guide.purchaseReturnsCopy': 'खरिद फिर्ता र क्षतिग्रस्त स्टक समायोजन ह्यान्डल गर्नुहोस्।',
    'guide.cashBankCopy': 'नगद, बैंक र वालेट ब्यालेन्स पैसा आउने र जाने प्रविष्टिसहित ट्र्याक गर्नुहोस्।',
    'guide.accountingCopy': 'डबल-इन्ट्री जर्नल, VAT सारांश र अनुपालन सूची हेर्नुहोस्।',
    'guide.advancedAccountingCopy': 'परीक्षण शेष, नाफा/नोक्सान, ब्यालेन्स शिट, नगद प्रवाह र अनुपात विश्लेषण।',
    'guide.bankReconciliationCopy': 'बैंक विवरणलाई तपाईंको रेकर्ड गरिएका कारोबारसँग मिलाउनुहोस्।',
    'guide.bankFeedsCopy': 'MT940 बैंक फिड स्वचालित रूपमा आयात गर्नुहोस् र मिलान गर्नुहोस्।',
    'guide.taxComplianceCopy': 'नेपाल VAT नियम, TDS प्रविष्टि, PAN प्रमाणीकरण र फाइलिङ रिपोर्ट।',
    'guide.auditTrailCopy': 'सबै सिर्जना, सम्पादन र मेटाउने कार्यको पूर्ण गतिविधि लग।',
    'guide.payrollCopy': 'तलब, कटौती र लेखा प्रविष्टिसहित पेरोल प्रशोधन गर्नुहोस्।',
    'guide.invoicingCopy': 'ग्राहकलाई व्यावसायिक इनभ्वाइस डिजाइन, बनाउनुहोस् र पठाउनुहोस्।',
    'guide.creditNotesCopy': 'फिर्ता वा बिलिङ सुधारको लागि क्रेडिट नोट जारी गर्नुहोस्।',
    'guide.debitNotesCopy': 'अतिरिक्त शुल्क वा सुधारको लागि डेबिट नोट जारी गर्नुहोस्।',
    'guide.eInvoiceCopy': 'सरकारी पोर्टलमा ई-इनभ्वाइस पठाउनुहोस् र स्थिति ट्र्याक गर्नुहोस्।',
    'guide.invoiceTemplatesCopy': 'आफ्नो ब्रान्डिङसहित अनुकूल इनभ्वाइस लेआउट बनाउनुहोस्।',
    'guide.scanningCopy': 'कागजी बिल स्क्यान गर्न AI प्रयोग गर्नुहोस् र खर्च वा खरिदमा डाटा स्वतः निकाल्नुहोस्।',
    'guide.stockTransfersCopy': 'गोदामहरू र स्थानहरू बीच स्टक स्थानान्तरण गर्नुहोस्।',
    'guide.wmsCopy': 'गोदाम, क्षेत्र, गलियारा, बिन र FIFO/FEFO आवंटन व्यवस्थापन गर्नुहोस्।',
    'guide.procurementCopy': 'AI-संचालित पुन: अर्डर विश्लेषण प्रस्ताव र अनुमोदन कार्यप्रवाहसहित।',
    'guide.grnsCopy': 'गुणस्तर जाँचसहित आपूर्तिकर्ताबाट प्राप्त माल रेकर्ड गर्नुहोस्।',
    'guide.gdnsCopy': 'ग्राहक वा उत्पादनमा पठाइएको माल रेकर्ड गर्नुहोस्।',
    'guide.manufacturingCopy': 'BOM देखि तयार उत्पादनसम्म अन्त-देखि-अन्त उत्पादन ट्र्याकिङ।',
    'guide.workCentersCopy': 'क्षमता, दक्षता र लागत दरसहित कार्य केन्द्र परिभाषित गर्नुहोस्।',
    'guide.bomsCopy': 'लागत रोल-अप र where-used विश्लेषणसहित सामग्री सूची बनाउनुहोस्।',
    'guide.routingsCopy': 'सञ्चालन चरण र समयसीमासहित उत्पादन मार्ग परिभाषित गर्नुहोस्।',
    'guide.workOrdersCopy': 'जारी देखि पूरा सम्म उत्पादन कार्य आदेश सिर्जना र ट्र्याक गर्नुहोस्।',
    'guide.batchRecordsCopy': 'पूर्ण वंशावली ट्रेससहित ब्याच-स्तर उत्पादन रेकर्ड गर्नुहोस्।',
    'guide.mrpCopy': 'सामग्री आवश्यकता र क्षमता योजना स्वचालित रूपमा गणना गर्नुहोस्।',
    'guide.costCardsCopy': 'सामग्री, श्रम र ओभरहेडसहित मानक लागत कार्ड परिभाषित गर्नुहोस्।',
    'guide.costingEngineCopy': 'सीमान्त, अवशोषण, भिन्नता लागत र ब्रेक-इभन विश्लेषण।',
    'guide.qcCopy': 'QC टिकट सिर्जना, निरीक्षण, पास/फेल र निपटान।',
    'guide.qmsCopy': 'NCR, CAPA, निरीक्षण योजना र गुणस्तर ड्यासबोर्ड।',
    'guide.isoComplianceCopy': 'ISO/GMP कागजात नियन्त्रण, ई-हस्ताक्षर र अडिट चेकलिस्ट।',
    'guide.irdComplianceCopy': 'नेपाल IRD बिक्री/खरिद रिपोर्ट, Annex 5/6 र VAT रिटर्न।',
    'guide.laborTrackingCopy': 'समय प्रवेश/बहिर्गमन, मेशिन रन लग र श्रम लागत विश्लेषण।',
    'guide.costingAdvancedCopy': 'AVCO र FIFO लागत तह व्यवस्थापन स्वचालित मूल्यांकनसहित।',
    'guide.aiChatCopy': 'व्यवसाय प्रश्न सोध्नुहोस् र तुरुन्त AI-संचालित उत्तर पाउनुहोस्।',
    'guide.iotCopy': 'IoT सेन्सर जडान गर्नुहोस्, मेशिन निगरानी गर्नुहोस् र उत्पादन काउन्टर ट्र्याक गर्नुहोस्।',
    'guide.anomalyDetectionCopy': 'AI-संचालित वित्तीय विसंगति पत्ता लगाउने र अलर्ट।',
    'guide.reportsCopy': 'नाफा सारांश बनाउनुहोस्, डाटा निर्यात गर्नुहोस् र स्वचालित रिपोर्ट तालिका गर्नुहोस्।',
    'guide.analyticsCopy': 'आम्दानी प्रवृत्ति, नाफा मार्जिन, LTV र व्यवसाय चार्ट।',
    'guide.documentsCopy': 'रसिद, इनभ्वाइस, सम्झौता र संलग्नकहरूको केन्द्रीय भण्डारण।',
    'guide.remindersCopy': 'भुक्तानी म्याद अलर्ट, फलो-अप र दोहोरिने रिमाइन्डर सेट गर्नुहोस्।',
    'guide.billingCopy': 'सदस्यता योजना, इनभ्वाइस र भुक्तानी विधि व्यवस्थापन गर्नुहोस्।',
    'guide.teamCopy': 'टोली सदस्य आमन्त्रण गर्नुहोस्, भूमिका दिनुहोस् र सुविधा-स्तर अनुमति नियन्त्रण गर्नुहोस्।',
    'guide.welcomeDetail': 'तपाईंको व्यवसाय ड्यासबोर्डमा यी चीजहरू पाउनुहुनेछ:',
    'guide.welcomeLi1': 'एक नजरमा बिक्री, आम्दानी, उत्पादन र स्टक अलर्ट देखाउने KPI कार्ड',
    'guide.welcomeLi2': 'पछिल्लो ३० दिनको प्रदर्शन ट्र्याक गर्ने आम्दानी चार्ट',
    'guide.welcomeLi3': 'बिक्री, खर्च, खरिद थप्न वा बिल स्क्यान गर्न द्रुत कार्य बटन',
    'guide.welcomeLi4': 'पछिल्लो कारोबार देखाउने गतिविधि फिड',
    'guide.welcomeLi5': 'व्यवसाय व्यवस्थापनका लागि भ्वाइस वा टेक्स्ट कमाण्डको AI सहायक',
    'guide.profileDetail': 'व्यवसाय प्रोफाइल सेट गर्दा सबै कुरा व्यावसायिक देखिन्छ:',
    'guide.profileLi1': 'व्यवसायको नाम र मुख्य मुद्रा (जस्तै NPR, USD) चयन गर्नुहोस्',
    'guide.profileLi2': 'अंग्रेजी वा नेपाली भाषा सेट गर्नुहोस्',
    'guide.profileLi3': 'पूर्वनिर्धारित कर दर, इनभ्वाइस प्रिफिक्स र रसिद फुटर कन्फिगर गर्नुहोस्',
    'guide.profileLi4': 'दुई-चरण प्रमाणीकरण जस्ता सुरक्षा सुविधा सक्षम गर्नुहोस्',
    'guide.inventoryDetail': 'उत्पादन क्याटलग बनाउनु बिक्री र स्टक ट्र्याक गर्ने आधार हो:',
    'guide.inventoryLi1': 'नाम, वर्ग (Dairy, Grocery, आदि) र इकाइ (Liters, Pieces, आदि) सहित उत्पादन थप्नुहोस्',
    'guide.inventoryLi2': 'बिक्री मूल्य र खरिद लागत सेट गरी स्वचालित नाफा मार्जिन गणना गर्नुहोस्',
    'guide.inventoryLi3': 'स्टक सकिनुअघि अलर्ट पाउन कम स्टक सीमा तय गर्नुहोस्',
    'guide.inventoryLi4': 'नयाँ सामान आउँदा वा हटाउँदा स्टक चाल रेकर्ड गर्नुहोस्',
    'guide.inventoryCount': 'तपाईंको क्याटलगमा {count} उत्पादन छन्। राम्रो सुरुवात!',
    'guide.saleDetail': 'बिक्री रेकर्ड गर्नु दैनिक सबैभन्दा महत्त्वपूर्ण काम हो। यसरी गर्नुहोस्:',
    'guide.saleLi1': 'ग्राहक छान्नुहोस् वा बनाउनुहोस् (वाक-इन, नियमित वा उधारो ग्राहक)',
    'guide.saleLi2': 'स्टकबाट उत्पादन छान्नुहोस् — मात्रा र मूल्य आफैं भरिन्छ',
    'guide.saleLi3': 'भुक्तानी विधि छान्नुहोस् (नगद, कार्ड, eSewa, Khalti, FonePay वा उधारो)',
    'guide.saleLi4': 'बिक्री पुष्टि गर्नुअघि कुल, छुट र VAT जाँच गर्नुहोस्',
    'guide.saleCount': 'तपाईंले {count} बिक्री रेकर्ड गर्नुभयो। यसरी नै जारी राख्नुहोस्!',
    'guide.expenseDetail': 'हरेक खर्च ट्र्याक गर्नाले नाफा गणना सटीक रहन्छ:',
    'guide.expenseLi1': 'खर्च वर्ग छान्नुहोस् (भाडा, तलब, इन्धन, यातायात, आदि)',
    'guide.expenseLi2': 'रकम, भेन्डरको नाम र भुक्तानी विधि प्रविष्ट गर्नुहोस्',
    'guide.expenseLi3': 'रेकर्डका लागि रसिद फोटो वा बिल संलग्न गर्नुहोस्',
    'guide.purchaseDetail': 'सप्लायर बिल सही रूपमा व्यवस्थापन गर्नाले स्टक र तिर्नुपर्ने सटीक रहन्छ:',
    'guide.purchaseLi1': 'सम्पर्क र PAN विवरणसहित सप्लायर छान्नुहोस् वा थप्नुहोस्',
    'guide.purchaseLi2': 'खरिद गरिने उत्पादन र मात्रा छान्नुहोस् — स्टक स्वतः अपडेट हुन्छ',
    'guide.purchaseLi3': 'भुक्तानी सर्त, मिति र VAT लाग्ने/नलाग्ने सेट गर्नुहोस्',
    'guide.partyDetail': 'पार्टीहरू तपाईंको ग्राहक र सप्लायर एउटै दृश्यमा:',
    'guide.partyLi1': 'सम्पर्क जानकारी, ट्याग र उधारो सीमासहित ग्राहक थप्नुहोस्',
    'guide.partyLi2': 'फोन, PAN, ठेगाना र तिर्नुपर्ने ब्यालेन्ससहित सप्लायर व्यवस्थापन गर्नुहोस्',
    'guide.partyLi3': 'उधारो इतिहास ट्र्याक गर्नुहोस्, भुक्तानी मिलाउनुहोस् र पूरा लेजर हेर्नुहोस्',
    'guide.cashBankDetail': 'सबै खातामा नगद प्रवाहको वास्तविक-समय दृश्य राख्नुहोस्:',
    'guide.cashBankLi1': 'नगद दराज, बैंक खाता र मोबाइल वालेटका लागि खाता बनाउनुहोस्',
    'guide.cashBankLi2': 'पैसा आएको (बिक्री निक्षेप, रसिद) र गएको (खर्च, ट्रान्सफर) रेकर्ड गर्नुहोस्',
    'guide.cashBankLi3': 'कारोबार इतिहाससहित पूरा खाता लेजर हेर्नुहोस्',
    'guide.scanDetail': 'AI बिल स्क्यानरले कागजीलाई स्वचालित रूपमा डिजिटल रेकर्डमा बदल्छ:',
    'guide.scanLi1': 'रसिद, सप्लायर बिल वा इनभ्वाइसको फोटो लिनुहोस् वा अपलोड गर्नुहोस्',
    'guide.scanLi2': 'AI ले भेन्डर, मिति, सामान, रकम र कर जानकारी निकाल्छ',
    'guide.scanLi3': 'निकालिएका विवरण जाँच र सच्याउनुहोस्, त्यसपछि सीधै खर्च वा खरिदमा सेभ गर्नुहोस्',
    'guide.reportDetail': 'रिपोर्टले व्यवसाय स्वास्थ्यको ठूलो तस्बिर देखाउँछ:',
    'guide.reportLi1': 'आम्दानी सारांश, खर्च विवरण र नाफा अनुमान बनाउनुहोस्',
    'guide.reportLi2': 'लेखापाल वा कर फाइलिङका लागि CSV मा डाटा निर्यात गर्नुहोस्',
    'guide.reportLi3': 'स्वचालित मासिक इमेल रिपोर्ट तालिका गर्नुहोस् (Pro सुविधा)',
    'guide.accountingDetail': 'आफ्नो व्यवसायको वित्तीय आधार बुझ्नुहोस्:',
    'guide.accountingLi1': 'हरेक बिक्री र भुक्तानीबाट स्वचालित डबल-इन्ट्री जर्नल हेर्नुहोस्',
    'guide.accountingLi2': 'आउटपुट VAT (बिक्रीबाट संकलित) र इनपुट VAT (खर्चमा तिरिएको) ट्र्याक गर्नुहोस्',
    'guide.accountingLi3': 'नेपाल VAT र इनभ्वाइस नियम पालना भएको सुनिश्चित गर्न अनुपालन सूची प्रयोग गर्नुहोस्',
    'guide.teamDetail': 'डाटा सुरक्षित राख्दै टोलीसँग सहकार्य गर्नुहोस्:',
    'guide.teamLi1': 'अस्थायी पासवर्डसहित इमेलद्वारा टोली सदस्य आमन्त्रण गर्नुहोस्',
    'guide.teamLi2': 'पूर्व-निर्मित भूमिका (Admin, Manager, Staff, Accountant, Viewer) दिनुहोस्',
    'guide.teamLi3': 'ठ्याक्कै सुविधा-स्तर अनुमतिसहित कस्टम भूमिका बनाउनुहोस्',
    'guide.teamLi4': 'सुरक्षा र पहुँच अडिटका लागि गतिविधि लग हेर्नुहोस्',
    'guide.detailDashboard': 'ड्यासबोर्ड सारांश',
    'guide.detailInventory': 'स्टक व्यवस्थापन',
    'guide.detailSales': 'बिक्री कारोबार',
    'guide.detailPurchases': 'खरिद व्यवस्थापन',
    'guide.detailExpenses': 'खर्च ट्र्याकिङ',
    'guide.detailParties': 'पार्टी व्यवस्थापन',
    'guide.detailCustomers': 'ग्राहक व्यवस्थापन',
    'guide.detailSuppliers': 'आपूर्तिकर्ता व्यवस्थापन',
    'guide.detailCashBank': 'नगद र बैंक',
    'guide.detailAccounting': 'लेखा',
    'guide.detailAdvancedAccounting': 'उन्नत लेखा',
    'guide.detailBankReconciliation': 'बैंक मिलान',
    'guide.detailBankFeeds': 'बैंक फिड',
    'guide.detailTaxCompliance': 'कर अनुपालन',
    'guide.detailAuditTrail': 'अडिट ट्रेल',
    'guide.detailPayroll': 'पेरोल',
    'guide.detailInvoicing': 'इनभ्वाइसिङ',
    'guide.detailCreditDebitNotes': 'क्रेडिट / डेबिट नोट',
    'guide.detailEInvoice': 'ई-इनभ्वाइस',
    'guide.detailInvoiceTemplates': 'इनभ्वाइस टेम्प्लेट',
    'guide.detailStockTransfers': 'स्टक स्थानान्तरण',
    'guide.detailWMS': 'गोदाम (WMS)',
    'guide.detailProcurement': 'खरिद',
    'guide.detailGRNGDN': 'माल प्राप्ति / पठाइ',
    'guide.detailManufacturing': 'उत्पादन',
    'guide.detailWorkCenters': 'कार्य केन्द्र',
    'guide.detailBOMs': 'सामग्री सूची',
    'guide.detailRoutings': 'मार्गनिर्देशन',
    'guide.detailWorkOrders': 'कार्य आदेश',
    'guide.detailBatchRecords': 'ब्याच रेकर्ड',
    'guide.detailMRP': 'MRP योजना',
    'guide.detailCostCards': 'लागत कार्ड',
    'guide.detailCostingEngine': 'लागत इन्जिन',
    'guide.detailQC': 'गुणस्तर नियन्त्रण',
    'guide.detailQMS': 'गुणस्तर व्यवस्थापन (QMS)',
    'guide.detailISO': 'ISO / GMP अनुपालन',
    'guide.detailIRD': 'IRD नेपाल अनुपालन',
    'guide.detailLaborTracking': 'श्रम ट्र्याकिङ',
    'guide.detailCostingAdvanced': 'AVCO / FIFO लागत',
    'guide.detailBillScanning': 'बिल स्क्यानिङ',
    'guide.detailAIChat': 'AI च्याट',
    'guide.detailIoT': 'IoT र मेसिन निगरानी',
    'guide.detailAnomalyDetection': 'विसंगति पत्ता लगाउने',
    'guide.detailAnalytics': 'विश्लेषण',
    'guide.detailReports': 'रिपोर्ट',
    'guide.detailDocuments': 'कागजात',
    'guide.detailReminders': 'रिमाइन्डर',
    'guide.detailTeamRoles': 'टोली र भूमिका',
    'guide.detailBilling': 'बिलिङ',
  },
};

const uiTextNepali: Record<string, string> = {
  'Click to Open Camera Scanner': 'क्यामेरा स्क्यानर खोल्नुहोस्',
  'Use your mobile camera to scan and auto-enhance bills instantly, or upload raw files.': 'तपाईंको मोबाइल क्यामेरा प्रयोग गरेर बिल स्क्यान र स्वचालित रूपमा रङ सफा गर्नुहोस्, वा फाइल अपलोड गर्नुहोस्।',
  'RhinokAI Camera Scanner': 'RhinokAI क्यामेरा स्क्यानर',
  'Original': 'मूल फोटो',
  'Magic Color': 'म्याजिक कलर (रङ सफा)',
  'B&W Doc': 'श्वेत-श्याम (कागज)',
  'Retake': 'फेरि खिच्नुहोस्',
  'Confirm & Scan': 'निकाल्नुहोस् र स्क्यान गर्नुहोस्',
  'Business operations': 'व्यवसाय सञ्चालन',
  'Quick Add': 'छिटो थप्नुहोस्',
  Purchases: 'खरिद',
  Expenses: 'खर्च',
  Parties: 'पार्टीहरू',
  Accounting: 'लेखा',
  Documents: 'कागजात',
  Reminders: 'रिमाइन्डर',
  'Cash & Bank': 'नगद र बैंक',
  'Settings saved.': 'सेटिङ सुरक्षित भयो।',
  'Track every cost by category so profit and cash reports stay clean.': 'नाफा र नगद रिपोर्ट सफा राख्न सबै खर्च वर्गअनुसार राख्नुहोस्।',
  'Total expenses': 'कुल खर्च',
  'VAT on expenses': 'खर्चको VAT',
  'Input VAT view': 'इनपुट VAT विवरण',
  'Top category': 'मुख्य वर्ग',
  None: 'छैन',
  'No expenses': 'खर्च छैन',
  'Add expense': 'खर्च थप्नुहोस्',
  'Use plain categories staff understand.': 'कर्मचारीले सजिलै बुझ्ने वर्ग प्रयोग गर्नुहोस्।',
  Category: 'वर्ग',
  Vendor: 'बिक्रेता',
  'Paid from': 'भुक्तानी गरिएको खाता',
  'Save expense': 'खर्च सुरक्षित गर्नुहोस्',
  'Expense list': 'खर्च सूची',
  'Recent money out with category and tax.': 'वर्ग र करसहित हालको खर्च।',
  'Expense categories': 'खर्च वर्गहरू',
  'Create the words your staff already use, like fuel, rent, salary, or tea.': 'इन्धन, भाडा, तलब वा चिया जस्ता कर्मचारीले प्रयोग गर्ने शब्द बनाउनुहोस्।',
  'New category': 'नयाँ वर्ग',
  'Choose category': 'वर्ग छान्नुहोस्',
  'Rename from': 'यसबाट नाम फेर्नुहोस्',
  'Rename to': 'यसमा नाम राख्नुहोस्',
  'Add category': 'वर्ग थप्नुहोस्',
  Rename: 'नाम फेर्नुहोस्',
  Delete: 'मेटाउनुहोस्',
  Download: 'डाउनलोड',
  Marketing: 'मार्केटिङ',
  Rent: 'भाडा',
  Salary: 'तलब',
  Transport: 'यातायात',
  Utilities: 'बत्ती/पानी',
  Repair: 'मर्मत',
  Miscellaneous: 'अन्य',
  'Landlord, transport, repair shop': 'घरधनी, यातायात, मर्मत पसल',
  'Fuel, salary, repair': 'इन्धन, तलब, मर्मत',
  'Simple actions for daily shop work. Use these when staff need to enter data fast.': 'दैनिक पसलको कामका लागि सरल कामहरू। कर्मचारीले छिटो डाटा राख्नुपर्दा प्रयोग गर्नुहोस्।',
  'Customer took items': 'ग्राहकले सामान लगे',
  'Scan bill with AI': 'AI ले बिल स्क्यान गर्नुहोस्',
  'Turn paper bills into expense, purchase, or sale records.': 'कागजी बिललाई खर्च, खरिद वा बिक्री रेकर्डमा बदल्नुहोस्।',
  'Scanned bills': 'स्क्यान गरिएका बिल',
  'Paper bills converted': 'कागजी बिल डिजिटल बनाइयो',
  'Ready to save': 'सेभ गर्न तयार',
  'Review needed first': 'पहिले जाँच गर्नुहोस्',
  'Detected total': 'पत्ता लागेको कुल',
  'From reviewed fields': 'जाँच गरिएका विवरणबाट',
  'Bill scanned. Review the fields before saving.': 'बिल स्क्यान भयो। सेभ गर्नुअघि विवरण जाँच गर्नुहोस्।',
  'Could not scan this bill.': 'यो बिल स्क्यान गर्न सकिएन।',
  'Saved. Your records, accounting, and document library are updated.': 'सेभ भयो। रेकर्ड, लेखा र कागजात अपडेट भयो।',
  'Could not save this bill.': 'यो बिल सेभ गर्न सकिएन।',
  'Scan deleted successfully.': 'स्क्यान सफलतापूर्वक मेटियो।',
  'Could not delete scan.': 'स्क्यान मेटाउन सकिएन।',
  'Are you sure you want to delete this scan?': 'यो स्क्यान मेटाउने हो?',
  'Saved scan records': 'सेभ भएका स्क्यान रेकर्ड',
  'Approved and posted to records': 'स्वीकृत गरी रेकर्डमा पोस्ट गरिएको',
  'Saved total': 'सेभ भएको कुल',
  'From committed scans': 'पोस्ट गरिएका स्क्यानबाट',
  'Latest saved': 'पछिल्लो सेभ',
  'Last committed scan': 'पछिल्लो पोस्ट गरिएको स्क्यान',
  'Scan bill': 'बिल स्क्यान',
  'Scan Bill': 'बिल स्क्यान',
  'Powered by RhinokAI Vision Engine. Upload a receipt.': 'RhinokAI Vision Engine द्वारा सञ्चालित। रसिद अपलोड गर्नुहोस्।',
  'Quick Simulator Templates': 'द्रुत नमुना टेम्प्लेट',
  'Himalaya Hotel': 'हिमालय होटल',
  'City Mart NPR': 'सिटी मार्ट NPR',
  'Office Rent Receipt': 'अफिस भाडा रसिद',
  'DREAM SKY EDUCATION CONSULTANCY PVT LTD': 'ड्रिम स्काई एजुकेशन कन्सल्टेन्सी प्रा. लि.',
  'PTE Class': 'PTE कक्षा',
  'Drag receipt here or Click to upload': 'रसिद यहाँ तान्नुहोस् वा अपलोड गर्न क्लिक गर्नुहोस्',
  'PNG, JPG, or PDF. Automatic OCR extraction & GPT-based field structures will execute immediately.': 'PNG, JPG वा PDF। OCR र GPT आधारित विवरण तुरुन्तै निकालिन्छ।',
  'View extracted raw text': 'निकालिएको कच्चा टेक्स्ट हेर्नुहोस्',
  'Paste OCR text if manual scan is required...': 'म्यानुअल स्क्यान चाहिएमा OCR टेक्स्ट पेस्ट गर्नुहोस्...',
  'Process manual text': 'म्यानुअल टेक्स्ट प्रक्रिया गर्नुहोस्',
  'RhinokAI Vision Engine': 'RhinokAI Vision Engine',
  'Uploading & decoding image': 'तस्बिर अपलोड र डिकोड हुँदैछ',
  'OpenCV preprocessing & deskew': 'OpenCV तयारी र सीधा बनाउँदै',
  'RhinokAI OCR + Gemini Vision': 'RhinokAI OCR + Gemini Vision',
  'AI structuring & field extraction': 'AI संरचना र विवरण निकाल्दै',
  'Scan Success Summary': 'स्क्यान सफलताको सारांश',
  'The bill was parsed using RhinokAI Vision AI.': 'यो बिल RhinokAI Vision AI प्रयोग गरी पढियो।',
  'Receipt Extracted!': 'रसिद निकालियो!',
  'Double check the values and commit the entry to ledger.': 'मानहरू फेरि जाँच गरी लेजरमा पोस्ट गर्नुहोस्।',
  'Confidence score': 'भरोसा स्कोर',
  'Review Extracted Fields': 'निकालिएका विवरण जाँच गर्नुहोस्',
  'Verify and adjust AI extracted transaction entries before committing to ledger.': 'लेजरमा पोस्ट गर्नुअघि AI ले निकालेका कारोबार विवरण जाँच र मिलाउनुहोस्।',
  'Low confidence extraction ({confidence}). Please double check the highlighted fields below.': 'कम भरोसा निकालिएको छ ({confidence})। तल हाइलाइट गरिएका क्षेत्रहरू फेरि जाँच गर्नुहोस्।',
  'Add row': 'लाइन थप्नुहोस्',
  'Mathematical mismatch: subtotal {subtotal} + VAT {vat} - discount {discount} does not equal total {total}.': 'गणना मिलेन: उपकुल {subtotal} + VAT {vat} - छुट {discount} कुल {total} सँग मिलेन।',
  'Save to records as': 'रेकर्डमा यस रूपमा सेभ',
  'Select category...': 'श्रेणी छान्नुहोस्...',
  'Save and Commit': 'सेभ गरी पोस्ट गर्नुहोस्',
  'Edit & Commit': 'सम्पादन गरी पोस्ट गर्नुहोस्',
  'Delete Scan Record': 'स्क्यान रेकर्ड मेटाउनुहोस्',
  'Scan History': 'स्क्यान इतिहास',
  'Saved bill scans that were committed to business records. Draft scans stay in review until saved.': 'व्यवसाय रेकर्डमा पोस्ट भएका सेभ बिल स्क्यानहरू। ड्राफ्ट स्क्यान सेभ नभएसम्म समीक्षा मै रहन्छन्।',
  'No saved scan records yet.': 'अहिलेसम्म सेभ गरिएको स्क्यान रेकर्ड छैन।',
  'Approve and save a scanned bill to expenses, purchases, or sales to see it here.': 'स्क्यान गरिएको बिल खर्च, खरिद वा बिक्रीमा सेभ गरेपछि यहाँ देखिन्छ।',
  'Bill Number': 'बिल नम्बर',
  'Bill Date': 'बिल मिति',
  'Payment Method': 'भुक्तानी विधि',
  'Total Amount': 'कुल रकम',
  Size: 'आकार',
  'No image attachment found.': 'तस्बिर संलग्न भेटिएन।',
  'Show Extracted Raw OCR Text': 'निकालिएको कच्चा OCR टेक्स्ट देखाउनुहोस्',
  'Pipeline Confidence': 'प्रक्रिया भरोसा',
  Match: 'मिलान',
  'Scan Source': 'स्क्यान स्रोत',
  'Created At': 'बनाइएको समय',
  Close: 'बन्द गर्नुहोस्',
  Unknown: 'अज्ञात',
  'N/A': 'लागू छैन',
  camera: 'क्यामेरा',
  manual: 'म्यानुअल',
  'Take a photo or paste bill text. Staff can review before saving.': 'फोटो लिनुहोस् वा बिलको टेक्स्ट राख्नुहोस्। सेभ गर्नुअघि कर्मचारीले जाँच गर्न सक्छन्।',
  'Take or upload photo': 'फोटो लिनुहोस् वा अपलोड गर्नुहोस्',
  'Works with restaurant bills, VAT bills, purchase invoices, and handwritten receipts.': 'रेस्टुरेन्ट बिल, VAT बिल, खरिद इनभ्वाइस र हातले लेखेको रसिदमा काम गर्छ।',
  'OCR text': 'OCR टेक्स्ट',
  'For now paste OCR text here. Google Vision/OpenAI provider keys can automate this later.': 'अहिले OCR टेक्स्ट यहाँ पेस्ट गर्नुहोस्। पछि Google Vision/OpenAI ले स्वतः गर्न सक्छ।',
  'Use sample': 'नमुना प्रयोग गर्नुहोस्',
  'Scanning...': 'स्क्यान हुँदैछ...',
  'Scan and review': 'स्क्यान गरेर जाँच गर्नुहोस्',
  'Review fields': 'विवरण जाँच',
  'Correct names, dates, VAT, and totals before saving.': 'सेभ गर्नुअघि नाम, मिति, VAT र कुल रकम मिलाउनुहोस्।',
  'Shop or vendor': 'पसल वा विक्रेता',
  'Bill number': 'बिल नम्बर',
  'Bill date': 'बिल मिति',
  'Payment method': 'भुक्तानी विधि',
  Items: 'सामानहरू',
  'Add item': 'सामान थप्नुहोस्',
  Qty: 'परिमाण',
  Unit: 'इकाइ',
  Rate: 'दर',
  'Line total': 'लाइन कुल',
  'Remove item': 'सामान हटाउनुहोस्',
  'No items detected yet. Add item rows or save the bill as one total expense.': 'सामान भेटिएन। सामान थप्नुहोस् वा कुल खर्चको रूपमा सेभ गर्नुहोस्।',
  Subtotal: 'उपकुल',
  'VAT / Tax': 'VAT / कर',
  Total: 'कुल',
  'Save as': 'यस रूपमा सेभ',
  'Final total': 'अन्तिम कुल',
  'Download bill': 'बिल डाउनलोड',
  'Save to records': 'रेकर्डमा सेभ',
  'Record sale, cash, online payment, or credit.': 'बिक्री, नगद, अनलाइन भुक्तानी वा उधारो राख्नुहोस्।',
  'Stock came in': 'स्टक आयो',
  'Record supplier bill and update stock.': 'सप्लायर बिल राख्नुहोस् र स्टक अपडेट गर्नुहोस्।',
  'Money went out': 'पैसा खर्च भयो',
  'Save rent, salary, transport, or repair cost.': 'भाडा, तलब, यातायात वा मर्मत खर्च राख्नुहोस्।',
  'Customer or supplier paid': 'ग्राहक वा सप्लायरले भुक्तानी गरे',
  'Clear credit and see balances.': 'उधारो मिलाउनुहोस् र बाँकी रकम हेर्नुहोस्।',
  'Upload bill photo': 'बिल फोटो अपलोड गर्नुहोस्',
  'Attach receipts and paper bills.': 'रसिद र कागजी बिल जोड्नुहोस्।',
  'Send payment reminder': 'भुक्तानी रिमाइन्डर पठाउनुहोस्',
  'Create WhatsApp or SMS reminder text.': 'WhatsApp वा SMS रिमाइन्डर तयार गर्नुहोस्।',
  'One place for customers, suppliers, udhar, payable, and payment history.': 'ग्राहक, सप्लायर, उधारो, तिर्नुपर्ने रकम र भुक्तानी इतिहास एउटै ठाउँमा।',
  'Customer credit': 'ग्राहक उधारो',
  'They owe us': 'उनीहरूले हामीलाई तिर्नुपर्ने',
  'We owe suppliers': 'हामीले सप्लायरलाई तिर्नुपर्ने',
  'Total parties': 'कुल पार्टी',
  'Customers, suppliers, or both': 'ग्राहक, सप्लायर वा दुवै',
  'Add party': 'पार्टी थप्नुहोस्',
  'Use simple names and phone numbers first.': 'पहिले सरल नाम र फोन नम्बर राख्नुहोस्।',
  'Party type': 'पार्टी प्रकार',
  Name: 'नाम',
  Phone: 'फोन',
  'PAN / VAT No.': 'PAN / VAT नं.',
  'Opening balance': 'सुरु बाँकी',
  'Money already pending before using this app.': 'यो एप प्रयोग गर्नुअघि बाँकी रहेको रकम।',
  'Credit limit': 'उधारो सीमा',
  'Due days': 'तिर्ने दिन',
  'Save party': 'पार्टी सुरक्षित गर्नुहोस्',
  'Party list': 'पार्टी सूची',
  'Tap a party to see ledger and clear balance.': 'लेजर हेर्न र बाँकी मिलाउन पार्टी छान्नुहोस्।',
  Type: 'प्रकार',
  Balance: 'बाँकी',
  Action: 'कार्य',
  'No parties yet.': 'अहिलेसम्म पार्टी छैन।',
  'Add customers and suppliers here to track credit and payable.': 'उधारो र तिर्नुपर्ने रकम ट्र्याक गर्न ग्राहक र सप्लायर यहाँ थप्नुहोस्।',
  'Current balance': 'हालको बाँकी',
  'Payment amount': 'भुक्तानी रकम',
  'Save payment': 'भुक्तानी सुरक्षित गर्नुहोस्',
  'No ledger history.': 'लेजर इतिहास छैन।',
  'Sales, purchases, payments, and adjustments will appear here.': 'बिक्री, खरिद, भुक्तानी र मिलान यहाँ देखिन्छ।',
  'Record supplier bills, bring stock in, and track what you still need to pay.': 'सप्लायर बिल राख्नुहोस्, स्टक बढाउनुहोस् र तिर्न बाँकी रकम ट्र्याक गर्नुहोस्।',
  'Purchase bills': 'खरिद बिल',
  'Saved supplier bills': 'सुरक्षित सप्लायर बिल',
  'Amount still to pay': 'तिर्न बाँकी रकम',
  'Stock items': 'स्टक सामान',
  'Products available for purchase entry': 'खरिद प्रविष्टिका लागि उपलब्ध सामान',
  'Add purchase bill': 'खरिद बिल थप्नुहोस्',
  'Choose supplier, item, quantity, and payment type.': 'सप्लायर, सामान, परिमाण र भुक्तानी प्रकार छान्नुहोस्।',
  Supplier: 'सप्लायर',
  'Type supplier name below': 'सप्लायरको नाम तल लेख्नुहोस्',
  'Supplier name': 'सप्लायरको नाम',
  'Bill no.': 'बिल नं.',
  Item: 'सामान',
  Quantity: 'परिमाण',
  'Buying cost': 'खरिद लागत',
  VAT: 'VAT',
  'Due date': 'तिर्ने मिति',
  'Save purchase': 'खरिद सुरक्षित गर्नुहोस्',
  'Purchase list': 'खरिद सूची',
  'Recent supplier bills and payment status.': 'हालका सप्लायर बिल र भुक्तानी अवस्था।',
  'No purchase bills yet.': 'अहिलेसम्म खरिद बिल छैन।',
  'Add a supplier bill to update stock and payable.': 'स्टक र तिर्नुपर्ने रकम अपडेट गर्न सप्लायर बिल थप्नुहोस्।',
  'Pay supplier': 'सप्लायरलाई तिर्नुहोस्',
  'Clear supplier payable after cash, bank, or wallet payment.': 'नगद, बैंक वा वालेटबाट भुक्तानी गरेपछि सप्लायर बाँकी मिलाउनुहोस्।',
  'Choose supplier': 'सप्लायर छान्नुहोस्',
  'Know what is in shop cash, bank, and wallet. Record money in and money out.': 'पसल नगद, बैंक र वालेटमा कति छ थाहा पाउनुहोस्। पैसा आएको र गएको राख्नुहोस्।',
  'Add account': 'खाता थप्नुहोस्',
  'Cash drawer, bank, or wallet.': 'नगद दराज, बैंक वा वालेट।',
  'Save account': 'खाता सुरक्षित गर्नुहोस्',
  'Manage accounts': 'खाता व्यवस्थापन',
  'Rename, pause, or remove unused cash and bank accounts.': 'नगद र बैंक खाता नाम फेर्नुहोस्, रोक्नुहोस् वा नचल्ने खाता हटाउनुहोस्।',
  'Account name': 'खाताको नाम',
  Pause: 'रोक्नुहोस्',
  Activate: 'सक्रिय गर्नुहोस्',
  'Record movement': 'लेनदेन राख्नुहोस्',
  'Money in or money out.': 'पैसा आएको वा गएको।',
  Account: 'खाता',
  Movement: 'लेनदेन',
  Note: 'नोट',
  'Save movement': 'लेनदेन सुरक्षित गर्नुहोस्',
  'Account ledger': 'खाता लेजर',
  'Recent money movement.': 'हालको पैसा लेनदेन।',
  'No money movement.': 'पैसा लेनदेन छैन।',
  'Receipts, payments, and transfers will appear here.': 'रसिद, भुक्तानी र ट्रान्सफर यहाँ देखिन्छ।',
  'Upload bill photos, supplier bills, and expense receipts. Files stay tenant-scoped.': 'बिल फोटो, सप्लायर बिल र खर्च रसिद अपलोड गर्नुहोस्। फाइलहरू यही व्यवसायभित्र मात्र रहन्छन्।',
  'Upload bill image': 'बिल फोटो अपलोड',
  'Use camera on mobile or choose file.': 'मोबाइल क्यामेरा प्रयोग गर्नुहोस् वा फाइल छान्नुहोस्।',
  'Link to': 'यससँग जोड्नुहोस्',
  Record: 'रेकर्ड',
  'File name': 'फाइल नाम',
  'Choose file': 'फाइल छान्नुहोस्',
  'Document list': 'कागजात सूची',
  files: 'फाइल',
  'No documents yet.': 'अहिलेसम्म कागजात छैन।',
  'Upload bill images or receipts from mobile camera or computer.': 'मोबाइल क्यामेरा वा कम्प्युटरबाट बिल फोटो वा रसिद अपलोड गर्नुहोस्।',
  'Prepare WhatsApp or SMS payment reminders and keep a log of what was sent.': 'WhatsApp वा SMS भुक्तानी रिमाइन्डर तयार गर्नुहोस् र पठाएको इतिहास राख्नुहोस्।',
  'Reminder template': 'रिमाइन्डर टेम्प्लेट',
  'Use placeholders: {name}, {amount}, {date}.': 'यी शब्द प्रयोग गर्न सकिन्छ: {name}, {amount}, {date}।',
  'Template name': 'टेम्प्लेट नाम',
  Message: 'सन्देश',
  'Save template': 'टेम्प्लेट सुरक्षित गर्नुहोस्',
  'Send reminder': 'रिमाइन्डर पठाउनुहोस्',
  'Choose party and amount.': 'पार्टी र रकम छान्नुहोस्।',
  Channel: 'माध्यम',
  'Open WhatsApp': 'WhatsApp खोल्नुहोस्',
  'Reminder log': 'रिमाइन्डर इतिहास',
  'Manual, WhatsApp, and SMS records.': 'म्यानुअल, WhatsApp र SMS रेकर्ड।',
  'No reminders yet.': 'अहिलेसम्म रिमाइन्डर छैन।',
  'Sent reminder history will appear here.': 'पठाइएको रिमाइन्डर इतिहास यहाँ देखिन्छ।',
  Cash: 'नगद',
  Bank: 'बैंक',
  Wallet: 'वालेट',
  Receipt: 'रसिद',
  Payment: 'भुक्तानी',
  Deposit: 'जम्मा',
  Withdrawal: 'निकासी',
  Adjustment: 'मिलान',
  Customer: 'ग्राहक',
  Both: 'दुवै',
  'Sale Credit': 'बिक्री उधारो',
  'Purchase Credit': 'खरिद उधारो',
  'Payment Received': 'भुक्तानी प्राप्त',
  'Payment Paid': 'भुक्तानी गरिएको',
  Sale: 'बिक्री',
  Purchase: 'खरिद',
  Expense: 'खर्च',
  Party: 'पार्टी',
  Other: 'अन्य',
  More: 'थप',
  'Reports, roles, billing, and settings': 'रिपोर्ट, भूमिका, बिलिङ र सेटिङ',
  Dismiss: 'हटाउनुहोस्',
  Profile: 'प्रोफाइल',
  Pro: 'प्रो',
  Free: 'निःशुल्क',
  Dashboard: 'ड्यासबोर्ड',
  Sales: 'बिक्री',
  Customers: 'ग्राहक',
  Inventory: 'स्टक',
  Reports: 'रिपोर्ट',
  Analytics: 'विश्लेषण',
  Billing: 'बिलिङ',
  Settings: 'सेटिङ',
  Today: 'आज',
  'Today\'s Revenue': 'आजको आम्दानी',
  'Monthly Revenue': 'मासिक आम्दानी',
  'New Customers': 'नयाँ ग्राहक',
  'Total Orders': 'कुल अर्डर',
  'Year-to-date revenue': 'यस वर्षको आम्दानी',
  'Average order value': 'औसत अर्डर मूल्य',
  'Free plan usage': 'निःशुल्क योजनाको प्रयोग',
  'Stock alerts': 'स्टक अलर्ट',
  'Preview from current data': 'हालको डाटाबाट पूर्वावलोकन',
  'Completed sales only': 'पूरा भएको बिक्री मात्र',
  'Products below threshold': 'सीमाभन्दा कम उत्पादन',
  'Included in Pro KPI set': 'प्रो KPI सेटमा समावेश',
  'Free plan usage: {usage}/{limit} sales entries this month. Upgrade before data entry is blocked.': 'निःशुल्क योजना प्रयोग: यो महिनामा {usage}/{limit} बिक्री प्रविष्टि। डाटा प्रविष्टि रोकिनुअघि अपग्रेड गर्नुहोस्।',
  '{count} sales this month': 'यो महिना {count} बिक्री',
  '{count} of {limit} monthly sales entries used. Pro removes usage limits and unlocks reports, team roles, and comparison tools.': '{limit} मासिक बिक्री प्रविष्टिमध्ये {count} प्रयोग भयो। प्रोले सीमा हटाउँछ र रिपोर्ट, टोली भूमिका र तुलना उपकरण खोल्छ।',
  'Upgrade to Pro': 'प्रोमा अपग्रेड',
  'Revenue Trend': 'आम्दानी प्रवृत्ति',
  'Last 30 days': 'अन्तिम ३० दिन',
  'vs Previous': 'अघिल्लो संग तुलना',
  'Top Products': 'शीर्ष उत्पादन',
  'By revenue this month': 'यो महिनाको आम्दानीअनुसार',
  'Top 3 on Free plan': 'निःशुल्क योजनामा शीर्ष ३',
  'Top products by revenue': 'आम्दानीअनुसार शीर्ष उत्पादन',
  'This period': 'यो अवधि',
  'Last period': 'अघिल्लो अवधि',
  Revenue: 'आम्दानी',
  'Executive Snapshot': 'कार्यकारी सारांश',
  'Current operating status': 'हालको सञ्चालन अवस्था',
  'Week-over-week growth': 'साप्ताहिक वृद्धि',
  Plan: 'योजना',
  'Low stock items': 'कम स्टक वस्तु',
  'Open Analytics': 'विश्लेषण खोल्नुहोस्',
  'Recent Sales': 'हालैको बिक्री',
  'Last 10 active transactions': 'अन्तिम १० सक्रिय कारोबार',
  'View All': 'सबै हेर्नुहोस्',
  Order: 'अर्डर',
  Products: 'उत्पादन',
  Status: 'स्थिति',
  Date: 'मिति',
  Actions: 'कार्य',
  'vs last period': 'अघिल्लो अवधिसँग',
  'Alerts & Notifications': 'अलर्ट र सूचनाहरू',
  '{count} items need attention': '{count} वस्तुमा ध्यान चाहिन्छ',
  'All clear. No stock, usage, or notification alerts need attention.': 'सबै ठीक छ। स्टक, प्रयोग वा सूचना अलर्टमा ध्यान चाहिँदैन।',
  '{name}: out of stock. Record stock-in or reorder from {supplier}.': '{name}: स्टक सकियो। स्टक-इन रेकर्ड गर्नुहोस् वा {supplier} बाट पुनः अर्डर गर्नुहोस्।',
  '{name}: {stock} units left, threshold {threshold}.': '{name}: {stock} इकाइ बाँकी, सीमा {threshold}।',
  'Search orders, customers, products...': 'अर्डर, ग्राहक, उत्पादन खोज्नुहोस्...',
  All: 'सबै',
  Export: 'निर्यात',
  'Import CSV': 'CSV आयात',
  'Import sales': 'बिक्री आयात',
  'Add Sale': 'बिक्री थप्नुहोस्',
  'Add sale': 'बिक्री थप्नुहोस्',
  'Create sales permission required': 'बिक्री बनाउन अनुमति चाहिन्छ',
  'Soft delete sale': 'बिक्री सफ्ट डिलिट',
  'Delete sales permission required': 'बिक्री मेटाउन अनुमति चाहिन्छ',
  'Period total': 'अवधिको कुल',
  'Refund rate': 'फिर्ता दर',
  'Search results': 'खोज परिणाम',
  'Active rows': 'सक्रिय पङ्क्ति',
  'Free plan supports 100 sales entries per month. Bulk import, duplicate checks, discounts, tax tracking, and exports are shown here for the MVP workflow.': 'निःशुल्क योजनाले महिनामा १०० बिक्री प्रविष्टि समर्थन गर्छ। बल्क आयात, डुप्लिकेट जाँच, छुट, कर ट्र्याकिङ र निर्यात MVP कार्यप्रवाहका लागि यहाँ देखाइएको छ।',
  Upgrade: 'अपग्रेड',
  'Sale Detail': 'बिक्री विवरण',
  'Created by': 'बनाउने',
  'Audit trail': 'अडिट ट्रेल',
  'Customer, product, payment, tax, and discount entry': 'ग्राहक, उत्पादन, भुक्तानी, कर र छुट प्रविष्टि',
  'Create new customer': 'नयाँ ग्राहक बनाउनुहोस्',
  'Customer name': 'ग्राहकको नाम',
  'Phone or email': 'फोन वा इमेल',
  Product: 'उत्पादन',
  Available: 'उपलब्ध',
  Discount: 'छुट',
  Tax: 'कर',
  'Possible duplicate detected: {id} for {customer} on {date}.': 'सम्भावित डुप्लिकेट भेटियो: {date} मा {customer} को {id}।',
  'Shortcut: Ctrl/Command + Enter confirms this sale.': 'सर्टकट: Ctrl/Command + Enter ले यो बिक्री पुष्टि गर्छ।',
  Cancel: 'रद्द',
  'Confirm Sale': 'बिक्री पुष्टि',
  'Search customers, tags, email, phone...': 'ग्राहक, ट्याग, इमेल, फोन खोज्नुहोस्...',
  'Add Customer': 'ग्राहक थप्नुहोस्',
  'Add customer': 'ग्राहक थप्नुहोस्',
  'Manage customers permission required': 'ग्राहक व्यवस्थापन अनुमति चाहिन्छ',
  'Total customers': 'कुल ग्राहक',
  'VIP customers': 'VIP ग्राहक',
  'Retention rate': 'रिटेन्सन दर',
  'Average LTV': 'औसत LTV',
  Contact: 'सम्पर्क',
  LTV: 'LTV',
  Orders: 'अर्डर',
  'Last Order': 'अन्तिम अर्डर',
  Tags: 'ट्याग',
  Segment: 'समूह',
  repeat: 'दोहोरिएको',
  'No email': 'इमेल छैन',
  'No phone': 'फोन छैन',
  'Purchase history and CRM detail': 'खरिद इतिहास र CRM विवरण',
  Frequency: 'आवृत्ति',
  '{count} orders': '{count} अर्डर',
  Notes: 'नोट',
  'No notes yet.': 'अहिलेसम्म नोट छैन।',
  'Purchase Timeline': 'खरिद टाइमलाइन',
  '{products} on {date}': '{date} मा {products}',
  'No purchases recorded.': 'खरिद रेकर्ड छैन।',
  'Create Customer': 'ग्राहक बनाउनुहोस्',
  'Profile data, tags, and notes': 'प्रोफाइल डाटा, ट्याग र नोट',
  Email: 'इमेल',
  Address: 'ठेगाना',
  'Comma separated tags': 'कमा छुट्याइएका ट्याग',
  'Save Customer': 'ग्राहक सुरक्षित',
  'Search products, SKU, category, supplier...': 'उत्पादन, SKU, वर्ग, सप्लायर खोज्नुहोस्...',
  'Stock Movement': 'स्टक चाल',
  'Add Product': 'उत्पादन थप्नुहोस्',
  'Add product': 'उत्पादन थप्नुहोस्',
  'Record stock movement': 'स्टक चाल रेकर्ड',
  'Manage inventory permission required': 'स्टक व्यवस्थापन अनुमति चाहिन्छ',
  'In stock': 'स्टकमा',
  'Low stock': 'कम स्टक',
  'Out of stock': 'स्टक सकियो',
  'FIFO valuation': 'FIFO मूल्याङ्कन',
  'Retail value {value}': 'खुद्रा मूल्य {value}',
  'Free plan includes 20 products. Pro adds supplier management, movement history, valuation reports, and unlimited product catalog.': 'निःशुल्क योजनामा २० उत्पादन समावेश छन्। प्रोले सप्लायर व्यवस्थापन, चाल इतिहास, मूल्याङ्कन रिपोर्ट र असीमित उत्पादन सूची थप्छ।',
  SKU: 'SKU',
  Categories: 'वर्गहरू',
  Stock: 'स्टक',
  Reorder: 'पुनःअर्डर',
  Price: 'मूल्य',
  Margin: 'मार्जिन',
  'Stock movement history': 'स्टक चाल इतिहास',
  'On hand': 'हातमा',
  'Cost value': 'लागत मूल्य',
  Movements: 'चालहरू',
  '{createdAt} by {user}': '{user} द्वारा {createdAt}',
  'No movements recorded yet.': 'अहिलेसम्म चाल रेकर्ड छैन।',
  'Catalog, SKU, price, cost, and supplier details': 'क्याटलग, SKU, मूल्य, लागत र सप्लायर विवरण',
  'Product name': 'उत्पादनको नाम',
  Cost: 'लागत',
  'Save Product': 'उत्पादन सुरक्षित',
  'Record Stock Movement': 'स्टक चाल रेकर्ड',
  'Stock-in, adjustment, damage, theft, or return': 'स्टक-इन, समायोजन, क्षति, चोरी वा फिर्ता',
  Reason: 'कारण',
  'Quantity delta': 'परिमाण परिवर्तन',
  'Reason note': 'कारण नोट',
  'Save Movement': 'चाल सुरक्षित',
  'Search modules...': 'मोड्युल खोज्नुहोस्...',
  'No notifications.': 'सूचना छैन।',
  'Account settings': 'खाता सेटिङ',
  Logout: 'लग आउट',
  Owner: 'मालिक',
  Admin: 'प्रशासक',
  Manager: 'प्रबन्धक',
  Staff: 'कर्मचारी',
  Accountant: 'लेखापाल',
  Completed: 'पूरा भयो',
  Pending: 'पेन्डिङ',
  Refunded: 'फिर्ता भयो',
  Card: 'कार्ड',
  eSewa: 'ईसेवा',
  FonePay: 'फोनपे',
  Khalti: 'खल्ती',
  VIP: 'VIP',
  Regular: 'नियमित',
  Occasional: 'कहिलेकाहीँ',
  'At-Risk': 'जोखिममा',
  'In Stock': 'स्टकमा',
  'Low Stock': 'कम स्टक',
  'Out of Stock': 'स्टक सकियो',
  'Stock In': 'स्टक इन',
  Damage: 'क्षति',
  Theft: 'चोरी',
  Return: 'फिर्ता',
  Correction: 'सुधार',
  Active: 'सक्रिय',
  Paused: 'रोकिएको',
  Approved: 'स्वीकृत',
  Rejected: 'अस्वीकृत',
  'Needs Review': 'जाँच चाहिन्छ',
  Received: 'प्राप्त भयो',
  ledger: 'लेजर',
  account: 'खाता',
  voucher: 'भौचर',
  Format: 'ढाँचा',
  Narration: 'विवरण',
  'Document No.': 'कागजात नं.',
  'Prepared by': 'तयार गर्ने',
  'Approved by': 'स्वीकृत गर्ने',
  'Received by': 'प्राप्त गर्ने',
  Invited: 'आमन्त्रित',
  Suspended: 'निलम्बित',
  Trial: 'ट्रायल',
  Paid: 'भुक्तानी भयो',
  Scheduled: 'तालिकाबद्ध',
  Locked: 'लक गरिएको',
  Recommended: 'सिफारिस गरिएको',
  Custom: 'कस्टम',
  System: 'सिस्टम',
  Editable: 'सम्पादनयोग्य',
  'View only': 'हेर्न मात्र',
  Viewer: 'हेर्ने प्रयोगकर्ता',
  'Support Admin': 'सपोर्ट एडमिन',
  'Super Admin': 'सुपर एडमिन',
  monthly: 'मासिक',
  annual: 'वार्षिक',
  unlimited: 'असीमित',
  January: 'जनवरी',
  April: 'अप्रिल',
  July: 'जुलाई',
  October: 'अक्टोबर',
  'Last 7 days': 'अन्तिम ७ दिन',
  'Last 90 days': 'अन्तिम ९० दिन',
  'Free: 30-day analytics only': 'निःशुल्क: ३० दिनको विश्लेषण मात्र',
  'Units sold': 'बेचिएका इकाइ',
  'Profit margin': 'नाफा मार्जिन',
  'Products ranked': 'र्‍याङ्क गरिएका उत्पादन',
  'Current period with comparison toggle': 'तुलना स्विचसहित हालको अवधि',
  'Product Performance': 'उत्पादन प्रदर्शन',
  'Revenue, units sold, and profit margin': 'आम्दानी, बेचिएका इकाइ र नाफा मार्जिन',
  Rank: 'क्रम',
  Units: 'इकाइ',
  'Revenue by Category': 'वर्गअनुसार आम्दानी',
  'Pro breakdown from current filters': 'हालका फिल्टरबाट प्रो विवरण',
  'Category analytics are available on Pro.': 'वर्ग विश्लेषण प्रोमा उपलब्ध छ।',
  'Customer Split': 'ग्राहक विभाजन',
  'Repeat vs new customers': 'दोहोरिएका र नयाँ ग्राहक',
  customers: 'ग्राहक',
  'Customer Lifetime Value': 'ग्राहक जीवनकाल मूल्य',
  'Histogram-style distribution': 'हिस्टोग्राम शैलीको वितरण',
  'Repeat Customers': 'दोहोरिएका ग्राहक',
  'Sales Heatmap': 'बिक्री हिटम्याप',
  'Revenue by weekday and sale creation hour': 'हप्ताको दिन र बिक्री बनाएको समयअनुसार आम्दानी',
  'Unlock hourly heatmaps and comparison analytics with Pro.': 'घण्टागत हिटम्याप र तुलना विश्लेषण प्रोमा खोल्नुहोस्।',
  PRO: 'प्रो',
  'Generate branded reports, export module data, print optimized summaries, and schedule Pro delivery.': 'ब्रान्डेड रिपोर्ट बनाउनुहोस्, मोड्युल डाटा निर्यात गर्नुहोस्, प्रिन्टका लागि सारांश तयार गर्नुहोस् र प्रो डेलिभरी तालिका बनाउनुहोस्।',
  'Export Index': 'सूची निर्यात',
  'Generate Report': 'रिपोर्ट बनाउनुहोस्',
  'Generate report': 'रिपोर्ट बनाउनुहोस्',
  'Generate reports permission required': 'रिपोर्ट बनाउन अनुमति चाहिन्छ',
  'Generated reports': 'बनाइएका रिपोर्ट',
  'Report revenue base': 'रिपोर्ट आम्दानी आधार',
  Templates: 'टेम्प्लेट',
  'Scheduled delivery': 'तालिकाबद्ध डेलिभरी',
  'PDF-style report generation, scheduling, share links, and template selection are Pro features.': 'PDF शैली रिपोर्ट, तालिका, सेयर लिंक र टेम्प्लेट चयन प्रो सुविधा हुन्।',
  Executive: 'कार्यकारी',
  Minimal: 'सरल',
  Detailed: 'विस्तृत',
  'report for': 'रिपोर्ट अवधि',
  Share: 'सेयर',
  'Choose range, report type, template, and delivery mode': 'अवधि, रिपोर्ट प्रकार, टेम्प्लेट र डेलिभरी मोड छान्नुहोस्',
  'Report title': 'रिपोर्ट शीर्षक',
  Template: 'टेम्प्लेट',
  'Date range': 'मिति अवधि',
  'Schedule automatic monthly email report': 'स्वचालित मासिक इमेल रिपोर्ट तालिका बनाउनुहोस्',
  Schedule: 'तालिका बनाउनुहोस्',
  Generate: 'बनाउनुहोस्',
  'Current plan': 'हालको योजना',
  'Sales usage': 'बिक्री प्रयोग',
  'Customer profiles': 'ग्राहक प्रोफाइल',
  '{cycle} billing': '{cycle} बिलिङ',
  'Trial preview ends {date}': 'ट्रायल पूर्वावलोकन {date} मा समाप्त हुन्छ',
  'Free Plan': 'निःशुल्क योजना',
  'For small teams starting with basic tracking': 'आधारभूत ट्र्याकिङ सुरु गर्ने साना टोलीका लागि',
  'Monthly sales entries': 'मासिक बिक्री प्रविष्टि',
  '4 KPI dashboard': '४ KPI ड्यासबोर्ड',
  '30-day revenue chart': '३० दिनको आम्दानी चार्ट',
  'Top 3 products': 'शीर्ष ३ उत्पादन',
  'Low-stock alerts': 'कम स्टक अलर्ट',
  'Single owner seat': 'एक मालिक सिट',
  'Downgrade to Free': 'निःशुल्कमा डाउनग्रेड',
  'Active plan': 'सक्रिय योजना',
  'Pro Plan': 'प्रो योजना',
  'per month, annual discount available': 'प्रति महिना, वार्षिक छुट उपलब्ध',
  'Unlimited sales, customers, and inventory products': 'असीमित बिक्री, ग्राहक र स्टक उत्पादन',
  'PDF-style reports, share links, and scheduled delivery': 'PDF शैली रिपोर्ट, सेयर लिंक र तालिकाबद्ध डेलिभरी',
  'RBAC team seats with dynamic roles and feature permissions': 'डाइनामिक भूमिका र सुविधा अनुमतिसहित RBAC टोली सिट',
  'Advanced analytics: comparison, heatmap, category breakdown': 'उन्नत विश्लेषण: तुलना, हिटम्याप, वर्ग विवरण',
  'Stripe, eSewa, and Khalti checkout options': 'Stripe, eSewa र Khalti चेकआउट विकल्प',
  'Stripe Monthly': 'Stripe मासिक',
  'Khalti Annual': 'Khalti वार्षिक',
  'Billing History': 'बिलिङ इतिहास',
  'Invoices and payment gateway audit trail': 'इनभ्वाइस र भुक्तानी गेटवे अडिट ट्रेल',
  Description: 'विवरण',
  Gateway: 'गेटवे',
  'SaaS team access with custom tenant roles, feature-level permissions, and admin-controlled assignments.': 'कस्टम टेनन्ट भूमिका, सुविधा-स्तर अनुमति र एडमिन नियन्त्रणसहित SaaS टोली पहुँच।',
  'New Role': 'नयाँ भूमिका',
  'Invite User': 'प्रयोगकर्ता आमन्त्रण',
  'Seats used': 'प्रयोग भएका सिट',
  'Pro supports up to 10 seats': 'प्रोले १० सिटसम्म समर्थन गर्छ',
  'Free includes owner only': 'निःशुल्कमा मालिक मात्र समावेश छ',
  'Active users': 'सक्रिय प्रयोगकर्ता',
  'Tenant roles': 'टेनन्ट भूमिका',
  '{count} custom roles': '{count} कस्टम भूमिका',
  'Your permissions': 'तपाईंका अनुमति',
  'Multi-user invites remain a Pro control. Role design is available so owners can prepare access before upgrading.': 'बहु-प्रयोगकर्ता आमन्त्रण प्रो नियन्त्रण हो। अपग्रेडअघि मालिकले पहुँच तयार गर्न भूमिका डिजाइन गर्न सक्छन्।',
  'Team Members': 'टोली सदस्य',
  'Assign every user to a tenant role': 'हरेक प्रयोगकर्तालाई टेनन्ट भूमिकामा राख्नुहोस्',
  Role: 'भूमिका',
  Permissions: 'अनुमति',
  '{count} features': '{count} सुविधा',
  'Activity Log': 'गतिविधि लग',
  'Recent security and access changes': 'हालका सुरक्षा र पहुँच परिवर्तन',
  'Role Builder': 'भूमिका निर्माता',
  'Create roles like Sales, Inventory, Accountant, or your own, then choose exact features': 'बिक्री, स्टक, लेखापाल वा आफ्नै भूमिका बनाउनुहोस्, अनि सही सुविधा छान्नुहोस्',
  '{permissions} permissions, {users} users': '{permissions} अनुमति, {users} प्रयोगकर्ता',
  'System roles cannot be deleted': 'सिस्टम भूमिका मेटाउन सकिँदैन',
  'Delete role and move assigned users to Staff': 'भूमिका मेटाएर जोडिएका प्रयोगकर्तालाई Staff मा सार्नुहोस्',
  'Role name': 'भूमिका नाम',
  'Auto saved': 'स्वतः सुरक्षित',
  'Invite Team Member': 'टोली सदस्य आमन्त्रण',
  'Assign a tenant role with exact feature permissions': 'ठ्याक्कै सुविधा अनुमतिसहित टेनन्ट भूमिका दिनुहोस्',
  'This invite receives {count} feature permissions.': 'यो आमन्त्रणले {count} सुविधा अनुमति पाउँछ।',
  'Send Invite': 'आमन्त्रण पठाउनुहोस्',
  'Create Custom Role': 'कस्टम भूमिका बनाउनुहोस्',
  'Build a tenant-specific role for a team or department': 'टोली वा विभागका लागि टेनन्ट-विशेष भूमिका बनाउनुहोस्',
  'Warehouse Lead': 'वेयरहाउस लिड',
  'Can manage stock and view sales context.': 'स्टक व्यवस्थापन र बिक्री सन्दर्भ हेर्न सक्छ।',
  '{count} permissions selected': '{count} अनुमति छानियो',
  'Create Role': 'भूमिका बनाउनुहोस्',
  'View dashboard': 'ड्यासबोर्ड हेर्नुहोस्',
  'Open KPI dashboard and workspace overview.': 'KPI ड्यासबोर्ड र कार्यस्थल सारांश खोल्नुहोस्।',
  'View sales': 'बिक्री हेर्नुहोस्',
  'Read sales entries, filters, and history.': 'बिक्री प्रविष्टि, फिल्टर र इतिहास पढ्नुहोस्।',
  'Create sales': 'बिक्री बनाउनुहोस्',
  'Record new sales and import sales data.': 'नयाँ बिक्री रेकर्ड गर्नुहोस् र बिक्री डाटा आयात गर्नुहोस्।',
  'Update sales': 'बिक्री अपडेट',
  'Change payment status and sale metadata.': 'भुक्तानी स्थिति र बिक्री मेटाडाटा परिवर्तन गर्नुहोस्।',
  'Delete sales': 'बिक्री मेटाउनुहोस्',
  'Soft-delete sales into the audit trail.': 'बिक्रीलाई अडिट ट्रेलमा सफ्ट-डिलिट गर्नुहोस्।',
  'View customers': 'ग्राहक हेर्नुहोस्',
  'Read CRM profiles and purchase history.': 'CRM प्रोफाइल र खरिद इतिहास पढ्नुहोस्।',
  'Manage customers': 'ग्राहक व्यवस्थापन',
  'Create and edit customer profiles.': 'ग्राहक प्रोफाइल बनाउनुहोस् र सम्पादन गर्नुहोस्।',
  'View inventory': 'स्टक हेर्नुहोस्',
  'Read product catalog and stock levels.': 'उत्पादन सूची र स्टक स्तर पढ्नुहोस्।',
  'Manage inventory': 'स्टक व्यवस्थापन',
  'Create products and record stock movements.': 'उत्पादन बनाउनुहोस् र स्टक चाल रेकर्ड गर्नुहोस्।',
  'View analytics': 'विश्लेषण हेर्नुहोस्',
  'Open charts, comparisons, and growth insights.': 'चार्ट, तुलना र वृद्धि जानकारी खोल्नुहोस्।',
  'View reports': 'रिपोर्ट हेर्नुहोस्',
  'Read generated reports and export history.': 'बनाइएका रिपोर्ट र निर्यात इतिहास पढ्नुहोस्।',
  'Generate reports': 'रिपोर्ट बनाउनुहोस्',
  'Create scheduled or downloadable reports.': 'तालिकाबद्ध वा डाउनलोडयोग्य रिपोर्ट बनाउनुहोस्।',
  'View team': 'टोली हेर्नुहोस्',
  'Read team members, roles, and activity history.': 'टोली सदस्य, भूमिका र गतिविधि इतिहास पढ्नुहोस्।',
  'Invite users': 'प्रयोगकर्ता आमन्त्रण',
  'Invite new users into the workspace.': 'नयाँ प्रयोगकर्तालाई कार्यस्थलमा आमन्त्रण गर्नुहोस्।',
  'Manage users': 'प्रयोगकर्ता व्यवस्थापन',
  'Change user roles and remove team members.': 'प्रयोगकर्ता भूमिका परिवर्तन गर्नुहोस् र टोली सदस्य हटाउनुहोस्।',
  'Manage roles': 'भूमिका व्यवस्थापन',
  'Create custom roles and assign feature permissions.': 'कस्टम भूमिका बनाउनुहोस् र सुविधा अनुमति दिनुहोस्।',
  'Manage billing': 'बिलिङ व्यवस्थापन',
  'Upgrade plan, downgrade plan, and export billing history.': 'योजना अपग्रेड/डाउनग्रेड गर्नुहोस् र बिलिङ इतिहास निर्यात गर्नुहोस्।',
  'Manage settings': 'सेटिङ व्यवस्थापन',
  'Edit workspace settings, notifications, and security controls.': 'कार्यस्थल सेटिङ, सूचना र सुरक्षा नियन्त्रण सम्पादन गर्नुहोस्।',
  'Delete account': 'खाता मेटाउनुहोस्',
  'Export and clear account data.': 'खाता डाटा निर्यात गरी खाली गर्नुहोस्।',
  'Full tenant owner access, including billing, roles, settings, and account deletion.': 'बिलिङ, भूमिका, सेटिङ र खाता मेटाउनेसहित पूर्ण टेनन्ट मालिक पहुँच।',
  'Operational manager access across sales, CRM, inventory, analytics, reports, and team visibility.': 'बिक्री, CRM, स्टक, विश्लेषण, रिपोर्ट र टोली दृश्यतामा सञ्चालन प्रबन्धक पहुँच।',
  'Frontline user with limited sales entry and stock movement permissions.': 'सीमित बिक्री प्रविष्टि र स्टक चाल अनुमतिसहित फ्रन्टलाइन प्रयोगकर्ता।',
  'Read-only access for dashboard, analytics, reports, and operational history.': 'ड्यासबोर्ड, विश्लेषण, रिपोर्ट र सञ्चालन इतिहासका लागि पढ्ने मात्र पहुँच।',
  'Primary organization display name': 'मुख्य संस्थाको देखिने नाम',
  'Primary display currency': 'मुख्य देखिने मुद्रा',
  'Used for reports, audit logs, and daily close': 'रिपोर्ट, अडिट लग र दैनिक बन्दका लागि प्रयोग हुन्छ',
  'Used for yearly summaries': 'वार्षिक सारांशका लागि प्रयोग हुन्छ',
  'Default percentage applied to new invoice workflows': 'नयाँ इनभ्वाइस प्रक्रियामा लाग्ने पूर्वनिर्धारित प्रतिशत',
  'Used for future invoice numbering': 'आगामी इनभ्वाइस नम्बरिङका लागि प्रयोग हुन्छ',
  'Default method for new sales': 'नयाँ बिक्रीका लागि पूर्वनिर्धारित विधि',
  'Shown on exported receipts and invoices': 'निर्यात गरिएका रसिद र इनभ्वाइसमा देखाइन्छ',
  'Multi-business accounts': 'बहु-व्यवसाय खाता',
  '{count} businesses connected': '{count} व्यवसाय जोडिएका छन्',
  'Add Business': 'व्यवसाय थप्नुहोस्',
  'Multiple businesses are a Pro feature.': 'धेरै व्यवसाय प्रो सुविधा हो।',
  'Reduce table row padding for data-heavy views': 'धेरै डाटा भएका दृश्यमा तालिका पङ्क्ति padding घटाउनुहोस्',
  'Simulated Pro 2FA enforcement toggle': 'सिमुलेटेड प्रो 2FA लागू गर्ने स्विच',
  'Show in-app notifications below threshold': 'सीमाभन्दा कम हुँदा इन-एप सूचना देखाउनुहोस्',
  'Daily digest at 6pm': 'साँझ ६ बजे दैनिक सारांश',
  'Notify when new CRM profiles are created': 'नयाँ CRM प्रोफाइल बनेपछि सूचना दिनुहोस्',
  'Automatic monthly email report delivery': 'स्वचालित मासिक इमेल रिपोर्ट डेलिभरी',
  Workspace: 'कार्यस्थल',
  'Export or delete workspace data': 'कार्यस्थल डाटा निर्यात वा मेटाउनुहोस्',
  'Includes sales, customers, inventory, reports, settings, and audit history.': 'यसमा बिक्री, ग्राहक, स्टक, रिपोर्ट, सेटिङ र अडिट इतिहास समावेश छ।',
  'Pro multi-business workspace': 'प्रो बहु-व्यवसाय कार्यस्थल',
  'Business name': 'व्यवसायको नाम',
  'Hotel, restaurant, retail, travel...': 'होटल, रेस्टुरेन्ट, रिटेल, यात्रा...',
  'Temporary password': 'अस्थायी पासवर्ड',
  'Owner name': 'मालिकको नाम',
  'Owner email': 'मालिकको इमेल',
  Pieces: 'गोटा',
  Liters: 'लिटर',
  Kilograms: 'किलो',
  Grams: 'ग्राम',
  Packets: 'प्याकेट',
  Bottles: 'बोतल',
  Boxes: 'बक्स',
  Dozen: 'दर्जन',
  General: 'सामान्य',
  Dairy: 'दुग्ध',
  Grocery: 'किराना',
  Beverage: 'पेय',
  Household: 'घरायसी',
  'Add item to stock': 'स्टकमा सामान थप्नुहोस्',
  'Fill only what you know now. You can improve details later.': 'अहिले थाहा भएको कुरा मात्र भर्नुहोस्। बाँकी विवरण पछि सुधार गर्न सकिन्छ।',
  'Simple example': 'सरल उदाहरण',
  'For milk, write Milk as the item name, choose Dairy, choose Liters, then enter how many liters are available.': 'दूधका लागि सामानको नाम Milk लेख्नुहोस्, Dairy छान्नुहोस्, Liters छान्नुहोस्, अनि कति लिटर उपलब्ध छ लेख्नुहोस्।',
  'Use milk example': 'दूधको उदाहरण प्रयोग गर्नुहोस्',
  '1. What is the item?': '१. सामान के हो?',
  'Item name': 'सामानको नाम',
  'Example: Milk, Rice, Soap': 'उदाहरण: दूध, चामल, साबुन',
  Milk: 'दूध',
  'Item code (optional)': 'सामान कोड (वैकल्पिक)',
  'Optional. Example: MILK-1L': 'वैकल्पिक। उदाहरण: MILK-1L',
  'Auto if empty': 'खाली भए आफैं बन्छ',
  'Group similar items together': 'उस्तै सामान एउटै समूहमा राख्नुहोस्',
  Manage: 'व्यवस्थापन',
  '2. How do you count it?': '२. यो सामान कसरी गन्नुहुन्छ?',
  'Use {unit} for {example}.': '{example} का लागि {unit} प्रयोग गर्नुहोस्।',
  'soap, cup, charger': 'साबुन, कप, चार्जर',
  'milk, oil, petrol': 'दूध, तेल, पेट्रोल',
  'rice, sugar, flour': 'चामल, चिनी, पीठो',
  'tea, spices': 'चिया, मसला',
  'noodles, biscuits': 'चाउचाउ, बिस्कुट',
  'water, juice': 'पानी, जुस',
  'cartons, cases': 'कार्टन, केस',
  'eggs, bakery packs': 'अण्डा, बेकरी प्याक',
  '3. How much is available?': '३. कति उपलब्ध छ?',
  'Current stock in {unit}': '{unit} मा अहिलेको स्टक',
  'What you have in the shop now': 'अहिले पसलमा भएको परिमाण',
  'Low stock warning in {unit}': '{unit} मा कम स्टक चेतावनी',
  'Alert when stock reaches this amount': 'स्टक यति पुगेपछि चेतावनी देखाउने',
  '4. Price details': '४. मूल्य विवरण',
  'Selling price per {unit}': 'प्रति {unit} बिक्री मूल्य',
  'Customer pays this amount': 'ग्राहकले तिर्ने रकम',
  'Buying cost per {unit}': 'प्रति {unit} खरिद लागत',
  'You paid this amount': 'तपाईंले तिरेको रकम',
  'Optional. Who provides this item?': 'वैकल्पिक। यो सामान कसले दिन्छ?',
  'Local dairy': 'स्थानीय डेरी',
  'Save item': 'सामान सुरक्षित',
  'Manage categories': 'वर्गहरू व्यवस्थापन',
  'Create your own groups like Dairy, Snacks, Hardware, or Services.': 'Dairy, Snacks, Hardware वा Services जस्ता आफ्नै समूह बनाउनुहोस्।',
  'Use simple names that staff understand': 'कर्मचारीले बुझ्ने सजिलो नाम प्रयोग गर्नुहोस्',
  'Example: Dairy': 'उदाहरण: Dairy',
  Add: 'थप्नुहोस्',
  '{count} items using this category': 'यो वर्ग प्रयोग गर्ने {count} सामान',
  'Save name': 'नाम सुरक्षित',
  'Starter categories stay available.': 'सुरुआती वर्गहरू उपलब्ध रहन्छन्।',
  'Move products first, then delete.': 'पहिले सामान अर्को वर्गमा सार्नुहोस्, त्यसपछि मेटाउनुहोस्।',
  'Delete category': 'वर्ग मेटाउनुहोस्',
  'Quantity change': 'परिमाण परिवर्तन',
  'Count this in {unit}.': 'यसलाई {unit} मा गन्नुहोस्।',
  'Category name is required.': 'वर्गको नाम चाहिन्छ।',
  'That category already exists.': 'त्यो वर्ग पहिल्यै छ।',
  'Move products to another category before deleting this category.': 'यो वर्ग मेटाउनुअघि सामान अर्को वर्गमा सार्नुहोस्।',
  Credit: 'उधारो',
  Suppliers: 'सप्लायरहरू',
  'Manage suppliers': 'सप्लायर व्यवस्थापन',
  'Keep supplier phone, PAN, address, and payable balance in one place.': 'सप्लायरको फोन, PAN, ठेगाना र तिर्न बाँकी रकम एउटै ठाउँमा राख्नुहोस्।',
  'Contact person': 'सम्पर्क व्यक्ति',
  'Payable balance': 'तिर्न बाँकी',
  'Amount you still need to pay this supplier': 'यो सप्लायरलाई तिर्न बाँकी रकम',
  'Cancel edit': 'सम्पादन रद्द',
  'Save supplier': 'सप्लायर सुरक्षित',
  'Add supplier': 'सप्लायर थप्नुहोस्',
  'Supplier list': 'सप्लायर सूची',
  '{count} suppliers': '{count} सप्लायर',
  Payable: 'तिर्नुपर्ने',
  Edit: 'सम्पादन',
  'No suppliers added yet.': 'अहिलेसम्म सप्लायर थपिएको छैन।',
  'No address': 'ठेगाना छैन',
  'No contact person': 'सम्पर्क व्यक्ति छैन',
  'Not added': 'थपिएको छैन',
  'Supplier name is required.': 'सप्लायरको नाम चाहिन्छ।',
  'Manage suppliers permission required': 'सप्लायर व्यवस्थापन अनुमति चाहिन्छ।',
  'Credit customers': 'उधारो ग्राहक',
  'Credit cleared': 'उधारो चुक्ता',
  '{amount} total due': 'कुल बाँकी {amount}',
  '{amount} credit taken': 'लिएको उधारो {amount}',
  'Credit customer list': 'उधारो ग्राहक सूची',
  'Track who took credit, how much is due, and when it is cleared.': 'कसले उधारो लियो, कति बाँकी छ, र कहिले चुक्ता भयो ट्र्याक गर्नुहोस्।',
  'Credit due': 'उधारो बाँकी',
  'Last credit': 'अन्तिम उधारो',
  'Clear credit': 'उधारो चुक्ता',
  'No credit customers right now.': 'अहिले उधारो ग्राहक छैन।',
  'Credit Timeline': 'उधारो टाइमलाइन',
  'Credit Sale': 'उधारो बिक्री',
  Due: 'भुक्तानी मिति',
  'No credit history.': 'उधारो इतिहास छैन।',
  'Clear customer credit': 'ग्राहकको उधारो चुक्ता',
  'Record payment received from a credit customer.': 'उधारो ग्राहकबाट प्राप्त भुक्तानी रेकर्ड गर्नुहोस्।',
  'Amount received': 'प्राप्त रकम',
  'Payment note': 'भुक्तानी नोट',
  'No contact': 'सम्पर्क छैन',
  'No vendor': 'भेन्डर छैन',
  'No note': 'नोट छैन',
  'Unknown account': 'अज्ञात खाता',
  'Not found': 'फेला परेन',
  'No update yet': 'अहिलेसम्म अपडेट छैन',
  Invoice: 'इनभ्वाइस',
  'Buyer PAN': 'खरिदकर्ताको PAN',
  'Credit due date': 'उधारो तिर्ने मिति',
  'No due date': 'मिति छैन',
  'Not credit': 'उधारो होइन',
  'Print bill': 'बिल प्रिन्ट',
  'Download PDF': 'PDF डाउनलोड',
  'Download HTML bill': 'HTML बिल डाउनलोड',
  'Bill type': 'बिल प्रकार',
  'Nepal VAT bill format': 'नेपाल VAT बिल ढाँचा',
  'Tax Invoice': 'कर बिजक',
  'Abbreviated Tax Invoice': 'संक्षिप्त कर बिजक',
  'Normal Bill': 'साधारण बिल',
  'Required when buyer asks for tax invoice': 'खरिदकर्ताले कर बिजक माग्दा आवश्यक',
  'When customer promises to pay': 'ग्राहकले तिर्ने वाचा गरेको मिति',
  'Apply {rate}% VAT': '{rate}% VAT लगाउनुहोस्',
  'No VAT': 'VAT छैन',
  'Bill note': 'बिल नोट',
  'Taxable sales': 'कर लाग्ने बिक्री',
  'Before VAT': 'VAT अघि',
  'VAT collected': 'संकलित VAT',
  'Output VAT at sale': 'बिक्रीको आउटपुट VAT',
  'Customer credit due': 'ग्राहक उधारो बाँकी',
  'Accounts receivable': 'प्राप्त गर्नुपर्ने रकम',
  'Supplier payable': 'सप्लायरलाई तिर्नुपर्ने',
  'Accounts payable': 'तिर्नुपर्ने रकम',
  'Cash collections': 'नगद संकलन',
  'Credit sales': 'उधारो बिक्री',
  'Nepal VAT setup': 'नेपाल VAT सेटअप',
  'Uses 13% VAT by default, keeps invoice number, seller PAN/VAT, buyer PAN, taxable amount, VAT amount, and total on printable bills.': 'पूर्वनिर्धारित १३% VAT प्रयोग हुन्छ र प्रिन्ट हुने बिलमा इनभ्वाइस नम्बर, विक्रेता PAN/VAT, खरिदकर्ता PAN, कर लाग्ने रकम, VAT रकम र कुल रकम राखिन्छ।',
  'Journal preview': 'जर्नल पूर्वावलोकन',
  'Simple double-entry view from sales and credit payments': 'बिक्री र उधारो भुक्तानीबाट सरल डबल-इन्ट्री दृश्य',
  Debit: 'डेबिट',
  'Credit account': 'क्रेडिट खाता',
  Amount: 'रकम',
  Memo: 'मेमो',
  'Sales Revenue / VAT Payable': 'बिक्री आम्दानी / VAT तिर्नुपर्ने',
  'Accounts Receivable': 'प्राप्त गर्नुपर्ने रकम',
  'No accounting entries yet.': 'अहिलेसम्म लेखा प्रविष्टि छैन।',
  'Compliance checklist': 'अनुपालन सूची',
  'For Nepal-style bills and VAT records': 'नेपाल शैलीका बिल र VAT रेकर्डका लागि',
  'Business PAN/VAT number added in settings': 'सेटिङमा व्यवसाय PAN/VAT नम्बर थपिएको छ',
  'Sequential invoice number on every bill': 'हरेक बिलमा क्रमिक इनभ्वाइस नम्बर',
  'Buyer PAN captured when needed': 'आवश्यक पर्दा खरिदकर्ता PAN राखिएको छ',
  'Taxable amount and VAT amount shown separately': 'कर लाग्ने रकम र VAT रकम छुट्टाछुट्टै देखाइएको छ',
  'Credit sales tracked under accounts receivable': 'उधारो बिक्री प्राप्त गर्नुपर्ने रकममा ट्र्याक गरिएको छ',
  'Supplier payable balance tracked separately': 'सप्लायरलाई तिर्नुपर्ने रकम छुट्टै ट्र्याक गरिएको छ',
  Ready: 'तयार',
  'AI Smart Bill Scanner': 'AI स्मार्ट बिल स्क्यानर',
  'Instantly extract and post expense receipts, supplier bills, or sales invoices with custom character-level GPT.': 'कस्टम क्यारेक्टर-स्तर GPT द्वारा खर्च रसिद, सप्लायर बिल वा बिक्री इनभ्वाइसहरू तुरुन्तै स्क्यान र सेभ गर्नुहोस्।',

  // ─── Analytics Page ──────────────────────────────────────────────────────────
  'Units Sold': 'बेचिएका इकाइहरू',
  'Profit Margin': 'नाफा मार्जिन',
  'Products Ranked': 'उत्पादन क्रम',
  'Current Period': 'यो अवधि',
  'Previous Period': 'अघिल्लो अवधि',
  'vs previous period': 'अघिल्लो अवधिसँग',
  'Repeat': 'दोहोरो',
  'New': 'नयाँ',
  'Less than NPR 25K': 'NPR २५K भन्दा कम',
  'NPR 25K–100K': 'NPR २५K–१००K',
  'NPR 100K–250K': 'NPR १००K–२५०K',
  'Over NPR 250K': 'NPR २५०K माथि',
  'Heatmap is available on Pro.': 'हिटम्याप Pro मा उपलब्ध छ।',
  'Day / Hour': 'दिन / घण्टा',
  'Mon': 'सोम',
  'Tue': 'मंगल',
  'Wed': 'बुध',
  'Thu': 'बिहि',
  'Fri': 'शुक्र',
  'Sat': 'शनि',
  'Sun': 'आइत',
  'All categories': 'सबै वर्ग',
  'All segments': 'सबै वर्ग',
  'Inventory Turnover': 'सूची कारोबार',
  'Gross Margin Trend': 'कुल मार्जिन प्रवृत्ति',

  // ─── Manufacturing / ERP Pages ──────────────────────────────────────────
  'Manufacturing ERP': 'उत्पादन ERP',
  'Production planning, execution, and costing for manufacturers outgrowing Tally': 'Tally भन्दा ठूला उत्पादकहरूको लागि उत्पादन योजना, कार्यान्वयन र लागत',
  'Phases 1–9: Production, Costing, Quality & Analytics': 'चरण १–९: उत्पादन, लागत, गुणस्तर र विश्लेषण',
  'All modules active: Work Centers, BOM, Routings, Work Orders, BMR, Standard Cost Cards, GRN/GDN, MRP, OEE/KPI, IRD Compliance': 'सबै मोड्युल सक्रिय: Work Centers, BOM, Routings, Work Orders, BMR, Standard Cost Cards, GRN/GDN, MRP, OEE/KPI, IRD Compliance',
  'Open Module': 'मोड्युल खोल्नुहोस्',
  'Work Centers': 'कार्य केन्द्रहरू',
  'Manage machines, workstations, and production lines with capacity tracking.': 'क्षमता ट्र्याकिङसहित मेसिन, वर्कस्टेसन र उत्पादन लाइनहरू व्यवस्थापन गर्नुहोस्।',
  'Bill of Materials': 'सामग्रीको सूची (BOM)',
  'Multi-level BOM with version control, revision tracking, and where-used reports.': 'संस्करण नियन्त्रण, संशोधन ट्र्याकिङ र where-used रिपोर्टसहित बहु-स्तरीय BOM।',
  Routings: 'रुटिङहरू',
  'Define sequenced operations with setup, run, and queue times per work center.': 'प्रति कार्य केन्द्र सेटअप, रन र क्यू समय सहित अनुक्रमिक सञ्चालन परिभाषित गर्नुहोस्।',
  'Work Orders': 'कार्य आदेशहरू',
  'Create and track production orders with scheduling, priorities, and status.': 'तालिका, प्राथमिकता र स्थितिसहित उत्पादन आदेशहरू सिर्जना र ट्र्याक गर्नुहोस्।',
  'Batch Records (BMR)': 'ब्याच रेकर्ड (BMR)',
  'Digital batch manufacturing records with raw materials, sign-offs, IPCs, and QA release.': 'कच्चा पदार्थ, हस्ताक्षर, IPC र QA रिलीज सहित डिजिटल ब्याच उत्पादन रेकर्ड।',
  'Standard Cost Cards': 'मानक लागत कार्डहरू',
  'Standard costing with direct materials, labor, variable, and fixed overhead breakdown.': 'प्रत्यक्ष सामग्री, श्रम, परिवर्तनशील र स्थिर ओभरहेड विवरण सहित मानक लागत।',
  'Goods Receipt Notes': 'माल प्राप्ति नोट (GRN)',
  'GRN with inspection workflow, quality checks, and 3-way matching against POs.': 'निरीक्षण कार्यप्रवाह, गुणस्तर जाँच र PO विरुद्ध 3-तरफा मिलान सहित GRN।',
  'Goods Dispatch Notes': 'माल पठाउने नोट (GDN)',
  'GDN for customer dispatch and production material issue with tracking.': 'ग्राहक पठाउने र उत्पादन सामग्री जारी गर्न ट्र्याकिङ सहित GDN।',
  'Costing & MRP': 'लागत र MRP',
  'Standard cost cards, PPV dashboard, MRP netting engine, and landed cost tracking.': 'मानक लागत कार्ड, PPV ड्यासबोर्ड, MRP नेटिङ इन्जिन र ल्यान्डेड लागत ट्र्याकिङ।',
  'OEE & KPI Dashboard': 'OEE र KPI ड्यासबोर्ड',
  'Overall Equipment Effectiveness, yield tracking, downtime analysis, and production KPIs.': 'समग्र उपकरण प्रभावकारिता, उपज ट्र्याकिङ, डाउनटाइम विश्लेषण र उत्पादन KPI।',
  'What is Manufacturing ERP?': 'उत्पादन ERP भनेको के हो?',
  'This module extends RhinoKhata with full manufacturing capabilities.': 'यो मोड्युलले RhinoKhata लाई पूर्ण उत्पादन क्षमताहरू प्रदान गर्दछ।',
  'New Cost Card': 'नयाँ लागत कार्ड',
  'Total Std Cost': 'कुल मानक लागत',
  'Total PPV (Abs)': 'कुल PPV (निरपेक्ष)',
  'Landed Cost Entries': 'ल्यान्डेड लागत प्रविष्टिहरू',
  'MRP Products': 'MRP उत्पादनहरू',
  'Cost Cards': 'लागत कार्डहरू',
  'PPV Dashboard': 'PPV ड्यासबोर्ड',
  'MRP Netting': 'MRP नेटिङ',
  'Search cost cards...': 'लागत कार्ड खोज्नुहोस्...',
  Version: 'संस्करण',
  Effective: 'प्रभावकारी मिति',
  'Selling Price': 'बिक्री मूल्य',
  'No cost cards yet': 'अहिलेसम्म कुनै लागत कार्ड छैन',
  'Search PPV by product or PO...': 'PPV उत्पादन वा PO द्वारा खोज्नुहोस्...',
  'All Variances': 'सबै भिन्नताहरू',
  'Favorable Only': 'अनुकूल मात्र',
  'Unfavorable Only': 'प्रतिकूल मात्र',
  'Total Favorable': 'कुल अनुकूल',
  'Total Unfavorable': 'कुल प्रतिकूल',
  'Net PPV': 'खुद PPV',
  'PO Ref': 'PO सन्दर्भ',
  'Actual Cost': 'वास्तविक लागत',
  'Var/Unit': 'प्रति इकाइ भिन्नता',
  'Total Var': 'कुल भिन्नता',
  Cause: 'कारण',
  'No PPV records found': 'PPV रेकर्ड भेटिएन',
  'All Products': 'सबै उत्पादनहरू',
  'On Hand': 'मौज्दात',
  'Safety Stock': 'सुरक्षा स्टक',
  'Lead Time': 'पुर्व समय',
  Policy: 'नीति',
  Detail: 'विवरण',
  Shortages: 'अभाव',
  Covered: 'पर्याप्त',
  Period: 'अवधि',
  'Gross Req': 'कुल आवश्यकता',
  'Sched Receipts': 'अनुसूचित प्राप्ति',
  'Proj On-Hand': 'अनुमानित मौज्दात',
  'Net Req': 'खुद आवश्यकता',
  'Planned Order': 'योजनाबद्ध आदेश',
  'No MRP data available for the selected filter': 'चयन गरिएको फिल्टरको लागि MRP डेटा उपलब्ध छैन',
  'Landed Cost Detail': 'ल्यान्डेड लागत विवरण',
  'Base Cost': 'आधार लागत',
  'Landed Cost Added': 'थपिएको ल्यान्डेड लागत',
  'Effective Unit Cost': 'प्रभावकारी प्रति इकाइ लागत',
  Allocation: 'विनियोजन',
  'Add Landed Cost Component': 'ल्यान्डेड लागत घटक थप्नुहोस्',
  'Component Name': 'घटक नाम',
  'Allocation Basis': 'विनियोजन आधार',
  'Add Component': 'घटक थप्नुहोस्',
  'Edit Cost Card': 'लागत कार्ड सम्पादन',
  'New Standard Cost Card': 'नयाँ मानक लागत कार्ड',
  'Product ID': 'उत्पादन ID',
  'Product Name': 'उत्पादन नाम',
  'Effective Date': 'प्रभावकारी मिति',
  'Margin %': 'मार्जिन %',
  'Direct Materials': 'प्रत्यक्ष सामग्री',
  'Direct Labor': 'प्रत्यक्ष श्रम',
  'Variable Overhead': 'परिवर्तनशील ओभरहेड',
  'Fixed Overhead': 'स्थिर ओभरहेड',
  Basis: 'आधार',
  'Total Standard Cost': 'कुल मानक लागत',
  'Save Changes': 'परिवर्तन सुरक्षित',
  'Create Cost Card': 'लागत कार्ड सिर्जना',
  'No components in this category': 'यस श्रेणीमा कुनै घटक छैन',
  'Component name': 'घटक नाम',
  'New GRN': 'नयाँ GRN',
  'New GDN': 'नयाँ GDN',
  'Search GRNs...': 'GRN खोज्नुहोस्...',
  'Search GDNs...': 'GDN खोज्नुहोस्...',
  'GRN No.': 'GRN नं.',
  'GDN No.': 'GDN नं.',
  'PO Reference': 'PO सन्दर्भ',
  'Supplier Name': 'सप्लायरको नाम',
  'Supplier ID': 'सप्लायर ID',
  'Received Date': 'प्राप्त मिति',
  'Received By': 'प्राप्तकर्ता',
  'Inspection Status': 'निरीक्षण स्थिति',
  'Line Items': 'लाइन आइटमहरू',
  'Item Name': 'सामानको नाम',
  Ordered: 'अर्डर गरिएको',
  Accepted: 'स्वीकृत',
  'Save GRN': 'GRN सुरक्षित',
  'Save GDN': 'GDN सुरक्षित',
  'No GRNs yet': 'अहिलेसम्म GRN छैन',
  'No GDNs yet': 'अहिलेसम्म GDN छैन',
  'Reference No.': 'सन्दर्भ नं.',
  'Dispatch Type': 'पठाउने प्रकार',
  'Customer Name': 'ग्राहकको नाम',
  'Customer ID': 'ग्राहक ID',
  'Work Order Ref': 'कार्य आदेश सन्दर्भ',
  'Dispatch Date': 'पठाउने मिति',
  'Dispatched By': 'पठाउने व्यक्ति',
  'Dispatched Items': 'पठाइएका सामान',
  'Batch No.': 'ब्याच नं.',
  'OEE Overview': 'OEE सिंहावलोकन',
  'Downtime Analysis': 'डाउनटाइम विश्लेषण',
  'Production KPIs': 'उत्पादन KPI',
  Availability: 'उपलब्धता',
  Performance: 'कार्यसम्पादन',
  Quality: 'गुणस्तर',
  'Work Center': 'कार्य केन्द्र',
  'All Work Centers': 'सबै कार्य केन्द्रहरू',
  Shift: 'शिफ्ट',
  'All Shifts': 'सबै शिफ्ट',
  'Log Downtime': 'डाउनटाइम लग गर्नुहोस्',
  'Downtime Reason': 'डाउनटाइम कारण',
  'Duration (min)': 'अवधि (मिनेट)',
  'Downtime Logged': 'डाउनटाइम लग गरियो',
  'Total Units Produced': 'कुल उत्पादित इकाइ',
  'Good Units': 'राम्रो इकाइ',
  'Reject Units': 'अस्वीकृत इकाइ',
  'Reject Rate': 'अस्वीकृत दर',
  Yield: 'उपज',
  'First Pass Yield': 'पहिलो पास उपज',
  Throughput: 'थ्रुपुट',
  'Cycle Time': 'चक्र समय',

  // ─── Reports Page ─────────────────────────────────────────────────────────
  'Generated Reports': 'बनाइएका रिपोर्टहरू',
  'Report Revenue Base': 'रिपोर्ट आम्दानी आधार',
  'Net Profit Estimate': 'अनुमानित खुद नाफा',
  'Due Money': 'बाँकी रकम',
  'Report Title': 'रिपोर्ट शीर्षक',
  'Report Type': 'रिपोर्ट प्रकार',
  'Date Range': 'मिति दायरा',
  'Schedule Report': 'रिपोर्ट तालिका',
  'Generate now': 'अहिले बनाउनुहोस्',
  'Print': 'प्रिन्ट',
  'Mark as Ready': 'तयार चिन्ह लगाउनुहोस्',
  'Export as CSV': 'CSV मा निर्यात',
  'Report generated successfully.': 'रिपोर्ट सफलतापूर्वक बनाइयो।',
  'Report generation is a Pro feature.': 'रिपोर्ट बनाउने सुविधा Pro मा मात्र छ।',
  'Upgrade to Pro to generate, download, and schedule reports.': 'रिपोर्ट बनाउन, डाउनलोड गर्न र तालिका गर्न Pro मा अपग्रेड गर्नुहोस्।',
  'No reports yet.': 'अहिलेसम्म कुनै रिपोर्ट छैन।',
  'Draft': 'मस्यौदा',
  'Generated': 'बनाइएको',
  'Print preview': 'प्रिन्ट पूर्वावलोकन',
  'From': 'देखि',
  'To': 'सम्म',
  'This month': 'यो महिना',
  'Last month': 'अघिल्लो महिना',
  'This year': 'यो वर्ष',
  'Confidence': 'भरोसा',
  'View Details': 'विवरण हेर्नुहोस्',
  'Delete scan': 'स्क्यान मेटाउनुहोस्',
  'Scanned Bill Detail View': 'स्क्यान गरिएको बिल विवरण',
  'Detailed AI extraction report for': 'AI ले निकालेको विस्तृत रिपोर्ट',
  'Uploaded Bill Document': 'अपलोड गरिएको बिल कागजात',
  'Extracted Line Items': 'निकालिएका सामान लाइनहरू',
  'AI business assistant': 'AI व्यवसाय सहायक',
  'Speak or type simple tasks like add expense, add customer, scan bill, or add product milk liter.': 'खर्च थप, ग्राहक थप, बिल स्क्यान वा दूध लिटर सामान थप जस्ता सरल काम बोल्नुहोस् वा लेख्नुहोस्।',
  'Example: add expense NPR 500 rent paid cash': 'उदाहरण: add expense NPR 500 rent paid cash',
  'Say or type a business task first.': 'पहिले व्यवसायको काम लेख्नुहोस् वा बोल्नुहोस्।',
  'Assistant could not complete this command.': 'सहायकले यो काम पूरा गर्न सकेन।',
  'Speech is not supported in this browser. Type the command instead.': 'यो ब्राउजरमा आवाज समर्थित छैन। कृपया टाइप गर्नुहोस्।',
  'Could not hear clearly. Please try again or type the command.': 'स्पष्ट सुनिएन। फेरि प्रयास गर्नुहोस् वा टाइप गर्नुहोस्।',
  'Speak': 'बोल्नुहोस्',
  'Stop': 'रोक्नुहोस्',
  'Working...': 'काम हुँदैछ...',
  'Understand': 'बुझ्नुहोस्',
  'Open page': 'पेज खोल्नुहोस्',
  'Confirm and save': 'पुष्टि गरी सेभ',
  'business question': 'व्यवसाय प्रश्न',
  'scan bill': 'बिल स्क्यान',
  'add expense': 'खर्च थप',
  'add customer': 'ग्राहक थप',
  'add supplier': 'सप्लायर थप',
  'add product': 'सामान थप',
  'Executed': 'पूरा भयो',
  'Answered': 'जवाफ दिइयो',
  'Opening the bill scanner. Take a clear photo, then review the extracted fields.': 'बिल स्क्यानर खुल्दैछ। स्पष्ट फोटो लिनुहोस्, अनि निकालिएका विवरण जाँच गर्नुहोस्।',
  'Opening the right page now.': 'ठीक पेज खुल्दैछ।',
  'I prepared this action. Review it once, then confirm to save it.': 'मैले यो काम तयार गरें। एक पटक जाँच गरी सेभ गर्न पुष्टि गर्नुहोस्।',
  'I can open the right page for this task and keep the user in control.': 'यो कामका लागि सही पेज खोल्न सक्छु, नियन्त्रण तपाईंमै रहन्छ।',
  'I can answer this from saved workspace records.': 'सुरक्षित कार्यक्षेत्र रेकर्डबाट यसको जवाफ दिन सक्छु।',
  'Low confidence — please review this field': 'कम भरोसा — यो क्षेत्र जाँच गर्नुहोस्',
  'Math mismatch — totals do not add up': 'गणना मेल खाएन — कुल जोड मिलेन',

  // Server/demo record values. These stay stored in English, but render in the
  // selected workspace language so reports, search, and exports remain stable.
  'RatoPanda Mart': 'रातोपान्डा मार्ट',
  'Buffalo Milk': 'भैंसीको दूध',
  'Basmati Rice 25kg': 'बासमती चामल २५ केजी',
  'Instant Noodles': 'इन्स्ट्यान्ट चाउचाउ',
  'CTC Tea 500g': 'CTC चिया ५०० ग्राम',
  'Himal Dairy Suppliers': 'हिमाल डेरी सप्लायर्स',
  'Everest Wholesale': 'एभरेस्ट होलसेल',
  'Sita Kirana': 'सीता किराना',
  'Hari Cafe': 'हरि क्याफे',
  'Maya Store': 'माया स्टोर',
  'Walk-in customer': 'वाक-इन ग्राहक',
  'Shop cash': 'पसल नगद',
  'Shop cash drawer': 'पसल नगद दराज',
  'Nabil Bank': 'नबिल बैंक',
  'Nabil Bank current': 'नबिल बैंक करेन्ट',
  'eSewa wallet': 'ईसेवा वालेट',
  Himal: 'हिमाल',
  Everest: 'एभरेस्ट',
  QuickBite: 'क्विकबाइट',
  'Nepal Tea': 'नेपाल चिया',
  Kavre: 'काभ्रे',
  Kalanki: 'कलंकी',
  Ramesh: 'रमेश',
  Anita: 'अनिता',
  'Cold shelf': 'चिसो शेल्फ',
  'Aisle 1': 'आइल १',
  'Aisle 2': 'आइल २',
  Snacks: 'स्न्याक्स',
  Fuel: 'इन्धन',
  'Facebook boost': 'फेसबुक बुस्ट',
  'Monthly shop rent': 'मासिक पसल भाडा',
  'Weekend promotion': 'सप्ताहन्त प्रमोसन',
  'Delivery bike': 'डेलिभरी बाइक',
  'House owner': 'घरधनी',
  'Monthly rent': 'मासिक भाडा',
  'Fuel expense': 'इन्धन खर्च',
  'Rice supplier payment': 'चामल सप्लायर भुक्तानी',
  'Cash sale': 'नगद बिक्री',
  'Milk purchase payable': 'दूध खरिद तिर्नुपर्ने',
  'Morning delivery.': 'बिहान डेलिभरी।',
  'Weekly bulk supply.': 'साप्ताहिक थोक आपूर्ति।',
  'Supplier payable.': 'सप्लायरलाई तिर्नुपर्ने।',
  'Buys dairy every morning.': 'हरेक बिहान डेरी सामान किन्छ।',
  'Pays weekly.': 'साप्ताहिक भुक्तानी गर्छ।',
  'Prefers FonePay.': 'FonePay रुचाउँछ।',
  liter: 'लिटर',
  ltr: 'लिटर',
  L: 'लिटर',
  bag: 'बोरा',
  gram: 'ग्राम',
  packet: 'प्याकेट',
  pack: 'प्याक',
  pkt: 'प्याकेट',
  pcs: 'गोटा',
  piece: 'गोटा',
  pieces: 'गोटा',
  kg: 'केजी',
  gm: 'ग्राम',
  tola: 'तोला',
  aana: 'आना',
  unit: 'इकाइ',
  set: 'सेट',
  meter: 'मिटर',
  service: 'सेवा',
  bottle: 'बोतल',
  box: 'बक्स',

  // Costing Engine
  'Marginal Costing': 'सीमान्त लागत',
  'Absorption Costing': 'अवशोषण लागत',
  'Variance Analysis': 'भिन्नता विश्लेषण',
  'Break-even Analysis': 'ब्रेक-इभन विश्लेषण',
  'Scrap & By-product Costing': 'स्क्र्याप र उप-उत्पादन लागत',
  'Variable Cost': 'परिवर्तनशील लागत',
  'Fixed Cost': 'स्थिर लागत',
  'Contribution Margin': 'योगदान मार्जिन',
  'Contribution Ratio': 'योगदान अनुपात',
  'Break-even Point': 'ब्रेक-इभन बिन्दु',
  'Overhead Rate': 'ओभरहेड दर',
  'Absorbed Overhead': 'अवशोषित ओभरहेड',
  'Under/Over Absorption': 'कम/बढी अवशोषण',
  'Profit per Unit': 'प्रति इकाइ नाफा',
  'Material Variance': 'सामग्री भिन्नता',
  'Labor Variance': 'श्रम भिन्नता',
  'Overhead Variance': 'ओभरहेड भिन्नता',
  'Total Variance': 'कुल भिन्नता',
  'Favorable': 'अनुकूल',
  'Unfavorable': 'प्रतिकूल',
  'Scrap Value': 'स्क्र्याप मूल्य',
  'Scrap Rate': 'स्क्र्याप दर',
  'Yield Variance': 'उपज भिन्नता',
  'By-product Value': 'उप-उत्पादन मूल्य',
  'Net Production Cost': 'खुद उत्पादन लागत',
  'Cost Reduction': 'लागत कटौती',

  // MRP
  'MRP Calculation': 'MRP गणना',
  'Capacity Planning': 'क्षमता योजना',
  'Purchase Requisitions': 'खरिद माग',
  'Demand Quantity': 'माग परिमाण',
  'Horizon (Weeks)': 'क्षितिज (हप्ता)',
  'Gross Requirements': 'कुल आवश्यकता',
  'Scheduled Receipts': 'अनुसूचित प्राप्ति',
  'Projected On Hand': 'अनुमानित मौज्दात',
  'Net Requirements': 'खुद आवश्यकता',
  'Planned Order Release': 'योजनाबद्ध आदेश जारी',
  'Available Hours': 'उपलब्ध घण्टा',
  'Load Hours': 'लोड घण्टा',
  'Utilization': 'उपयोग दर',
  'Overloaded': 'अत्यधिक लोड',
  'At Risk': 'जोखिममा',
  'Normal': 'सामान्य',
  'Already on Order': 'पहिल्यै अर्डर गरिएको',

  // QMS
  'Quality Dashboard': 'गुणस्तर ड्यासबोर्ड',
  'Non-Conformance Reports': 'गैर-अनुरूप प्रतिवेदन',
  'CAPA': 'CAPA',
  'Inspection Plans': 'निरीक्षण योजना',
  'Non-Conformance Report': 'गैर-अनुरूप प्रतिवेदन',
  'Corrective & Preventive Action': 'सुधारात्मक र रोकथाम कार्य',
  'Inspection Plan': 'निरीक्षण योजना',
  'Severity': 'गम्भीरता',
  'Source': 'स्रोत',
  'Detected By': 'पत्ता लगाउने',
  'Root Cause': 'मूल कारण',
  'Corrective Action': 'सुधारात्मक कार्य',
  'Preventive Action': 'रोकथाम कार्य',
  'Action Type': 'कार्य प्रकार',
  'Assigned To': 'जिम्मेवार व्यक्ति',
  'Due Date': 'म्याद मिति',
  'Implementation': 'कार्यान्वयन',
  'Verification': 'प्रमाणीकरण',
  'Open NCRs': 'खुला NCR',
  'Critical NCRs': 'गम्भीर NCR',
  'Overdue CAPAs': 'म्याद नाघेको CAPA',
  'Compliance Rate': 'अनुपालन दर',
  'Open': 'खुला',
  'Closed': 'बन्द',
  'In Progress': 'प्रगतिमा',
  'Minor': 'सामान्य',
  'Major': 'प्रमुख',
  'Critical': 'गम्भीर',

  // Production BI
  'Production Overview': 'उत्पादन सिंहावलोकन',
  'Trend Analysis': 'प्रवृत्ति विश्लेषण',
  'Capacity Heatmap': 'क्षमता हिटम्याप',
  'Total Produced': 'कुल उत्पादित',
  'Rejection Rate': 'अस्वीकृत दर',
  'On-Time Delivery': 'समयमा डेलिभरी',
  'Schedule Adherence': 'तालिका पालना',
  'Production Trend': 'उत्पादन प्रवृत्ति',
  'Period-over-Period': 'अवधि-दर-अवधि',
  'This Period': 'यो अवधि',
  'Work Center Performance': 'कार्य केन्द्र प्रदर्शन',
  'Avg OEE': 'औसत OEE',
  'Select Product': 'उत्पादन चयन गर्नुहोस्',
  'Select Product...': 'उत्पादन चयन गर्नुहोस्...',
  'Calculate': 'गणना गर्नुहोस्',
  'Calculate MRP': 'MRP गणना गर्नुहोस्',
  'Calculate Break-even': 'ब्रेक-इभन गणना गर्नुहोस्',
  'Allocate By-product': 'उप-उत्पादन आवंटित गर्नुहोस्',
  'By-product Amount': 'उप-उत्पादन रकम',
  'Component': 'घटक',
  'Qty per Unit': 'प्रति इकाइ मात्रा',
  'Total Required': 'कुल आवश्यक',
  'Net Requirement': 'खुद आवश्यकता',
  'Load vs Available': 'लोड बनाम उपलब्ध',
  'Std Cost': 'मानक लागत',
  'Variance': 'भिन्नता',
  'Margin of Safety': 'सुरक्षा मार्जिन',
  'Break-even Units': 'ब्रेक-इभन इकाइ',
  'Break-even Revenue': 'ब्रेक-इभन आम्दानी',
  'Period Fixed Costs': 'अवधि स्थिर लागत',
  'Expected Yield': 'अपेक्षित उपज',
  'Actual Yield': 'वास्तविक उपज',

  // Phase 6: Procurement
  'Purchase Orders': 'खरिद आदेशहरू',
  'Supplier Evaluation': 'सप्लायर मूल्याङ्कन',
  'Procurement Analytics': 'खरिद विश्लेषण',
  'Order No': 'आदेश नं.',
  'Expected Date': 'अपेक्षित मिति',
  'Create Purchase Order': 'खरिद आदेश बनाउनुहोस्',
  'Edit Purchase Order': 'खरिद आदेश सम्पादन',
  'Order Items': 'आदेश सामान',
  'No purchase orders yet': 'अहिलेसम्म खरिद आदेश छैन',
  'On-Time Delivery Rate': 'समयमा डेलिभरी दर',
  'Supplier Count': 'सप्लायर संख्या',
  'Open Orders': 'खुला आदेश',
  'Supplier Rating': 'सप्लायर मूल्याङ्कन',
  'Confirmed': 'पुष्टि भयो',
  'Shipped': 'पठाइयो',
  'Delivered': 'डेलिभर भयो',

  // Phase 7: ISO/GMP
  'Document Control': 'कागजात नियन्त्रण',
  'E-Signatures': 'ई-हस्ताक्षर',
  'Compliance Checklists': 'अनुपालन सूची',
  'Audit Results': 'अडिट परिणाम',
  'Document Type': 'कागजात प्रकार',
  'Document Number': 'कागजात नं.',
  'Revision': 'संशोधन',
  'Author': 'लेखक',
  'Review Date': 'समीक्षा मिति',
  'Under Review': 'समीक्षामा',
  'Obsolete': 'पुरानो',
  'SOP': 'SOP',
  'WI': 'WI',
  'Signer': 'हस्ताक्षरकर्ता',
  'Signature Type': 'हस्ताक्षर प्रकार',
  'Signed At': 'हस्ताक्षर गरिएको समय',
  'Auditor': 'अडिटर',
  'Audit Score': 'अडिट स्कोर',
  'Pass': 'पास',
  'Fail': 'असफल',
  'Conditional': 'सशर्त',

  // Phase 9: IoT
  'Machine Registration': 'मेशिन दर्ता',
  'IoT Dashboard': 'IoT ड्यासबोर्ड',
  'Active Machines': 'सक्रिय मेशिनहरू',
  'Idle Machines': 'निष्क्रिय मेशिनहरू',
  'Down Machines': 'बन्द मेशिनहरू',
  'Total Produced Today': 'आजको कुल उत्पादन',
  'Machine Type': 'मेशिन प्रकार',
  'Connection Type': 'जडान प्रकार',
  'Sensors': 'सेन्सरहरू',
  'Register Machine': 'मेशिन दर्ता गर्नुहोस्',
  'No machines registered': 'कुनै मेशिन दर्ता छैन',
  'Production Counters': 'उत्पादन काउन्टरहरू',
  'Good Count': 'राम्रो गणना',
  'Reject Count': 'अस्वीकृत गणना',
  'Run Time': 'सञ्चालन समय',
  'Machine Code': 'मेशिन कोड',
  'Last Reading': 'पछिल्लो रिडिङ',
  'Record Counter': 'काउन्टर रेकर्ड',
};


const runtimePatterns: Array<[RegExp, string]> = [
  [/^Welcome back, (.+)\.$/, 'फेरि स्वागत छ, $1।'],
  [/^Welcome, (.+)\.$/, 'स्वागत छ, $1।'],
  [/^Connected to backend API\.$/, 'ब्याकएन्ड API सँग जोडियो।'],
  [/^Connected to MongoDB API at (.+)\.$/, 'MongoDB API सँग जोडियो: $1।'],
  [/^You have been logged out\.$/, 'तपाईं लग आउट हुनुभयो।'],
];

const translatedEnglishValues = Object.keys(translations.en).reduce<Record<string, string>>((lookup, key) => {
  const typedKey = key as TranslationKey;
  lookup[translations.en[typedKey]] = translations.ne[typedKey];
  return lookup;
}, {});

export function translate(language: AppLanguage | undefined, key: TranslationKey) {
  return translations[language ?? 'en']?.[key] ?? translations.en[key];
}

export function languageName(language: AppLanguage) {
  return language === 'ne' ? 'नेपाली' : 'English';
}

const nepaliDigits: Record<string, string> = {
  '0': '०',
  '1': '१',
  '2': '२',
  '3': '३',
  '4': '४',
  '5': '५',
  '6': '६',
  '7': '७',
  '8': '८',
  '9': '९',
};

export function uiDigits(language: AppLanguage | undefined, value: string | number | null | undefined): string {
  const text = String(value ?? '');
  if ((language ?? 'en') !== 'ne') return text;
  return text.replace(/[0-9]/g, (digit) => nepaliDigits[digit] ?? digit);
}

export function uiNumber(language: AppLanguage | undefined, value: number, options?: Intl.NumberFormatOptions): string {
  const amount = Number.isFinite(value) ? value : 0;
  const locale = (language ?? 'en') === 'ne' ? 'ne-NP' : 'en-US';
  return new Intl.NumberFormat(locale, options).format(amount);
}

export function uiCurrency(language: AppLanguage | undefined, value: number, currency = 'NPR'): string {
  const amount = Number.isFinite(value) ? value : 0;
  if ((language ?? 'en') === 'ne') {
    return `रु ${uiNumber(language, amount, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }
  return new Intl.NumberFormat('en-NP', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function uiPercent(language: AppLanguage | undefined, value: number, fractionDigits = 0): string {
  return `${uiNumber(language, value, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}%`;
}

export function uiDate(language: AppLanguage | undefined, value: string | null | undefined): string {
  if (!value) return '';
  return uiDigits(language, String(value).slice(0, 10));
}

export function uiDateTime(language: AppLanguage | undefined, value: string | null | undefined): string {
  if (!value) return '';
  return uiDigits(language, String(value).replace('T', ' '));
}

export function uiText(language: AppLanguage | undefined, text: string): string {
  if ((language ?? 'en') !== 'ne') return text;
  const direct = uiTextNepali[text];
  if (direct) return direct;
  const translatedValue = translatedEnglishValues[text];
  if (translatedValue) return translatedValue;
  const quantityUnit = text.match(/^([+-]?[0-9.,]+)\s+([A-Za-z]+)$/);
  if (quantityUnit) return `${uiDigits(language, quantityUnit[1])} ${uiText(language, quantityUnit[2])}`;
  const countValue = text.match(/^([0-9]+)\s+(entries|files|accounts|categories|permissions|products)$/);
  if (countValue) {
    const countLabels: Record<string, string> = {
      entries: 'प्रविष्टि',
      files: 'फाइल',
      accounts: 'खाता',
      categories: 'श्रेणी',
      permissions: 'अनुमति',
      products: 'उत्पादन',
    };
    return `${uiDigits(language, countValue[1])} ${countLabels[countValue[2]]}`;
  }
  for (const [pattern, replacement] of runtimePatterns) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  return text;
}

export function uiRecordText(language: AppLanguage | undefined, text: string | null | undefined): string {
  if (!text) return '';
  const value = text.trim();
  if (!value) return text;
  if (/\s+x\s+/.test(value)) return uiProductList(language, value);
  const labelValueMatch = value.match(/^([A-Za-z ]+):\s*(.+)$/);
  if (labelValueMatch) {
    return `${uiText(language, labelValueMatch[1].trim())}: ${uiRecordText(language, labelValueMatch[2].trim())}`;
  }
  const suffixMatch = value.match(/^(.+?)\s+(voucher|account)$/i);
  if (suffixMatch) {
    return `${uiRecordText(language, suffixMatch[1])} ${uiText(language, suffixMatch[2].toLowerCase())}`;
  }
  for (const separator of [' · ', ' - ']) {
    if (value.includes(separator)) {
      return value.split(separator).map((part) => uiRecordText(language, part)).join(separator);
    }
  }
  return uiText(language, value);
}

export function uiProductList(language: AppLanguage | undefined, text: string | null | undefined): string {
  if (!text) return '';
  return text
    .split(',')
    .map((part) => {
      const value = part.trim();
      const match = value.match(/^(.+?)\s+x\s+([0-9.,]+)\s*([A-Za-z]+)?$/);
      if (!match) return uiText(language, value);
      const [, productName, quantity, unit = ''] = match;
      const localizedUnit = unit ? ` ${uiText(language, unit.trim())}` : '';
      return `${uiText(language, productName.trim())} x ${uiDigits(language, quantity)}${localizedUnit}`;
    })
    .join(', ');
}

export function uiQuantity(language: AppLanguage | undefined, value: number, unit?: string): string {
  const rounded = Number.isInteger(value) ? value.toString() : value.toFixed(2).replace(/\.?0+$/, '');
  return `${uiDigits(language, rounded)}${unit ? ` ${uiText(language, unit)}` : ''}`;
}

export function uiFormat(language: AppLanguage | undefined, template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (message, [key, value]) => message.replaceAll(`{${key}}`, String(value)),
    uiText(language, template)
  );
}

export function translateSaleStatus(language: AppLanguage | undefined, status: SaleStatus) {
  return uiText(language, status);
}

export function translatePaymentMethod(language: AppLanguage | undefined, method: PaymentMethod | string) {
  return uiText(language, method);
}

export function translateStockStatus(language: AppLanguage | undefined, status: StockStatus) {
  return uiText(language, status);
}

export function translateCustomerSegment(language: AppLanguage | undefined, segment: CustomerSegment | 'All') {
  return uiText(language, segment);
}
