import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/rp_widgets.dart';

class StockTransfersScreen extends ConsumerStatefulWidget {
  const StockTransfersScreen({super.key});

  @override
  ConsumerState<StockTransfersScreen> createState() => _StockTransfersScreenState();
}

class _StockTransfersScreenState extends ConsumerState<StockTransfersScreen> {
  final _searchController = TextEditingController();
  String _search = '';
  String _statusFilter = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _filtered(List<Map<String, dynamic>> transfers) {
    var result = transfers;
    if (_search.isNotEmpty) {
      final q = _search.toLowerCase();
      result = result.where((t) {
        final product = t['product']?.toString() ?? t['productName']?.toString() ?? '';
        final from = t['fromLocation']?.toString() ?? t['from']?.toString() ?? '';
        final to = t['toLocation']?.toString() ?? t['to']?.toString() ?? '';
        return product.toLowerCase().contains(q) ||
            from.toLowerCase().contains(q) ||
            to.toLowerCase().contains(q);
      }).toList();
    }
    if (_statusFilter != 'All') {
      result = result.where((t) => t['status']?.toString() == _statusFilter).toList();
    }
    return result;
  }

  void _showAddTransferSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddTransferSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allTransfers = bootstrap?.inventoryMovements ?? const <Map<String, dynamic>>[];
    final transfers = _filtered(allTransfers);
    final scheme = Theme.of(context).colorScheme;

    final statuses = <String>{'All'};
    for (final t in allTransfers) {
      final s = t['status']?.toString();
      if (s != null && s.isNotEmpty) statuses.add(s);
    }

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: _showAddTransferSheet,
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: tr(ref, 'stockTransfers'),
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
            sliver: allTransfers.isEmpty
                ? SliverToBoxAdapter(
                    child: EmptyState(
                      icon: Icons.swap_horiz_rounded,
                      title: tr(ref, 'emptyStockTransfers'),
                      subtitle: tr(ref, 'stockTransfersHelp'),
                      action: RpButton(
                        label: tr(ref, 'newTransfer'),
                        icon: Icons.add_rounded,
                        onPressed: _showAddTransferSheet,
                      ),
                    ),
                  )
                : transfers.isEmpty
                    ? SliverToBoxAdapter(
                        child: EmptyState(
                          icon: Icons.search_off_rounded,
                          title: '${tr(ref, 'noTransfersMatch')} "$_search"',
                        ),
                      )
                    : SliverList.builder(
                        itemCount: transfers.length,
                        itemBuilder: (_, i) {
                          final transfer = transfers[i];
                          final product = transfer['product']?.toString() ??
                              transfer['productName']?.toString() ?? '';
                          final from = transfer['fromLocation']?.toString() ??
                              transfer['from']?.toString() ?? '';
                          final to = transfer['toLocation']?.toString() ??
                              transfer['to']?.toString() ?? '';
                          final qty = num.tryParse(transfer['quantity']?.toString() ?? '') ?? 0;
                          final date = transfer['date']?.toString() ?? '';
                          final status = transfer['status']?.toString() ?? '';
                          final id = transfer['id']?.toString() ?? '';
                          return Padding(
                            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                            child: RpCard(
                              onTap: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => ApiDetailScreen(
                                      title: trValue(ref, product),
                                      entity: 'inventory-movements',
                                      id: id,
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
                                        child: Icon(Icons.swap_horiz_rounded, size: 16, color: scheme.primary),
                                      ),
                                      const SizedBox(width: AppTheme.spMd),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              trValue(ref, product),
                                              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              '$from \u2192 $to',
                                              style: TextStyle(
                                                fontSize: 12,
                                                color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      Text(
                                        quantity(qty, ''),
                                        style: TextStyle(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w900,
                                          color: scheme.primary,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: AppTheme.spMd),
                                  Wrap(
                                    spacing: AppTheme.spSm,
                                    runSpacing: AppTheme.spXs,
                                    children: [
                                      if (status.isNotEmpty)
                                        StatusBadge(status: status),
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                                          borderRadius: BorderRadius.circular(99),
                                        ),
                                        child: Text(
                                          shortDate(date),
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
}

class _AddTransferSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddTransferSheet> createState() => _AddTransferSheetState();
}

class _AddTransferSheetState extends ConsumerState<_AddTransferSheet> {
  final _quantityCtrl = TextEditingController();
  String? _productId;
  String? _fromLocation;
  String? _toLocation;
  bool _saving = false;

  @override
  void dispose() {
    _quantityCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final products = bootstrap?.products ?? const [];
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
              tr(ref, 'newTransfer'),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: tr(ref, 'product'),
                  required: true,
                  child: DropdownButtonFormField<String>(
                    value: _productId,
                    items: products.map((p) => DropdownMenuItem(
                      value: p.id,
                      child: Text(trValue(ref, p.name)),
                    )).toList(),
                    onChanged: (v) => setState(() => _productId = v),
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.inventory_2_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'fromLocation'),
                  required: true,
                  child: TextField(
                    controller: TextEditingController.fromValue(
                      TextEditingValue(text: _fromLocation ?? 'Main Stock'),
                    ),
                    onChanged: (v) => setState(() => _fromLocation = v),
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.location_on_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'toLocation'),
                  required: true,
                  child: TextField(
                    controller: TextEditingController.fromValue(
                      TextEditingValue(text: _toLocation ?? ''),
                    ),
                    onChanged: (v) => setState(() => _toLocation = v),
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.flag_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'quantity'),
                  child: TextField(
                    controller: _quantityCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.layers_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: tr(ref, 'save'),
                  expanded: true,
                  loading: _saving,
                  onPressed: _saving ? null : () async {
                    if (_productId == null) return;
                    setState(() => _saving = true);
                    await ref.read(appControllerProvider.notifier).recordStockMovement({
                      'productId': _productId,
                      'productName': products.firstWhere((p) => p.id == _productId).name,
                      'fromLocation': _fromLocation ?? 'Main Stock',
                      'toLocation': _toLocation ?? '',
                      'quantity': num.tryParse(_quantityCtrl.text) ?? 0,
                      'type': 'transfer',
                      'status': 'Completed',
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
