import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class GdnsScreen extends ConsumerStatefulWidget {
  const GdnsScreen({super.key});

  @override
  ConsumerState<GdnsScreen> createState() => _GdnsScreenState();
}

class _GdnsScreenState extends ConsumerState<GdnsScreen> {
  final _mockData = [
    {
      'gdnNumber': 'GDN-2024-001',
      'customer': 'OfficeMart Inc',
      'date': '2024-12-02',
      'items': 10,
      'status': 'Shipped',
    },
    {
      'gdnNumber': 'GDN-2024-002',
      'customer': 'RetailHub Pvt Ltd',
      'date': '2024-12-04',
      'items': 5,
      'status': 'Pending',
    },
    {
      'gdnNumber': 'GDN-2024-003',
      'customer': 'EcoStore Nepal',
      'date': '2024-12-06',
      'items': 8,
      'status': 'Completed',
    },
    {
      'gdnNumber': 'GDN-2024-004',
      'customer': 'TechGadgets Co',
      'date': '2024-12-09',
      'items': 3,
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
        title: 'Goods Dispatch Notes',
        slivers: [
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.outbound_outlined,
                title: 'No GDNs',
                subtitle: 'Record goods dispatched from here',
                action: RpButton(
                  label: 'New GDN',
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
                  final gdn = data[i];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                    child: RpCard(
                      onTap: () => _showGdnDetail(gdn),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(9),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFD946EF).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.outbound_rounded,
                                  size: AppTheme.spLg,
                                  color: const Color(0xFFD946EF),
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      gdn['gdnNumber'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      gdn['customer'] as String,
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              StatusBadge(status: gdn['status'] as String),
                            ],
                          ),
                          const SizedBox(height: AppTheme.spSm),
                          Padding(
                            padding: const EdgeInsets.only(left: 4),
                            child: Text(
                              '${gdn['date']} - ${gdn['items']} items',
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

  void _showGdnDetail(Map<String, dynamic> gdn) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _GdnDetailSheet(gdn: gdn),
    );
  }

  void _showAddSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddGdnSheet(),
    );
  }
}

class _GdnDetailSheet extends StatelessWidget {
  const _GdnDetailSheet({required this.gdn});
  final Map<String, dynamic> gdn;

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
                Expanded(child: Text(gdn['gdnNumber'] as String, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800))),
                StatusBadge(status: gdn['status'] as String),
              ],
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                DetailRow(label: 'Customer', value: gdn['customer'] as String),
                DetailRow(label: 'Date', value: gdn['date'] as String),
                DetailRow(label: 'Items', value: '${gdn['items']}'),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AddGdnSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddGdnSheet> createState() => _AddGdnSheetState();
}

class _AddGdnSheetState extends ConsumerState<_AddGdnSheet> {
  final _customerCtrl = TextEditingController();
  final _itemsCtrl = TextEditingController();

  @override
  void dispose() {
    _customerCtrl.dispose();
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
            child: Text('New GDN', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: 'Customer',
                  child: TextField(controller: _customerCtrl, decoration: const InputDecoration(hintText: 'Customer name')),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: 'Number of Items',
                  child: TextField(controller: _itemsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: 'e.g. 10')),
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
