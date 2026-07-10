import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class StandardCostCardsScreen extends ConsumerStatefulWidget {
  const StandardCostCardsScreen({super.key});

  @override
  ConsumerState<StandardCostCardsScreen> createState() => _StandardCostCardsScreenState();
}

class _StandardCostCardsScreenState extends ConsumerState<StandardCostCardsScreen> {
  final _mockData = [
    {
      'product': 'Premium Notebook A5',
      'materialCost': 45.00,
      'laborCost': 25.00,
      'overhead': 15.00,
      'totalCost': 85.00,
    },
    {
      'product': 'Eco Water Bottle',
      'materialCost': 60.00,
      'laborCost': 20.00,
      'overhead': 12.00,
      'totalCost': 92.00,
    },
    {
      'product': 'Canvas Tote Bag',
      'materialCost': 80.00,
      'laborCost': 30.00,
      'overhead': 18.00,
      'totalCost': 128.00,
    },
    {
      'product': 'Desk Organizer',
      'materialCost': 120.00,
      'laborCost': 35.00,
      'overhead': 25.00,
      'totalCost': 180.00,
    },
    {
      'product': 'Wireless Charger',
      'materialCost': 200.00,
      'laborCost': 40.00,
      'overhead': 30.00,
      'totalCost': 270.00,
    },
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final data = _mockData;

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddSheet(),
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: 'Standard Cost Cards',
        slivers: [
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.credit_card_outlined,
                title: 'No Cost Cards',
                subtitle: 'Add a cost card for each product',
                action: RpButton(
                  label: 'Add Cost Card',
                  onPressed: () => _showAddSheet(),
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, AppTheme.sp4xl),
              sliver: SliverList.builder(
                itemCount: data.length,
                itemBuilder: (_, i) {
                  final cc = data[i];
                  final total = (cc['totalCost'] as num).toDouble();
                  return Padding(
                    padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                    child: RpCard(
                      onTap: () => _showCostDetail(cc),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(9),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF97316).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.credit_card_rounded,
                                  size: AppTheme.spLg,
                                  color: const Color(0xFFF97316),
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      cc['product'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                money(total),
                                style: TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w900,
                                  color: scheme.primary,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: AppTheme.spSm),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: scheme.surfaceContainerHighest.withValues(alpha: 0.4),
                              borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                            ),
                            child: Row(
                              children: [
                                _costChip('Material', money((cc['materialCost'] as num).toDouble()), scheme),
                                const Spacer(),
                                _costChip('Labor', money((cc['laborCost'] as num).toDouble()), scheme),
                                const Spacer(),
                                _costChip('Overhead', money((cc['overhead'] as num).toDouble()), scheme),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }

  Widget _costChip(String label, String value, ColorScheme scheme) {
    return Column(
      children: [
        Text(value, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: scheme.onSurface)),
        Text(label, style: TextStyle(fontSize: 9, color: scheme.onSurfaceVariant)),
      ],
    );
  }

  void _showCostDetail(Map<String, dynamic> cc) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _CostDetailSheet(costCard: cc),
    );
  }

  void _showAddSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddCostCardSheet(),
    );
  }
}

class _CostDetailSheet extends StatelessWidget {
  const _CostDetailSheet({required this.costCard});
  final Map<String, dynamic> costCard;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final total = (costCard['totalCost'] as num).toDouble();
    return Container(
      height: MediaQuery.of(context).size.height * 0.5,
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radius3xl)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 8),
          Container(width: 40, height: 4, decoration: BoxDecoration(color: scheme.outlineVariant, borderRadius: BorderRadius.circular(2))),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
            child: Text(costCard['product'] as String, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                DetailRow(label: 'Material Cost', value: money((costCard['materialCost'] as num).toDouble())),
                DetailRow(label: 'Labor Cost', value: money((costCard['laborCost'] as num).toDouble())),
                DetailRow(label: 'Overhead', value: money((costCard['overhead'] as num).toDouble())),
                const Divider(height: 16),
                DetailRow(label: 'Total Cost', value: money(total)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AddCostCardSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddCostCardSheet> createState() => _AddCostCardSheetState();
}

class _AddCostCardSheetState extends ConsumerState<_AddCostCardSheet> {
  final _productCtrl = TextEditingController();
  final _materialCtrl = TextEditingController();
  final _laborCtrl = TextEditingController();
  final _overheadCtrl = TextEditingController();

  @override
  void dispose() {
    _productCtrl.dispose();
    _materialCtrl.dispose();
    _laborCtrl.dispose();
    _overheadCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      height: MediaQuery.of(context).size.height * 0.6,
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radius3xl)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 8),
          Container(width: 40, height: 4, decoration: BoxDecoration(color: scheme.outlineVariant, borderRadius: BorderRadius.circular(2))),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
            child: Text('Add Cost Card', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(label: 'Product', child: TextField(controller: _productCtrl, decoration: const InputDecoration(hintText: 'Product name'))),
                const SizedBox(height: AppTheme.spMd),
                RpField(label: 'Material Cost (NPR)', child: TextField(controller: _materialCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spMd),
                RpField(label: 'Labor Cost (NPR)', child: TextField(controller: _laborCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spMd),
                RpField(label: 'Overhead (NPR)', child: TextField(controller: _overheadCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '0.00'))),
                const SizedBox(height: AppTheme.spXl),
                RpButton(label: 'Save', expanded: true, onPressed: () => Navigator.of(context).pop()),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
