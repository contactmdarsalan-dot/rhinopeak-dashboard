import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class CashBankScreen extends ConsumerWidget {
  const CashBankScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final accounts = bootstrap?.cashBankAccounts ?? const [];
    final movements = bootstrap?.moneyMovements ?? const [];
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return RpPage(
      title: tr(ref, 'cashBank'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _CashBankSummaryBanner(
            helpText: tr(ref, 'cashBankHelp'),
            balance: bootstrap?.cashBankBalance ?? 0,
            count: accounts.length,
            colorScheme: colorScheme,
            isDark: isDark,
          ),
          const SizedBox(height: 24),
          _SectionHeader(label: tr(ref, 'accounts')),
          const SizedBox(height: 10),
          if (accounts.isEmpty)
            _EmptyState(
              icon: Icons.account_balance_outlined,
              message: tr(ref, 'emptyAccounts'),
            )
          else
            ...accounts.map(
              (account) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _CashBankAccountCard(account: account),
              ),
            ),
          const SizedBox(height: 24),
          _SectionHeader(label: tr(ref, 'movements')),
          const SizedBox(height: 10),
          if (movements.isEmpty)
            _EmptyState(
              icon: Icons.swap_horiz_rounded,
              message: tr(ref, 'emptyMovements'),
            )
          else
            ...movements.take(20).map(
              (movement) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _MoneyMovementCard(movement: movement),
              ),
            ),
        ],
      ),
    );
  }
}

class _CashBankSummaryBanner extends StatelessWidget {
  const _CashBankSummaryBanner({
    required this.helpText,
    required this.balance,
    required this.count,
    required this.colorScheme,
    required this.isDark,
  });

  final String helpText;
  final num balance;
  final int count;
  final ColorScheme colorScheme;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            colorScheme.primary.withValues(alpha: isDark ? 0.2 : 0.1),
            colorScheme.secondary.withValues(alpha: isDark ? 0.12 : 0.06),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: colorScheme.primary.withValues(alpha: isDark ? 0.3 : 0.15),
        ),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: colorScheme.primary.withValues(alpha: 0.15),
              shape: BoxShape.circle,
              border: Border.all(
                color: colorScheme.primary.withValues(alpha: 0.25),
                width: 1.5,
              ),
            ),
            child: Icon(
              Icons.account_balance_wallet_rounded,
              color: colorScheme.primary,
              size: 20,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Text(
              helpText,
              style: TextStyle(
                fontSize: 13,
                color: colorScheme.onSurfaceVariant.withValues(alpha: 0.85),
                height: 1.35,
              ),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                money(balance),
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  color: colorScheme.primary,
                  letterSpacing: 0,
                ),
              ),
              Text(
                '$count accounts',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: colorScheme.onSurfaceVariant.withValues(alpha: 0.7),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Text(
      label,
      style: TextStyle(
        fontSize: 17,
        fontWeight: FontWeight.w900,
        color: colorScheme.onSurface,
        letterSpacing: 0,
      ),
    );
  }
}

class _CashBankAccountCard extends ConsumerWidget {
  const _CashBankAccountCard({required this.account});

  final Map<String, dynamic> account;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final name = account['name']?.toString() ?? '';
    final type = account['type']?.toString() ?? '';
    final institution = account['institution']?.toString() ?? '';
    final balance = num.tryParse(account['balance']?.toString() ?? '') ?? 0;
    final id = account['id']?.toString() ?? '';

