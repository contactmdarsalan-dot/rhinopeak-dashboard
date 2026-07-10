import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/rp_widgets.dart';

class PosScreen extends ConsumerStatefulWidget {
  const PosScreen({super.key});

  @override
  ConsumerState<PosScreen> createState() => _PosScreenState();
}

class _PosScreenState extends ConsumerState<PosScreen> {
  final Map<String, int> _cart = {};
  String _selectedCustomer = 'Walk-in customer';
  String _paymentMethod = 'Cash';
  String _search = '';

  List<Product> get _products {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final all = bootstrap?.products ?? const <Product>[];
    if (_search.isEmpty) return all;
    final q = _search.toLowerCase();
    return all.where((p) =>
      p.name.toLowerCase().contains(q) ||
      p.category.toLowerCase().contains(q)
    ).toList();
  }

  num get _cartTotal {
    num total = 0;
    _cart.forEach((id, qty) {
      final bootstrap = ref.watch(appControllerProvider).bootstrap;
      final product = bootstrap?.products.where((p) => p.id == id).firstOrNull;
      if (product != null) total += product.price * qty;
    });
    return total;
  }

  int get _cartCount => _cart.values.fold(0, (a, b) => a + b);

  void _addToCart(Product product) {
    setState(() {
      _cart[product.id] = (_cart[product.id] ?? 0) + 1;
    });
  }

  void _removeFromCart(Product product) {
    setState(() {
      final current = _cart[product.id] ?? 0;
      if (current <= 1) {
        _cart.remove(product.id);
      } else {
        _cart[product.id] = current - 1;
      }
    });
  }

  void _clearCart() {
    setState(() => _cart.clear());
  }

