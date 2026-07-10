import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class DocumentsScreen extends ConsumerStatefulWidget {
  const DocumentsScreen({super.key});

  @override
  ConsumerState<DocumentsScreen> createState() => _DocumentsScreenState();
}

class _DocumentsScreenState extends ConsumerState<DocumentsScreen> {
  bool _isGridView = false;

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final documents = bootstrap?.documents ?? const <Map<String, dynamic>>[];

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showUploadSheet(context),
        child: const Icon(Icons.upload_rounded),
      ),
      body: RpPage(
        title: tr(ref, 'documents'),
        action: IconButton(
          onPressed: () => setState(() => _isGridView = !_isGridView),
          icon: Icon(_isGridView ? Icons.view_list_rounded : Icons.grid_view_rounded),
          tooltip: _isGridView ? tr(ref, 'view') : tr(ref, 'add'),
        ),
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, 120),
            sliver: documents.isEmpty
                ? SliverToBoxAdapter(
                    child: EmptyState(
                      icon: Icons.description_outlined,
                      title: tr(ref, 'emptySales'),
                      subtitle: tr(ref, 'documentsModuleHelp'),
                    ),
                  )
                : _isGridView
                    ? SliverGrid(
                        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          crossAxisSpacing: AppTheme.spMd,
                          mainAxisSpacing: AppTheme.spMd,
                          childAspectRatio: 0.8,
                        ),
                        delegate: SliverChildBuilderDelegate(
                          (_, i) => _DocumentCard(document: documents[i], grid: true),
                          childCount: documents.length,
                        ),
                      )
                    : SliverList.builder(
                        itemCount: documents.length,
                        itemBuilder: (_, i) => Padding(
                          padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                          child: _DocumentCard(document: documents[i], grid: false),
                        ),
                      ),
          ),
        ],
      ),
    );
  }

  void _showUploadSheet(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _UploadDocumentSheet(),
    );
  }
}

class _DocumentCard extends ConsumerWidget {
  const _DocumentCard({required this.document, this.grid = false});

  final Map<String, dynamic> document;
  final bool grid;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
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
                  color: scheme.primary.withValues(alpha: isDark ? 0.12 : 0.08),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.description_outlined,
                  size: grid ? 14 : 16,
                  color: scheme.primary,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      trValue(ref, title),
                      maxLines: grid ? 2 : 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: grid ? 12 : 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    if (!grid) ...[
                      const SizedBox(height: 3),
                      Text(
                        trValue(ref, type),
                        style: TextStyle(
                          fontSize: 12.5,
                          color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ],
                ),
              ),
              if (!grid)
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
          SizedBox(height: grid ? 6 : 12),
          if (grid) ...[
            Text(
              trValue(ref, type),
              style: TextStyle(
                fontSize: 11,
                color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              if (!grid) ...[
                StatusBadge(status: type),
                StatusBadge(status: status),
              ],
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(99),
                ),
                child: Text(
                  shortDate(createdAt),
                  style: TextStyle(
                    fontSize: grid ? 9 : 10,
                    fontWeight: FontWeight.w700,
                    color: scheme.onSurfaceVariant,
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

class _UploadDocumentSheet extends ConsumerStatefulWidget {
  @override
  ConsumerState<_UploadDocumentSheet> createState() => _UploadDocumentSheetState();
}

class _UploadDocumentSheetState extends ConsumerState<_UploadDocumentSheet> {
  final _titleCtrl = TextEditingController();
  String _type = 'Receipt';
  bool _saving = false;

  @override
  void dispose() {
    _titleCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Container(
      height: MediaQuery.of(context).size.height * 0.5,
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
              tr(ref, 'documents'),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Divider(height: 20),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: tr(ref, 'name'),
                  child: TextField(
                    controller: _titleCtrl,
                    decoration: const InputDecoration(hintText: 'Document name'),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'type'),
                  child: DropdownButtonFormField<String>(
                    value: _type,
                    items: ['Receipt', 'Invoice', 'Contract', 'Report', 'Other']
                        .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                        .toList(),
                    onChanged: (v) => setState(() => _type = v ?? 'Receipt'),
                    decoration: const InputDecoration(),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: tr(ref, 'add'),
                  expanded: true,
                  loading: _saving,
                  onPressed: _saving ? null : () async {
                    if (_titleCtrl.text.trim().isEmpty) return;
                    setState(() => _saving = true);
                    await ref.read(appControllerProvider.notifier).createRecord('documents', {
                      'title': _titleCtrl.text,
                      'name': _titleCtrl.text,
                      'type': _type,
                      'status': 'Draft',
                      'createdAt': DateTime.now().toIso8601String(),
                      'date': DateTime.now().toIso8601String(),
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
  final title = document['title']?.toString() ?? document['name']?.toString() ?? '';
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Delete document?'),
      content: Text('${tr(ref, 'deleteRecordBody')}\n\n${trValue(ref, title)}'),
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
