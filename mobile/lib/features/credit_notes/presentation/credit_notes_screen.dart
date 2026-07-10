import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class CreditNotesScreen extends ConsumerStatefulWidget {
  const CreditNotesScreen({super.key});

  @override
  ConsumerState<CreditNotesScreen> createState() => _CreditNotesScreenState();
}

class _CreditNotesScreenState extends ConsumerState<CreditNotesScreen> {
  String _statusFilter = 'All';

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final creditLedger = bootstrap?.creditLedger ?? const <Map<String, dynamic>>[];
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final statuses = <String>{'All'};
    for (final c in creditLedger) {
      statuses.add(c['status']?.toString() ?? 'Draft');
    }
    if (!statuses.contains(_statusFilter)) _statusFilter = 'All';

    final filtered = _statusFilter == 'All'
        ? creditLedger
        : creditLedger.where((c) => (c['status']?.toString() ?? 'Draft') == _statusFilter).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(tr(ref, 'creditNotes')),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.read(appControllerProvider.notifier).refreshBootstrap(),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showCreateSheet(context),
        child: const Icon(Icons.add_rounded),
      ),
      body: Column(
        children: [
          if (statuses.length > 1)
            SizedBox(
              height: 40,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg, vertical: 4),
                children: statuses.map((s) {
                  final selected = s == _statusFilter;
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      label: Text(s, style: TextStyle(fontSize: AppTheme.fsSm, fontWeight: FontWeight.w600)),
                      selected: selected,
                      onSelected: (_) => setState(() => _statusFilter = s),
                      selectedColor: scheme.primary.withValues(alpha: 0.15),
                      backgroundColor: scheme.surface,
                      side: BorderSide(color: scheme.outline.withValues(alpha: 0.3)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                      labelStyle: TextStyle(color: selected ? scheme.primary : null),
                    ),
                  );
                }).toList(),
              ),
            ),
          Expanded(
            child: filtered.isEmpty
                ? EmptyState(
                    icon: Icons.receipt_long_rounded,
                    title: tr(ref, 'noCreditNotes'),
                    subtitle: tr(ref, 'createFirstCreditNote'),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, AppTheme.sp5xl),
                    itemCount: filtered.length,
                    separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spMd),
                    itemBuilder: (_, i) {
                      final cn = filtered[i];
                      final number = cn['creditNoteNumber']?.toString() ?? cn['number']?.toString() ?? cn['id']?.toString() ?? '';
                      final customer = cn['customer']?.toString() ?? cn['customerName']?.toString() ?? 'Walk-in';
                      final amount = double.tryParse(cn['amount']?.toString() ?? '0') ?? 0;
                      final date = cn['date']?.toString() ?? cn['createdAt']?.toString() ?? '';
                      final status = cn['status']?.toString() ?? 'Draft';

                      return RpCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(9),
                                  decoration: BoxDecoration(
                                    color: AppTheme.warning.withValues(alpha: isDark ? 0.12 : 0.08),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.receipt_long_rounded, size: 16, color: AppTheme.warning),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(number, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15)),
                                      const SizedBox(height: 2),
                                      Text(
                                        customer,
                                        style: TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant.withValues(alpha: 0.8)),
                                      ),
                                    ],
                                  ),
                                ),
                                StatusBadge(status: status),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Text(
                                  money(amount),
                                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16, color: AppTheme.warning),
                                ),
                                const Spacer(),
                                Text(
                                  shortDate(date),
                                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant.withValues(alpha: 0.7)),
                                ),
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  void _showCreateSheet(BuildContext context) {
    final customerCtrl = TextEditingController();
    final amountCtrl = TextEditingController();
    final reasonCtrl = TextEditingController();
    bool saving = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            return Container(
              padding: EdgeInsets.only(
                left: AppTheme.spLg,
                right: AppTheme.spLg,
                top: AppTheme.spLg,
                bottom: MediaQuery.of(ctx).viewInsets.bottom + AppTheme.sp2xl,
              ),
              decoration: BoxDecoration(
                color: Theme.of(ctx).colorScheme.surface,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radius3xl)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 40, height: 4,
                      decoration: BoxDecoration(
                        color: Theme.of(ctx).colorScheme.outlineVariant,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    tr(ref, 'createCreditNote'),
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    tr(ref, 'createCreditNoteDescription'),
                    style: TextStyle(fontSize: 13, color: Theme.of(ctx).colorScheme.onSurfaceVariant),
                  ),
                  const Divider(height: 24),
                  RpField(
                    label: tr(ref, 'customer'),
                    child: TextField(
                      controller: customerCtrl,
                      decoration: const InputDecoration(hintText: 'Customer name'),
                    ),
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  RpField(
                    label: tr(ref, 'amount'),
                    child: TextField(
                      controller: amountCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(hintText: 'Amount'),
                    ),
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  RpField(
                    label: tr(ref, 'reason'),
                    child: TextField(
                      controller: reasonCtrl,
                      maxLines: 3,
                      decoration: const InputDecoration(hintText: 'Credit note reason'),
                    ),
                  ),
                  const SizedBox(height: AppTheme.spXl),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => Navigator.of(ctx).pop(),
                          child: Text(tr(ref, 'cancel')),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: FilledButton(
                          onPressed: saving
                              ? null
                              : () async {
                                  setModalState(() => saving = true);
                                  try {
                                    await ref.read(appControllerProvider.notifier).createRecord('credit-ledger', {
                                      'customer': customerCtrl.text.trim(),
                                      'amount': double.tryParse(amountCtrl.text.trim()) ?? 0,
                                      'reason': reasonCtrl.text.trim(),
                                      'date': DateTime.now().toIso8601String().substring(0, 10),
                                    });
                                    if (ctx.mounted) {
                                      Navigator.of(ctx).pop();
                                      ScaffoldMessenger.of(context).showSnackBar(
                                        const SnackBar(content: Text('Credit note created'), behavior: SnackBarBehavior.floating),
                                      );
                                    }
                                  } catch (e) {
                                    if (ctx.mounted) {
                                      setModalState(() => saving = false);
                                      ScaffoldMessenger.of(ctx).showSnackBar(
                                        SnackBar(content: Text('Error: $e'), behavior: SnackBarBehavior.floating),
                                      );
                                    }
                                  } finally {
                                    customerCtrl.dispose();
                                    amountCtrl.dispose();
                                    reasonCtrl.dispose();
                                  }
                                },
                          child: saving
                              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                              : Text(tr(ref, 'save')),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }
}