  Future<void> _saveSale() async {
    if (_cart.isEmpty) return;
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    if (bootstrap == null) return;

    final productNames = _cart.entries.map((e) {
      final p = bootstrap.products.where((pr) => pr.id == e.key).firstOrNull;
      return '${p?.name ?? 'Unknown'} x${e.value}';
    }).join(', ');

    await ref.read(appControllerProvider.notifier).createSale({
      'customer': _selectedCustomer,
      'products': productNames,
      'amount': _cartTotal,
      'payment': _paymentMethod,
      'status': 'Completed',
      'date': DateTime.now().toIso8601String(),
    });

    if (mounted) {
      setState(() => _cart.clear());
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(tr(ref, 'saved'))),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final products = _products;
    final scheme = Theme.of(context).colorScheme;

    return RpPage(
      title: tr(ref, 'quickAdd'),
      child: Column(
        children: [
          SearchBarWidget(
            controller: TextEditingController(),
            hint: '${tr(ref, 'search')}...',
            onChanged: (v) => setState(() => _search = v),
            onClear: () => setState(() => _search = ''),
          ),
          const SizedBox(height: AppTheme.spSm),
          Expanded(
            child: Row(
              children: [
                Expanded(
                  flex: 3,
                  child: products.isEmpty
                      ? EmptyState(
                          icon: Icons.inventory_2_outlined,
                          title: tr(ref, 'emptyStock'),
                        )
                      : GridView.builder(
                          padding: const EdgeInsets.only(bottom: 8),
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 3,
                            crossAxisSpacing: 6,
                            mainAxisSpacing: 6,
                            childAspectRatio: 0.85,
                          ),
                          itemCount: products.length,
                          itemBuilder: (_, i) {
                            final product = products[i];
                            final inCart = _cart.containsKey(product.id);
                            return GestureDetector(
                              onTap: () => _addToCart(product),
                              child: Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: inCart
                                      ? scheme.primary.withValues(alpha: 0.08)
                                      : scheme.surface,
                                  borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                                  border: Border.all(
                                    color: inCart
                                        ? scheme.primary.withValues(alpha: 0.3)
                                        : scheme.outline.withValues(alpha: 0.3),
                                  ),
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(
                                      Icons.inventory_2_outlined,
                                      size: 24,
                                      color: scheme.primary,
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      product.name,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      textAlign: TextAlign.center,
                                      style: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      money(product.price),
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w700,
                                        color: scheme.primary,
                                      ),
                                    ),
                                    if (inCart)
                                      Container(
                                        margin: const EdgeInsets.only(top: 2),
                                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                                        decoration: BoxDecoration(
                                          color: scheme.primary,
                                          borderRadius: BorderRadius.circular(99),
                                        ),
                                        child: Text(
                                          '${_cart[product.id]}',
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 9,
                                            fontWeight: FontWeight.w800,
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
                const SizedBox(width: AppTheme.spSm),
                Expanded(
                  flex: 2,
                  child: Container(
                    decoration: BoxDecoration(
                      color: scheme.surface,
                      borderRadius: BorderRadius.circular(AppTheme.radiusXl),
                      border: Border.all(color: scheme.outline.withValues(alpha: 0.3)),
                    ),
                    child: Column(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(AppTheme.spMd),
                          decoration: BoxDecoration(
                            color: scheme.primary.withValues(alpha: 0.06),
                            borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radiusXl)),
                          ),
                          child: Row(
                            children: [
                              Text(
                                tr(ref, 'items'),
                                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                              ),
                              const Spacer(),
                              Text(
                                '$_cartCount',
                                style: TextStyle(
                                  fontWeight: FontWeight.w900,
                                  color: scheme.primary,
                                ),
                              ),
                              if (_cartCount > 0) ...[
                                const SizedBox(width: 8),
                                GestureDetector(
                                  onTap: _clearCart,
                                  child: Icon(Icons.delete_outline, size: 16, color: AppTheme.danger),
                                ),
                              ],
                            ],
                          ),
                        ),
                        Expanded(
                          child: _cart.isEmpty
                              ? Center(
                                  child: Text(
                                    tr(ref, 'emptySales'),
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: scheme.onSurfaceVariant,
                                    ),
                                  ),
                                )
                              : ListView(
                                  padding: const EdgeInsets.all(8),
                                  children: _cart.entries.map((e) {
                                    final product = bootstrap?.products
                                        .where((p) => p.id == e.key)
                                        .firstOrNull;
                                    if (product == null) return const SizedBox.shrink();
                                    final total = product.price * e.value;
                                    return Container(
                                      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
                                      child: Row(
                                        children: [
                                          Expanded(
                                            child: Text(
                                              product.name,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                                            ),
                                          ),
                                          Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              GestureDetector(
                                                onTap: () => _removeFromCart(product),
                                                child: const Icon(Icons.remove_circle_outline, size: 16),
                                              ),
                                              const SizedBox(width: 6),
                                              Text(
                                                '${e.value}',
                                                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                                              ),
                                              const SizedBox(width: 6),
                                              GestureDetector(
                                                onTap: () => _addToCart(product),
                                                child: Icon(Icons.add_circle_outline, size: 16, color: scheme.primary),
                                              ),
                                            ],
                                          ),
                                          const SizedBox(width: 8),
                                          SizedBox(
                                            width: 60,
                                            child: Text(
                                              money(total),
                                              textAlign: TextAlign.right,
                                              style: TextStyle(
                                                fontWeight: FontWeight.w800,
                                                fontSize: 11,
                                                color: scheme.primary,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    );
                                  }).toList(),
                                ),
                        ),
                        const Divider(height: 1),
                        Padding(
                          padding: const EdgeInsets.all(AppTheme.spMd),
                          child: Column(
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: DropdownButtonFormField<String>(
                                      value: _selectedCustomer,
                                      items: (bootstrap?.customers ?? [])
                                          .map((c) => DropdownMenuItem(
                                            value: c['name']?.toString() ?? 'Walk-in customer',
                                            child: Text(c['name']?.toString() ?? 'Walk-in customer', style: const TextStyle(fontSize: 12)),
                                          ))
                                          .toList()
                                        ..insert(0, const DropdownMenuItem(
                                          value: 'Walk-in customer',
                                          child: Text('Walk-in customer', style: TextStyle(fontSize: 12)),
                                        )),
                                      onChanged: (v) => setState(() => _selectedCustomer = v ?? 'Walk-in customer'),
                                      decoration: InputDecoration(
                                        labelText: tr(ref, 'customer'),
                                        isDense: true,
                                        contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                                      ),
                                      style: const TextStyle(fontSize: 12),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: DropdownButtonFormField<String>(
                                      value: _paymentMethod,
                                      items: ['Cash', 'Credit', 'Online', 'Bank']
                                          .map((p) => DropdownMenuItem(value: p, child: Text(trValue(ref, p), style: const TextStyle(fontSize: 12))))
                                          .toList(),
                                      onChanged: (v) => setState(() => _paymentMethod = v ?? 'Cash'),
                                      decoration: InputDecoration(
                                        labelText: tr(ref, 'payment'),
                                        isDense: true,
                                        contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                                      ),
                                      style: const TextStyle(fontSize: 12),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: AppTheme.spSm),
                              Row(
                                children: [
                                  Text(
                                    '${tr(ref, 'total')}: ',
                                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                                  ),
                                  Text(
                                    money(_cartTotal),
                                    style: TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w900,
                                      color: scheme.primary,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: AppTheme.spSm),
                              RpButton(
                                label: tr(ref, 'save'),
                                expanded: true,
                                onPressed: _cartCount > 0 ? _saveSale : null,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
