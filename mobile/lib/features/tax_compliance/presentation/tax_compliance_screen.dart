import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class TaxComplianceScreen extends ConsumerWidget {
  const TaxComplianceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final salesTotal = bootstrap?.monthlyRevenue ?? 0;
    final purchaseTotal = bootstrap?.purchaseTotal ?? 0;
    final taxRate = bootstrap?.settings.taxRate ?? 13;
    final inputTax = (purchaseTotal * taxRate / 100).round();
    final outputTax = (salesTotal * taxRate / 100).round();
    final netVat = outputTax - inputTax;

    final fiscalYears = ['2025/26', '2024/25', '2023/24'];

    return RpPage(
      title: tr(ref, 'taxCompliance'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _FiscalYearSelector(fiscalYears: fiscalYears),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'vatSummary')),
          const SizedBox(height: AppTheme.spSm),
          Row(children: [
            Expanded(child: StatTile(label: tr(ref, 'outputTax'), value: money(outputTax), tone: 'accent')),
            const SizedBox(width: AppTheme.spSm),
            Expanded(child: StatTile(label: tr(ref, 'inputTax'), value: money(inputTax), tone: 'info')),
          ]),
          const SizedBox(height: AppTheme.spSm),
          StatTile(
            label: tr(ref, 'netVat'),
            value: money(netVat.abs()),
            tone: netVat >= 0 ? 'warning' : 'success',
            detail: netVat >= 0 ? tr(ref, 'payable') : tr(ref, 'refundable'),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'salesReport')),
          const SizedBox(height: AppTheme.spSm),
          _ReportActionCard(
            icon: Icons.trending_up_rounded,
            title: tr(ref, 'salesReport'),
            subtitle: tr(ref, 'salesReportHint'),
            color: AppTheme.success,
            onGenerate: () {},
          ),
          const SizedBox(height: AppTheme.spSm),
          SectionHeader(title: tr(ref, 'purchaseReport')),
          const SizedBox(height: AppTheme.spSm),
          _ReportActionCard(
            icon: Icons.shopping_cart_outlined,
            title: tr(ref, 'purchaseReport'),
            subtitle: tr(ref, 'purchaseReportHint'),
            color: AppTheme.info,
            onGenerate: () {},
          ),
          const SizedBox(height: AppTheme.spSm),
          SectionHeader(title: tr(ref, 'tdsCertificates')),
          const SizedBox(height: AppTheme.spSm),
          _ReportActionCard(
            icon: Icons.verified_outlined,
            title: tr(ref, 'tdsCertificates'),
            subtitle: tr(ref, 'tdsCertificateHint'),
            color: AppTheme.warning,
            onGenerate: () {},
          ),
        ],
      ),
    );
  }
}

class _FiscalYearSelector extends StatefulWidget {
  const _FiscalYearSelector({required this.fiscalYears});
  final List<String> fiscalYears;

  @override
  State<_FiscalYearSelector> createState() => _FiscalYearSelectorState();
}

class _FiscalYearSelectorState extends State<_FiscalYearSelector> {
  late String _selected;

  @override
  void initState() {
    super.initState();
    _selected = widget.fiscalYears.first;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spMd, vertical: AppTheme.spSm),
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusMd),
        border: Border.all(color: scheme.outline.withValues(alpha: 0.4)),
      ),
      child: Row(children: [
        Icon(Icons.calendar_today_rounded, size: 16, color: scheme.onSurfaceVariant),
        const SizedBox(width: AppTheme.spSm),
        Text('Fiscal Year:', style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant)),
        const SizedBox(width: AppTheme.spSm),
        DropdownButtonHideUnderline(
          child: DropdownButton<String>(
            value: _selected,
            isDense: true,
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: scheme.onSurface),
            items: widget.fiscalYears.map((fy) => DropdownMenuItem(value: fy, child: Text(fy))).toList(),
            onChanged: (v) => setState(() => _selected = v ?? _selected),
          ),
        ),
      ]),
    );
  }
}

class _ReportActionCard extends StatelessWidget {
  const _ReportActionCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.color,
    required this.onGenerate,
  });
  final IconData icon;
  final String title;
  final String subtitle;
  final Color color;
  final VoidCallback onGenerate;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(AppTheme.spMd),
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(color: scheme.outline.withValues(alpha: 0.4)),
      ),
      child: Row(children: [
        Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(AppTheme.radiusMd)),
          child: Icon(icon, size: 20, color: color),
        ),
        const SizedBox(width: AppTheme.spMd),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: scheme.onSurface)),
            Text(subtitle, style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
          ]),
        ),
        IconButton(
          icon: Icon(Icons.download_rounded, size: 20, color: color),
          onPressed: onGenerate,
        ),
      ]),
    );
  }
}
