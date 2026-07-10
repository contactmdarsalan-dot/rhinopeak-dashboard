import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class WorkOrdersScreen extends ConsumerStatefulWidget {
  const WorkOrdersScreen({super.key});

  @override
  ConsumerState<WorkOrdersScreen> createState() => _WorkOrdersScreenState();
}

class _WorkOrdersScreenState extends ConsumerState<WorkOrdersScreen> {
  String _filter = 'All';

  final _mockData = [
    {
      'id': 'WO-2024-001',
      'product': 'Premium Notebook A5',
      'quantity': '1,000 pcs',
      'status': 'In Progress',
      'dueDate': '2024-12-15',
    },
    {
      'id': 'WO-2024-002',
      'product': 'Eco Water Bottle',
      'quantity': '500 pcs',
      'status': 'Scheduled',
      'dueDate': '2024-12-20',
    },
    {
      'id': 'WO-2024-003',
      'product': 'Canvas Tote Bag',
      'quantity': '200 pcs',
      'status': 'Completed',
      'dueDate': '2024-12-10',
    },
    {
      'id': 'WO-2024-004',
      'product': 'Desk Organizer',
      'quantity': '300 pcs',
      'status': 'Pending',
      'dueDate': '2024-12-18',
    },
    {
      'id': 'WO-2024-005',
      'product': 'Wireless Charger',
      'quantity': '1,500 pcs',
      'status': 'Cancelled',
      'dueDate': '2024-12-12',
    },
  ];

  List<Map<String, dynamic>> get _filtered {
    if (_filter == 'All') return _mockData;
    return _mockData.where((wo) => wo['status'] == _filter).toList();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final data = _filtered;

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddSheet(),
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: 'Work Orders',
        slivers: [
          SliverToBoxAdapter(
            child: FilterChips(
              items: ['All', 'Pending', 'Scheduled', 'In Progress', 'Completed', 'Cancelled'],
              selected: _filter,
              onSelected: (v) => setState(() => _filter = v),
            ),
          ),
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.assignment_outlined,
                title: 'No Work Orders',
                subtitle: _filter == 'All' ? 'Create a work order to begin production' : 'No work orders with status "$_filter"',
                action: _filter != 'All'
                    ? null
                    : RpButton(
                        label: 'Add Work Order',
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
                  final wo = data[i];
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
                                  color: const Color(0xFFF59E0B).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.assignment_rounded,
                                  size: AppTheme.spLg,
                                  color: const Color(0xFFF59E0B),
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${wo['id']}',
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      wo['product'] as String,
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              StatusBadge(status: wo['status'] as String),
                            ],
                          ),
                          const SizedBox(height: AppTheme.spMd),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: scheme.surfaceContainerHighest.withValues(alpha: 0.4),
                              borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                            ),
                            child: Row(
                              children: [
                                Icon(Icons.inventory_2_outlined, size: 14, color: scheme.onSurfaceVariant),
                                const SizedBox(width: 6),
                                Text(
                                  'Qty: ${wo['quantity']}',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: scheme.onSurfaceVariant,
                                  ),
                                ),
                                const Spacer(),
                                Icon(Icons.calendar_today_rounded, size: 14, color: scheme.onSurfaceVariant),
                                const SizedBox(width: 6),
                                Text(
                                  'Due: ${wo['dueDate']}',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: scheme.onSurfaceVariant,
                                  ),
                                ),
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

  void _showAddSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddWorkOrderSheet(),
    );
  }
}

class _AddWorkOrderSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddWorkOrderSheet> createState() => _AddWorkOrderSheetState();
}

class _AddWorkOrderSheetState extends ConsumerState<_AddWorkOrderSheet> {
  final _productCtrl = TextEditingController();
  final _qtyCtrl = TextEditingController();
  final _dueCtrl = TextEditingController();

  @override
  void dispose() {
    _productCtrl.dispose();
    _qtyCtrl.dispose();
    _dueCtrl.dispose();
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
              'Add Work Order',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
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
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Due Date',
                  child: TextField(
                    controller: _dueCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. 2024-12-15'),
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
