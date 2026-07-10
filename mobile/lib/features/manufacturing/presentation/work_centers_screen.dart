import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class WorkCentersScreen extends ConsumerStatefulWidget {
  const WorkCentersScreen({super.key});

  @override
  ConsumerState<WorkCentersScreen> createState() => _WorkCentersScreenState();
}

class _WorkCentersScreenState extends ConsumerState<WorkCentersScreen> {
  final _mockData = [
    {
      'name': 'Assembly Line 1',
      'type': 'Assembly',
      'capacity': '500 units/day',
      'status': 'Active',
    },
    {
      'name': 'Packaging Station A',
      'type': 'Packaging',
      'capacity': '300 units/day',
      'status': 'Active',
    },
    {
      'name': 'CNC Machine Bay',
      'type': 'Machining',
      'capacity': '200 units/day',
      'status': 'Maintenance',
    },
    {
      'name': 'Quality Check Point',
      'type': 'Inspection',
      'capacity': '400 units/day',
      'status': 'Active',
    },
    {
      'name': 'Raw Material Storage',
      'type': 'Storage',
      'capacity': '1000 units',
      'status': 'Idle',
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
        title: 'Work Centers',
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, AppTheme.spMd),
            sliver: SliverToBoxAdapter(
              child: Row(
                children: [
                  StatTile(
                    label: 'Total Centers',
                    value: '${data.length}',
                  ),
                  const SizedBox(width: AppTheme.spSm),
                  StatTile(
                    label: 'Active',
                    value: '${data.where((w) => w['status'] == 'Active').length}',
                    tone: 'success',
                  ),
                ],
              ),
            ),
          ),
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.precision_manufacturing_outlined,
                title: 'No Work Centers',
                subtitle: 'Add a work center to get started',
                action: RpButton(
                  label: 'Add Work Center',
                  onPressed: () => _showAddSheet(),
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, AppTheme.sp4xl),
              sliver: SliverList.builder(
                itemCount: data.length,
                itemBuilder: (_, i) {
                  final wc = data[i];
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
                                  color: scheme.primary.withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.precision_manufacturing_rounded,
                                  size: AppTheme.spLg,
                                  color: scheme.primary,
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      wc['name'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      wc['type'] as String,
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              StatusBadge(status: wc['status'] as String),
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
                                Icon(Icons.speed_rounded, size: 14, color: scheme.onSurfaceVariant),
                                const SizedBox(width: 6),
                                Text(
                                  'Capacity: ${wc['capacity']}',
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
      builder: (_) => _AddWorkCenterSheet(),
    );
  }
}

class _AddWorkCenterSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddWorkCenterSheet> createState() => _AddWorkCenterSheetState();
}

class _AddWorkCenterSheetState extends ConsumerState<_AddWorkCenterSheet> {
  final _nameCtrl = TextEditingController();
  final _capacityCtrl = TextEditingController();
  String _type = 'Assembly';

  @override
  void dispose() {
    _nameCtrl.dispose();
    _capacityCtrl.dispose();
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
              'Add Work Center',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: 'Work Center Name',
                  child: TextField(
                    controller: _nameCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. Assembly Line 1'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Type',
                  child: DropdownButtonFormField<String>(
                    value: _type,
                    items: ['Assembly', 'Packaging', 'Machining', 'Inspection', 'Storage']
                        .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                        .toList(),
                    onChanged: (v) => setState(() => _type = v ?? 'Assembly'),
                    decoration: const InputDecoration(),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Capacity',
                  child: TextField(
                    controller: _capacityCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. 500 units/day'),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: 'Save',
                  expanded: true,
                  onPressed: () {
                    Navigator.of(context).pop();
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
