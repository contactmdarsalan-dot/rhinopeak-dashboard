import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/rp_widgets.dart';

class CustomersScreen extends ConsumerStatefulWidget {
  const CustomersScreen({super.key});

  @override
  ConsumerState<CustomersScreen> createState() => _CustomersScreenState();
}

class _CustomersScreenState extends ConsumerState<CustomersScreen> {
  final _searchController = TextEditingController();
  String _search = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _filtered(List<Map<String, dynamic>> customers) {
    if (_search.isEmpty) return customers;
    final q = _search.toLowerCase();
    return customers.where((c) {
      final name = c['name']?.toString() ?? '';
      final phone = c['phone']?.toString() ?? '';
      final email = c['email']?.toString() ?? '';
      return name.toLowerCase().contains(q) ||
          phone.toLowerCase().contains(q) ||
          email.toLowerCase().contains(q);
    }).toList();
  }

  void _showAddCustomerSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddCustomerSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allCustomers = bootstrap?.customers ?? const <Map<String, dynamic>>[];
    final customers = _filtered(allCustomers);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: _showAddCustomerSheet,
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: tr(ref, 'customers'),
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, 0),
            sliver: SliverToBoxAdapter(
              child: Column(
                children: [
                  SearchBarWidget(
                    controller: _searchController,
                    hint: '${tr(ref, 'search')}...',
                    onChanged: (v) => setState(() => _search = v),
                    onClear: () {
                      _searchController.clear();
                      setState(() => _search = '');
                    },
                  ),
                  const SizedBox(height: AppTheme.spSm),
                ],
              ),
            ),
          ),
          if (allCustomers.isNotEmpty)
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spMd, AppTheme.spLg, AppTheme.spSm),
              sliver: SliverToBoxAdapter(
                child: Row(
                  children: [
                    Expanded(
                      child: _StatTile(
                        label: tr(ref, 'totalCustomers'),
                        value: '${allCustomers.length}',
                        icon: Icons.people_outlined,
                      ),
                    ),
                    const SizedBox(width: AppTheme.spSm),
                    Expanded(
                      child: _StatTile(
                        label: tr(ref, 'creditDue'),
                        value: money(bootstrap?.creditDue ?? 0),
                        icon: Icons.credit_score_outlined,
                        danger: (bootstrap?.creditDue ?? 0) > 0,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, 120),
            sliver: customers.isEmpty
                ? SliverToBoxAdapter(
                    child: EmptyState(
                      icon: Icons.people_outline_rounded,
                      title: tr(ref, 'emptyCustomers'),
                    ),
                  )
                : SliverList.builder(
                    itemCount: customers.length,
                    itemBuilder: (_, i) {
                      final customer = customers[i];
                      final name = customer['name']?.toString() ?? '';
                      final phone = customer['phone']?.toString() ?? '';
                      final balance = num.tryParse(customer['balance']?.toString() ?? '') ?? 0;
                      final totalSales = customer['totalSales'] is num
                          ? customer['totalSales'] as num
                          : num.tryParse(customer['totalSales']?.toString() ?? '') ?? 0;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                        child: RpCard(
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => ApiDetailScreen(
                                  title: trValue(ref, name),
                                  entity: 'parties',
                                  id: customer['id']?.toString() ?? '',
                                ),
                              ),
                            );
                          },
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: scheme.primary.withValues(alpha: 0.08),
                                  borderRadius: BorderRadius.circular(AppTheme.radius2xl),
                                ),
                                child: Icon(Icons.person_outline_rounded, size: 18, color: scheme.primary),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      trValue(ref, name),
                                      style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                                    ),
                                    if (phone.isNotEmpty) ...[
                                      const SizedBox(height: 4),
                                      Row(
                                        children: [
                                          Icon(Icons.phone_outlined, size: 12, color: scheme.onSurfaceVariant.withValues(alpha: 0.6)),
                                          const SizedBox(width: 4),
                                          Text(
                                            phone,
                                            style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant.withValues(alpha: 0.8)),
                                          ),
                                        ],
                                      ),
                                    ],
                                    const SizedBox(height: 6),
                                    Row(
                                      children: [
                                        Text(
                                          '${tr(ref, 'sales')}: ${money(totalSales)}',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w600,
                                            color: scheme.primary,
                                          ),
                                        ),
                                        const SizedBox(width: AppTheme.spMd),
                                        Text(
                                          '${tr(ref, 'balance')}: ${money(balance)}',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w600,
                                            color: balance > 0 ? AppTheme.danger : AppTheme.success,
                                          ),
                                        ),
                                      ],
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
}

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.label,
    required this.value,
    required this.icon,
    this.danger = false,
  });

  final String label;
  final String value;
  final IconData icon;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final color = danger ? AppTheme.danger : scheme.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spMd, vertical: AppTheme.spMd),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.07),
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(color: color.withValues(alpha: 0.15)),
      ),
      child: Row(
        children: [
          Icon(icon, size: 16, color: color),
          const SizedBox(width: AppTheme.spSm),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                value,
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: color, height: 1),
              ),
              Text(
                label,
                style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: color.withValues(alpha: 0.7)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _AddCustomerSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddCustomerSheet> createState() => _AddCustomerSheetState();
}

class _AddCustomerSheetState extends ConsumerState<_AddCustomerSheet> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _addressCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Container(
      height: MediaQuery.of(context).size.height * 0.65,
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
              tr(ref, 'addCustomer'),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: tr(ref, 'name'),
                  required: true,
                  child: TextField(
                    controller: _nameCtrl,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.person_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'phone'),
                  child: TextField(
                    controller: _phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.phone_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'email'),
                  child: TextField(
                    controller: _emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.email_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'address'),
                  child: TextField(
                    controller: _addressCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.location_on_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: tr(ref, 'save'),
                  expanded: true,
                  loading: _saving,
                  onPressed: _saving ? null : () async {
                    if (_nameCtrl.text.trim().isEmpty) return;
                    setState(() => _saving = true);
                    await ref.read(appControllerProvider.notifier).createRecord('parties', {
                      'name': _nameCtrl.text.trim(),
                      'phone': _phoneCtrl.text.trim(),
                      'email': _emailCtrl.text.trim(),
                      'address': _addressCtrl.text.trim(),
                      'type': 'customer',
                      'balance': 0,
                    });
                    if (mounted) Navigator.of(context).pop();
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
