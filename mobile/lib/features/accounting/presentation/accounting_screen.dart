import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class AccountingScreen extends ConsumerWidget {
  const AccountingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final accounts = bootstrap?.journalEntries ?? const [];
    return RpPage(
      title: tr(ref, 'accounting'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _AccountGroupCard(
            title: tr(ref, 'assets'),
            icon: Icons.account_balance_outlined,
            count: _countByType(accounts, 'Asset'),
          ),
          const SizedBox(height: AppTheme.spSm),
          _AccountGroupCard(
            title: tr(ref, 'liabilities'),
            icon: Icons.credit_card_outlined,
            count: _countByType(accounts, 'Liability'),
          ),
          const SizedBox(height: AppTheme.spSm),
          _AccountGroupCard(
            title: tr(ref, 'income'),
            icon: Icons.trending_up_rounded,
            count: _countByType(accounts, 'Income'),
          ),
          const SizedBox(height: AppTheme.spSm),
          _AccountGroupCard(
            title: tr(ref, 'expenses'),
            icon: Icons.money_off_rounded,
            count: _countByType(accounts, 'Expense'),
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'journalEntries')),
          const SizedBox(height: AppTheme.spSm),
          if (accounts.isEmpty)
            EmptyState(
              icon: Icons.book_outlined,
              title: tr(ref, 'emptyJournalEntries'),
            )
          else
            ...List.generate(accounts.length, (i) {
              final entry = accounts[i];
              return Padding(
                padding: EdgeInsets.only(bottom: i < accounts.length - 1 ? AppTheme.spSm : 0),
                child: _JournalEntryCard(entry: entry),
              );
            }),
        ],
      ),
    );
  }

  int _countByType(List<dynamic> entries, String type) {
    return entries.where((e) => (e['accountType'] as String? ?? '') == type).length;
  }

}

class _AccountGroupCard extends StatelessWidget {
  const _AccountGroupCard({required this.title, required this.icon, required this.count});
  final String title;
  final IconData icon;
  final int count;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(AppTheme.spMd),
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(color: scheme.outline.withValues(alpha: 0.4)),
      ),
      child: Row(children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(color: scheme.primary.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
          child: Icon(icon, size: 18, color: scheme.primary),
        ),
        const SizedBox(width: AppTheme.spMd),
        Expanded(child: Text(title, style: TextStyle(fontWeight: FontWeight.w600, fontSize: AppTheme.fsLg, color: scheme.onSurface))),
        StatusBadge(status: '$count ${count == 1 ? 'entry' : 'entries'}'),
      ]),
    );
  }
}

class _JournalEntryCard extends ConsumerWidget {
  const _JournalEntryCard({required this.entry});
  final Map<String, dynamic> entry;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final date = entry['date']?.toString() ?? '';
    final description = entry['description']?.toString() ?? '';
    final totalDebit = num.tryParse(entry['totalDebit']?.toString() ?? '') ?? 0;
    final totalCredit = num.tryParse(entry['totalCredit']?.toString() ?? '') ?? 0;
    final lines = entry['lines'] is List ? entry['lines'] as List : <dynamic>[];
    return RpCard(
      onTap: () => _showJournalDetail(context, ref, entry, lines),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: scheme.primary.withValues(alpha: 0.08), shape: BoxShape.circle),
            child: Icon(Icons.receipt_outlined, size: 16, color: scheme.primary),
          ),
          const SizedBox(width: AppTheme.spMd),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(trValue(ref, description), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
              const SizedBox(height: 2),
              Text(shortDate(date), style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant)),
            ]),
          ),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text(money(totalDebit), style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: scheme.primary)),
            Text(money(totalCredit), style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.textMuted)),
          ]),
        ]),
        if (lines.isNotEmpty) ...[
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: Divider(height: 1),
          ),
          ...List.generate(lines.length.clamp(0, 3), (i) {
            final line = lines[i] as Map<String, dynamic>;
            final accountName = line['accountName']?.toString() ?? '';
            final debit = num.tryParse(line['debit']?.toString() ?? '') ?? 0;
            final credit = num.tryParse(line['credit']?.toString() ?? '') ?? 0;
            return Padding(
              padding: EdgeInsets.only(bottom: i < lines.length - 1 ? 4 : 0),
              child: Row(children: [
                Icon(Icons.circle, size: 4, color: scheme.onSurfaceVariant),
                const SizedBox(width: 8),
                Expanded(child: Text(trValue(ref, accountName), style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant))),
                if (debit > 0) Text(money(debit), style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: scheme.primary)),
                if (credit > 0) Text(money(credit), style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.warning)),
              ]),
            );
          }),
          if (lines.length > 3)
            Text('+${lines.length - 3} more', style: TextStyle(fontSize: 11, color: scheme.primary, fontWeight: FontWeight.w600)),
        ],
      ]),
    );
  }
}

void _showJournalDetail(BuildContext context, WidgetRef ref, Map<String, dynamic> entry, List<dynamic> lines) {
  RpModal.show(context, title: trValue(ref, entry['description']?.toString() ?? ''), subtitle: shortDate(entry['date']?.toString() ?? ''), children: [
    if (lines.isEmpty)
      Padding(
        padding: const EdgeInsets.all(AppTheme.spLg),
        child: Center(child: Text(tr(ref, 'noLines'), style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant))),
      )
    else
      ...lines.map((l) {
        final line = l as Map<String, dynamic>;
        final accountName = line['accountName']?.toString() ?? '';
        final debit = num.tryParse(line['debit']?.toString() ?? '') ?? 0;
        final credit = num.tryParse(line['credit']?.toString() ?? '') ?? 0;
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Row(children: [
            Expanded(child: Text(trValue(ref, accountName), style: const TextStyle(fontWeight: FontWeight.w600))),
            const SizedBox(width: 12),
            if (debit > 0) AmountText(debit.toDouble(), style: TextStyle(color: AppTheme.primary, fontWeight: FontWeight.w700)),
            if (credit > 0) AmountText(credit.toDouble(), style: TextStyle(color: AppTheme.warning, fontWeight: FontWeight.w700)),
          ]),
        );
      }),
    const SizedBox(height: AppTheme.spLg),
    DetailRow(label: tr(ref, 'totalDebit'), value: money(num.tryParse(entry['totalDebit']?.toString() ?? '') ?? 0)),
    DetailRow(label: tr(ref, 'totalCredit'), value: money(num.tryParse(entry['totalCredit']?.toString() ?? '') ?? 0)),
    DetailRow(label: tr(ref, 'reference'), value: entry['reference']?.toString() ?? '-'),
    const SizedBox(height: AppTheme.spLg),
    RpButton(label: tr(ref, 'close'), expanded: true, variant: 'secondary', onPressed: () => Navigator.of(context).pop()),
  ]);
}
