import 'dart:async';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app/navigation/nav_items.dart';
import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../services/biometric_service.dart';
import '../../../services/deep_link_service.dart';
import '../../../services/push_notification_service.dart';
import '../../../shared/widgets/rp_widgets.dart';
import '../../dashboard/presentation/dashboard_screen.dart';
import '../../inventory/presentation/inventory_screen.dart';
import '../../more/presentation/more_screen.dart';
import '../../settings/presentation/settings_screen.dart';
import '../../sales/presentation/sales_screen.dart';
import '../../expenses/presentation/expenses_screen.dart';
import '../../analytics/presentation/analytics_screen.dart';
import '../../ai_chat/presentation/ai_chat_screen.dart';
import '../../advisor/presentation/advisor_screen.dart';
import '../../documents/presentation/documents_screen.dart';
import '../../quick_add/presentation/scan_bill_screen.dart';
import '../../pos/presentation/pos_screen.dart';
import '../../purchases/presentation/purchases_screen.dart';
import '../../suppliers/presentation/suppliers_screen.dart';
import '../../customers/presentation/customers_screen.dart';
import '../../invoicing/presentation/invoicing_screen.dart';
import '../../stock_transfers/presentation/stock_transfers_screen.dart';
import '../../accounting/presentation/accounting_screen.dart';
import '../../cash_bank/presentation/cash_bank_screen.dart';
import '../../reports/presentation/reports_screen.dart';
import '../../billing/presentation/billing_screen.dart';
import '../../budgets/presentation/budgets_screen.dart';
import '../../cost_centers/presentation/cost_centers_screen.dart';
import '../../bank_reconciliation/presentation/bank_reconciliation_screen.dart';
import '../../tax_compliance/presentation/tax_compliance_screen.dart';
import '../../audit_trail/presentation/audit_trail_screen.dart';
import '../../manufacturing/presentation/manufacturing_screen.dart';
import '../../manufacturing/presentation/work_centers_screen.dart';
import '../../manufacturing/presentation/boms_screen.dart';
import '../../manufacturing/presentation/routings_screen.dart';
import '../../manufacturing/presentation/work_orders_screen.dart';
import '../../manufacturing/presentation/batch_records_screen.dart';
import '../../manufacturing/presentation/mrp_screen.dart';
import '../../manufacturing/presentation/oee_kpi_screen.dart';
import '../../manufacturing/presentation/qms_screen.dart';
import '../../manufacturing/presentation/iso_compliance_screen.dart';
import '../../manufacturing/presentation/grns_screen.dart';
import '../../manufacturing/presentation/gdns_screen.dart';
import '../../manufacturing/presentation/standard_cost_cards_screen.dart';
import '../../manufacturing/presentation/ird_compliance_screen.dart';
import '../../manufacturing/presentation/approval_workflow_screen.dart';
import '../../manufacturing/presentation/costing_engine_screen.dart';
import '../../team/presentation/team_screen.dart';
import '../../home/presentation/notifications_screen.dart';
import '../../reminders/presentation/reminders_screen.dart';
import '../../settings/presentation/security_screen.dart';
import '../../settings/presentation/integrations_screen.dart';
import '../../plugins/presentation/plugins_marketplace_screen.dart';
import '../../guide/presentation/guide_screen.dart';

class AppShell extends ConsumerStatefulWidget {
  const AppShell({super.key});
  @override
  ConsumerState<AppShell> createState() => _AppShellState();
}

