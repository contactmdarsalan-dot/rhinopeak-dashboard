import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class BatchRecordsScreen extends ConsumerStatefulWidget {
  const BatchRecordsScreen({super.key});

  @override
  ConsumerState<BatchRecordsScreen> createState() => _BatchRecordsScreenState();
}

class _BatchRecordsScreenState extends ConsumerState<BatchRecordsScreen> {
  final _mockData = [
    {
      'batchId': 'BATCH-001',
      'product': 'Premium Notebook A5',
      'quantity': '1,000 pcs',
      'status': 'Completed',
      'date': '2024-12-01',
    },
    {
      'batchId': 'BATCH-002',
      'product': 'Eco Water Bottle',
      'quantity': '500 pcs',
      'status': 'In Progress',
      'date': '2024-12-05',
    },
    {
      'batchId': 'BATCH-003',
      'product': 'Canvas Tote Bag',
      'quantity': '200 pcs',
      'status': 'Pending',
      'date': '2024-12-08',
    },
    {
      'batchId': 'BATCH-004',
      'product': 'Desk Organizer',
      'quantity': '300 pcs',
      'status': 'Failed',
      'date': '2024-12-10',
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
        title: 'Batch Records',
        slivers: [
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.batch_prediction_outlined,
                title: 'No Batch Records',
                subtitle: 'Start a batch to track production',
                action: RpButton(
                  label: 'Add Batch Record',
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
                  final batch = data[i];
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
                                  color: const Color(0xFF8B5CF6).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.batch_prediction_rounded,
                                  size: AppTheme.spLg,
                                  color: const Color(0xFF8B5CF6),
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      batch['batchId'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${batch['product']} - Qty: ${batch['quantity']}',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              StatusBadge(status: batch['status'] as String),
                            ],
                          ),
                          const SizedBox(height: AppTheme.spSm),
                          Padding(
                            padding: const EdgeInsets.only(left: 4),
                            child: Text(
                              'Date: ${batch['date']}',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: scheme.onSurfaceVariant,
                              ),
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

  void _showAddSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddBatchSheet(),
    );
  }
}

class _AddBatchSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddBatchSheet> createState() => _AddBatchSheetState();
}

class _AddBatchSheetState extends ConsumerState<_AddBatchSheet> {
  final _productCtrl = TextEditingController();
  final _qtyCtrl = TextEditingController();
  final _idCtrl = TextEditingController();

  @override
  void dispose() {
    _productCtrl.dispose();
    _qtyCtrl.dispose();
    _idCtrl.dispose();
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
              'Add Batch Record',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: 'Batch ID',
                  child: TextField(
                    controller: _idCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. BATCH-005'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Product',
                  child: TextField(
                    controller: _productCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. Premium Notebook A5'),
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
