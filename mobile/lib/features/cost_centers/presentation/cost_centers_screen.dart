import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class CostCentersScreen extends ConsumerWidget {
  const CostCentersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final centers = bootstrap?.expenseCategories ?? <String>[];
    final costCenterList = centers.map((name) => {
          'name': name,
          'department': name,
          'budget': 0,
        }).toList();

    return RpPage(
      title: tr(ref, 'costCenters'),
      child: costCenterList.isEmpty
          ? EmptyState(
              icon: Icons.business_outlined,
              title: tr(ref, 'emptyCostCenters'),
              subtitle: tr(ref, 'createCostCenterHint'),
              action: RpButton(
                label: tr(ref, 'addCostCenter'),
                icon: Icons.add_rounded,
                onPressed: () {},
              ),
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: List.generate(costCenterList.length, (i) {
                final c = costCenterList[i];
                return Padding(
                  padding: EdgeInsets.only(bottom: i < costCenterList.length - 1 ? AppTheme.spSm : 0),
                  child: _CostCenterCard(center: c),
                );
              }),
            ),
    );
  }
}

class _CostCenterCard extends ConsumerWidget {
  const _CostCenterCard({required this.center});
  final Map<String, dynamic> center;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final name = center['name']?.toString() ?? '';
    final department = center['department']?.toString() ?? '';
    final budget = num.tryParse(center['budget']?.toString() ?? '') ?? 0;

    return RpCard(
      onTap: () {},
      child: Row(children: [
        Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: AppTheme.accent.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(AppTheme.radiusMd)),
          child: const Icon(Icons.business_rounded, size: 18, color: AppTheme.accent),
        ),
        const SizedBox(width: AppTheme.spMd),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(trValue(ref, name), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
            const SizedBox(height: 2),
            Text(department, style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant)),
          ]),
        ),
        if (budget > 0)
          AmountText(budget.toDouble(), style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: scheme.onSurface)),
      ]),
    );
  }
}
