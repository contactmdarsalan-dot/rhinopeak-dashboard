import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class RemindersScreen extends ConsumerStatefulWidget {
  const RemindersScreen({super.key});

  @override
  ConsumerState<RemindersScreen> createState() => _RemindersScreenState();
}

class _RemindersScreenState extends ConsumerState<RemindersScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final templates = bootstrap?.reminderTemplates ?? const <Map<String, dynamic>>[];
    final logs = bootstrap?.reminderLogs ?? const <Map<String, dynamic>>[];

    return Scaffold(
      appBar: AppBar(
        title: Text(tr(ref, 'reminders')),
        bottom: TabBar(
          controller: _tabController,
          tabs: [
            Tab(text: '${tr(ref, 'templates')} (${templates.length})'),
            Tab(text: '${tr(ref, 'logs')} (${logs.length})'),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showCreateTemplateSheet(context),
        child: const Icon(Icons.add_rounded),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _TemplatesTab(templates: templates),
          _LogsTab(logs: logs),
        ],
      ),
    );
  }

  void _showCreateTemplateSheet(BuildContext context) {
    RpModal.show(
      context,
      title: tr(ref, 'createReminderTemplate'),
      children: [
        RpField(
          label: tr(ref, 'name'),
          child: const TextField(decoration: InputDecoration(hintText: 'Template name')),
        ),
        const SizedBox(height: AppTheme.spMd),
        RpField(
          label: tr(ref, 'message'),
          child: const TextField(decoration: InputDecoration(hintText: 'Reminder message'), maxLines: 3),
        ),
        const SizedBox(height: AppTheme.spMd),
        RpField(
          label: tr(ref, 'daysBeforeExpiry'),
          child: const TextField(decoration: InputDecoration(hintText: '7'), keyboardType: TextInputType.number),
        ),
        const SizedBox(height: AppTheme.spXl),
        RpButton(label: tr(ref, 'save'), expanded: true, onPressed: () => Navigator.of(context).pop()),
      ],
    );
  }
}

class _TemplatesTab extends ConsumerWidget {
  const _TemplatesTab({required this.templates});
  final List<Map<String, dynamic>> templates;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (templates.isEmpty) {
      return EmptyState(
        icon: Icons.notifications_off_outlined,
        title: tr(ref, 'emptyReminderTemplates'),
        subtitle: tr(ref, 'createFirstTemplate'),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(AppTheme.spLg),
      itemCount: templates.length,
      separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spMd),
      itemBuilder: (_, i) {
        final t = templates[i];
        final name = t['name']?.toString() ?? '';
        final message = t['message']?.toString() ?? '';
        final daysBefore = t['daysBefore']?.toString() ?? t['daysBeforeExpiry']?.toString() ?? '';
        final channel = t['channel']?.toString() ?? '';
        final active = t['active']?.toString() ?? 'true';

        return RpCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: scheme.primary.withValues(alpha: isDark ? 0.12 : 0.08),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.notifications_outlined, size: 16, color: scheme.primary),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
                  ),
                  StatusBadge(status: active == 'true' || active == '1' ? 'Active' : 'Inactive'),
                ],
              ),
              const SizedBox(height: 12),
              if (message.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Text(
                    message,
                    style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant, height: 1.3),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              Row(
                children: [
                  if (channel.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: scheme.primary.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(99),
                      ),
                      child: Text(channel, style: TextStyle(fontSize: AppTheme.fsXs, fontWeight: FontWeight.w600, color: scheme.primary)),
                    ),
                  if (channel.isNotEmpty && daysBefore.isNotEmpty) const SizedBox(width: 8),
                  if (daysBefore.isNotEmpty)
                    Text(
                      '$daysBefore days before expiry',
                      style: TextStyle(fontSize: AppTheme.fsXs, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant),
                    ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}

class _LogsTab extends ConsumerWidget {
  const _LogsTab({required this.logs});
  final List<Map<String, dynamic>> logs;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (logs.isEmpty) {
      return EmptyState(
        icon: Icons.history_rounded,
        title: tr(ref, 'emptyReminderLogs'),
        subtitle: tr(ref, 'noReminderHistory'),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(AppTheme.spLg),
      itemCount: logs.length,
      separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spMd),
      itemBuilder: (_, i) {
        final l = logs[i];
        final sentTo = l['sentTo']?.toString() ?? l['customerName']?.toString() ?? l['recipient']?.toString() ?? '';
        final templateName = l['templateName']?.toString() ?? l['template']?.toString() ?? '';
        final date = l['sentAt']?.toString() ?? l['date']?.toString() ?? '';
        final status = l['status']?.toString() ?? 'Sent';
        final channel = l['channel']?.toString() ?? '';

        return RpCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: scheme.primary.withValues(alpha: isDark ? 0.12 : 0.08),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.person_outline_rounded, size: 16, color: scheme.primary),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(sentTo, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
                        if (templateName.isNotEmpty)
                          Text(
                            templateName,
                            style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant),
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
                  if (channel.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(99),
                      ),
                      child: Text(channel, style: TextStyle(fontSize: AppTheme.fsXs, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant)),
                    ),
                  if (channel.isNotEmpty) const SizedBox(width: 8),
                  Text(
                    shortDate(date),
                    style: TextStyle(fontSize: AppTheme.fsXs, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant.withValues(alpha: 0.7)),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}
