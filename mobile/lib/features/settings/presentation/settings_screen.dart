import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/localization/app_strings.dart';
import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';
import 'security_screen.dart';
import 'integrations_screen.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(appControllerProvider);
    final bootstrap = state.bootstrap;
    final settings = bootstrap?.settings;
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final controller = ref.read(appControllerProvider.notifier);

    return RpPage(
      title: tr(ref, 'settings'),
      action: state.loading
          ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
          : IconButton.filledTonal(
              onPressed: () => controller.refreshBootstrap(),
              icon: const Icon(Icons.sync_rounded),
              tooltip: tr(ref, 'sync'),
            ),
      slivers: [
        SliverToBoxAdapter(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _sectionLabel(context, tr(ref, 'language')),
              RpCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        _iconCircle(scheme, Icons.translate_rounded, scheme.primary),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(tr(ref, 'language'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
                              Text(
                                state.language == AppLanguage.en ? tr(ref, 'english') : tr(ref, 'nepali'),
                                style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant.withValues(alpha: 0.75)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    SegmentedButton<AppLanguage>(
                      selected: {state.language},
                      segments: [
                        ButtonSegment(
                          value: AppLanguage.en,
                          label: Text(tr(ref, 'english')),
                          icon: const Icon(Icons.language_rounded, size: 16),
                        ),
                        ButtonSegment(
                          value: AppLanguage.ne,
                          label: Text(tr(ref, 'nepali')),
                          icon: const Icon(Icons.translate_rounded, size: 16),
                        ),
                      ],
                      onSelectionChanged: state.loading
                          ? null
                          : (selection) => controller.setLanguage(selection.first),
                      style: ButtonStyle(
                        shape: WidgetStateProperty.all(RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              _sectionLabel(context, tr(ref, 'businessName')),
              RpCard(
                child: Column(
                  children: [
                    _infoRow(scheme, Icons.storefront_rounded, tr(ref, 'businessName'), settings?.businessName ?? '—', scheme.primary),
                    _divider(scheme),
                    _infoRow(scheme, Icons.location_on_outlined, tr(ref, 'address'), settings?.address?.toString() ?? '—', AppTheme.info),
                    _divider(scheme),
                    _infoRow(scheme, Icons.phone_outlined, tr(ref, 'phone'), settings?.phone?.toString() ?? '—', AppTheme.success),
                    _divider(scheme),
                    _infoRow(scheme, Icons.receipt_long_rounded, 'PAN/VAT', settings?.pan?.toString() ?? settings?.vat?.toString() ?? '—', AppTheme.warning),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              _sectionLabel(context, tr(ref, 'invoiceSettings')),
              RpCard(
                child: Column(
                  children: [
                    _infoRow(scheme, Icons.receipt_long_rounded, tr(ref, 'invoicePrefix'), settings?.invoicePrefix ?? 'RP', scheme.secondary),
                    _divider(scheme),
                    _infoRow(scheme, Icons.payment_rounded, tr(ref, 'defaultPayment'), settings?.defaultPayment?.toString() ?? 'Cash', AppTheme.success),
                    _divider(scheme),
                    _infoRow(scheme, Icons.article_outlined, tr(ref, 'invoiceFooter'), settings?.invoiceFooter?.toString() ?? '—', scheme.onSurfaceVariant),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              _sectionLabel(context, tr(ref, 'tax')),
              RpCard(
                child: _infoRow(scheme, Icons.percent_rounded, tr(ref, 'taxRate'), '${settings?.taxRate ?? 13}%', AppTheme.warning),
              ),
              const SizedBox(height: 20),
              _sectionLabel(context, tr(ref, 'theme')),
              RpCard(
                child: Row(
                  children: [
                    _iconCircle(scheme, Icons.dark_mode_rounded, scheme.primary),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(tr(ref, 'theme'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
                          Text(
                            isDark ? tr(ref, 'dark') : tr(ref, 'light'),
                            style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant.withValues(alpha: 0.75)),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              _sectionLabel(context, tr(ref, 'sync')),
              RpCard(
                child: Column(
                  children: [
                    _statusRow(scheme, Icons.cloud_done_rounded, tr(ref, 'dbOnline'), bootstrap != null),
                    _divider(scheme),
                    _statusRow(scheme, Icons.offline_bolt_rounded, tr(ref, 'offlineReady'), bootstrap != null),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              _sectionLabel(context, tr(ref, 'security')),
              RpCard(
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SecurityScreen())),
                child: _infoRow(scheme, Icons.lock_rounded, tr(ref, 'security'), '>', scheme.primary),
              ),
              const SizedBox(height: 20),
              _sectionLabel(context, tr(ref, 'integrations')),
              RpCard(
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const IntegrationsScreen())),
                child: _infoRow(scheme, Icons.extension_rounded, tr(ref, 'integrations'), '>', AppTheme.info),
              ),
              const SizedBox(height: 28),
              RpButton(
                label: tr(ref, 'sync'),
                variant: 'primary',
                expanded: true,
                loading: state.loading,
                icon: Icons.cloud_sync_rounded,
                onPressed: state.loading ? null : () => controller.refreshBootstrap(),
              ),
              const SizedBox(height: 12),
              RpButton(
                label: tr(ref, 'logout'),
                variant: 'danger',
                expanded: true,
                icon: Icons.logout_rounded,
                onPressed: state.loading ? null : () => controller.logout(),
              ),
              const SizedBox(height: 12),
              Center(
                child: Text(
                  'RhinoPeak Business v1.0.0',
                  style: TextStyle(fontSize: AppTheme.fsXs, color: scheme.onSurfaceVariant.withValues(alpha: 0.5)),
                ),
              ),
              const SizedBox(height: 40),
            ],
          ),
        ),
      ],
    );
  }

  Widget _sectionLabel(BuildContext context, String label) {
    return Padding(
      padding: const EdgeInsets.only(left: 8, bottom: 8),
      child: Text(
        label.toUpperCase(),
        style: TextStyle(
          color: Theme.of(context).colorScheme.primary,
          fontWeight: FontWeight.w900,
          fontSize: 11,
          letterSpacing: 1.2,
        ),
      ),
    );
  }

  Widget _iconCircle(ColorScheme scheme, IconData icon, Color color) {
    final isDark = scheme.brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: color.withValues(alpha: isDark ? 0.12 : 0.08),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Icon(icon, size: 16, color: color),
    );
  }

  Widget _divider(ColorScheme scheme) {
    final isDark = scheme.brightness == Brightness.dark;
    return Padding(
      padding: const EdgeInsets.only(left: 52),
      child: Divider(
        height: 1, thickness: 1,
        color: scheme.outlineVariant.withValues(alpha: isDark ? 0.1 : 0.3),
      ),
    );
  }

  Widget _infoRow(ColorScheme scheme, IconData icon, String label, String value, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          _iconCircle(scheme, icon, color),
          const SizedBox(width: 14),
          Expanded(
            child: Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: scheme.onSurface)),
          ),
          Text(
            value,
            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: scheme.onSurface),
          ),
        ],
      ),
    );
  }

  Widget _statusRow(ColorScheme scheme, IconData icon, String label, bool isActive) {
    final color = isActive ? AppTheme.success : scheme.onSurfaceVariant;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          _iconCircle(scheme, icon, color),
          const SizedBox(width: 14),
          Expanded(child: Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: scheme.onSurface))),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: color.withValues(alpha: 0.2)),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(width: 6, height: 6, decoration: BoxDecoration(shape: BoxShape.circle, color: color)),
                const SizedBox(width: 5),
                Text(
                  isActive ? 'Online' : 'Offline',
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: color),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
