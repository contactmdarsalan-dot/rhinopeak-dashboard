import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class InventoryScreen extends ConsumerStatefulWidget {
  const InventoryScreen({super.key});

  @override
  ConsumerState<InventoryScreen> createState() => _InventoryScreenState();
}

class _InventoryScreenState extends ConsumerState<InventoryScreen> {
  final _searchController = TextEditingController();
  String _search = '';
  String _categoryFilter = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Product> _filtered(List<Product> products) {
    var result = products;
    if (_search.isNotEmpty) {
      final q = _search.toLowerCase();
      result = result.where((p) =>
        p.name.toLowerCase().contains(q) ||
        p.category.toLowerCase().contains(q)
      ).toList();
    }
    if (_categoryFilter != 'All') {
      result = result.where((p) => p.category == _categoryFilter).toList();
    }
    return result;
  }

  void _showProductDetail(Product product) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => ApiDetailScreen(
          title: trValue(ref, product.name),
          entity: 'inventory',
          id: product.id,
        ),
      ),
    );
  }

  void _showProductActions(Product product) {
    RpModal.show(
      context,
      title: trValue(ref, product.name),
      subtitle: '${trValue(ref, product.category)} \u2022 ${trQuantity(ref, product.stock, product.unit)}',
      children: [
        KpiCard(
          label: tr(ref, 'price'),
          value: money(product.price),
          icon: Icons.sell_outlined,
        ),
        const SizedBox(height: AppTheme.spMd),
        KpiCard(
          label: tr(ref, 'cost'),
          value: money(product.costPrice),
          icon: Icons.money_off_outlined,
        ),
        const SizedBox(height: AppTheme.spMd),
        RpButton(
          label: tr(ref, 'view'),
          icon: Icons.visibility_outlined,
          expanded: true,
          onPressed: () {
            Navigator.of(context).pop();
            _showProductDetail(product);
          },
        ),
        const SizedBox(height: AppTheme.spSm),
        RpButton(
          label: tr(ref, 'edit'),
          icon: Icons.edit_outlined,
          variant: 'secondary',
          expanded: true,
          onPressed: () {
            Navigator.of(context).pop();
            showMobileRecordEditor(
              context, ref,
              entity: 'inventory',
              title: trValue(ref, product.name),
              initial: _productRecord(product),
            );
          },
        ),
        const SizedBox(height: AppTheme.spSm),
        RpButton(
          label: tr(ref, 'delete'),
          icon: Icons.delete_outline_rounded,
          variant: 'danger',
          expanded: true,
          onPressed: () async {
            Navigator.of(context).pop();
            await _confirmDeleteProduct(product);
          },
        ),
      ],
    );
  }

  Future<void> _confirmDeleteProduct(Product product) async {
    final confirmed = await ConfirmDialog.show(
      context,
      title: tr(ref, 'deleteRecordTitle'),
      message: '${tr(ref, 'deleteRecordBody')}\n\n${trValue(ref, product.name)}',
      danger: true,
      confirmLabel: tr(ref, 'delete'),
    );
    if (confirmed != true) return;
    await ref.read(appControllerProvider.notifier).deleteRecord('inventory', product.id);
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allProducts = bootstrap?.products ?? const <Product>[];
    final products = _filtered(allProducts);
    final categories = {'All', ...?bootstrap?.inventoryCategories};
    for (final p in allProducts) {
      if (p.category.trim().isNotEmpty) categories.add(p.category.trim());
    }
    final categoryList = categories.toList()..sort();
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return RpPage(
      title: tr(ref, 'inventory'),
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
                const SizedBox(height: AppTheme.spMd),
              ],
            ),
          ),
        ),
        if (categoryList.length > 1)
          SliverToBoxAdapter(
            child: FilterChips(
              items: categoryList,
              selected: _categoryFilter,
              onSelected: (v) => setState(() => _categoryFilter = v),
            ),
          ),
        if (allProducts.isNotEmpty)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spMd, AppTheme.spLg, AppTheme.spSm),
            sliver: SliverToBoxAdapter(
              child: Row(
                children: [
                  Expanded(
                    child: _StatPill(
                      label: tr(ref, 'totalItems'),
                      value: '${products.length}',
                      color: scheme.primary,
                      isDark: isDark,
                    ),
                  ),
                  const SizedBox(width: AppTheme.spSm),
                  Expanded(
                    child: _StatPill(
                      label: tr(ref, 'lowStock'),
                      value: '${allProducts.where((p) => p.stock <= p.reorderLevel).length}',
                      color: AppTheme.warning,
                      isDark: isDark,
                    ),
                  ),
                ],
              ),
            ),
          ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, 120),
          sliver: products.isEmpty
              ? SliverToBoxAdapter(
                  child: EmptyState(
                    icon: Icons.inventory_2_outlined,
                    title: _search.isNotEmpty
                        ? '${tr(ref, 'noProductsMatch')} "$_search"'
                        : tr(ref, 'emptyStock'),
                  ),
                )
              : SliverList.builder(
                  itemCount: products.length,
                  itemBuilder: (_, i) {
                    final product = products[i];
                    final isLow = product.stock <= product.reorderLevel;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                      child: RpCard(
                        onTap: () => _showProductActions(product),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: scheme.primary.withValues(alpha: isDark ? 0.12 : 0.08),
                                    borderRadius: BorderRadius.circular(AppTheme.radius2xl),
                                  ),
                                  child: Icon(
                                    Icons.inventory_2_outlined,
                                    size: 18,
                                    color: scheme.primary,
                                  ),
                                ),
                                const SizedBox(width: AppTheme.spMd),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        trValue(ref, product.name),
                                        style: const TextStyle(
                                          fontSize: 15,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        trValue(ref, product.category),
                                        style: TextStyle(
                                          fontSize: 12,
                                          color: scheme.onSurfaceVariant.withValues(alpha: 0.75),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                StatusBadge(status: product.status),
                              ],
                            ),
                            const SizedBox(height: AppTheme.spMd),
                            Row(
                              children: [
                                Expanded(
                                  child: _MiniMetric(
                                    label: tr(ref, 'stock'),
                                    value: trQuantity(ref, product.stock, product.unit),
                                    icon: Icons.layers_outlined,
                                    highlight: isLow,
                                  ),
                                ),
                                Container(
                                  width: 1, height: 28,
                                  color: scheme.outlineVariant.withValues(alpha: 0.3),
                                  margin: const EdgeInsets.symmetric(horizontal: AppTheme.spSm),
                                ),
                                Expanded(
                                  child: _MiniMetric(
                                    label: tr(ref, 'price'),
                                    value: money(product.price),
                                    icon: Icons.sell_outlined,
                                  ),
                                ),
                                Container(
                                  width: 1, height: 28,
                                  color: scheme.outlineVariant.withValues(alpha: 0.3),
                                  margin: const EdgeInsets.symmetric(horizontal: AppTheme.spSm),
                                ),
                                Expanded(
                                  child: _MiniMetric(
                                    label: tr(ref, 'reorder'),
                                    value: trQuantity(ref, product.reorderLevel, product.unit),
                                    icon: Icons.warning_amber_rounded,
                                    highlight: isLow,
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

class _StatPill extends StatelessWidget {
  const _StatPill({
    required this.label,
    required this.value,
    required this.color,
    required this.isDark,
  });

  final String label;
  final String value;
  final Color color;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg, vertical: AppTheme.spMd),
      decoration: BoxDecoration(
        color: color.withValues(alpha: isDark ? 0.12 : 0.07),
        borderRadius: BorderRadius.circular(AppTheme.radius2xl),
        border: Border.all(color: color.withValues(alpha: isDark ? 0.25 : 0.15)),
      ),
      child: Row(
        children: [
          Text(
            value,
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w900,
              color: color,
            ),
          ),
          const SizedBox(width: AppTheme.spSm),
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: color.withValues(alpha: 0.8),
            ),
          ),
        ],
      ),
    );
  }
}

