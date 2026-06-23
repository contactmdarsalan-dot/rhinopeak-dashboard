import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class DocumentsScreen extends ConsumerWidget {
  const DocumentsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final documents = bootstrap?.documents ?? const [];
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return RpPage(
      title: tr(ref, 'documents'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _DocumentsSummaryBanner(
            helpText: tr(ref, 'documentsHelp'),
            countLabel: tr(ref, 'documents'),
            count: documents.length,
            colorScheme: colorScheme,
            isDark: isDark,
          ),
          const SizedBox(height: 20),
          if (documents.isEmpty)
            _EmptyState(
              icon: Icons.description_outlined,
              message: tr(ref, 'emptyDocuments'),
            )
          else
            ...List.generate(documents.length, (index) {
              return Padding(
                padding: EdgeInsets.only(
                  bottom: index < documents.length - 1 ? 12 : 0,
                ),
                child: _DocumentCard(document: documents[index]),
              );
            }),
        ],
      ),
    );
  }
}

class _DocumentsSummaryBanner extends StatelessWidget {
  const _DocumentsSummaryBanner({
    required this.helpText,
    required this.countLabel,
    required this.count,
    required this.colorScheme,
    required this.isDark,
  });

  final String helpText;
  final String countLabel;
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
              Icons.description_rounded,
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
                '$count',
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.w900,
                  color: colorScheme.primary,
                  letterSpacing: 0,
                ),
              ),
              Text(
                countLabel,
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

class _DocumentCard extends ConsumerWidget {
  const _DocumentCard({required this.document});

  final Map<String, dynamic> document;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final title = document['title']?.toString() ?? document['name']?.toString() ?? '';
    final type = document['type']?.toString() ?? '';
    final createdAt = document['createdAt']?.toString() ?? document['date']?.toString() ?? '';
    final status = document['status']?.toString() ?? '';
    final id = document['id']?.toString() ?? '';

    return RpCard(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => ApiDetailScreen(
              title: trValue(ref, title),
              entity: 'documents',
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
                  Icons.description_outlined,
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
                      trValue(ref, title),
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      trValue(ref, type),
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
                      entity: 'documents',
                      title: trValue(ref, title),
                      initial: _documentRecord(document),
                    );
                  }
                  if (value == 'delete') {
                    _confirmDelete(context, ref, document);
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
                label: trValue(ref, type),
                type: _TagType.muted,
              ),
              _StatusTag(
                label: trValue(ref, status),
                type: status == 'Completed' || status == 'Approved'
                    ? _TagType.success
                    : status == 'Rejected'
                        ? _TagType.danger
                        : _TagType.muted,
              ),
              _StatusTag(
                label: shortDate(createdAt),
                type: _TagType.muted,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

enum _TagType { success, danger, muted }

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

Map<String, dynamic> _documentRecord(Map<String, dynamic> document) {
  return {
    'id': document['id'],
    'title': document['title'],
    'name': document['name'],
    'type': document['type'],
    'status': document['status'],
    'createdAt': document['createdAt'],
    'date': document['date'],
  };
}

Future<void> _confirmDelete(
  BuildContext context,
  WidgetRef ref,
  Map<String, dynamic> document,
) async {
  final title = document['title']?.toString() ??
      document['name']?.toString() ??
      '';
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Delete document?'),
      content: Text(
        '${tr(ref, 'deleteRecordBody')}\n\n${trValue(ref, title)}',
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
      .deleteRecord('documents', document['id']?.toString() ?? '');
}