class _AppShellState extends ConsumerState<AppShell> with WidgetsBindingObserver {
  int _currentTab = 0;
  String _currentRoute = 'dashboard';
  bool _biometricLocked = false;
  bool _biometricPrompted = false;
  final _pageKeys = <String, GlobalKey<NavigatorState>>{};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    deepLinkService.addHandler(_handleDeepLink);
    pushNotificationService.addHandler(_handleNotification);
    pushNotificationService.addTokenHandler(_handlePushToken);
    WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(_initializeApp()));
    for (final group in kNavGroups) {
      for (final item in group.items) {
        _pageKeys[item.route] = GlobalKey<NavigatorState>();
      }
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    deepLinkService.removeHandler(_handleDeepLink);
    pushNotificationService.removeHandler(_handleNotification);
    pushNotificationService.removeTokenHandler(_handlePushToken);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && !_biometricPrompted) {
      unawaited(_checkBiometricLock());
    }
  }

  Future<void> _initializeApp() async {
    await pushNotificationService.requestPermission();
    if (!mounted) return;
    await ref.read(appControllerProvider.notifier).registerCurrentPushToken();
    if (!mounted) return;
    await _checkBiometricLock();
  }

  Future<void> _checkBiometricLock() async {
    if (_biometricPrompted) return;
    final capability = await biometricService.checkCapability();
    if (!mounted) return;
    if (capability.canAuthenticate) {
      _biometricPrompted = true;
      setState(() => _biometricLocked = true);
      final ok = await biometricService.authenticate(reason: 'Unlock RhinoKhata');
      if (!mounted) return;
      setState(() => _biometricLocked = !ok);
    }
  }

  void _handlePushToken(String _) => ref.read(appControllerProvider.notifier).registerCurrentPushToken();

  void _handleNotification(Map<String, dynamic> payload) {
    final link = payload['link']?.toString() ?? payload['deepLink']?.toString();
    if (link == null || link.isEmpty) return;
    final uri = Uri.tryParse(link);
    if (uri != null) _handleDeepLink(uri);
  }

  void _handleDeepLink(Uri uri) {
    final segments = uri.pathSegments.map((p) => p.toLowerCase()).toList();
    if (segments.isEmpty) return;
    _navigateTo(segments.join('/'));
  }

  void _navigateTo(String route) {
    setState(() {
      _currentRoute = route;
      _currentTab = _tabIndexForRoute(route) ?? _currentTab;
    });
  }

  int? _tabIndexForRoute(String route) {
    if (route == 'dashboard') return 0;
    if (route == 'parties' || route == 'customers' || route == 'suppliers') return 1;
    if (route == 'inventory' || route == 'stock') return 2;
    if (route == 'more' || route == 'settings') return 3;
    return null;
  }

  void _showNavigationDrawer() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Drawer(
        width: MediaQuery.of(context).size.width * 0.85,
        child: _NavigationDrawerContent(
          currentRoute: _currentRoute,
          onNavigate: (route) {
            Navigator.of(context).pop();
            setState(() {
              _currentRoute = route;
              _currentTab = _tabIndexForRoute(route) ?? 0;
            });
            _pushScreen(route);
          },
        ),
      ),
    );
  }

  void _pushScreen(String route) {
    final screen = _screenForRoute(route);
    if (screen != null) {
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => screen));
    }
  }

  Widget? _screenForRoute(String route) {
    switch (route) {
      case 'dashboard': return const DashboardScreen();
      case 'sales': return const SalesScreen();
      case 'expenses': return const ExpensesScreen();
      case 'analytics': return const AnalyticsScreen();
      case 'ai-chat': return const AiChatScreen();
      case 'advisor': return const AdvisorScreen();
      case 'documents': return const DocumentsScreen();
      case 'scan-bill': return const ScanBillScreen();
      case 'pos': return const PosScreen();
      case 'inventory': return const InventoryScreen();
      case 'purchases': return const PurchasesScreen();
      case 'suppliers': return const SuppliersScreen();
      case 'customers': return const CustomersScreen();
      case 'invoicing': return const InvoicingScreen();
      case 'stock-transfers': return const StockTransfersScreen();
      case 'accounting': return const AccountingScreen();
      case 'cash-bank': return const CashBankScreen();
      case 'reports': return const ReportsScreen();
      case 'billing': return const BillingScreen();
      case 'budgets': return const BudgetsScreen();
      case 'cost-centers': return const CostCentersScreen();
      case 'bank-reconciliation': return const BankReconciliationScreen();
      case 'tax-compliance': return const TaxComplianceScreen();
      case 'audit-trail': return const AuditTrailScreen();
      case 'manufacturing': return const ManufacturingScreen();
      case 'manufacturing/work-centers': return const WorkCentersScreen();
      case 'manufacturing/boms': return const BomsScreen();
      case 'manufacturing/routings': return const RoutingsScreen();
      case 'manufacturing/work-orders': return const WorkOrdersScreen();
      case 'manufacturing/batch-records': return const BatchRecordsScreen();
      case 'manufacturing/mrp': return const MrpScreen();
      case 'manufacturing/oee-kpi': return const OeeKpiScreen();
      case 'manufacturing/qms': return const QmsScreen();
      case 'manufacturing/iso-compliance': return const IsoComplianceScreen();
      case 'manufacturing/grns': return const GrnsScreen();
      case 'manufacturing/gdns': return const GdnsScreen();
      case 'manufacturing/standard-cost-cards': return const StandardCostCardsScreen();
      case 'manufacturing/ird-compliance': return const IrdComplianceScreen();
      case 'manufacturing/approval-workflow': return const ApprovalWorkflowScreen();
      case 'manufacturing/costing-engine': return const CostingEngineScreen();
      case 'team': return const TeamScreen();
      case 'notifications': return const NotificationsScreen();
      case 'reminders': return const RemindersScreen();
      case 'settings': return const SettingsScreen();
      case 'settings/security': return const SecurityScreen();
      case 'settings/integrations': return const IntegrationsScreen();
      case 'plugins-marketplace': return const PluginsMarketplaceScreen();
      case 'guide': return const GuideScreen();
      default: return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(appControllerProvider.select((s) => s.error), (_, next) {
      if (next == null) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(next)));
    });

    final pages = <Widget>[
      _pageShell('dashboard', const DashboardScreen()),
      _pageShell('parties', const SuppliersScreen()),
      _pageShell('inventory', const InventoryScreen()),
      _pageShell('more', MoreScreen(
        onOpenSettings: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const SettingsScreen()),
        ),
      )),
    ];

    return Stack(
      children: [
        Scaffold(
          extendBody: true,
          body: IndexedStack(index: _currentTab, children: pages),
          bottomNavigationBar: _MobileBottomNav(
            currentIndex: _currentTab,
            onTap: (i) {
              if (i == 4) {
                _showNavigationDrawer();
              } else {
                setState(() => _currentTab = i);
              }
            },
          ),
        ),
        if (_biometricLocked)
          Container(
            color: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF03140F) : AppTheme.bgPrimary,
            child: SafeArea(
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(32),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(
                          color: Theme.of(context).colorScheme.primary.withValues(alpha: 0.12),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.fingerprint_rounded, size: 48, color: AppTheme.primary),
                      ),
                      const SizedBox(height: 24),
                      Text('RhinoKhata Locked', style: TextStyle(fontSize: AppTheme.fs3xl, fontWeight: FontWeight.w900, color: Theme.of(context).colorScheme.onSurface)),
                      const SizedBox(height: 8),
                      Text('Authenticate to access the app', style: TextStyle(fontSize: AppTheme.fsMd, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                      const SizedBox(height: 32),
                      FilledButton.icon(
                        onPressed: () => unawaited(_checkBiometricLock()),
                        icon: const Icon(Icons.fingerprint_rounded),
                        label: const Text('Unlock'),
                        style: FilledButton.styleFrom(
                          minimumSize: const Size(200, 48),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl)),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _pageShell(String route, Widget child) {
    return Navigator(
      key: _pageKeys[route]!,
      onGenerateRoute: (_) => MaterialPageRoute(builder: (_) => child),
    );
  }
}

class _MobileBottomNav extends ConsumerWidget {
  const _MobileBottomNav({required this.currentIndex, required this.onTap});
  final int currentIndex;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final items = [
      _NavItem(icon: Icons.grid_view_rounded, label: tr(ref, 'dashboard')),
      _NavItem(icon: Icons.people_outline_rounded, label: tr(ref, 'parties')),
      _NavItem(icon: Icons.inventory_2_outlined, label: tr(ref, 'inventory')),
      _NavItem(icon: Icons.more_horiz, label: tr(ref, 'more')),
      _NavItem(icon: Icons.menu_rounded, label: 'Menu'),
    ];

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(32),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
          child: Container(
            height: 72,
            padding: const EdgeInsets.symmetric(horizontal: 8),
            decoration: BoxDecoration(
              color: scheme.surface.withValues(alpha: isDark ? 0.9 : 0.85),
              borderRadius: BorderRadius.circular(32),
              border: Border.all(color: scheme.outline.withValues(alpha: isDark ? 0.15 : 0.3)),
              boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: isDark ? 0.35 : 0.12), blurRadius: 28, offset: const Offset(0, 8))],
            ),
            child: Row(children: [
              for (var i = 0; i < items.length; i++)
                Expanded(
                  child: _NavButton(
                    item: items[i],
                    selected: i == currentIndex,
                    isMenu: i == 4,
                    onTap: () => onTap(i),
                  ),
                ),
            ]),
          ),
        ),
      ),
    );
  }
}

