import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class GrnsScreen extends ConsumerStatefulWidget {
  const GrnsScreen({super.key});

  @override
  ConsumerState<GrnsScreen> createState() => _GrnsScreenState();
}

class _GrnsScreenState extends ConsumerState<GrnsScreen> {
  final _mockData = [
    {
      'grnNumber': 'GRN-2024-001',
      'supplier': 'PaperCo Ltd',
      'date': '2024-12-01',
      'items': 5,
      'status': 'Completed',
    },
    {
      'grnNumber': 'GRN-2024-002',
      'supplier': 'PlastiSupply Inc',
      'date': '2024-12-03',
      'items': 3,
      'status': 'Pending',
    },
    {
      'grnNumber': 'GRN-2024-003',
      'supplier': 'ChemCorp',
      'date': '2024-12-05',
      'items': 8,
      'status': 'Completed',
    },
    {
      'grnNumber': 'GRN-2024-004',
      'supplier': 'PackMart',
      'date': '2024-12-08',
      'items': 2,
      'status': 'Draft',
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
        title: 'Goods Received Notes',
        slivers: [
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.inventory_2_outlined,
                title: 'No GRNs',
                subtitle: 'Record goods receipts here',
                action: RpButton(
                  label: 'New GRN',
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
                  final grn = data[i];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                    child: RpCard(
                      onTap: () => _showGrnDetail(grn),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(9),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF0EA5E9).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.inventory_2_rounded,
                                  size: AppTheme.spLg,
                                  color: const Color(0xFF0EA5E9),
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      grn['grnNumber'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      grn['supplier'] as String,
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              StatusBadge(status: grn['status'] as String),
                            ],
                          ),
                          const SizedBox(height: AppTheme.spSm),
                          Padding(
                            padding: const EdgeInsets.only(left: 4),
                            child: Text(
                              '${grn['date']} - ${grn['items']} items',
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

  void _showGrnDetail(Map<String, dynamic> grn) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _GrnDetailSheet(grn: grn),
    );
  }

  void _showAddSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddGrnSheet(),
    );
  }
}

class _GrnDetailSheet extends StatelessWidget {
  const _GrnDetailSheet({required this.grn});
  final Map<String, dynamic> grn;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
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
            child: Row(
              children: [
                Expanded(
                  child: Text(grn['grnNumber'] as String, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                ),
                StatusBadge(status: grn['status'] as String),
              ],
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                DetailRow(label: 'Supplier', value: grn['supplier'] as String),
                DetailRow(label: 'Date', value: grn['date'] as String),
                DetailRow(label: 'Items', value: '${grn['items']}'),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AddGrnSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddGrnSheet> createState() => _AddGrnSheetState();
}

class _AddGrnSheetState extends ConsumerState<_AddGrnSheet> {
  final _supplierCtrl = TextEditingController();
  final _itemsCtrl = TextEditingController();

  @override
  void dispose() {
    _supplierCtrl.dispose();
    _itemsCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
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
            child: Text('New GRN', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: 'Supplier',
                  child: TextField(controller: _supplierCtrl, decoration: const InputDecoration(hintText: 'Supplier name')),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Number of Items',
                  child: TextField(controller: _itemsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: 'e.g. 5')),
                ),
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
