import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/rp_widgets.dart';

class SuppliersScreen extends ConsumerStatefulWidget {
  const SuppliersScreen({super.key});

  @override
  ConsumerState<SuppliersScreen> createState() => _SuppliersScreenState();
}

class _SuppliersScreenState extends ConsumerState<SuppliersScreen> {
  final _searchController = TextEditingController();
  String _search = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _filtered(List<Map<String, dynamic>> suppliers) {
    if (_search.isEmpty) return suppliers;
    final q = _search.toLowerCase();
    return suppliers.where((s) {
      final name = s['name']?.toString() ?? '';
      final phone = s['phone']?.toString() ?? '';
      final email = s['email']?.toString() ?? '';
      return name.toLowerCase().contains(q) ||
          phone.toLowerCase().contains(q) ||
          email.toLowerCase().contains(q);
    }).toList();
  }

  void _showAddSupplierSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddSupplierSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allSuppliers = bootstrap?.suppliers ?? const <Map<String, dynamic>>[];
    final suppliers = _filtered(allSuppliers);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: _showAddSupplierSheet,
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: tr(ref, 'suppliers'),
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
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spMd, AppTheme.spLg, 120),
            sliver: suppliers.isEmpty
                ? SliverToBoxAdapter(
                    child: EmptyState(
                      icon: Icons.local_shipping_outlined,
                      title: tr(ref, 'emptySuppliers'),
                    ),
                  )
                : SliverList.builder(
                    itemCount: suppliers.length,
                    itemBuilder: (_, i) {
                      final supplier = suppliers[i];
                      final name = supplier['name']?.toString() ?? '';
                      final phone = supplier['phone']?.toString() ?? '';
                      final email = supplier['email']?.toString() ?? '';
                      final purchases = allSuppliers.length;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                        child: RpCard(
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => ApiDetailScreen(
                                  title: trValue(ref, name),
                                  entity: 'parties',
                                  id: supplier['id']?.toString() ?? '',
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
                                child: Icon(Icons.business_outlined, size: 18, color: scheme.primary),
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
                                    const SizedBox(height: 4),
                                    if (phone.isNotEmpty)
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
                                    if (email.isNotEmpty) ...[
                                      const SizedBox(height: 2),
                                      Row(
                                        children: [
                                          Icon(Icons.email_outlined, size: 12, color: scheme.onSurfaceVariant.withValues(alpha: 0.6)),
                                          const SizedBox(width: 4),
                                          Text(
                                            email,
                                            style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant.withValues(alpha: 0.8)),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                decoration: BoxDecoration(
                                  color: scheme.primary.withValues(alpha: 0.08),
                                  borderRadius: BorderRadius.circular(99),
                                ),
                                child: Text(
                                  '$purchases',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w900,
                                    color: scheme.primary,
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
}

class _AddSupplierSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddSupplierSheet> createState() => _AddSupplierSheetState();
}

class _AddSupplierSheetState extends ConsumerState<_AddSupplierSheet> {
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
              tr(ref, 'addSupplier'),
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
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.business_outlined)),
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
                      'type': 'supplier',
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
