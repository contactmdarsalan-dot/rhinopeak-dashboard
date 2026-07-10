import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class CashBankScreen extends ConsumerWidget {
  const CashBankScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final accounts = bootstrap?.cashBankAccounts ?? const [];
    final movements = bootstrap?.moneyMovements ?? const [];

    return RpPage(
      title: tr(ref, 'cashBank'),
      action: IconButton(
        icon: const Icon(Icons.account_balance_wallet_outlined),
        onPressed: () {},
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: KpiCard(
                  label: tr(ref, 'totalBalance'),
                  value: money(bootstrap?.cashBankBalance ?? 0),
                  icon: Icons.account_balance_wallet_rounded,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'accounts')),
          const SizedBox(height: AppTheme.spSm),
          if (accounts.isEmpty)
            EmptyState(
              icon: Icons.account_balance_outlined,
              title: tr(ref, 'emptyAccounts'),
            )
          else
            ...accounts.map((a) => Padding(
                  padding: const EdgeInsets.only(bottom: AppTheme.spSm),
                  child: _AccountCard(account: a),
                )),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: tr(ref, 'movements')),
          const SizedBox(height: AppTheme.spSm),
          if (movements.isEmpty)
            EmptyState(
              icon: Icons.swap_horiz_rounded,
              title: tr(ref, 'emptyMovements'),
            )
          else
            ...movements.take(30).map((m) => Padding(
                  padding: const EdgeInsets.only(bottom: AppTheme.spSm),
                  child: _MovementCard(movement: m),
                )),
        ],
      ),
    );
  }
}

class _AccountCard extends ConsumerWidget {
  const _AccountCard({required this.account});
  final Map<String, dynamic> account;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final name = account['name']?.toString() ?? '';
    final type = account['type']?.toString() ?? '';
    final balance = num.tryParse(account['balance']?.toString() ?? '') ?? 0;

    IconData icon;
    Color iconColor;
    switch (type.toLowerCase()) {
      case 'cash':
        icon = Icons.money_rounded;
        iconColor = AppTheme.success;
        break;
      case 'bank':
        icon = Icons.account_balance_rounded;
        iconColor = AppTheme.info;
        break;
      case 'wallet':
        icon = Icons.wallet_rounded;
        iconColor = AppTheme.warning;
        break;
      default:
        icon = Icons.account_balance_wallet_outlined;
        iconColor = scheme.primary;
    }

    return RpCard(child: Row(children: [
      Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: iconColor.withValues(alpha: 0.1), shape: BoxShape.circle),
        child: Icon(icon, size: 18, color: iconColor),
      ),
      const SizedBox(width: AppTheme.spMd),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(trValue(ref, name), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          Text(type.toUpperCase(), style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant)),
        ]),
      ),
      AmountText(balance.toDouble()),
    ]));
  }
}

class _MovementCard extends ConsumerWidget {
  const _MovementCard({required this.movement});
  final Map<String, dynamic> movement;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final type = movement['type']?.toString() ?? '';
    final note = movement['note']?.toString() ?? '';
    final date = movement['date']?.toString() ?? '';
    final amount = num.tryParse(movement['amount']?.toString() ?? '') ?? 0;

    final isDeposit = type.toLowerCase().contains('deposit') || type.toLowerCase().contains('in');
    final isWithdrawal = type.toLowerCase().contains('withdrawal') || type.toLowerCase().contains('out') || type.toLowerCase().contains('expense');
    final amountColor = isDeposit ? AppTheme.success : isWithdrawal ? AppTheme.danger : AppTheme.warning;

    return RpCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(color: amountColor.withValues(alpha: 0.1), shape: BoxShape.circle),
          child: Icon(
            isDeposit ? Icons.arrow_downward_rounded : isWithdrawal ? Icons.arrow_upward_rounded : Icons.swap_horiz_rounded,
            size: 16,
            color: amountColor,
          ),
        ),
        const SizedBox(width: AppTheme.spMd),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(trValue(ref, type), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
            if (note.isNotEmpty) Text(note, style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant), maxLines: 1, overflow: TextOverflow.ellipsis),
          ]),
        ),
        Text(
          '${isDeposit ? '+' : isWithdrawal ? '-' : ''}${money(amount)}',
          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14, color: amountColor),
        ),
      ]),
      const SizedBox(height: AppTheme.spSm),
      Text(shortDate(date), style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant, fontWeight: FontWeight.w500)),
    ]));
  }
}