class _MiniMetric extends StatelessWidget {
  const _MiniMetric({
    required this.label,
    required this.value,
    required this.icon,
    this.highlight = false,
  });

  final String label;
  final String value;
  final IconData icon;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final valueColor = highlight ? AppTheme.danger : scheme.onSurface;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w700,
            color: scheme.onSurfaceVariant.withValues(alpha: 0.65),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          value,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w900,
            color: valueColor,
          ),
        ),
      ],
    );
  }
}

class _AddProductSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddProductSheet> createState() => _AddProductSheetState();
}

class _AddProductSheetState extends ConsumerState<_AddProductSheet> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _supplier = TextEditingController();
  final _stock = TextEditingController(text: '0');
  final _reorder = TextEditingController(text: '5');
  final _price = TextEditingController(text: '0');
  final _cost = TextEditingController(text: '0');
  String _unit = 'pcs';
  String? _category;
  bool _saving = false;

  @override
  void dispose() {
    _name.dispose();
    _supplier.dispose();
    _stock.dispose();
    _reorder.dispose();
    _price.dispose();
    _cost.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    await ref.read(appControllerProvider.notifier).createProduct({
      'name': _name.text.trim(),
      'category': _category ?? 'General',
      'unit': _unit,
      'stock': num.tryParse(_stock.text) ?? 0,
      'reorderLevel': num.tryParse(_reorder.text) ?? 0,
      'price': num.tryParse(_price.text) ?? 0,
      'costPrice': num.tryParse(_cost.text) ?? 0,
      'supplier': _supplier.text.trim(),
      'taxRate': ref.read(appControllerProvider).bootstrap?.settings.taxRate ?? 13,
      'active': true,
      'status': 'In Stock',
    });
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final categories = <String>{'General', ...?bootstrap?.inventoryCategories};
    final scheme = Theme.of(context).colorScheme;

    return Container(
      height: MediaQuery.of(context).size.height * 0.8,
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radius3xl)),
      ),
      child: Form(
        key: _formKey,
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
                tr(ref, 'addProduct'),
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
                    child: TextFormField(
                      controller: _name,
                      validator: (v) => v == null || v.trim().isEmpty ? tr(ref, 'required') : null,
                      decoration: const InputDecoration(prefixIcon: Icon(Icons.shopping_bag_outlined)),
                    ),
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  RpField(
                    label: tr(ref, 'category'),
                    child: DropdownButtonFormField<String>(
                      value: _category ?? categories.first,
                      items: categories.map((c) => DropdownMenuItem(value: c, child: Text(trValue(ref, c)))).toList(),
                      onChanged: (v) => setState(() => _category = v),
                      decoration: const InputDecoration(prefixIcon: Icon(Icons.category_outlined)),
                    ),
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  RpField(
                    label: tr(ref, 'unit'),
                    child: DropdownButtonFormField<String>(
                      value: _unit,
                      items: const ['pcs', 'kg', 'liter', 'meter', 'box', 'service']
                          .map((u) => DropdownMenuItem(value: u, child: Text(trValue(ref, u))))
                          .toList(),
                      onChanged: (v) => setState(() => _unit = v ?? 'pcs'),
                      decoration: const InputDecoration(prefixIcon: Icon(Icons.straighten_outlined)),
                    ),
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  RpField(
                    label: tr(ref, 'supplier'),
                    child: TextFormField(
                      controller: _supplier,
                      decoration: const InputDecoration(prefixIcon: Icon(Icons.local_shipping_outlined)),
                    ),
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  Row(
                    children: [
                      Expanded(
                        child: RpField(
                          label: tr(ref, 'stock'),
                          child: TextFormField(
                            controller: _stock,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.]'))],
                            decoration: const InputDecoration(),
                          ),
                        ),
                      ),
                      const SizedBox(width: AppTheme.spSm),
                      Expanded(
                        child: RpField(
                          label: tr(ref, 'reorder'),
                          child: TextFormField(
                            controller: _reorder,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.]'))],
                            decoration: const InputDecoration(),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  Row(
                    children: [
                      Expanded(
                        child: RpField(
                          label: tr(ref, 'price'),
                          child: TextFormField(
                            controller: _price,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.]'))],
                            decoration: const InputDecoration(prefixText: 'NPR '),
                          ),
                        ),
                      ),
                      const SizedBox(width: AppTheme.spSm),
                      Expanded(
                        child: RpField(
                          label: tr(ref, 'cost'),
                          child: TextFormField(
                            controller: _cost,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.]'))],
                            decoration: const InputDecoration(prefixText: 'NPR '),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppTheme.spXl),
                  RpButton(
                    label: tr(ref, 'save'),
                    expanded: true,
                    loading: _saving,
                    onPressed: _saving ? null : _save,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

Map<String, dynamic> _productRecord(Product product) {
  return {
    'id': product.id,
    'name': product.name,
    'category': product.category,
    'unit': product.unit,
    'stock': product.stock,
    'reorderLevel': product.reorderLevel,
    'price': product.price,
    'costPrice': product.costPrice,
    'supplier': product.supplier,
    'status': product.status,
  };
}
