import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class CostingEngineScreen extends ConsumerStatefulWidget {
  const CostingEngineScreen({super.key});

  @override
  ConsumerState<CostingEngineScreen> createState() => _CostingEngineScreenState();
}

class _CostingEngineScreenState extends ConsumerState<CostingEngineScreen> {
  final _priceCtrl = TextEditingController();
  final _variableCostCtrl = TextEditingController();
  final _fixedCostCtrl = TextEditingController();
  final _volumeCtrl = TextEditingController();

  final _absMaterialCtrl = TextEditingController();
  final _absLaborCtrl = TextEditingController();
  final _absOverheadCtrl = TextEditingController();
  final _absVolumeCtrl = TextEditingController();

  final _varianceActualCtrl = TextEditingController();
  final _varianceStdCtrl = TextEditingController();

  double? _marginalCost;
  double? _contribution;
  double? _breakEvenUnits;

  double? _absorptionCost;
  double? _totalCost;

  double? _variance;

  void _calculateMarginal() {
    final price = double.tryParse(_priceCtrl.text) ?? 0;
    final varCost = double.tryParse(_variableCostCtrl.text) ?? 0;
    final fixedCost = double.tryParse(_fixedCostCtrl.text) ?? 0;
    setState(() {
      _marginalCost = varCost;
      _contribution = price - varCost;
      _breakEvenUnits = _contribution! > 0 ? fixedCost / _contribution! : 0;
    });
  }

  void _calculateAbsorption() {
    final material = double.tryParse(_absMaterialCtrl.text) ?? 0;
    final labor = double.tryParse(_absLaborCtrl.text) ?? 0;
    final overhead = double.tryParse(_absOverheadCtrl.text) ?? 0;
    final volume = double.tryParse(_absVolumeCtrl.text) ?? 1;

    setState(() {
      _totalCost = material + labor + overhead;
      _absorptionCost = _totalCost! / (volume > 0 ? volume : 1);
    });
  }

  void _calculateVariance() {
    final actual = double.tryParse(_varianceActualCtrl.text) ?? 0;
    final std = double.tryParse(_varianceStdCtrl.text) ?? 0;

    setState(() {
      _variance = actual - std;
    });
  }

  @override
  void dispose() {
    _priceCtrl.dispose();
    _variableCostCtrl.dispose();
    _fixedCostCtrl.dispose();
    _volumeCtrl.dispose();
    _absMaterialCtrl.dispose();
    _absLaborCtrl.dispose();
    _absOverheadCtrl.dispose();
    _absVolumeCtrl.dispose();
    _varianceActualCtrl.dispose();
    _varianceStdCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return RpPage(
      title: 'Costing Engine',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionHeader(title: 'Marginal Cost Calculator'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                RpField(
                  label: 'Selling Price (NPR)',
                  child: TextField(
                    controller: _priceCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(hintText: '0.00'),
                  ),
                ),
                const SizedBox(height: AppTheme.spSm),
                RpField(
                  label: 'Variable Cost per Unit (NPR)',
                  child: TextField(
                    controller: _variableCostCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(hintText: '0.00'),
                  ),
                ),
                const SizedBox(height: AppTheme.spSm),
                RpField(
                  label: 'Total Fixed Cost (NPR)',
                  child: TextField(
                    controller: _fixedCostCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(hintText: '0.00'),
                  ),
                ),
                const SizedBox(height: AppTheme.spSm),
                RpField(
                  label: 'Volume (Units)',
                  child: TextField(
                    controller: _volumeCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(hintText: '1'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpButton(label: 'Calculate', onPressed: _calculateMarginal, expanded: true),
                if (_marginalCost != null) ...[
                  const SizedBox(height: AppTheme.spMd),
                  Container(
                    padding: const EdgeInsets.all(AppTheme.spMd),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHighest.withValues(alpha: 0.4),
                      borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                    ),
                    child: Column(
                      children: [
                        DetailRow(label: 'Marginal Cost/Unit', value: money(_marginalCost!)),
                        const Divider(height: 1),
                        DetailRow(label: 'Contribution/Unit', value: money(_contribution!)),
                        const Divider(height: 1),
                        DetailRow(label: 'Break-Even (Units)', value: _breakEvenUnits!.toStringAsFixed(0)),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'Absorption Cost Calculator'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                RpField(label: 'Material Cost (NPR)', child: TextField(controller: _absMaterialCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spSm),
                RpField(label: 'Labor Cost (NPR)', child: TextField(controller: _absLaborCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spSm),
                RpField(label: 'Overhead (NPR)', child: TextField(controller: _absOverheadCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spSm),
                RpField(label: 'Volume (Units)', child: TextField(controller: _absVolumeCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '1'))),
                const SizedBox(height: AppTheme.spMd),
                RpButton(label: 'Calculate', onPressed: _calculateAbsorption, expanded: true),
                if (_absorptionCost != null) ...[
                  const SizedBox(height: AppTheme.spMd),
                  Container(
                    padding: const EdgeInsets.all(AppTheme.spMd),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHighest.withValues(alpha: 0.4),
                      borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                    ),
                    child: Column(
                      children: [
                        DetailRow(label: 'Total Cost', value: money(_totalCost!)),
                        const Divider(height: 1),
                        DetailRow(label: 'Cost per Unit', value: money(_absorptionCost!)),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'Variance Analysis'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                RpField(label: 'Actual Cost (NPR)', child: TextField(controller: _varianceActualCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spSm),
                RpField(label: 'Standard Cost (NPR)', child: TextField(controller: _varianceStdCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spMd),
                RpButton(label: 'Calculate', onPressed: _calculateVariance, expanded: true),
                if (_variance != null) ...[
                  const SizedBox(height: AppTheme.spMd),
                  Container(
                    padding: const EdgeInsets.all(AppTheme.spMd),
                    decoration: BoxDecoration(
                      color: (_variance! <= 0 ? AppTheme.success : AppTheme.danger).withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                      border: Border.all(
                        color: (_variance! <= 0 ? AppTheme.success : AppTheme.danger).withValues(alpha: 0.2),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          _variance! <= 0 ? Icons.arrow_downward_rounded : Icons.arrow_upward_rounded,
                          color: _variance! <= 0 ? AppTheme.success : AppTheme.danger,
                        ),
                        const SizedBox(width: 8),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _variance! <= 0 ? 'Favorable Variance' : 'Unfavorable Variance',
                              style: TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 13,
                                color: _variance! <= 0 ? AppTheme.success : AppTheme.danger,
                              ),
                            ),
                            Text(
                              '${_variance! <= 0 ? '-' : '+'}${money(_variance!.abs())}',
                              style: TextStyle(
                                fontWeight: FontWeight.w900,
                                fontSize: 18,
                                color: _variance! <= 0 ? AppTheme.success : AppTheme.danger,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'Break-Even Analysis'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                DetailRow(label: 'Break-Even Point', value: _breakEvenUnits != null ? '${_breakEvenUnits!.toStringAsFixed(0)} units' : 'Enter values above'),
                const SizedBox(height: AppTheme.spSm),
                RpProgressBar(
                  value: _breakEvenUnits != null && _breakEvenUnits! > 0 ? 0.65 : 0,
                  tone: 'accent',
                ),
                const SizedBox(height: AppTheme.spXs),
                Text(
                  'Adjust selling price, variable costs, or fixed costs to see impact on break-even',
                  style: TextStyle(fontSize: 10, color: scheme.onSurfaceVariant),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
