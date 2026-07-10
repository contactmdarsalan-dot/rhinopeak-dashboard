import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class AdvisorScreen extends ConsumerStatefulWidget {
  const AdvisorScreen({super.key});

  @override
  ConsumerState<AdvisorScreen> createState() => _AdvisorScreenState();
}

class _AdvisorScreenState extends ConsumerState<AdvisorScreen> {
  @override
  Widget build(BuildContext context) {
    final state = ref.watch(appControllerProvider);
    final bootstrap = state.bootstrap;
    final scheme = Theme.of(context).colorScheme;

    if (bootstrap == null) {
      return RpPage(
        title: tr(ref, 'aiAssistant'),
        child: const Center(child: CircularProgressIndicator()),
      );
    }

    final monthlyRev = bootstrap.monthlyRevenue;
    final lowStock = bootstrap.lowStockCount;
    final creditAmt = bootstrap.creditDue;
    final totalSales = bootstrap.sales.length;

    final tips = [
      _TipData(
        icon: Icons.lightbulb_outline_rounded,
        title: tr(ref, 'revenueLabel'),
        subtitle: monthlyRev > 0
            ? '${tr(ref, 'monthlyRevenue')}: ${money(monthlyRev)}'
            : tr(ref, 'emptySales'),
        color: AppTheme.primary,
      ),
      _TipData(
        icon: Icons.inventory_2_outlined,
        title: tr(ref, 'inventory'),
        subtitle: lowStock > 0
            ? '${lowStock} ${tr(ref, 'products')} ${tr(ref, 'lowStock').toLowerCase()}'
            : tr(ref, 'emptyStock'),
        color: lowStock > 0 ? AppTheme.warning : AppTheme.success,
      ),
      _TipData(
        icon: Icons.account_balance_wallet_outlined,
        title: tr(ref, 'creditDue'),
        subtitle: creditAmt > 0
            ? '${money(creditAmt)} ${tr(ref, 'creditDue').toLowerCase()}'
            : tr(ref, 'emptySales'),
        color: AppTheme.info,
      ),
    ];

    return RpPage(
      title: tr(ref, 'aiAssistant'),
      subtitle: tr(ref, 'biAnalytics'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'revenueLabel'),
              icon: Icons.trending_up_rounded,
              subtitle: tr(ref, 'currentPeriod'),
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: StatTile(
                        label: tr(ref, 'monthlyRevenue'),
                        value: money(monthlyRev),
                        tone: 'success',
                      ),
                    ),
                    const SizedBox(width: AppTheme.spSm),
                    Expanded(
                      child: StatTile(
                        label: tr(ref, 'totalItems'),
                        value: totalSales.toString(),
                        tone: 'info',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppTheme.spSm),
                Row(
                  children: [
                    Expanded(
                      child: StatTile(
                        label: tr(ref, 'creditDue'),
                        value: money(creditAmt),
                        tone: creditAmt > 0 ? 'warning' : 'neutral',
                      ),
                    ),
                    const SizedBox(width: AppTheme.spSm),
                    Expanded(
                      child: StatTile(
                        label: tr(ref, 'lowStock'),
                        value: lowStock.toString(),
                        tone: lowStock > 0 ? 'danger' : 'success',
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'aiAssistantHelp')),
          const SizedBox(height: AppTheme.spSm),
          ...tips.map((tip) => Padding(
            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
            child: _TipCard(tip: tip),
          )),
          const SizedBox(height: AppTheme.spLg),
          RpPanel(
            header: RpPanelHeader(
              title: tr(ref, 'profitMargin'),
              icon: Icons.auto_awesome_rounded,
              subtitle: tr(ref, 'biAnalyticsHelp'),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr(ref, 'assistantWelcome'),
                  style: TextStyle(
                    fontSize: 13,
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.85),
                    height: 1.45,
                  ),
                ),
                const SizedBox(height: AppTheme.spLg),
                RpButton(
                  label: tr(ref, 'openAssistant'),
                  icon: Icons.auto_awesome_rounded,
                  expanded: true,
                  onPressed: () {},
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TipData {
  const _TipData({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.color,
  });
  final IconData icon;
  final String title;
  final String subtitle;
  final Color color;
}

class _TipCard extends StatelessWidget {
  const _TipCard({required this.tip});
  final _TipData tip;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Container(
      padding: const EdgeInsets.all(AppTheme.spLg),
      decoration: BoxDecoration(
        color: tip.color.withValues(alpha: 0.06),
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(color: tip.color.withValues(alpha: 0.15)),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: tip.color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(AppTheme.radiusMd),
            ),
            child: Icon(tip.icon, size: 20, color: tip.color),
          ),
          const SizedBox(width: AppTheme.spMd),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tip.title,
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
                ),
                const SizedBox(height: 2),
                Text(
                  tip.subtitle,
                  style: TextStyle(
                    fontSize: 12,
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
