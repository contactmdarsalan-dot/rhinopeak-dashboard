import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class PurchasesScreen extends ConsumerStatefulWidget {
  const PurchasesScreen({super.key});

  @override
  ConsumerState<PurchasesScreen> createState() => _PurchasesScreenState();
}

class _PurchasesScreenState extends ConsumerState<PurchasesScreen> {
  final _searchController = TextEditingController();
  String _search = '';
  String _statusFilter = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _filtered(List<Map<String, dynamic>> purchases) {
    var result = purchases;
    if (_search.isNotEmpty) {
      final q = _search.toLowerCase();
      result = result.where((p) {
        final supplier = p['supplierName']?.toString() ?? p['supplier']?.toString() ?? p['partyName']?.toString() ?? '';
        return supplier.toLowerCase().contains(q) ||
            (p['billNo']?.toString() ?? '').toLowerCase().contains(q);
      }).toList();
    }
    if (_statusFilter != 'All') {
      result = result.where((p) =>
        p['status']?.toString() == _statusFilter ||
        p['payment']?.toString() == _statusFilter
      ).toList();
    }
    return result;
  }

  void _showAddPurchaseSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddPurchaseSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allPurchases = bootstrap?.purchases ?? const <Map<String, dynamic>>[];
    final purchases = _filtered(allPurchases);
    final total = bootstrap?.purchaseTotal ?? 0;
    final scheme = Theme.of(context).colorScheme;

