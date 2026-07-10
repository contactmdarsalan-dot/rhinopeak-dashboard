import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class ReportsScreen extends ConsumerWidget {
  const ReportsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final reports = bootstrap?.reports ?? const [];

    final totalSales = bootstrap?.monthlyRevenue ?? 0;
    final totalExpenses = bootstrap?.expenseTotal ?? 0;
    final profit = totalSales - totalExpenses;
    final pending = reports.where((r) => (r['status']?.toString() ?? '').toLowerCase() == 'pending').length;

    return RpPage(
      title: tr(ref, 'reports'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: StatTile(
                  label: tr(ref, 'totalSales'),
                  value: money(totalSales),
                  tone: 'success',
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: StatTile(
                  label: tr(ref, 'totalExpenses'),
                  value: money(totalExpenses),
                  tone: 'danger',
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spSm),
          Row(
            children: [
              Expanded(
                child: StatTile(
                  label: tr(ref, 'profit'),
                  value: money(profit),
                  tone: profit >= 0 ? 'success' : 'danger',
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: StatTile(
                  label: tr(ref, 'pending'),
                  value: '$pending',
                  tone: 'warning',
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'generatedReports')),
          const SizedBox(height: AppTheme.spSm),
          if (reports.isEmpty)
            EmptyState(
              icon: Icons.description_outlined,
              title: tr(ref, 'emptyReports'),
              subtitle: tr(ref, 'generateReportHint'),
              action: RpButton(
                label: tr(ref, 'generateReport'),
                icon: Icons.add_rounded,
                onPressed: () {},
              ),
            )
          else
            ...List.generate(reports.length, (i) {
              final r = reports[i];
              return Padding(
                padding: EdgeInsets.only(bottom: i < reports.length - 1 ? AppTheme.spSm : 0),
                child: _ReportCard(report: r),
              );
            }),
        ],
      ),
    );
  }
}

class _ReportCard extends ConsumerWidget {
  const _ReportCard({required this.report});
  final Map<String, dynamic> report;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final type = report['type']?.toString() ?? '';
    final title = report['title']?.toString() ?? type;
    final status = report['status']?.toString() ?? 'Draft';
    final createdAt = report['createdAt']?.toString() ?? '';

    IconData icon;
    switch (type.toLowerCase()) {
      case 'executive':
        icon = Icons.dashboard_rounded;
        break;
      case 'sales':
        icon = Icons.trending_up_rounded;
        break;
      case 'inventory':
        icon = Icons.inventory_2_rounded;
        break;
      case 'accounting':
        icon = Icons.account_balance_rounded;
        break;
      case 'tax':
        icon = Icons.receipt_long_rounded;
        break;
      default:
        icon = Icons.description_outlined;
    }

    return RpCard(child: Row(children: [
      Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: scheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(AppTheme.radiusMd)),
        child: Icon(icon, size: 20, color: scheme.primary),
      ),
      const SizedBox(width: AppTheme.spMd),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(trValue(ref, title), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          const SizedBox(height: 2),
          Text(shortDate(createdAt), style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
        ]),
      ),
      StatusBadge(status: trValue(ref, status)),
    ]));
  }
}
