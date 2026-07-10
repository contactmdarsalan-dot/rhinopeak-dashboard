import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class TeamScreen extends ConsumerStatefulWidget {
  const TeamScreen({super.key});

  @override
  ConsumerState<TeamScreen> createState() => _TeamScreenState();
}

class _TeamScreenState extends ConsumerState<TeamScreen> {
  String _roleFilter = 'All';

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final allMembers = bootstrap?.teamMembers ?? const <Map<String, dynamic>>[];
    final roleDefinitions = bootstrap?.roleDefinitions ?? const <Map<String, dynamic>>[];
    final scheme = Theme.of(context).colorScheme;

    final roles = <String>{'All'};
    for (final m in allMembers) {
      final role = m['role']?.toString() ?? 'User';
      roles.add(role);
    }
    if (!roles.contains(_roleFilter)) _roleFilter = 'All';

    final members = _roleFilter == 'All'
        ? allMembers
        : allMembers.where((m) => (m['role']?.toString() ?? 'User') == _roleFilter).toList();

    return RpPage(
      title: tr(ref, 'teamRoles'),
      slivers: [
        if (roles.length > 1)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg, vertical: AppTheme.spSm),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: roles.map((r) {
                    final selected = r == _roleFilter;
                    return Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: ChoiceChip(
                        label: Text(r, style: TextStyle(fontSize: AppTheme.fsSm, fontWeight: FontWeight.w600)),
                        selected: selected,
                        onSelected: (_) => setState(() => _roleFilter = r),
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
            ),
          ),
        if (members.isEmpty)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.sp4xl, AppTheme.spLg, AppTheme.sp5xl),
            sliver: SliverToBoxAdapter(
              child: EmptyState(
                icon: Icons.people_outline_rounded,
                title: tr(ref, 'emptyTeamMembers'),
                subtitle: tr(ref, 'inviteTeamMember'),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, AppTheme.sp5xl),
            sliver: SliverList.separated(
              itemCount: members.length,
              separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spMd),
              itemBuilder: (_, i) => _MemberCard(member: members[i], roleDefinitions: roleDefinitions),
            ),
          ),
      ],
    );
  }
}

class _MemberCard extends ConsumerWidget {
  const _MemberCard({required this.member, required this.roleDefinitions});
  final Map<String, dynamic> member;
  final List<Map<String, dynamic>> roleDefinitions;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final name = member['name']?.toString() ?? '';
    final email = member['email']?.toString() ?? '';
    final role = member['role']?.toString() ?? 'User';
    final status = member['status']?.toString() ?? 'Active';
    final lastActive = member['lastActive']?.toString() ?? member['lastActiveAt']?.toString() ?? '';
    final id = member['id']?.toString() ?? '';

    final roleDef = roleDefinitions.cast<Map<String, dynamic>?>().firstWhere(
      (rd) => rd?['name']?.toString() == role,
      orElse: () => null,
    );
    final permsCount = roleDef != null && roleDef['permissions'] is List
        ? (roleDef['permissions'] as List).length
        : 0;

    return RpCard(
      onTap: id.isNotEmpty
          ? () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => _MemberDetailScreen(
                    member: member,
                    roleDefinitions: roleDefinitions,
                  ),
                ),
              );
            }
          : null,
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
                    Text(
                      name.isNotEmpty ? name : email,
                      style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                    ),
                    if (name.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        email,
                        style: TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant.withValues(alpha: 0.8)),
                      ),
                    ],
                  ],
                ),
              ),
              StatusBadge(status: status),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              RpBadge(label: role, tone: 'accent'),
              const SizedBox(width: 8),
              if (permsCount > 0)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    '$permsCount permissions',
                    style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: scheme.onSurfaceVariant),
                  ),
                ),
              const Spacer(),
              if (lastActive.isNotEmpty)
                Text(
                  shortDate(lastActive),
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant.withValues(alpha: 0.7)),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MemberDetailScreen extends ConsumerWidget {
  const _MemberDetailScreen({required this.member, required this.roleDefinitions});
  final Map<String, dynamic> member;
  final List<Map<String, dynamic>> roleDefinitions;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final name = member['name']?.toString() ?? '';
    final email = member['email']?.toString() ?? '';
    final phone = member['phone']?.toString() ?? '';
    final role = member['role']?.toString() ?? 'User';
    final status = member['status']?.toString() ?? 'Active';
    final lastActive = member['lastActive']?.toString() ?? member['lastActiveAt']?.toString() ?? '';
    final createdAt = member['createdAt']?.toString() ?? member['joinedAt']?.toString() ?? '';

    final roleDef = roleDefinitions.cast<Map<String, dynamic>?>().firstWhere(
      (rd) => rd?['name']?.toString() == role,
      orElse: () => null,
    );
    final permissions = roleDef != null && roleDef['permissions'] is List
        ? List<String>.from((roleDef['permissions'] as List).map((e) => e.toString()))
        : <String>[];

    return Scaffold(
      appBar: AppBar(title: Text(name.isNotEmpty ? name : email)),
      body: ListView(
        padding: const EdgeInsets.all(AppTheme.spLg),
        children: [
          Center(
            child: Column(
              children: [
                Container(
                  width: 72, height: 72,
                  decoration: BoxDecoration(
                    color: scheme.primary.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(Icons.person_rounded, size: 36, color: scheme.primary),
                ),
                const SizedBox(height: 12),
                Text(name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                StatusBadge(status: status),
              ],
            ),
          ),
          const SizedBox(height: 24),
          RpPanel(
            child: Column(
              children: [
                DetailRow(label: tr(ref, 'email'), value: email),
                if (phone.isNotEmpty) DetailRow(label: tr(ref, 'phone'), value: phone),
                DetailRow(label: tr(ref, 'role'), value: role),
                if (lastActive.isNotEmpty) DetailRow(label: 'Last Active', value: shortDate(lastActive)),
                if (createdAt.isNotEmpty) DetailRow(label: 'Joined', value: shortDate(createdAt)),
              ],
            ),
          ),
          const SizedBox(height: 20),
          SectionHeader(title: 'Permissions', subtitle: '${permissions.length} assigned'),
          const SizedBox(height: 8),
          if (permissions.isEmpty)
            EmptyState(icon: Icons.shield_outlined, title: 'No permissions', subtitle: 'This role has no configured permissions.')
          else
            RpPanel(
              child: Wrap(
                spacing: 6, runSpacing: 6,
                children: permissions.map((p) => RpBadge(label: p, tone: 'info')).toList(),
              ),
            ),
        ],
      ),
    );
  }
}