    final statuses = <String>{'All'};
    for (final p in allPurchases) {
      final s = p['status']?.toString();
      if (s != null && s.isNotEmpty) statuses.add(s);
      final pm = p['payment']?.toString();
      if (pm != null && pm.isNotEmpty) statuses.add(pm);
    }

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: _showAddPurchaseSheet,
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: tr(ref, 'purchases'),
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, 0),
            sliver: SliverToBoxAdapter(
              child: Column(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: AppTheme.spXl, vertical: AppTheme.spLg),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          scheme.primary.withValues(alpha: 0.1),
                          scheme.secondary.withValues(alpha: 0.06),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(AppTheme.radius2xl),
                      border: Border.all(color: scheme.primary.withValues(alpha: 0.15)),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: scheme.primary.withValues(alpha: 0.15),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(Icons.shopping_bag_rounded, color: scheme.primary, size: 20),
                        ),
                        const SizedBox(width: AppTheme.spLg),
                        Expanded(
                          child: Text(
                            money(total),
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                              color: scheme.primary,
                            ),
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '${allPurchases.length}',
                              style: TextStyle(
                                fontSize: 24,
                                fontWeight: FontWeight.w900,
                                color: scheme.primary,
                              ),
                            ),
                            Text(
                              tr(ref, 'entries'),
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: scheme.onSurfaceVariant.withValues(alpha: 0.7),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  SearchBarWidget(
                    controller: _searchController,
                    hint: '${tr(ref, 'search')}...',
                    onChanged: (v) => setState(() => _search = v),
                    onClear: () {
                      _searchController.clear();
                      setState(() => _search = '');
                    },
                  ),
                ],
              ),
            ),
          ),
          if (statuses.length > 1)
            SliverToBoxAdapter(
              child: FilterChips(
                items: statuses.toList()..sort(),
                selected: _statusFilter,
                onSelected: (v) => setState(() => _statusFilter = v),
              ),
            ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spMd, AppTheme.spLg, 120),
            sliver: purchases.isEmpty
                ? SliverToBoxAdapter(
                    child: EmptyState(
                      icon: Icons.shopping_cart_outlined,
                      title: tr(ref, 'emptyPurchases'),
                    ),
                  )
                : SliverList.builder(
                    itemCount: purchases.length,
                    itemBuilder: (_, i) {
                      final purchase = purchases[i];
                      final supplier = purchase['supplierName']?.toString() ??
                          purchase['supplier']?.toString() ??
                          purchase['partyName']?.toString() ??
                          '';
                      final amount = num.tryParse(purchase['amount']?.toString() ?? '') ?? 0;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                        child: RpCard(
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => ApiDetailScreen(
                                  title: trValue(ref, supplier),
                                  entity: 'purchases',
                                  id: purchase['id']?.toString() ?? '',
                                ),
                              ),
                            );
                          },
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(9),
                                    decoration: BoxDecoration(
                                      color: scheme.primary.withValues(alpha: 0.08),
                                      shape: BoxShape.circle,
                                    ),
                                    child: Icon(Icons.local_shipping_outlined, size: 16, color: scheme.primary),
                                  ),
                                  const SizedBox(width: AppTheme.spMd),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          trValue(ref, supplier),
                                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          purchase['billNo']?.toString() ?? '',
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: AppTheme.spSm),
                                  Text(
                                    money(amount),
                                    style: TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w900,
                                      color: scheme.primary,
                                    ),
                                  ),
                                  PopupMenuButton<String>(
                                    tooltip: 'Actions',
                                    onSelected: (value) {
                                      if (value == 'edit') {
                                        showMobileRecordEditor(
                                          context, ref,
                                          entity: 'purchases',
                                          title: trValue(ref, supplier),
                                          initial: _purchaseRecord(purchase),
                                        );
                                      }
                                      if (value == 'delete') {
                                        _confirmDelete(context, ref, purchase);
                                      }
                                    },
                                    itemBuilder: (_) => [
                                      const PopupMenuItem(
                                        value: 'edit',
                                        child: Row(children: [Icon(Icons.edit_outlined, size: 18), SizedBox(width: 10), Text('Edit')]),
                                      ),
                                      const PopupMenuItem(
                                        value: 'delete',
                                        child: Row(children: [Icon(Icons.delete_outline, size: 18), SizedBox(width: 10), Text('Delete')]),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                              const SizedBox(height: AppTheme.spMd),
                              Wrap(
                                spacing: AppTheme.spSm,
                                runSpacing: AppTheme.spXs,
                                children: [
                                  StatusBadge(status: purchase['payment']?.toString() ?? ''),
                                  StatusBadge(status: purchase['status']?.toString() ?? ''),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: Text(
                                      shortDate(purchase['date']?.toString() ?? ''),
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w700,
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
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

  Future<void> _confirmDelete(BuildContext context, WidgetRef ref, Map<String, dynamic> purchase) async {
    final supplier = purchase['supplierName']?.toString() ?? purchase['supplier']?.toString() ?? purchase['partyName']?.toString() ?? '';
    final confirmed = await ConfirmDialog.show(
      context,
      title: tr(ref, 'deleteRecordTitle'),
      message: '${tr(ref, 'deleteRecordBody')}\n\n${trValue(ref, supplier)}',
      danger: true,
      confirmLabel: tr(ref, 'delete'),
    );
    if (confirmed != true) return;
    await ref.read(appControllerProvider.notifier).deleteRecord('purchases', purchase['id']?.toString() ?? '');
  }
}

class _AddPurchaseSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddPurchaseSheet> createState() => _AddPurchaseSheetState();
}

class _AddPurchaseSheetState extends ConsumerState<_AddPurchaseSheet> {
  final _supplierCtrl = TextEditingController();
  final _billNoCtrl = TextEditingController();
  final _amountCtrl = TextEditingController();
  String _payment = 'Cash';
  String _status = 'Pending';
  bool _saving = false;

  @override
  void dispose() {
    _supplierCtrl.dispose();
    _billNoCtrl.dispose();
    _amountCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Container(
      height: MediaQuery.of(context).size.height * 0.6,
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
              tr(ref, 'addPurchase'),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: tr(ref, 'supplier'),
                  required: true,
                  child: TextField(
                    controller: _supplierCtrl,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.business_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'billNo'),
                  child: TextField(
                    controller: _billNoCtrl,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.receipt_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'amount'),
                  child: TextField(
                    controller: _amountCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.money_outlined), prefixText: 'NPR '),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'payment'),
                  child: DropdownButtonFormField<String>(
                    value: _payment,
                    items: ['Cash', 'Credit', 'Online', 'Bank']
                        .map((p) => DropdownMenuItem(value: p, child: Text(trValue(ref, p))))
                        .toList(),
                    onChanged: (v) => setState(() => _payment = v ?? 'Cash'),
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.payment_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'status'),
                  child: DropdownButtonFormField<String>(
                    value: _status,
                    items: ['Pending', 'Received', 'Cancelled']
                        .map((s) => DropdownMenuItem(value: s, child: Text(trValue(ref, s))))
                        .toList(),
                    onChanged: (v) => setState(() => _status = v ?? 'Pending'),
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.assignment_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: tr(ref, 'save'),
                  expanded: true,
                  loading: _saving,
                  onPressed: _saving ? null : () async {
                    setState(() => _saving = true);
                    await ref.read(appControllerProvider.notifier).createRecord('purchases', {
                      'supplierName': _supplierCtrl.text.trim(),
                      'billNo': _billNoCtrl.text.trim(),
                      'amount': num.tryParse(_amountCtrl.text) ?? 0,
                      'payment': _payment,
                      'status': _status,
                      'date': DateTime.now().toIso8601String(),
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

Map<String, dynamic> _purchaseRecord(Map<String, dynamic> purchase) {
  return {
    'id': purchase['id'],
    'supplierName': purchase['supplierName'],
    'supplier': purchase['supplier'],
    'partyName': purchase['partyName'],
    'billNo': purchase['billNo'],
    'date': purchase['date'],
    'amount': purchase['amount'],
    'payment': purchase['payment'],
    'status': purchase['status'],
    'items': purchase['items'],
  };
}
