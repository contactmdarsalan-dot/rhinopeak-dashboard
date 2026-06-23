import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class RemindersScreen extends ConsumerWidget {
  const RemindersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final templates = bootstrap?.reminderTemplates ?? const [];
    final logs = bootstrap?.reminderLogs ?? const [];
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return RpPage(
      title: tr(ref, 'reminders'),
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
            child: _SectionHeader(
              label: tr(ref, 'templates'),
              icon: Icons.notifications_outlined,
              count: templates.length,
            ),
          ),
        ),
        if (templates.isEmpty)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            sliver: SliverToBoxAdapter(
              child: _EmptyState(
                icon: Icons.notifications_off_outlined,
                message: tr(ref, 'emptyReminderTemplates'),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            sliver: SliverList.builder(
              itemCount: templates.length * 2 - 1,
              itemBuilder: (context, index) {
                if (index.isOdd) return const SizedBox(height: 12);
                return _ReminderTemplateCard(
                  template: templates[index ~/ 2],
                );
              },
            ),
          ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
            child: _SectionHeader(
              label: tr(ref, 'logs'),
              icon: Icons.history_rounded,
              count: logs.length > 20 ? 20 : logs.length,
            ),
          ),
        ),
        if (logs.isEmpty)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 120),
            sliver: SliverToBoxAdapter(
              child: _EmptyState(
                icon: Icons.history_rounded,
                message: tr(ref, 'emptyReminderLogs'),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
            sliver: SliverList.builder(
              itemCount: (logs.length > 20 ? 20 : logs.length) * 2 - 1,
              itemBuilder: (context, index) {
                if (index.isOdd) return const SizedBox(height: 12);
                return _ReminderLogCard(
                  log: logs[index ~/ 2],
                );
              },
            ),
          ),
      ],
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.label,
    required this.icon,
    required this.count,
  });

  final String label;
  final IconData icon;
  final int count;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Icon(icon, size: 16, color: colorScheme.onSurfaceVariant),
        const SizedBox(width: 8),
        Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            color: colorScheme.onSurfaceVariant,
            letterSpacing: 0.3,
          ),
        ),
        const Spacer(),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
          decoration: BoxDecoration(
            color: colorScheme.primary.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            '$count',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              color: colorScheme.primary,
            ),
          ),
        ),
      ],
    );
  }
}

class _ReminderTemplateCard extends ConsumerWidget {
  const _ReminderTemplateCard({required this.template});

  final Map<String, dynamic> template;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final name = template['name']?.toString() ?? '';
    final channel = template['channel']?.toString() ?? '';
    final message = template['message']?.toString() ?? '';
    final active = template['active']?.toString() ?? '';
    final id = template['id']?.toString() ?? '';

    return RpCard(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => ApiDetailScreen(
              title: trValue(ref, name),
              entity: 'reminder-templates',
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
                  Icons.notifications_outlined,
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
                      channel,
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
              PopupMenuButton<String>(
                tooltip: 'Actions',
                onSelected: (value) {
                  if (value == 'edit') {
                    showMobileRecordEditor(
                      context,
                      ref,
                      entity: 'reminder-templates',
                      title: trValue(ref, name),
                      initial: _templateRecord(template),
                    );
                  }
                  if (value == 'delete') {
                    _confirmDeleteTemplate(context, ref, template);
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
              _StatusTag(
                label: trValue(ref, channel),
                type: _TagType.channel,
              ),
              _StatusTag(
                label: trValue(ref, message),
                type: _TagType.muted,
              ),
              _StatusTag(
                label: active == 'true' || active == '1'
                    ? tr(ref, 'active')
                    : tr(ref, 'inactive'),
                type: active == 'true' || active == '1'
                    ? _TagType.success
                    : _TagType.danger,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ReminderLogCard extends ConsumerWidget {
  const _ReminderLogCard({required this.log});

  final Map<String, dynamic> log;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final customerName = log['customerName']?.toString() ?? '';
    final channel = log['channel']?.toString() ?? '';
    final sentAt = log['sentAt']?.toString() ?? '';
    final status = log['status']?.toString() ?? '';
    final id = log['id']?.toString() ?? '';

    return RpCard(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => ApiDetailScreen(
              title: trValue(ref, customerName),
              entity: 'reminders',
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
                  Icons.person_outline_rounded,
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
                      trValue(ref, customerName),
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      channel,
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
              PopupMenuButton<String>(
                tooltip: 'Actions',
                onSelected: (value) {
                  if (value == 'delete') {
                    _confirmDeleteLog(context, ref, log);
                  }
                },
                itemBuilder: (_) => [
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
              _StatusTag(
                label: trValue(ref, channel),
                type: _TagType.channel,
              ),
              _StatusTag(
                label: shortDate(sentAt),
                type: _TagType.muted,
              ),
              _StatusTag(
                label: trValue(ref, status),
                type: status == 'Sent' || status == 'Delivered'
                    ? _TagType.success
                    : _TagType.danger,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

enum _TagType { channel, success, danger, muted }

class _StatusTag extends StatelessWidget {
  const _StatusTag({required this.label, required this.type});

  final String label;
  final _TagType type;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final Color baseColor;
    switch (type) {
      case _TagType.channel:
        baseColor = colorScheme.primary;
      case _TagType.success:
        baseColor = const Color(0xFF10B981);
      case _TagType.danger:
        baseColor = const Color(0xFFEF4444);
      case _TagType.muted:
        baseColor = colorScheme.onSurfaceVariant;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: baseColor.withValues(alpha: isDark ? 0.12 : 0.08),
        borderRadius: BorderRadius.circular(30),
        border: Border.all(
          color: baseColor.withValues(alpha: isDark ? 0.3 : 0.2),
          width: 1,
        ),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: baseColor,
          fontSize: 11,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.2,
        ),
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

Map<String, dynamic> _templateRecord(Map<String, dynamic> template) {
  return {
    'id': template['id'],
    'name': template['name'],
    'channel': template['channel'],
    'message': template['message'],
    'active': template['active'],
  };
}

Future<void> _confirmDeleteTemplate(
  BuildContext context,
  WidgetRef ref,
  Map<String, dynamic> template,
) async {
  final confirmed = await showDialog<bool>(
    builder: (context) => AlertDialog(
      title: const Text('Delete template?'),
      content: Text(
        '${tr(ref, 'deleteRecordBody')}\n\n${template['name']}',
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
    context: context,
  );
  if (confirmed != true) return;
  await ref
      .read(appControllerProvider.notifier)
      .deleteRecord('reminder-templates', template['id']?.toString() ?? '');
}

Future<void> _confirmDeleteLog(
  BuildContext context,
  WidgetRef ref,
  Map<String, dynamic> log,
) async {
  final confirmed = await showDialog<bool>(
    builder: (context) => AlertDialog(
      title: const Text('Delete reminder log?'),
      content: Text(
        '${tr(ref, 'deleteRecordBody')}\n\n${log['customerName']}',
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
    context: context,
  );
  if (confirmed != true) return;
  await ref
      .read(appControllerProvider.notifier)
      .deleteRecord('reminders', log['id']?.toString() ?? '');
}
