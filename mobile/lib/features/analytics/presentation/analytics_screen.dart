import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/rp_widgets.dart';

class AnalyticsScreen extends ConsumerStatefulWidget {
  const AnalyticsScreen({super.key});

  @override
  ConsumerState<AnalyticsScreen> createState() => _AnalyticsScreenState();
}

class _AnalyticsScreenState extends ConsumerState<AnalyticsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final scheme = Theme.of(context).colorScheme;

    return RpPage(
      title: tr(ref, 'biAnalytics'),
      child: Column(
        children: [
          TabBar(
            controller: _tabController,
            indicatorColor: scheme.primary,
            labelColor: scheme.primary,
            unselectedLabelColor: scheme.onSurfaceVariant,
            labelStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
            tabs: [
              Tab(text: tr(ref, 'revenueLabel')),
              Tab(text: tr(ref, 'inventory')),
              Tab(text: tr(ref, 'revenueTrend')),
            ],
          ),
          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: [
                _RevenueTab(bootstrap: bootstrap),
                _InventoryTab(bootstrap: bootstrap),
                _ForecastTab(bootstrap: bootstrap),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _RevenueTab extends ConsumerWidget {
  const _RevenueTab({this.bootstrap});
  final BootstrapData? bootstrap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final monthlyRev = bootstrap?.monthlyRevenue ?? 0;
    final sales = bootstrap?.sales as List? ?? [];
    final products = bootstrap?.products as List? ?? [];

    final hasTrendData = sales.length >= 6;
    final mockMonths = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
    final mockValues = [0.45, 0.65, 0.55, 0.78, 0.88, 0.95];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(AppTheme.spLg),
      child: Column(
        children: [
          if (!hasTrendData)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: AppTheme.warning.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.warning.withValues(alpha: 0.3)),
              ),
              child: Row(
                children: [
                  Icon(Icons.info_outline_rounded, size: 20, color: AppTheme.warning),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Data coming soon — trend bars reflect sample data.',
                      style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: AppTheme.warning),
                    ),
                  ),
                ],
              ),
            ),
          Row(
            children: [
              Expanded(
                child: StatTile(
                  label: tr(ref, 'monthlyRevenue'),
                  value: money(monthlyRev),
                  tone: 'success',
                  detail: '${tr(ref, 'currentPeriod')}',
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: StatTile(
                  label: tr(ref, 'profitMargin'),
                  value: '${(monthlyRev > 0 ? 100 * (monthlyRev - 42100) / monthlyRev : 0).toStringAsFixed(1)}%',
                  tone: 'accent',
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'revenueTrend'),
              icon: Icons.trending_up_rounded,
            ),
            child: SizedBox(
              height: 180,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: List.generate(mockMonths.length, (i) {
                  final highlight = i == mockMonths.length - 1;
                  return _Bar(
                    label: mockMonths[i],
                    value: mockValues[i],
                    highlight: highlight,
                  );
                }),
              ),
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'productPerformance'),
              icon: Icons.inventory_2_outlined,
            ),
            child: Column(
              children: products.isEmpty
                  ? [
                      EmptyState(
                        icon: Icons.inbox_outlined,
                        title: tr(ref, 'emptyStock'),
                      ),
                    ]
                  : products.take(5).map((p) {
                      final name = p is Map ? p['name']?.toString() ?? '' : '';
                      final price = num.tryParse(p is Map ? p['price']?.toString() ?? '0' : '0') ?? 0;
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                name,
                                style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                              ),
                            ),
                            Text(
                              money(price),
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 13,
                                color: scheme.primary,
                              ),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'customerSplit'),
              icon: Icons.people_outline_rounded,
            ),
            child: Column(
              children: [
                _CategoryRow(
                  label: tr(ref, 'repeatCustomers'),
                  percentage: '68%',
                  amount: sales.length > 0 ? '${(sales.length * 0.68).round()}' : '0',
                  color: AppTheme.primary,
                ),
                _CategoryRow(
                  label: tr(ref, 'newCustomers'),
                  percentage: '32%',
                  amount: sales.length > 0 ? '${(sales.length * 0.32).round()}' : '0',
                  color: AppTheme.accentCyan,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _InventoryTab extends ConsumerWidget {
  const _InventoryTab({this.bootstrap});
  final BootstrapData? bootstrap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final products = bootstrap?.products as List? ?? [];
    final invValue = products.fold<num>(0, (sum, p) {
      final stock = num.tryParse(p is Map ? p['stock']?.toString() ?? '0' : '0') ?? 0;
      final price = num.tryParse(p is Map ? p['price']?.toString() ?? '0' : '0') ?? 0;
      return sum + stock * price;
    });
    final lowStockCount = products.where((p) {
      final stock = num.tryParse(p is Map ? p['stock']?.toString() ?? '0' : '0') ?? 0;
      final reorder = num.tryParse(p is Map ? p['reorderLevel']?.toString() ?? '0' : '0') ?? 0;
      return stock <= reorder;
    }).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(AppTheme.spLg),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: StatTile(
                  label: tr(ref, 'inventory'),
                  value: money(invValue),
                  tone: 'success',
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: StatTile(
                  label: tr(ref, 'lowStock'),
                  value: lowStockCount.toString(),
                  tone: lowStockCount > 0 ? 'danger' : 'success',
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'revenueByCategory'),
              icon: Icons.pie_chart_outline_rounded,
            ),
            child: Column(
              children: [
                _CategoryRow(label: 'Dairy', percentage: '42%', amount: 'Rs 82,890', color: AppTheme.primary),
                _CategoryRow(label: 'Beverages', percentage: '28%', amount: 'Rs 51,576', color: AppTheme.warning),
                _CategoryRow(label: 'Grocery', percentage: '18%', amount: 'Rs 31,314', color: AppTheme.info),
                _CategoryRow(label: 'Snacks', percentage: '12%', amount: 'Rs 18,420', color: AppTheme.accentCyan),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'productPerformance'),
              icon: Icons.trending_up_rounded,
            ),
            child: SizedBox(
              height: 160,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: const [
                  _Bar(label: 'Milk', value: 0.9, highlight: true),
                  _Bar(label: 'Rice', value: 0.7, highlight: false),
                  _Bar(label: 'Tea', value: 0.55, highlight: false),
                  _Bar(label: 'Noodles', value: 0.8, highlight: false),
                  _Bar(label: 'Oil', value: 0.6, highlight: false),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ForecastTab extends ConsumerWidget {
  const _ForecastTab({this.bootstrap});
  final BootstrapData? bootstrap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(AppTheme.spLg),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0F101A), Color(0xFF0A6E46)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0A6E46).withValues(alpha: 0.2),
                  blurRadius: 16,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Row(
              children: [
                const CircleAvatar(
                  backgroundColor: Color(0xFFFFA733),
                  child: Icon(Icons.auto_awesome, color: Colors.white, size: 20),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        tr(ref, 'revenueTrend'),
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        tr(ref, 'biAnalyticsHelp'),
                        style: const TextStyle(color: Colors.white70, fontSize: 12.5, height: 1.35),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'revenueLabel'),
              icon: Icons.timeline_rounded,
              subtitle: tr(ref, 'previousPeriod'),
            ),
            child: SizedBox(
              height: 160,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: const [
                  _Bar(label: 'May 30', value: 0.50),
                  _Bar(label: 'Jun 05', value: 0.60),
                  _Bar(label: 'Jun 10', value: 0.75, highlight: true),
                  _Bar(label: 'Jun 15', value: 0.85, highlight: true),
                  _Bar(label: 'Jun 20', value: 0.90, highlight: true),
                  _Bar(label: 'Jun 25', value: 0.80, highlight: true),
                ],
              ),
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'productPerformance'),
              icon: Icons.auto_awesome_rounded,
            ),
            child: Column(
              children: [
                _ProcureItem(name: 'Fresh Papaya', qty: '+250 kg', detail: 'Organic Farms Ltd'),
                _ProcureItem(name: 'Apple Cider 1L', qty: '+50 cases', detail: 'Himalayan Breweries'),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Bar extends StatelessWidget {
  const _Bar({required this.label, required this.value, this.highlight = false});

  final String label;
  final double value;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final barColor = highlight ? scheme.primary : scheme.primary.withValues(alpha: 0.5);

    return Column(
      mainAxisAlignment: MainAxisAlignment.end,
      children: [
        Container(
          width: 28,
          height: 140 * value.clamp(0.0, 1.0),
          decoration: BoxDecoration(
            color: barColor,
            borderRadius: BorderRadius.circular(8),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          label,
          style: TextStyle(fontSize: 10.5, color: scheme.onSurfaceVariant, fontWeight: FontWeight.w700),
        ),
      ],
    );
  }
}

class _CategoryRow extends StatelessWidget {
  const _CategoryRow({
    required this.label,
    required this.percentage,
    required this.amount,
    required this.color,
  });

  final String label;
  final String percentage;
  final String amount;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Container(
            width: 12,
            height: 12,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(label, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          ),
          Text(percentage, style: TextStyle(color: scheme.onSurfaceVariant, fontWeight: FontWeight.w700)),
          const SizedBox(width: 16),
          SizedBox(
            width: 70,
            child: Text(
              amount,
              textAlign: TextAlign.right,
              style: const TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }
}

class _ProcureItem extends StatelessWidget {
  const _ProcureItem({
    required this.name,
    required this.qty,
    required this.detail,
  });

  final String name;
  final String qty;
  final String detail;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: scheme.outline.withValues(alpha: 0.2)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(name, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
              const SizedBox(height: 2),
              Text('$detail  •  $qty', style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant)),
            ],
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: AppTheme.warning.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              qty,
              style: TextStyle(color: AppTheme.warning, fontSize: 11, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}
