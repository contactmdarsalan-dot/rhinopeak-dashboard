import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class AuditTrailScreen extends ConsumerStatefulWidget {
  const AuditTrailScreen({super.key});

  @override
  ConsumerState<AuditTrailScreen> createState() => _AuditTrailScreenState();
}

class _AuditTrailScreenState extends ConsumerState<AuditTrailScreen> {
  final _searchController = TextEditingController();
  String _filterModule = 'All';
  String _filterAction = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final logs = bootstrap?.auditLogs ?? const [];
    final searchText = _searchController.text.toLowerCase();

    final modules = <String>{'All'};
    final actions = <String>{'All'};
    for (final log in logs) {
      final m = log['module']?.toString() ?? '';
      final a = log['action']?.toString() ?? '';
      if (m.isNotEmpty) modules.add(m);
      if (a.isNotEmpty) actions.add(a);
    }

    final filtered = logs.where((log) {
      final logMap = log;
      final action = logMap['action']?.toString() ?? '';
      final actor = logMap['actor']?.toString() ?? '';
      final module = logMap['module']?.toString() ?? '';
      final description = logMap['description']?.toString() ?? '';

      if (_filterModule != 'All' && module != _filterModule) return false;
      if (_filterAction != 'All' && action != _filterAction) return false;
      if (searchText.isNotEmpty &&
          !action.toLowerCase().contains(searchText) &&
          !actor.toLowerCase().contains(searchText) &&
          !module.toLowerCase().contains(searchText) &&
          !description.toLowerCase().contains(searchText)) return false;
      return true;
    }).toList();

    return RpPage(
      title: tr(ref, 'auditTrail'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SearchBarWidget(
            controller: _searchController,
            hint: tr(ref, 'searchAuditLogs'),
            onChanged: (_) => setState(() {}),
            onClear: () {
              _searchController.clear();
              setState(() {});
            },
          ),
          const SizedBox(height: AppTheme.spSm),
          SizedBox(
            height: 32,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                ...modules.map((m) => Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: FilterChip(
                        label: Text(m, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                        selected: m == _filterModule,
                        onSelected: (_) => setState(() => _filterModule = m),
                        selectedColor: AppTheme.primary.withValues(alpha: 0.15),
                        backgroundColor: Theme.of(context).colorScheme.surface,
                        side: BorderSide(color: Theme.of(context).colorScheme.outline.withValues(alpha: 0.3)),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                        visualDensity: VisualDensity.compact,
                      ),
                    )),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spSm),
          SizedBox(
            height: 32,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                ...actions.map((a) => Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: FilterChip(
                        label: Text(a, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                        selected: a == _filterAction,
                        onSelected: (_) => setState(() => _filterAction = a),
                        selectedColor: AppTheme.primary.withValues(alpha: 0.15),
                        backgroundColor: Theme.of(context).colorScheme.surface,
                        side: BorderSide(color: Theme.of(context).colorScheme.outline.withValues(alpha: 0.3)),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
                        visualDensity: VisualDensity.compact,
                      ),
                    )),
              ],
            ),
          ),
          const SizedBox(height: AppTheme.spSm),
          Expanded(
            child: filtered.isEmpty
                ? EmptyState(
                    icon: Icons.history_rounded,
                    title: tr(ref, 'emptyAuditLogs'),
                  )
                : ListView.builder(
                    padding: EdgeInsets.zero,
                    itemCount: filtered.length,
                    itemBuilder: (_, i) {
                      final log = filtered[i];
                      return Padding(
                        padding: EdgeInsets.only(bottom: i < filtered.length - 1 ? AppTheme.spSm : 0),
                        child: _AuditLogCard(log: log),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

class _AuditLogCard extends ConsumerWidget {
  const _AuditLogCard({required this.log});
  final Map<String, dynamic> log;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final action = log['action']?.toString() ?? '';
    final actor = log['actor']?.toString() ?? '';
    final module = log['module']?.toString() ?? '';
    final timestamp = log['timestamp']?.toString() ?? log['createdAt']?.toString() ?? '';
    final description = log['description']?.toString() ?? '';

    IconData icon;
    switch (action.toLowerCase()) {
      case 'create':
      case 'created':
        icon = Icons.add_circle_outline;
        break;
      case 'update':
      case 'updated':
      case 'edit':
      case 'edited':
        icon = Icons.edit_outlined;
        break;
      case 'delete':
      case 'deleted':
        icon = Icons.delete_outline;
        break;
      case 'login':
        icon = Icons.login_rounded;
        break;
      case 'logout':
        icon = Icons.logout_rounded;
        break;
      default:
        icon = Icons.info_outline_rounded;
    }

    Color actionColor;
    switch (action.toLowerCase()) {
      case 'create':
      case 'created':
        actionColor = AppTheme.success;
        break;
      case 'update':
      case 'updated':
      case 'edit':
      case 'edited':
        actionColor = AppTheme.info;
        break;
      case 'delete':
      case 'deleted':
        actionColor = AppTheme.danger;
        break;
      default:
        actionColor = scheme.primary;
    }

    return RpCard(child: Row(children: [
      Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(color: actionColor.withValues(alpha: 0.1), shape: BoxShape.circle),
        child: Icon(icon, size: 16, color: actionColor),
      ),
      const SizedBox(width: AppTheme.spMd),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Text(trValue(ref, action), style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13, color: actionColor)),
            const SizedBox(width: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              decoration: BoxDecoration(color: scheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(4)),
              child: Text(module, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: scheme.primary)),
            ),
          ]),
          const SizedBox(height: 2),
          Row(children: [
            Text(actor, style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant, fontWeight: FontWeight.w500)),
            const SizedBox(width: 8),
            Text(shortDate(timestamp), style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant.withValues(alpha: 0.7))),
          ]),
          if (description.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(description, style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant), maxLines: 2, overflow: TextOverflow.ellipsis),
          ],
        ]),
      ),
    ]));
  }
}
