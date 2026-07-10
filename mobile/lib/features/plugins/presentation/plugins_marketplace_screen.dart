import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class PluginsMarketplaceScreen extends ConsumerStatefulWidget {
  const PluginsMarketplaceScreen({super.key});

  @override
  ConsumerState<PluginsMarketplaceScreen> createState() => _PluginsMarketplaceScreenState();
}

class _PluginsMarketplaceScreenState extends ConsumerState<PluginsMarketplaceScreen> {
  final _searchCtrl = TextEditingController();
  String _searchQuery = '';
  String _categoryFilter = 'All';
  void Function()? _searchListener;

  @override
  void initState() {
    super.initState();
    _searchListener = () => setState(() => _searchQuery = _searchCtrl.text.trim().toLowerCase());
    _searchCtrl.addListener(_searchListener!);
  }

  @override
  void dispose() {
    _searchCtrl.removeListener(_searchListener!);
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final definitions = bootstrap?.pluginDefinitions ?? const [];
    final installed = (bootstrap?.installedPlugins ?? const []).map((p) => p.pluginSlug).toSet();
    final scheme = Theme.of(context).colorScheme;

    final categories = <String>{'All'};
    for (final p in definitions) {
      categories.add(p.category.isNotEmpty ? p.category : 'Other');
    }

    final filtered = definitions.where((p) {
      if (_categoryFilter != 'All' && p.category != _categoryFilter) return false;
      if (_searchQuery.isNotEmpty) {
        final q = _searchQuery;
        if (!p.name.toLowerCase().contains(q) && !p.description.toLowerCase().contains(q)) return false;
      }
      return true;
    }).toList();

    final popular = filtered.where((p) => p.popular).toList();
    final others = filtered.where((p) => !p.popular).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(tr(ref, 'pluginMarketplace')),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, 0),
            child: SearchBarWidget(
              controller: _searchCtrl,
              hint: tr(ref, 'searchPlugins'),
              onClear: () => _searchCtrl.clear(),
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 36,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
              children: categories.map((cat) {
                final selected = cat == _categoryFilter;
                return Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: ChoiceChip(
                    label: Text(cat, style: TextStyle(fontSize: AppTheme.fsSm, fontWeight: FontWeight.w600)),
                    selected: selected,
                    onSelected: (_) => setState(() => _categoryFilter = cat),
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
          Expanded(
            child: filtered.isEmpty
                ? EmptyState(
                    icon: Icons.extension_off_rounded,
                    title: tr(ref, 'noPluginsMatch'),
                    subtitle: tr(ref, 'tryDifferentCategory'),
                  )
                : ListView(
                    padding: const EdgeInsets.all(AppTheme.spLg),
                    children: [
                      if (popular.isNotEmpty && _categoryFilter == 'All' && _searchQuery.isEmpty) ...[
                        SectionHeader(title: tr(ref, 'popularPlugins')),
                        const SizedBox(height: 8),
                        ...popular.map((p) => Padding(
                          padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                          child: _PluginCard(plugin: p, installed: installed.contains(p.slug)),
                        )),
                        const SizedBox(height: 16),
                      ],
                      if (others.isNotEmpty || (_categoryFilter != 'All' || _searchQuery.isNotEmpty)) ...[
                        if (popular.isNotEmpty && _categoryFilter == 'All' && _searchQuery.isEmpty)
                          SectionHeader(title: tr(ref, 'allPlugins')),
                        ...others.map((p) => Padding(
                          padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                          child: _PluginCard(plugin: p, installed: installed.contains(p.slug)),
                        )),
                      ],
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

class _PluginCard extends ConsumerWidget {
  const _PluginCard({required this.plugin, required this.installed});
  final dynamic plugin;
  final bool installed;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final name = plugin.name as String;
    final description = plugin.description as String;
    final pricing = plugin.pricing as String;
    final features = plugin.features as List<String>;
    final popular = plugin.popular as bool;

    return RpCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: scheme.primary.withValues(alpha: isDark ? 0.12 : 0.08),
                  borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                ),
                child: Icon(Icons.extension_rounded, size: 24, color: scheme.primary),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16)),
                        ),
                        if (popular)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: AppTheme.warning.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text('POPULAR', style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, color: AppTheme.warning)),
                          ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: AppTheme.success.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            pricing.toUpperCase(),
                            style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.bold, color: AppTheme.success),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      description,
                      style: TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant, height: 1.35),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (features.isNotEmpty) ...[
            const SizedBox(height: 12),
            Wrap(
              spacing: 6, runSpacing: 4,
              children: features.map((f) => RpBadge(label: f, tone: 'info')).toList(),
            ),
          ],
          const SizedBox(height: 16),
          const Divider(height: 1),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                installed ? 'Installed' : pricing == 'free' ? 'Free' : pricing,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: installed ? AppTheme.success : scheme.onSurfaceVariant,
                ),
              ),
              RpButton(
                label: installed ? tr(ref, 'installed') : tr(ref, 'install'),
                variant: installed ? 'secondary' : 'primary',
                size: 'sm',
                onPressed: installed ? null : () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Installing $name...'), behavior: SnackBarBehavior.floating),
                  );
                },
              ),
            ],
          ),
        ],
      ),
    );
  }
}
