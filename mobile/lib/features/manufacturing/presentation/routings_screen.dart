import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class RoutingsScreen extends ConsumerStatefulWidget {
  const RoutingsScreen({super.key});

  @override
  ConsumerState<RoutingsScreen> createState() => _RoutingsScreenState();
}

class _RoutingsScreenState extends ConsumerState<RoutingsScreen> {
  final _mockData = [
    {
      'name': 'Assembly Routing A5',
      'workCenter': 'Assembly Line 1',
      'duration': '45 min',
      'status': 'Active',
    },
    {
      'name': 'Packaging Routing',
      'workCenter': 'Packaging Station A',
      'duration': '15 min',
      'status': 'Active',
    },
    {
      'name': 'CNC Machining Route',
      'workCenter': 'CNC Machine Bay',
      'duration': '120 min',
      'status': 'Active',
    },
    {
      'name': 'Quality Inspection Route',
      'workCenter': 'Quality Check Point',
      'duration': '20 min',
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
        title: 'Routings',
        slivers: [
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.route_outlined,
                title: 'No Routings',
                subtitle: 'Add a routing to define production steps',
                action: RpButton(
                  label: 'Add Routing',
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
                  final r = data[i];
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
                                  color: const Color(0xFF3B82F6).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.route_rounded,
                                  size: AppTheme.spLg,
                                  color: const Color(0xFF3B82F6),
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      r['name'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${r['workCenter']} - ${r['duration']}',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              StatusBadge(status: r['status'] as String),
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
      builder: (_) => _AddRoutingSheet(),
    );
  }
}

class _AddRoutingSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddRoutingSheet> createState() => _AddRoutingSheetState();
}

class _AddRoutingSheetState extends ConsumerState<_AddRoutingSheet> {
  final _nameCtrl = TextEditingController();
  final _wcCtrl = TextEditingController();
  final _durCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _wcCtrl.dispose();
    _durCtrl.dispose();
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
              'Add Routing',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: 'Routing Name',
                  child: TextField(
                    controller: _nameCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. Assembly Routing A5'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Work Center',
                  child: TextField(
                    controller: _wcCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. Assembly Line 1'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Duration',
                  child: TextField(
                    controller: _durCtrl,
                    decoration: const InputDecoration(hintText: 'e.g. 45 min'),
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
