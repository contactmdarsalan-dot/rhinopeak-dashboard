import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class BankReconciliationScreen extends ConsumerWidget {
  const BankReconciliationScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return RpPage(
      title: tr(ref, 'bankReconciliation'),
      child: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: AppTheme.warning.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppTheme.warning.withValues(alpha: 0.3)),
            ),
            child: Row(
              children: [
                Icon(Icons.construction_rounded, size: 20, color: AppTheme.warning),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Bank reconciliation coming soon.',
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.warning),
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


