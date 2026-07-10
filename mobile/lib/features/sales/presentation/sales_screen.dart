import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/rp_widgets.dart';

class SalesScreen extends ConsumerStatefulWidget {
  const SalesScreen({super.key});

  @override
  ConsumerState<SalesScreen> createState() => _SalesScreenState();
}

class _SalesScreenState extends ConsumerState<SalesScreen> {
  final _searchController = TextEditingController();
  String _search = '';
  String _filter = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Sale> _filtered(List<Sale> sales) {
    var result = sales;
    if (_search.isNotEmpty) {
      final q = _search.toLowerCase();
      result = result.where((s) =>
        s.customer.toLowerCase().contains(q) ||
        s.products.toLowerCase().contains(q) ||
        s.payment.toLowerCase().contains(q)
      ).toList();
    }
    final now = DateTime.now();
    final today = now.toIso8601String().substring(0, 10);
    final weekStart = now.subtract(Duration(days: now.weekday - 1)).toIso8601String().substring(0, 10);
    final monthStart = now.subtract(Duration(days: now.day - 1)).toIso8601String().substring(0, 7);
    switch (_filter) {
      case 'Today':
        result = result.where((s) => s.date.startsWith(today)).toList();
      case 'Week':
        result = result.where((s) => s.date.compareTo(weekStart) >= 0).toList();
      case 'Month':
        result = result.where((s) => s.date.startsWith(monthStart)).toList();
    }
    return result;
  }

  void _showSaleDetail(Sale sale) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => ApiDetailScreen(
          title: trValue(ref, sale.customer),
          entity: 'sales',
          id: sale.id,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allSales = bootstrap?.sales ?? const <Sale>[];
    final sales = _filtered(allSales);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          showModalBottomSheet(
            context: context,
            isScrollControlled: true,
            backgroundColor: Colors.transparent,
            builder: (_) => _AddSaleSheet(),
          );
        },
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: tr(ref, 'sales'),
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
          SliverToBoxAdapter(
            child: FilterChips(
              items: ['All', 'Today', 'Week', 'Month'],
              selected: _filter,
              onSelected: (v) => setState(() => _filter = v),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spMd, AppTheme.spLg, 120),
            sliver: sales.isEmpty
                ? SliverToBoxAdapter(
                    child: EmptyState(
                      icon: Icons.point_of_sale_outlined,
                      title: tr(ref, 'emptySales'),
                    ),
                  )
                : SliverList.builder(
                    itemCount: sales.length,
                    itemBuilder: (_, i) {
                      final sale = sales[i];
                      return Padding(
                        padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                        child: RpCard(
                          onTap: () => _showSaleDetail(sale),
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
                                      Icons.person_outline_rounded,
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
                                          trValue(ref, sale.customer),
                                          style: const TextStyle(
                                            fontSize: 15,
                                            fontWeight: FontWeight.w900,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          trValue(ref, sale.products),
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
                                          ),
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: AppTheme.spSm),
                                  Text(
                                    money(sale.amount),
                                    style: TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w900,
                                      color: scheme.primary,
                                      letterSpacing: 0,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: AppTheme.spMd),
                              Wrap(
                                spacing: AppTheme.spSm,
                                runSpacing: AppTheme.spXs,
                                children: [
                                  StatusBadge(status: sale.payment),
                                  StatusBadge(status: sale.status),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: Text(
                                      shortDate(sale.date),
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

class _AddSaleSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddSaleSheet> createState() => _AddSaleSheetState();
}

class _AddSaleSheetState extends ConsumerState<_AddSaleSheet> {
  final _customerCtrl = TextEditingController();
  final _amountCtrl = TextEditingController();
  String _payment = 'Cash';
  final _productsCtrl = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _customerCtrl.dispose();
    _amountCtrl.dispose();
    _productsCtrl.dispose();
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
              tr(ref, 'addSale'),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: tr(ref, 'customerName'),
                  child: TextField(
                    controller: _customerCtrl,
                    decoration: const InputDecoration(hintText: 'Walk-in customer'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'products'),
                  child: TextField(
                    controller: _productsCtrl,
                    decoration: const InputDecoration(hintText: 'Item1 x2, Item2 x1'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'amount'),
                  child: TextField(
                    controller: _amountCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(prefixText: 'NPR '),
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
                    decoration: const InputDecoration(),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: tr(ref, 'save'),
                  expanded: true,
                  loading: _saving,
                  onPressed: _saving ? null : () async {
                    setState(() => _saving = true);
                    await ref.read(appControllerProvider.notifier).createSale({
                      'customer': _customerCtrl.text.isEmpty ? 'Walk-in customer' : _customerCtrl.text,
                      'products': _productsCtrl.text,
                      'amount': num.tryParse(_amountCtrl.text) ?? 0,
                      'payment': _payment,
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
