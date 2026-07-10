import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/rp_widgets.dart';
import '../../home/presentation/assistant_chat_sheet.dart';
import '../../home/presentation/notifications_screen.dart';
import '../../inventory/presentation/inventory_screen.dart';
import '../../purchases/presentation/purchases_screen.dart';
import '../../quick_add/presentation/quick_add_screen.dart';
import '../../quick_add/presentation/scan_bill_screen.dart';
import '../../reports/presentation/reports_screen.dart';
import '../../sales/presentation/sales_screen.dart';

class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key});

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  @override
  Widget build(BuildContext context) {
    final state = ref.watch(appControllerProvider);
    final bootstrap = state.bootstrap;

    if (state.initializing || state.loading && bootstrap == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (bootstrap == null) {
      return RpPage(
        title: tr(ref, 'dashboard'),
        child: EmptyState(
          icon: Icons.cloud_off_rounded,
          title: tr(ref, 'offlineReady'),
          subtitle: tr(ref, 'dbOnline'),
        ),
      );
    }

    final recentSales = bootstrap.sales.take(5).toList();

    return RpPage(
      title: tr(ref, 'dashboard'),
      action: IconButton(
        onPressed: () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const NotificationsScreen()),
          );
        },
        icon: const Icon(Icons.notifications_none_rounded),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _WelcomeCard(bootstrap: bootstrap),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'dailyOperations')),
          const SizedBox(height: AppTheme.spSm),
          QuickActionGrid(
            actions: [
              QuickAction(
                icon: Icons.add_shopping_cart_rounded,
                label: tr(ref, 'addSale'),
                color: AppTheme.primary,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const QuickAddScreen()),
                  );
                },
              ),
              QuickAction(
                icon: Icons.money_off_rounded,
                label: tr(ref, 'addExpense'),
                color: AppTheme.warning,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const QuickAddScreen()),
                  );
                },
              ),
              QuickAction(
                icon: Icons.inventory_2_rounded,
                label: tr(ref, 'addStock'),
                color: AppTheme.accent,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const InventoryScreen()),
                  );
                },
              ),
              QuickAction(
                icon: Icons.document_scanner_rounded,
                label: tr(ref, 'scanBill'),
                color: AppTheme.info,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const ScanBillScreen()),
                  );
                },
              ),
              QuickAction(
                icon: Icons.people_outline_rounded,
                label: tr(ref, 'customers'),
                color: AppTheme.success,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const SalesScreen()),
                  );
                },
              ),
              QuickAction(
                icon: Icons.local_shipping_outlined,
                label: tr(ref, 'suppliers'),
                color: AppTheme.accentCyan,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const PurchasesScreen()),
                  );
                },
              ),
              QuickAction(
                icon: Icons.inventory_outlined,
                label: tr(ref, 'inventory'),
                color: AppTheme.primary,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const InventoryScreen()),
                  );
                },
              ),
              QuickAction(
                icon: Icons.bar_chart_rounded,
                label: tr(ref, 'reports'),
                color: AppTheme.info,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const ReportsScreen()),
                  );
                },
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          Row(
            children: [
              Expanded(
                child: KpiCard(
                  label: tr(ref, 'todayRevenue'),
                  value: money(bootstrap.todayRevenue),
                  icon: Icons.payments_outlined,
                  trend: bootstrap.todayRevenue > 0 ? 'up' : null,
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: KpiCard(
                  label: tr(ref, 'monthlyRevenue'),
                  value: money(bootstrap.monthlyRevenue),
                  icon: Icons.trending_up_rounded,
                  trend: 'up',
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spSm),
          Row(
            children: [
              Expanded(
                child: KpiCard(
                  label: tr(ref, 'creditDue'),
                  value: money(bootstrap.creditDue),
                  icon: Icons.account_balance_wallet_outlined,
                  trend: bootstrap.creditDue > 0 ? 'down' : null,
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: KpiCard(
                  label: tr(ref, 'lowStock'),
                  value: bootstrap.lowStockCount.toString(),
                  icon: Icons.warning_amber_outlined,
                  trend: bootstrap.lowStockCount > 0 ? 'down' : null,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'sales'),
              icon: Icons.receipt_long_outlined,
            ),
            child: recentSales.isEmpty
                ? EmptyState(
                    icon: Icons.inbox_outlined,
                    title: tr(ref, 'emptySales'),
                  )
                : Column(
                    children: recentSales.map((sale) {
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                          onTap: () {},
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: AppTheme.spSm,
                              vertical: AppTheme.spXs,
                            ),
                            child: Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(8),
                                  decoration: BoxDecoration(
                                    color: AppTheme.success.withValues(alpha: 0.08),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(
                                    Icons.shopping_cart_outlined,
                                    size: 14,
                                    color: AppTheme.success,
                                  ),
                                ),
                                const SizedBox(width: AppTheme.spMd),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        trValue(ref, sale.customer),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: 13,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        shortDate(sale.date),
                                        style: TextStyle(
                                          fontSize: 11,
                                          color: Theme.of(context)
                                              .colorScheme
                                              .onSurfaceVariant,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                Text(
                                  money(sale.amount),
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 14,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
          ),
          const SizedBox(height: AppTheme.spLg),
          RpButton(
            label: tr(ref, 'aiAssistant'),
            icon: Icons.auto_awesome_rounded,
            expanded: true,
            onPressed: () {
              showModalBottomSheet<void>(
                context: context,
                isScrollControlled: true,
                useSafeArea: true,
                backgroundColor: Colors.transparent,
                builder: (_) => const AssistantChatSheet(),
              );
            },
          ),
          const SizedBox(height: AppTheme.sp4xl * 2),
        ],
      ),
    );
  }
}

class _WelcomeCard extends ConsumerWidget {
  const _WelcomeCard({required this.bootstrap});

  final BootstrapData bootstrap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [AppTheme.primary, AppTheme.accentStrong],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: scheme.primary.withValues(alpha: isDark ? 0.4 : 0.2),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: Stack(
          children: [
            Positioned(
              right: -20,
              bottom: -20,
              child: Icon(
                Icons.terrain_outlined,
                size: 140,
                color: Colors.white.withValues(alpha: 0.12),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                bootstrap.settings.businessName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 22,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.5,
                                ),
                              ),
                            ),
                            const SizedBox(width: AppTheme.spSm),
                            const Icon(
                              Icons.verified,
                              color: Colors.white,
                              size: 18,
                            ),
                          ],
                        ),
                        const SizedBox(height: AppTheme.spXs + 2),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(30),
                          ),
                          child: Text(
                            '${bootstrap.plan.toUpperCase()} - ${tr(ref, 'offlineReady')}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.1,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
