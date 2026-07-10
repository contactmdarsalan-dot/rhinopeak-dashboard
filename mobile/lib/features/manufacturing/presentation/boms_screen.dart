import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class BomsScreen extends ConsumerStatefulWidget {
  const BomsScreen({super.key});

  @override
  ConsumerState<BomsScreen> createState() => _BomsScreenState();
}

class _BomsScreenState extends ConsumerState<BomsScreen> {
  final _mockData = [
    {
      'product': 'Premium Notebook A5',
      'name': 'BOM-001',
      'quantity': '1,000 pcs',
      'status': 'Active',
    },
    {
      'product': 'Eco Water Bottle',
      'name': 'BOM-002',
      'quantity': '500 pcs',
      'status': 'Active',
    },
    {
      'product': 'Canvas Tote Bag',
      'name': 'BOM-003',
      'quantity': '200 pcs',
      'status': 'Draft',
    },
    {
      'product': 'Desk Organizer',
      'name': 'BOM-004',
      'quantity': '300 pcs',
      'status': 'Active',
    },
    {
      'product': 'Wireless Charger',
      'name': 'BOM-005',
      'quantity': '1,500 pcs',
      'status': 'Needs Review',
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
        title: 'Bills of Materials',
        slivers: [
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.list_alt_outlined,
                title: 'No BOMs',
                subtitle: 'Create your first bill of materials',
                action: RpButton(
                  label: 'Add BOM',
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
                  final bom = data[i];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                    child: RpCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(9),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF10B981).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.list_alt_rounded,
                                  size: AppTheme.spLg,
                                  color: const Color(0xFF10B981),
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      bom['product'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${bom['name']} - Qty: ${bom['quantity']}',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              StatusBadge(status: bom['status'] as String),
                            ],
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

  void _showAddSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddBomSheet(),
    );
  }
}

class _AddBomSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddBomSheet> createState() => _AddBomSheetState();
}

class _AddBomSheetState extends ConsumerState<_AddBomSheet> {
  final _productCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  final _qtyCtrl = TextEditingController();

  @override
  void dispose() {
    _productCtrl.dispose();
    _nameCtrl.dispose();
    _qtyCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      height: MediaQuery.of(context).size.height * 0.55,
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radius3xl)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 8),
          Container(
            width: 40, height: 4,
            decoration: BoxDecoration(color: scheme.outlineVariant, borderRadius: BorderRadius.circular(2)),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
            child: Text(
              'Add Bill of Materials',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: 'Product Name',
                  child: TextField(
                    controller: _productCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. Premium Notebook A5'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'BOM Name/ID',
                  child: TextField(
                    controller: _nameCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. BOM-001'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Quantity',
                  child: TextField(
                    controller: _qtyCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. 1000 pcs'),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: 'Save',
                  expanded: true,
                  onPressed: () => Navigator.of(context).pop(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
