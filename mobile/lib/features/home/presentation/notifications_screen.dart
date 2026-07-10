import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  final Set<String> _readIds = {};

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final tickets = bootstrap?.supportTickets ?? const <Map<String, dynamic>>[];
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final items = tickets.map((t) {
      final id = t['id']?.toString() ?? '';
      return {
        'id': id,
        'title': t['subject']?.toString() ?? t['title']?.toString() ?? 'Notification',
        'description': t['description']?.toString() ?? t['body']?.toString() ?? '',
        'time': t['createdAt']?.toString() ?? t['date']?.toString() ?? '',
        'status': t['status']?.toString() ?? 'Open',
        'type': t['type']?.toString() ?? t['category']?.toString() ?? 'General',
        'read': _readIds.contains(id),
      };
    }).toList();

    final unreadCount = items.where((n) => !(n['read'] as bool)).length;

    return RpPage(
      title: tr(ref, 'notifications'),
      subtitle: unreadCount > 0 ? '$unreadCount unread' : null,
      action: items.isNotEmpty
          ? TextButton(
              onPressed: () {
                setState(() => _readIds.addAll(items.map((n) => n['id'] as String)));
              },
              child: Text(tr(ref, 'clearAll')),
            )
          : null,
      slivers: [
        if (items.isEmpty)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.sp5xl, AppTheme.spLg, AppTheme.sp5xl),
            sliver: SliverToBoxAdapter(
              child: EmptyState(
                icon: Icons.notifications_none_rounded,
                title: 'No notifications',
                subtitle: tr(ref, 'allCaughtUp'),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, AppTheme.sp5xl),
            sliver: SliverList.separated(
              itemCount: items.length,
              separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spMd),
              itemBuilder: (_, i) {
                final item = items[i];
                final read = item['read'] as bool;
                return GestureDetector(
                  onTap: () {
                    if (!read) {
                      setState(() => _readIds.add(item['id'] as String));
                    }
                  },
                  child: AnimatedContainer(
                    duration: AppTheme.animFast,
                    decoration: BoxDecoration(
                      color: read ? scheme.surface : scheme.surface,
                      borderRadius: BorderRadius.circular(AppTheme.radiusXl),
                      border: Border.all(
                        color: read
                            ? scheme.outline.withValues(alpha: isDark ? 0.15 : 0.3)
                            : scheme.primary.withValues(alpha: isDark ? 0.3 : 0.15),
                        width: read ? 1 : 1.5,
                      ),
                      boxShadow: read
                          ? []
                          : [
                              BoxShadow(
                                color: scheme.primary.withValues(alpha: 0.04),
                                blurRadius: 12,
                                offset: const Offset(0, 4),
                              ),
                            ],
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(AppTheme.spLg),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: _typeColor(item['type'] as String, scheme).withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                            ),
                            child: Icon(
                              _typeIcon(item['type'] as String),
                              color: _typeColor(item['type'] as String, scheme),
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        item['title'] as String,
                                        style: TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: AppTheme.fsLg,
                                          color: read ? scheme.onSurfaceVariant : scheme.onSurface,
                                        ),
                                      ),
                                    ),
                                    if (!read)
                                      Container(
                                        width: 8, height: 8,
                                        decoration: BoxDecoration(
                                          color: scheme.primary,
                                          shape: BoxShape.circle,
                                        ),
                                      ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  item['description'] as String,
                                  style: TextStyle(
                                    fontSize: AppTheme.fsSm,
                                    color: read
                                        ? scheme.onSurfaceVariant.withValues(alpha: 0.7)
                                        : scheme.onSurfaceVariant,
                                    height: 1.35,
                                  ),
                                  maxLines: 3,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    StatusBadge(status: item['status'] as String),
                                    const SizedBox(width: 8),
                                    Text(
                                      shortDate(item['time'] as String),
                                      style: TextStyle(
                                        fontSize: AppTheme.fsXs,
                                        fontWeight: FontWeight.w600,
                                        color: scheme.onSurfaceVariant.withValues(alpha: 0.6),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
      ],
    );
  }

  IconData _typeIcon(String type) {
    switch (type.toLowerCase()) {
      case 'alert':
      case 'warning':
        return Icons.warning_amber_rounded;
      case 'update':
      case 'info':
        return Icons.info_outline_rounded;
      case 'billing':
      case 'payment':
        return Icons.receipt_long_rounded;
      default:
        return Icons.notifications_outlined;
    }
  }

  Color _typeColor(String type, ColorScheme scheme) {
    switch (type.toLowerCase()) {
      case 'alert':
      case 'warning':
        return AppTheme.warning;
      case 'update':
      case 'info':
        return AppTheme.info;
      case 'billing':
      case 'payment':
        return AppTheme.success;
      default:
        return scheme.primary;
    }
  }
}