class _NavButton extends StatelessWidget {
  const _NavButton({required this.item, required this.selected, required this.onTap, this.isMenu = false});
  final _NavItem item;
  final bool selected;
  final VoidCallback onTap;
  final bool isMenu;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final activeColor = scheme.primary;
    final inactiveColor = scheme.onSurfaceVariant.withValues(alpha: 0.6);
    final color = selected ? activeColor : inactiveColor;

    return Semantics(
      button: true, selected: selected, label: item.label,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: Center(
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              width: 44, height: 36,
              decoration: BoxDecoration(
                color: isMenu ? activeColor.withValues(alpha: 0.1) : (selected ? activeColor.withValues(alpha: 0.1) : Colors.transparent),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Icon(item.icon, color: color, size: selected ? 22 : 20),
            ),
          ),
        ),
      ),
    );
  }
}

class _NavItem {
  const _NavItem({required this.icon, required this.label});
  final IconData icon;
  final String label;
}

/* ── Navigation Drawer ── */

class _NavigationDrawerContent extends ConsumerWidget {
  const _NavigationDrawerContent({required this.currentRoute, required this.onNavigate});
  final String currentRoute;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      color: isDark ? const Color(0xFF03140F) : AppTheme.bgPrimary,
      child: SafeArea(
        child: Column(children: [
          Container(
            padding: const EdgeInsets.all(AppTheme.spLg),
            decoration: BoxDecoration(
              color: scheme.surface,
              border: Border(bottom: BorderSide(color: scheme.outline.withValues(alpha: 0.2))),
            ),
            child: Row(children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.primary.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(Icons.terrain_rounded, color: scheme.primary, size: 24),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('RhinoKhata', style: TextStyle(fontWeight: FontWeight.w900, fontSize: AppTheme.fs3xl, color: scheme.onSurface)),
                  Text('Business Dashboard', style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant)),
                ]),
              ),
            ]),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(vertical: 8),
              children: [
                for (final group in kNavGroups) ...[
                  Padding(
                    padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spMd, AppTheme.spLg, 4),
                    child: Text(group.label.toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: 1.2, color: scheme.primary)),
                  ),
                  for (final item in group.items)
                    _DrawerItem(
                      icon: item.icon,
                      label: item.label,
                      selected: currentRoute == item.route,
                      onTap: () => onNavigate(item.route),
                    ),
                ],
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(AppTheme.spLg),
            child: SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: () => ref.read(appControllerProvider.notifier).logout(),
                icon: const Icon(Icons.logout_rounded, size: 18),
                label: Text(tr(ref, 'logout')),
                style: OutlinedButton.styleFrom(foregroundColor: AppTheme.danger, side: BorderSide(color: AppTheme.danger.withValues(alpha: 0.3))),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}

class _DrawerItem extends StatelessWidget {
  const _DrawerItem({required this.icon, required this.label, required this.selected, required this.onTap});
  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spSm, vertical: 1),
      child: Material(
        color: selected ? scheme.primary.withValues(alpha: 0.08) : Colors.transparent,
        borderRadius: BorderRadius.circular(AppTheme.radiusMd),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppTheme.radiusMd),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg, vertical: 10),
            child: Row(children: [
              Icon(icon, size: 20, color: selected ? scheme.primary : scheme.onSurfaceVariant),
              const SizedBox(width: 12),
              Text(label, style: TextStyle(fontSize: AppTheme.fsLg, fontWeight: selected ? FontWeight.w700 : FontWeight.w500, color: selected ? scheme.primary : scheme.onSurface)),
            ]),
          ),
        ),
      ),
    );
  }
}
