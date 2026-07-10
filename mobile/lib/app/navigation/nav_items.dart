import 'package:flutter/material.dart';

class NavItem {
  const NavItem({
    required this.icon,
    required this.label,
    required this.route,
    this.children,
  });
  final IconData icon;
  final String label;
  final String route;
  final List<NavItem>? children;
}

class NavGroup {
  const NavGroup({required this.label, required this.items});
  final String label;
  final List<NavItem> items;
}

const kNavGroups = [
  NavGroup(label: 'Core', items: [
    NavItem(icon: Icons.grid_view_rounded, label: 'Dashboard', route: 'dashboard'),
    NavItem(icon: Icons.document_scanner_rounded, label: 'Scan Bill', route: 'scan-bill'),
    NavItem(icon: Icons.point_of_sale_rounded, label: 'POS', route: 'pos'),
    NavItem(icon: Icons.receipt_long_rounded, label: 'Sales', route: 'sales'),
    NavItem(icon: Icons.money_off_rounded, label: 'Expenses', route: 'expenses'),
    NavItem(icon: Icons.analytics_rounded, label: 'Analytics', route: 'analytics'),
    NavItem(icon: Icons.smart_toy_rounded, label: 'AI Chat', route: 'ai-chat'),
    NavItem(icon: Icons.support_agent_rounded, label: 'Advisor', route: 'advisor'),
    NavItem(icon: Icons.description_rounded, label: 'Documents', route: 'documents'),
  ]),
  NavGroup(label: 'Commerce', items: [
    NavItem(icon: Icons.inventory_2_rounded, label: 'Inventory', route: 'inventory'),
    NavItem(icon: Icons.shopping_cart_rounded, label: 'Purchases', route: 'purchases'),
    NavItem(icon: Icons.factory_rounded, label: 'Suppliers', route: 'suppliers'),
    NavItem(icon: Icons.people_rounded, label: 'Customers', route: 'customers'),
    NavItem(icon: Icons.receipt_rounded, label: 'Invoicing', route: 'invoicing'),
    NavItem(icon: Icons.swap_horiz_rounded, label: 'Stock Transfers', route: 'stock-transfers'),
  ]),
  NavGroup(label: 'Finance', items: [
    NavItem(icon: Icons.account_balance_rounded, label: 'Accounting', route: 'accounting'),
    NavItem(icon: Icons.account_balance_wallet_rounded, label: 'Cash & Bank', route: 'cash-bank'),
    NavItem(icon: Icons.assessment_rounded, label: 'Reports', route: 'reports'),
    NavItem(icon: Icons.payments_rounded, label: 'Billing', route: 'billing'),
    NavItem(icon: Icons.account_tree_rounded, label: 'Budgets', route: 'budgets'),
    NavItem(icon: Icons.layers_rounded, label: 'Cost Centers', route: 'cost-centers'),
    NavItem(icon: Icons.balance_rounded, label: 'Bank Reconciliation', route: 'bank-reconciliation'),
    NavItem(icon: Icons.gavel_rounded, label: 'Tax Compliance', route: 'tax-compliance'),
    NavItem(icon: Icons.history_rounded, label: 'Audit Trail', route: 'audit-trail'),
  ]),
  NavGroup(label: 'Manufacturing', items: [
    NavItem(icon: Icons.precision_manufacturing_rounded, label: 'Manufacturing', route: 'manufacturing'),
    NavItem(icon: Icons.handyman_rounded, label: 'Work Centers', route: 'manufacturing/work-centers'),
    NavItem(icon: Icons.list_alt_rounded, label: 'BOMs', route: 'manufacturing/boms'),
    NavItem(icon: Icons.route_rounded, label: 'Routings', route: 'manufacturing/routings'),
    NavItem(icon: Icons.assignment_rounded, label: 'Work Orders', route: 'manufacturing/work-orders'),
    NavItem(icon: Icons.batch_prediction_rounded, label: 'Batch Records', route: 'manufacturing/batch-records'),
    NavItem(icon: Icons.precision_manufacturing_rounded, label: 'MRP', route: 'manufacturing/mrp'),
    NavItem(icon: Icons.speed_rounded, label: 'OEE & KPI', route: 'manufacturing/oee-kpi'),
    NavItem(icon: Icons.assignment_turned_in_rounded, label: 'QMS', route: 'manufacturing/qms'),
    NavItem(icon: Icons.verified_rounded, label: 'ISO Compliance', route: 'manufacturing/iso-compliance'),
    NavItem(icon: Icons.inventory_rounded, label: 'GRNs', route: 'manufacturing/grns'),
    NavItem(icon: Icons.outbond_rounded, label: 'GDNs', route: 'manufacturing/gdns'),
    NavItem(icon: Icons.credit_card_rounded, label: 'Cost Cards', route: 'manufacturing/standard-cost-cards'),
    NavItem(icon: Icons.receipt_long_rounded, label: 'IRD Compliance', route: 'manufacturing/ird-compliance'),
    NavItem(icon: Icons.task_alt_rounded, label: 'Approval', route: 'manufacturing/approval-workflow'),
    NavItem(icon: Icons.calculate_rounded, label: 'Costing Engine', route: 'manufacturing/costing-engine'),
  ]),
  NavGroup(label: 'Admin', items: [
    NavItem(icon: Icons.group_rounded, label: 'Team', route: 'team'),
    NavItem(icon: Icons.notifications_rounded, label: 'Notifications', route: 'notifications'),
    NavItem(icon: Icons.alarm_rounded, label: 'Reminders', route: 'reminders'),
    NavItem(icon: Icons.settings_rounded, label: 'Settings', route: 'settings'),
    NavItem(icon: Icons.security_rounded, label: 'Security', route: 'settings/security'),
    NavItem(icon: Icons.integration_instructions_rounded, label: 'Integrations', route: 'settings/integrations'),
  ]),
  NavGroup(label: 'Extend', items: [
    NavItem(icon: Icons.apps_rounded, label: 'Plugins Marketplace', route: 'plugins-marketplace'),
    NavItem(icon: Icons.help_rounded, label: 'Guide', route: 'guide'),
  ]),
];

const kBottomNavItems = [
  NavItem(icon: Icons.grid_view_rounded, label: 'Dashboard', route: 'dashboard'),
  NavItem(icon: Icons.people_rounded, label: 'Parties', route: 'parties'),
  NavItem(icon: Icons.inventory_2_rounded, label: 'Stock', route: 'inventory'),
  NavItem(icon: Icons.more_horiz, label: 'More', route: 'more'),
];
