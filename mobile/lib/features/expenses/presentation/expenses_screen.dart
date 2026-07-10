import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class ExpensesScreen extends ConsumerStatefulWidget {
  const ExpensesScreen({super.key});

  @override
  ConsumerState<ExpensesScreen> createState() => _ExpensesScreenState();
}

class _ExpensesScreenState extends ConsumerState<ExpensesScreen> {
  final _searchController = TextEditingController();
  String _search = '';
  String _categoryFilter = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _filtered(List<Map<String, dynamic>> expenses) {
    var result = expenses;
    if (_search.isNotEmpty) {
      final q = _search.toLowerCase();
      result = result.where((e) =>
        (e['category']?.toString() ?? '').toLowerCase().contains(q) ||
        (e['vendor']?.toString() ?? '').toLowerCase().contains(q)
      ).toList();
    }
    if (_categoryFilter != 'All') {
      result = result.where((e) => e['category']?.toString() == _categoryFilter).toList();
    }
    return result;
  }

  void _showAddExpenseSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AddExpenseSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allExpenses = bootstrap?.expenses ?? const <Map<String, dynamic>>[];
    final expenses = _filtered(allExpenses);
    final total = bootstrap?.expenseTotal ?? 0;
    final scheme = Theme.of(context).colorScheme;

    final categories = {'All', ...?bootstrap?.expenseCategories};
    for (final e in allExpenses) {
      final cat = e['category']?.toString();
      if (cat != null && cat.isNotEmpty) categories.add(cat);
    }

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: _showAddExpenseSheet,
        child: const Icon(Icons.add_rounded),
      ),
      body: RpPage(
        title: tr(ref, 'expenses'),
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
                          child: Icon(Icons.receipt_long_rounded, color: scheme.primary, size: 20),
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
                              '${categories.length - 1}',
                              style: TextStyle(
                                fontSize: 24,
                                fontWeight: FontWeight.w900,
                                color: scheme.primary,
                              ),
                            ),
                            Text(
                              tr(ref, 'categories'),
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
          if (categories.length > 1)
            SliverToBoxAdapter(
              child: FilterChips(
                items: categories.toList()..sort(),
                selected: _categoryFilter,
                onSelected: (v) => setState(() => _categoryFilter = v),
              ),
            ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spMd, AppTheme.spLg, 120),
            sliver: expenses.isEmpty
                ? SliverToBoxAdapter(
                    child: EmptyState(
                      icon: Icons.receipt_long_outlined,
                      title: tr(ref, 'emptyExpenses'),
                    ),
                  )
                : SliverList.builder(
                    itemCount: expenses.length,
                    itemBuilder: (_, i) {
                      final expense = expenses[i];
                      final category = expense['category']?.toString() ?? '';
                      final vendor = expense['vendor']?.toString() ?? '';
                      final date = expense['date']?.toString() ?? '';
                      final amount = (expense['amount'] is num) ? expense['amount'] as num : 0;
                      final id = expense['id']?.toString() ?? '';
                      return Padding(
                        padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                        child: RpCard(
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => ApiDetailScreen(
                                  title: trValue(ref, category),
                                  entity: 'expenses',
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
                                    child: Icon(Icons.category_outlined, size: 16, color: scheme.primary),
                                  ),
                                  const SizedBox(width: AppTheme.spMd),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          trValue(ref, category),
                                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          vendor,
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
                                          entity: 'expenses',
                                          title: trValue(ref, category),
                                          initial: _expenseRecord(expense),
                                        );
                                      }
                                      if (value == 'delete') {
                                        _confirmDelete(context, ref, expense);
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
                                  StatusBadge(status: category),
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

  Future<void> _confirmDelete(BuildContext context, WidgetRef ref, Map<String, dynamic> expense) async {
    final confirmed = await ConfirmDialog.show(
      context,
      title: tr(ref, 'deleteRecordTitle'),
      message: '${tr(ref, 'deleteRecordBody')}\n\n${expense['category']}',
      danger: true,
      confirmLabel: tr(ref, 'delete'),
    );
    if (confirmed != true) return;
    await ref.read(appControllerProvider.notifier).deleteRecord('expenses', expense['id']?.toString() ?? '');
  }
}

class _AddExpenseSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_AddExpenseSheet> createState() => _AddExpenseSheetState();
}

class _AddExpenseSheetState extends ConsumerState<_AddExpenseSheet> {
  final _vendorCtrl = TextEditingController();
  final _amountCtrl = TextEditingController();
  final _noteCtrl = TextEditingController();
  String? _category;
  bool _saving = false;

  @override
  void dispose() {
    _vendorCtrl.dispose();
    _amountCtrl.dispose();
    _noteCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final categories = <String>{...?bootstrap?.expenseCategories};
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
              tr(ref, 'addExpense'),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: tr(ref, 'category'),
                  required: true,
                  child: DropdownButtonFormField<String>(
                    value: _category ?? categories.firstOrNull,
                    items: categories.map((c) => DropdownMenuItem(value: c, child: Text(trValue(ref, c)))).toList(),
                    onChanged: (v) => setState(() => _category = v),
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.category_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'vendor'),
                  child: TextField(
                    controller: _vendorCtrl,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.business_outlined)),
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
                  label: tr(ref, 'note'),
                  child: TextField(
                    controller: _noteCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(prefixIcon: Icon(Icons.notes_outlined)),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: tr(ref, 'save'),
                  expanded: true,
                  loading: _saving,
                  onPressed: _saving ? null : () async {
                    if (_category == null) return;
                    setState(() => _saving = true);
                    await ref.read(appControllerProvider.notifier).createExpense({
                      'category': _category!,
                      'vendor': _vendorCtrl.text.trim(),
                      'amount': num.tryParse(_amountCtrl.text) ?? 0,
                      'note': _noteCtrl.text.trim(),
                      'date': DateTime.now().toIso8601String(),
                      'paymentMethod': 'Cash',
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

Map<String, dynamic> _expenseRecord(Map<String, dynamic> expense) {
  return {
    'id': expense['id'],
    'category': expense['category'],
    'vendor': expense['vendor'],
    'amount': expense['amount'],
    'taxAmount': expense['taxAmount'],
    'paymentMethod': expense['paymentMethod'],
    'date': expense['date'],
    'note': expense['note'],
  };
}
