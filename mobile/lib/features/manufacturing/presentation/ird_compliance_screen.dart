import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class IrdComplianceScreen extends ConsumerStatefulWidget {
  const IrdComplianceScreen({super.key});

  @override
  ConsumerState<IrdComplianceScreen> createState() => _IrdComplianceScreenState();
}

class _IrdComplianceScreenState extends ConsumerState<IrdComplianceScreen> {
  String _selectedPeriod = '2024-Q4';

  final _periods = ['2024-Q1', '2024-Q2', '2024-Q3', '2024-Q4', '2025-Q1'];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return RpPage(
      title: 'IRD Compliance',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            decoration: BoxDecoration(
              color: scheme.surface,
              borderRadius: BorderRadius.circular(AppTheme.radiusMd),
              border: Border.all(color: scheme.outline.withValues(alpha: 0.4)),
            ),
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                value: _selectedPeriod,
                isExpanded: true,
                items: _periods.map((p) => DropdownMenuItem(value: p, child: Text(p, style: const TextStyle(fontWeight: FontWeight.w600)))).toList(),
                onChanged: (v) => setState(() => _selectedPeriod = v ?? _selectedPeriod),
              ),
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'Sales Summary'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                DetailRow(label: 'Total Sales', value: money(1585000)),
                const Divider(height: 1),
                DetailRow(label: 'Taxable Sales', value: money(1420000)),
                const Divider(height: 1),
                DetailRow(label: 'Non-Taxable Sales', value: money(165000)),
                const Divider(height: 1),
                DetailRow(label: 'Output VAT (13%)', value: money(184600)),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'Purchase Summary'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                DetailRow(label: 'Total Purchases', value: money(890000)),
                const Divider(height: 1),
                DetailRow(label: 'Taxable Purchases', value: money(780000)),
                const Divider(height: 1),
                DetailRow(label: 'Input VAT (13%)', value: money(101400)),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'VAT Return'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                DetailRow(label: 'Output VAT', value: money(184600)),
                const Divider(height: 1),
                DetailRow(label: 'Input VAT', value: money(101400)),
                const Divider(height: 1),
                DetailRow(
                  label: 'Net VAT Payable',
                  value: money(83200),
                  valueWidget: Text(
                    money(83200),
                    style: TextStyle(
                      fontSize: AppTheme.fsLg,
                      fontWeight: FontWeight.w900,
                      color: AppTheme.danger,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          Row(
            children: [
              Expanded(
                child: RpButton(
                  label: 'Generate Sales Report',
                  icon: Icons.download_rounded,
                  onPressed: () {},
                  variant: 'primary',
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: RpButton(
                  label: 'Generate VAT Return',
                  icon: Icons.description_outlined,
                  onPressed: () {},
                  variant: 'secondary',
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spMd),
          RpButton(
            label: 'Export for IRD Filing',
            icon: Icons.upload_file_rounded,
            onPressed: () {},
            expanded: true,
            variant: 'danger',
          ),
        ],
      ),
    );
  }
}
