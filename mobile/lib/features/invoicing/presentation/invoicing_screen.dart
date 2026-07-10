import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/rp_widgets.dart';

class InvoicingScreen extends ConsumerStatefulWidget {
  const InvoicingScreen({super.key});

  @override
  ConsumerState<InvoicingScreen> createState() => _InvoicingScreenState();
}

class _InvoicingScreenState extends ConsumerState<InvoicingScreen> {
  final _searchController = TextEditingController();
  String _search = '';
  String _statusFilter = 'All';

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
        s.id.toLowerCase().contains(q)
      ).toList();
    }
    if (_statusFilter != 'All') {
      result = result.where((s) =>
        s.status == _statusFilter || s.payment == _statusFilter
      ).toList();
    }
    return result;
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allSales = bootstrap?.sales ?? const <Sale>[];
    final sales = _filtered(allSales);
    final scheme = Theme.of(context).colorScheme;

    final statuses = <String>{'All'};
    for (final s in allSales) {
      if (s.status.isNotEmpty) statuses.add(s.status);
      if (s.payment.isNotEmpty) statuses.add(s.payment);
    }

    return RpPage(
      title: tr(ref, 'invoices'),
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
          sliver: sales.isEmpty
              ? SliverToBoxAdapter(
                  child: EmptyState(
                    icon: Icons.receipt_long_outlined,
                    title: tr(ref, 'emptyInvoices'),
                  ),
                )
              : SliverList.builder(
                  itemCount: sales.length,
                  itemBuilder: (_, i) {
                    final sale = sales[i];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                      child: RpCard(
                        onTap: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ApiDetailScreen(
                                title: trValue(ref, sale.customer),
                                entity: 'sales',
                                id: sale.id,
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
                                  child: Icon(Icons.receipt_rounded, size: 16, color: scheme.primary),
                                ),
                                const SizedBox(width: AppTheme.spMd),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        '#${sale.id.length > 8 ? sale.id.substring(0, 8).toUpperCase() : sale.id.toUpperCase()}',
                                        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        trValue(ref, sale.customer),
                                        style: TextStyle(
                                          fontSize: 12,
                                          color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
                                        ),
                                        maxLines: 1,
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
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: AppTheme.spMd),
                            Wrap(
                              spacing: AppTheme.spSm,
                              runSpacing: AppTheme.spXs,
                              children: [
                                StatusBadge(status: sale.status),
                                StatusBadge(status: sale.payment),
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
    );
  }
}
