import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class BillingScreen extends ConsumerWidget {
  const BillingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final plan = bootstrap?.plan ?? 'free';
    final cycle = bootstrap?.billingCycle ?? 'monthly';
    final trialEnd = bootstrap?.trialEndsAt ?? '';
    final history = bootstrap?.billingHistory ?? const [];

    return RpPage(
      title: tr(ref, 'billing'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _PlanCard(plan: plan, cycle: cycle, trialEnd: trialEnd),
          const SizedBox(height: AppTheme.spLg),
          RpButton(
            label: tr(ref, 'upgradePlan'),
            icon: Icons.arrow_upward_rounded,
            expanded: true,
            onPressed: () {},
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'billingHistory')),
          const SizedBox(height: AppTheme.spSm),
          if (history.isEmpty)
            EmptyState(
              icon: Icons.history_rounded,
              title: tr(ref, 'emptyBillingHistory'),
            )
          else
            ...List.generate(history.length, (i) {
              final item = history[i];
              return Padding(
                padding: EdgeInsets.only(bottom: i < history.length - 1 ? AppTheme.spSm : 0),
                child: _BillingHistoryCard(item: item),
              );
            }),
        ],
      ),
    );
  }
}

class _PlanCard extends StatelessWidget {
  const _PlanCard({required this.plan, required this.cycle, required this.trialEnd});
  final String plan;
  final String cycle;
  final String trialEnd;

  @override
  Widget build(BuildContext context) {
    final isTrial = trialEnd.isNotEmpty;
    final trialDate = isTrial ? shortDate(trialEnd) : '';

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(AppTheme.spLg),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [AppTheme.primary, AppTheme.accentStrong],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(8)),
            child: const Icon(Icons.workspace_premium_rounded, size: 20, color: Colors.white),
          ),
          const SizedBox(width: AppTheme.spMd),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(plan.toUpperCase(), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 18, letterSpacing: 1)),
              Text(cycle.toUpperCase(), style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 12, fontWeight: FontWeight.w600)),
            ]),
          ),
          if (isTrial)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(99)),
              child: Text('TRIAL', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
            ),
        ]),
        if (isTrial) ...[
          const SizedBox(height: AppTheme.spMd),
          Text('Trial ends $trialDate', style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 12)),
        ],
      ]),
    );
  }
}

class _BillingHistoryCard extends ConsumerWidget {
  const _BillingHistoryCard({required this.item});
  final Map<String, dynamic> item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final planName = item['plan']?.toString() ?? '';
    final amount = num.tryParse(item['amount']?.toString() ?? '') ?? 0;
    final date = item['date']?.toString() ?? '';
    final status = item['status']?.toString() ?? '';

    return RpCard(child: Row(children: [
      Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(color: scheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(8)),
        child: const Icon(Icons.receipt_rounded, size: 18, color: AppTheme.primary),
      ),
      const SizedBox(width: AppTheme.spMd),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(trValue(ref, planName), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          const SizedBox(height: 2),
          Text(shortDate(date), style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
        ]),
      ),
      Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
        AmountText(amount.toDouble(), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
        const SizedBox(height: 2),
        StatusBadge(status: trValue(ref, status)),
      ]),
    ]));
  }
}
