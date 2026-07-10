import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class QmsScreen extends ConsumerStatefulWidget {
  const QmsScreen({super.key});

  @override
  ConsumerState<QmsScreen> createState() => _QmsScreenState();
}

class _QmsScreenState extends ConsumerState<QmsScreen> {
  String _filter = 'All';

  final _mockData = [
    {'ticketId': 'QC-001', 'product': 'Premium Notebook A5', 'status': 'Open', 'priority': 'High'},
    {'ticketId': 'QC-002', 'product': 'Eco Water Bottle', 'status': 'In Progress', 'priority': 'Medium'},
    {'ticketId': 'QC-003', 'product': 'Canvas Tote Bag', 'status': 'Resolved', 'priority': 'Low'},
    {'ticketId': 'QC-004', 'product': 'Desk Organizer', 'status': 'Open', 'priority': 'Critical'},
    {'ticketId': 'QC-005', 'product': 'Wireless Charger', 'status': 'Closed', 'priority': 'Medium'},
    {'ticketId': 'QC-006', 'product': 'Premium Notebook A5', 'status': 'In Progress', 'priority': 'High'},
  ];

  List<Map<String, dynamic>> get _filtered {
    if (_filter == 'All') return _mockData;
    return _mockData.where((t) => t['status'] == _filter).toList();
  }

  Color _priorityColor(String priority) {
    switch (priority) {
      case 'Critical': return AppTheme.danger;
      case 'High': return AppTheme.warning;
      case 'Medium': return AppTheme.info;
      case 'Low': return AppTheme.textMuted;
      default: return AppTheme.textMuted;
    }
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
        title: 'Quality Management',
        slivers: [
          SliverToBoxAdapter(
            child: FilterChips(
              items: ['All', 'Open', 'In Progress', 'Resolved', 'Closed'],
              selected: _filter,
              onSelected: (v) => setState(() => _filter = v),
            ),
          ),
          if (data.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.verified_outlined,
                title: 'No QC Tickets',
                subtitle: _filter == 'All' ? 'Create a QC ticket to start tracking quality issues' : 'No tickets with status "$_filter"',
                action: _filter != 'All'
                    ? null
                    : RpButton(
                        label: 'New QC Ticket',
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
                  final ticket = data[i];
                  final pColor = _priorityColor(ticket['priority'] as String);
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
                                  color: pColor.withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.bug_report_outlined,
                                  size: AppTheme.spLg,
                                  color: pColor,
                                ),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      ticket['ticketId'] as String,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      ticket['product'] as String,
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  StatusBadge(status: ticket['status'] as String),
                                  const SizedBox(height: 4),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: pColor.withValues(alpha: 0.1),
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: Text(
                                      ticket['priority'] as String,
                                      style: TextStyle(
                                        fontSize: 9,
                                        fontWeight: FontWeight.w700,
                                        color: pColor,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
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
      builder: (_) => _AddQcTicketSheet(),
    );
  }
}

class _AddQcTicketSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddQcTicketSheet> createState() => _AddQcTicketSheetState();
}

class _AddQcTicketSheetState extends ConsumerState<_AddQcTicketSheet> {
  final _productCtrl = TextEditingController();
  String _priority = 'Medium';

  @override
  void dispose() {
    _productCtrl.dispose();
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
          Container(
            width: 40, height: 4,
            decoration: BoxDecoration(color: scheme.outlineVariant, borderRadius: BorderRadius.circular(2)),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
            child: Text(
              'New QC Ticket',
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
                  label: 'Priority',
                  child: DropdownButtonFormField<String>(
                    value: _priority,
                    items: ['Critical', 'High', 'Medium', 'Low']
                        .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                        .toList(),
                    onChanged: (v) => setState(() => _priority = v ?? 'Medium'),
                    decoration: const InputDecoration(),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: 'Create Ticket',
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