    return RpCard(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => ApiDetailScreen(
              title: trValue(ref, name),
              entity: 'cash-bank-accounts',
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
                  color: colorScheme.primary.withValues(
                    alpha: isDark ? 0.12 : 0.08,
                  ),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.account_balance_outlined,
                  size: 16,
                  color: colorScheme.primary,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      trValue(ref, name),
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      type.isNotEmpty && institution.isNotEmpty
                          ? '${trValue(ref, type)} - ${trValue(ref, institution)}'
                          : type.isNotEmpty
                              ? trValue(ref, type)
                              : trValue(ref, institution),
                      style: TextStyle(
                        fontSize: 12.5,
                        color: colorScheme.onSurfaceVariant.withValues(
                          alpha: 0.8,
                        ),
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Text(
                money(balance),
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  color: colorScheme.primary,
                  letterSpacing: 0,
                ),
              ),
              PopupMenuButton<String>(
                tooltip: 'Actions',
                onSelected: (value) {
                  if (value == 'edit') {
                    showMobileRecordEditor(
                      context,
                      ref,
                      entity: 'cash-bank-accounts',
                      title: trValue(ref, name),
                      initial: _cashBankAccountRecord(account),
                    );
                  }
                  if (value == 'delete') {
                    _confirmDeleteCashBankAccount(context, ref, account);
                  }
                },
                itemBuilder: (_) => [
                  const PopupMenuItem(
                    value: 'edit',
                    child: Row(
                      children: [
                        Icon(Icons.edit_outlined, size: 18),
                        SizedBox(width: 10),
                        Text('Edit'),
                      ],
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        Icon(Icons.delete_outline, size: 18),
                        SizedBox(width: 10),
                        Text('Delete'),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MoneyMovementCard extends ConsumerWidget {
  const _MoneyMovementCard({required this.movement});

  final Map<String, dynamic> movement;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final type = movement['type']?.toString() ?? '';
    final note = movement['note']?.toString() ?? '';
    final date = movement['date']?.toString() ?? '';
    final amount = num.tryParse(movement['amount']?.toString() ?? '') ?? 0;
    final id = movement['id']?.toString() ?? '';

    return RpCard(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => ApiDetailScreen(
              title: trValue(ref, note.isNotEmpty ? note : type),
              entity: 'money-movements',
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
                  color: colorScheme.primary.withValues(
                    alpha: isDark ? 0.12 : 0.08,
                  ),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.swap_horiz_rounded,
                  size: 16,
                  color: colorScheme.primary,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      trValue(ref, type),
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    if (note.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(
                        note,
                        style: TextStyle(
                          fontSize: 12.5,
                          color: colorScheme.onSurfaceVariant.withValues(
                            alpha: 0.8,
                          ),
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Text(
                money(amount),
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  color: colorScheme.primary,
                  letterSpacing: 0,
                ),
              ),
              PopupMenuButton<String>(
                tooltip: 'Actions',
                onSelected: (value) {
                  if (value == 'edit') {
                    showMobileRecordEditor(
                      context,
                      ref,
                      entity: 'money-movements',
                      title: trValue(ref, type),
                      initial: _moneyMovementRecord(movement),
                    );
                  }
                  if (value == 'delete') {
                    _confirmDeleteMoneyMovement(context, ref, movement);
                  }
                },
                itemBuilder: (_) => [
                  const PopupMenuItem(
                    value: 'edit',
                    child: Row(
                      children: [
                        Icon(Icons.edit_outlined, size: 18),
                        SizedBox(width: 10),
                        Text('Edit'),
                      ],
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        Icon(Icons.delete_outline, size: 18),
                        SizedBox(width: 10),
                        Text('Delete'),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              GestureDetector(
                onTap: () {},
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: colorScheme.primary.withValues(alpha: isDark ? 0.12 : 0.08),
                    borderRadius: BorderRadius.circular(30),
                    border: Border.all(
                      color: colorScheme.primary.withValues(alpha: isDark ? 0.3 : 0.2),
                      width: 1,
                    ),
                  ),
                  child: Text(
                    shortDate(date),
                    style: TextStyle(
                      color: colorScheme.primary,
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.2,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({required this.icon, required this.message});

  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 24),
      decoration: BoxDecoration(
        color: colorScheme.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: colorScheme.outlineVariant.withValues(
            alpha: isDark ? 0.15 : 0.35,
          ),
          width: 1,
        ),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: colorScheme.primary.withValues(
                alpha: isDark ? 0.12 : 0.07,
              ),
              shape: BoxShape.circle,
            ),
            child: Icon(
              icon,
              size: 32,
              color: colorScheme.primary.withValues(alpha: 0.6),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            message,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: colorScheme.onSurfaceVariant.withValues(alpha: 0.7),
              fontSize: 14,
              height: 1.4,
            ),
          ),
        ],
      ),
    );
  }
}

Map<String, dynamic> _cashBankAccountRecord(Map<String, dynamic> account) {
  return {
    'id': account['id'],
    'name': account['name'],
    'type': account['type'],
    'institution': account['institution'],
    'balance': account['balance'],
  };
}

Map<String, dynamic> _moneyMovementRecord(Map<String, dynamic> movement) {
  return {
    'id': movement['id'],
    'type': movement['type'],
    'note': movement['note'],
    'date': movement['date'],
    'amount': movement['amount'],
  };
}

Future<void> _confirmDeleteCashBankAccount(
  BuildContext context,
  WidgetRef ref,
  Map<String, dynamic> account,
) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Delete account?'),
      content: Text(
        '${tr(ref, 'deleteRecordBody')}\n\n${account['name']?.toString() ?? ''}',
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(false),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () => Navigator.of(context).pop(true),
          child: const Text('Delete'),
        ),
      ],
    ),
  );
  if (confirmed != true) return;
  await ref
      .read(appControllerProvider.notifier)
      .deleteRecord('cash-bank-accounts', account['id']?.toString() ?? '');
}

Future<void> _confirmDeleteMoneyMovement(
  BuildContext context,
  WidgetRef ref,
  Map<String, dynamic> movement,
) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Delete movement?'),
      content: Text(
        '${tr(ref, 'deleteRecordBody')}\n\n${movement['note']?.toString() ?? movement['type']?.toString() ?? ''}',
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(false),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () => Navigator.of(context).pop(true),
          child: const Text('Delete'),
        ),
      ],
    ),
  );
  if (confirmed != true) return;
  await ref
      .read(appControllerProvider.notifier)
      .deleteRecord('money-movements', movement['id']?.toString() ?? '');
}
