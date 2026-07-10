import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../app/localization/app_strings.dart';
import '../../app/state/app_controller.dart';
import '../../app/theme/app_theme.dart';

/* ── i18n helpers ── */

String tr(WidgetRef ref, String key) => AppStrings.tr(ref.watch(appControllerProvider).language, key);
String trValue(WidgetRef ref, String value) => AppStrings.trValue(ref.watch(appControllerProvider).language, value);
String trLang(AppLanguage lang, String key) => AppStrings.tr(lang, key);
String trRecordText(WidgetRef ref, String value) => trValue(ref, value);
String trProductList(WidgetRef ref, String products) => products;
String trQuantity(WidgetRef ref, num value, String unit) {
  final lang = ref.watch(appControllerProvider).language;
  final formatted = value % 1 == 0 ? value.toInt().toString() : value.toStringAsFixed(2);
  return '$formatted ${AppStrings.tr(lang, unit)}';
}

/* ── Page shell ── */

class RpPage extends StatelessWidget {
  const RpPage({
    required this.title,
    this.child,
    this.slivers,
    this.action,
    this.subtitle,
    super.key,
  }) : assert(child != null || slivers != null);
  final String title;
  final Widget? child;
  final List<Widget>? slivers;
  final Widget? action;
  final String? subtitle;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: CustomScrollView(
        physics: const ClampingScrollPhysics(),
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, AppTheme.spXs),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (subtitle != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 2),
                      child: Text(subtitle!, style: TextStyle(fontSize: AppTheme.fsXxs, fontWeight: FontWeight.w600, color: Theme.of(context).colorScheme.onSurfaceVariant, letterSpacing: 0.5)),
                    ),
                  Row(children: [
                    Expanded(child: Text(title, style: const TextStyle(fontSize: AppTheme.fs2xl, fontWeight: FontWeight.w800, letterSpacing: -0.3))),
                    if (action != null) action!,
                  ]),
                ],
              ),
            ),
          ),
          if (slivers != null) ...slivers!
          else SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, AppTheme.sp4xl),
            sliver: SliverToBoxAdapter(child: child!),
          ),
        ],
      ),
    ),
  );
}

/* ── Card (basic wrapper with elevation and rounded corners) ── */

class RpCard extends StatelessWidget {
  const RpCard({super.key, this.onTap, this.onLongPress, this.margin, this.padding, this.color, this.child});
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final EdgeInsetsGeometry? margin;
  final EdgeInsetsGeometry? padding;
  final Color? color;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final scheme = Theme.of(context).colorScheme;
    final card = Container(
      width: double.infinity,
      margin: margin ?? EdgeInsets.zero,
      padding: padding ?? const EdgeInsets.all(AppTheme.panelPadding),
      decoration: BoxDecoration(
        color: color ?? scheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(color: scheme.outline.withValues(alpha: isDark ? 0.15 : 0.35)),
        boxShadow: AppTheme.softShadow(context),
      ),
      child: child,
    );
    if (onTap != null || onLongPress != null) {
      return Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        child: InkWell(
          onTap: onTap,
          onLongPress: onLongPress,
          borderRadius: BorderRadius.circular(AppTheme.radiusXl),
          child: card,
        ),
      );
    }
    return card;
  }
}

/* ── Panel (card wrapper with optional header) ── */

class RpPanel extends StatelessWidget {
  const RpPanel({super.key, this.header, this.child, this.padding, this.height});
  final Widget? header;
  final Widget? child;
  final EdgeInsetsGeometry? padding;
  final double? height;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final scheme = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      height: height,
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.panelBorderRadius),
        border: Border.all(color: scheme.outline.withValues(alpha: isDark ? 0.2 : 0.5)),
        boxShadow: AppTheme.softShadow(context),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppTheme.panelBorderRadius),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
          if (header != null) header!,
          if (child != null)
            Expanded(
              child: Padding(
                padding: padding ?? const EdgeInsets.all(AppTheme.panelPadding),
                child: child!,
              ),
            ),
        ]),
      ),
    );
  }
}

class RpPanelHeader extends StatelessWidget {
  const RpPanelHeader({super.key, required this.title, this.subtitle, this.action, this.icon});
  final String title;
  final String? subtitle;
  final Widget? action;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spLg, AppTheme.spLg, 0),
      child: Row(children: [
        if (icon != null) ...[
          Icon(icon, size: 16, color: scheme.primary),
          const SizedBox(width: 8),
        ],
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg, color: scheme.onSurface)),
            if (subtitle != null)
              Text(subtitle!, style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant)),
          ]),
        ),
        if (action != null) action!,
      ]),
    );
  }
}

/* ── Button variants ── */

class RpButton extends StatelessWidget {
  const RpButton({
    super.key,
    required this.label,
    this.onPressed,
    this.variant = 'primary',
    this.size = 'default',
    this.icon,
    this.expanded = false,
    this.loading = false,
  });
  final String label;
  final VoidCallback? onPressed;
  final String variant;
  final String size;
  final IconData? icon;
  final bool expanded;
  final bool loading;

  double get _height => size == 'sm' ? 32 : size == 'lg' ? 48 : AppTheme.controlMinHeight;
  double get _fontSize => size == 'sm' ? AppTheme.fsSm : size == 'lg' ? AppTheme.fsXl : AppTheme.fsLg;
  EdgeInsets get _padding => EdgeInsets.symmetric(horizontal: size == 'sm' ? 12 : 16);

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    Widget btn;
    switch (variant) {
      case 'secondary':
        btn = OutlinedButton(
          onPressed: loading ? null : onPressed,
          style: OutlinedButton.styleFrom(
            minimumSize: Size(expanded ? double.infinity : 0, _height),
            padding: _padding,
            textStyle: TextStyle(fontSize: _fontSize, fontWeight: FontWeight.w600),
          ),
          child: _content(scheme),
        );
      case 'danger':
        btn = FilledButton(
          onPressed: loading ? null : onPressed,
          style: FilledButton.styleFrom(
            minimumSize: Size(expanded ? double.infinity : 0, _height),
            padding: _padding,
            backgroundColor: AppTheme.danger,
            foregroundColor: Colors.white,
            textStyle: TextStyle(fontSize: _fontSize, fontWeight: FontWeight.w600),
          ),
          child: _content(scheme),
        );
      case 'ghost':
        btn = TextButton(
          onPressed: loading ? null : onPressed,
          style: TextButton.styleFrom(
            minimumSize: Size(expanded ? double.infinity : 0, _height),
            padding: _padding,
            foregroundColor: scheme.onSurfaceVariant,
            textStyle: TextStyle(fontSize: _fontSize, fontWeight: FontWeight.w600),
          ),
          child: _content(scheme),
        );
      default:
        btn = FilledButton(
          onPressed: loading ? null : onPressed,
          style: FilledButton.styleFrom(
            minimumSize: Size(expanded ? double.infinity : 0, _height),
            padding: _padding,
            textStyle: TextStyle(fontSize: _fontSize, fontWeight: FontWeight.w600),
          ),
          child: _content(scheme),
        );
    }

    if (expanded) return SizedBox(width: double.infinity, child: btn);
    return btn;
  }

  Widget _content(ColorScheme scheme) {
    if (loading) return const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2));
    if (icon == null) return Text(label);
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Icon(icon, size: 16),
      const SizedBox(width: 6),
      Text(label),
    ]);
  }
}

/* ── Badge ── */

class RpBadge extends StatelessWidget {
  const RpBadge({super.key, required this.label, this.tone = 'neutral'});
  final String label;
  final String tone;

  @override
  Widget build(BuildContext context) {
    Color color;
    switch (tone) {
      case 'success': color = AppTheme.success; break;
      case 'warning': color = AppTheme.warning; break;
      case 'danger': color = AppTheme.danger; break;
      case 'info': color = AppTheme.info; break;
      case 'accent': color = AppTheme.accent; break;
      default: color = Theme.of(context).colorScheme.onSurfaceVariant;
    }
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      height: 22,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(
        color: color.withValues(alpha: isDark ? 0.15 : 0.1),
        borderRadius: BorderRadius.circular(99),
        border: Border.all(color: color.withValues(alpha: isDark ? 0.3 : 0.15), width: 0.5),
      ),
      child: Center(
        child: Text(label, style: TextStyle(color: color, fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 0.2)),
      ),
    );
  }
}

/* ── Status badge (auto-color from status string) ── */

Color _statusColor(String? status) {
  switch (status?.toLowerCase()) {
    case 'completed': case 'active': case 'parsed': case 'approved': case 'ready': case 'paid': case 'received': case 'in stock': return AppTheme.success;
    case 'pending': case 'draft': case 'needs review': case 'scheduled': case 'low stock': case 'sent': return AppTheme.warning;
    case 'cancelled': case 'rejected': case 'expired': case 'out of stock': case 'failed': return AppTheme.danger;
    case 'refunded': case 'returned': return AppTheme.info;
    default: return AppTheme.textMuted;
  }
}

class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.status});
  final String status;
  @override
  Widget build(BuildContext context) {
    final c = _statusColor(status);
    return Container(
      height: 22,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(color: c.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(99), border: Border.all(color: c.withValues(alpha: 0.2))),
      child: Center(child: Text(status, style: TextStyle(color: c, fontSize: 10, fontWeight: FontWeight.w700))),
    );
  }
}

/* ── KPI Card ── */

class KpiCard extends StatelessWidget {
  const KpiCard({super.key, required this.label, required this.value, this.icon, this.trend, this.trendValue, this.onTap});
  final String label;
  final String value;
  final IconData? icon;
  final String? trend;
  final String? trendValue;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final trendUp = trend == 'up';
    final trendColor = trendUp ? AppTheme.success : AppTheme.danger;

    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(AppTheme.spLg),
        decoration: BoxDecoration(
          color: scheme.surface,
          borderRadius: BorderRadius.circular(AppTheme.panelBorderRadius),
          border: Border.all(color: scheme.outline.withValues(alpha: isDark ? 0.2 : 0.5)),
          boxShadow: AppTheme.softShadow(context),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            if (icon != null) ...[
              Container(
                width: 32, height: 32,
                decoration: BoxDecoration(color: scheme.primary.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                child: Icon(icon, size: 16, color: scheme.primary),
              ),
              const SizedBox(width: 8),
            ],
            const Spacer(),
            if (trendValue != null)
              Row(mainAxisSize: MainAxisSize.min, children: [
                Icon(trendUp ? Icons.arrow_upward_rounded : Icons.arrow_downward_rounded, size: 14, color: trendColor),
                const SizedBox(width: 2),
                Text(trendValue!, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: trendColor)),
              ]),
          ]),
          const SizedBox(height: 12),
          Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, height: 1, letterSpacing: -0.5)),
          const SizedBox(height: 4),
          Text(label.toUpperCase(), style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.5, color: scheme.onSurfaceVariant.withValues(alpha: 0.8))),
        ]),
      ),
    );
  }
}

/* ── Stat tile ── */

class StatTile extends StatelessWidget {
  const StatTile({super.key, required this.label, required this.value, this.detail, this.tone = 'neutral'});
  final String label;
  final String value;
  final String? detail;
  final String tone;

  Color _toneColor(BuildContext context) {
    switch (tone) {
      case 'success': return AppTheme.success;
      case 'warning': return AppTheme.warning;
      case 'danger': return AppTheme.danger;
      case 'info': return AppTheme.info;
      case 'accent': return AppTheme.accent;
      default: return Theme.of(context).colorScheme.primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _toneColor(context);
    return Container(
      padding: const EdgeInsets.all(AppTheme.spMd),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.06),
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(color: c.withValues(alpha: 0.15)),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: c, height: 1)),
        const SizedBox(height: 4),
        Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: c.withValues(alpha: 0.7))),
        if (detail != null) Text(detail!, style: TextStyle(fontSize: 10, color: c.withValues(alpha: 0.5))),
      ]),
    );
  }
}

/* ── Empty state ── */

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.icon, required this.title, this.subtitle, this.action});
  final IconData icon;
  final String title;
  final String? subtitle;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppTheme.sp4xl),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Container(
            width: 64, height: 64,
            decoration: BoxDecoration(color: scheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(16)),
            child: Icon(icon, size: 28, color: scheme.primary.withValues(alpha: 0.5)),
          ),
          const SizedBox(height: 16),
          Text(title, textAlign: TextAlign.center, style: TextStyle(fontSize: AppTheme.fsLg, fontWeight: FontWeight.w700, color: scheme.onSurface)),
          if (subtitle != null) ...[
            const SizedBox(height: 8),
            Text(subtitle!, textAlign: TextAlign.center, style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant)),
          ],
          if (action != null) ...[const SizedBox(height: 20), action!],
        ]),
      ),
    );
  }
}

/* ── Loading skeleton ── */

class LoadingSkeleton extends StatefulWidget {
  const LoadingSkeleton({super.key, this.height, this.width, this.borderRadius});
  final double? height;
  final double? width;
  final double? borderRadius;
  @override
  State<LoadingSkeleton> createState() => _LoadingSkeletonState();
}
class _LoadingSkeletonState extends State<LoadingSkeleton> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  @override void initState() { super.initState(); _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 1500))..repeat(); }
  @override void dispose() { _controller.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        final opacity = 0.3 + 0.3 * sin(_controller.value * pi * 2);
        return Container(
          height: widget.height ?? 16,
          width: widget.width,
          decoration: BoxDecoration(
            color: (isDark ? Colors.white : Colors.black).withValues(alpha: opacity),
            borderRadius: BorderRadius.circular(widget.borderRadius ?? AppTheme.radiusSm),
          ),
        );
      },
    );
  }
}

/* ── Detail row ── */

class DetailRow extends StatelessWidget {
  const DetailRow({super.key, required this.label, required this.value, this.valueWidget});
  final String label;
  final String value;
  final Widget? valueWidget;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(width: 120, child: Text(label, style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant, fontWeight: FontWeight.w500))),
        const SizedBox(width: 8),
        Expanded(
          child: valueWidget ?? Text(value, style: TextStyle(fontSize: AppTheme.fsSm, fontWeight: FontWeight.w600, color: scheme.onSurface)),
        ),
      ]),
    );
  }
}

/* ── Section header ── */

class SectionHeader extends StatelessWidget {
  const SectionHeader({super.key, required this.title, this.action, this.subtitle});
  final String title;
  final Widget? action;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppTheme.spMd),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsXl, color: scheme.onSurface)),
            if (subtitle != null) Text(subtitle!, style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant)),
          ]),
        ),
        if (action != null) action!,
      ]),
    );
  }
}

/* ── Modal ── */

class RpModal extends StatelessWidget {
  const RpModal({super.key, required this.title, this.subtitle, required this.children, this.onClose, this.width});
  final String title;
  final String? subtitle;
  final List<Widget> children;
  final VoidCallback? onClose;
  final double? width;

  static Future<T?> show<T>(BuildContext context, {required String title, String? subtitle, required List<Widget> children, double? width}) {
    return showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => RpModal(title: title, subtitle: subtitle, children: children, width: width, onClose: () => Navigator.of(context).pop()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return DraggableScrollableSheet(
      initialChildSize: 0.85, minChildSize: 0.3, maxChildSize: 0.95,
      builder: (_, scrollController) => Container(
        decoration: BoxDecoration(
          color: scheme.surface,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radius3xl)),
        ),
        child: Column(children: [
          const SizedBox(height: 8),
          Container(width: 40, height: 4, decoration: BoxDecoration(color: scheme.outlineVariant, borderRadius: BorderRadius.circular(2))),
          const SizedBox(height: 12),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(title, style: TextStyle(fontWeight: FontWeight.w800, fontSize: AppTheme.fs3xl, color: scheme.onSurface)),
                  if (subtitle != null) Text(subtitle!, style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant)),
                ]),
              ),
              if (onClose != null)
                IconButton(icon: const Icon(Icons.close_rounded), onPressed: onClose),
            ]),
          ),
          const Divider(height: 1),
          Expanded(
            child: ListView(
              controller: scrollController,
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: children,
            ),
          ),
        ]),
      ),
    );
  }
}

/* ── Field wrapper ── */

class RpField extends StatelessWidget {
  const RpField({super.key, required this.label, required this.child, this.hint, this.required = false, this.error});
  final String label;
  final Widget child;
  final String? hint;
  final bool required;
  final String? error;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
      Padding(
        padding: const EdgeInsets.only(bottom: 4, left: 2),
        child: Row(children: [
          Text(label, style: TextStyle(fontWeight: FontWeight.w600, fontSize: AppTheme.fsSm, color: scheme.onSurface)),
          if (required) Text(' *', style: TextStyle(color: AppTheme.danger, fontSize: AppTheme.fsSm)),
        ]),
      ),
      child,
      if (error != null)
        Padding(
          padding: const EdgeInsets.only(top: 3, left: 2),
          child: Text(error!, style: TextStyle(fontSize: AppTheme.fsXs, color: AppTheme.danger)),
        ),
      if (hint != null && error == null)
        Padding(
          padding: const EdgeInsets.only(top: 3, left: 2),
          child: Text(hint!, style: TextStyle(fontSize: AppTheme.fsXs, color: scheme.onSurfaceVariant)),
        ),
    ]);
  }
}

/* ── Confirm dialog ── */

class ConfirmDialog extends StatelessWidget {
  const ConfirmDialog({super.key, required this.title, required this.message, required this.onConfirm, this.danger = false, this.confirmLabel});
  final String title;
  final String message;
  final VoidCallback onConfirm;
  final bool danger;
  final String? confirmLabel;

  static Future<bool?> show(BuildContext context, {required String title, required String message, bool danger = false, String? confirmLabel}) {
    return showDialog<bool>(
      context: context,
      builder: (_) => ConfirmDialog(title: title, message: message, danger: danger, confirmLabel: confirmLabel, onConfirm: () => Navigator.of(context).pop(true)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(title, style: TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fs3xl)),
      content: Text(message, style: TextStyle(fontSize: AppTheme.fsLg, color: Theme.of(context).colorScheme.onSurfaceVariant)),
      actions: [
        TextButton(onPressed: () => Navigator.of(context).pop(false), child: const Text('Cancel')),
        FilledButton(
          onPressed: onConfirm,
          style: danger ? FilledButton.styleFrom(backgroundColor: AppTheme.danger) : null,
          child: Text(confirmLabel ?? (danger ? 'Delete' : 'Confirm')),
        ),
      ],
    );
  }
}

/* ── Pro gate (feature locked behind plan) ── */

class ProGate extends StatelessWidget {
  const ProGate({super.key, required this.message, required this.onUpgrade});
  final String message;
  final VoidCallback onUpgrade;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppTheme.spXl),
      decoration: BoxDecoration(
        color: AppTheme.warning.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(color: AppTheme.warning.withValues(alpha: 0.2)),
      ),
      child: Column(children: [
        Icon(Icons.lock_rounded, size: 32, color: AppTheme.warning),
        const SizedBox(height: 8),
        Text(message, textAlign: TextAlign.center, style: TextStyle(fontSize: AppTheme.fsLg, color: AppTheme.warning)),
        const SizedBox(height: 12),
        RpButton(label: 'Upgrade to Pro', onPressed: onUpgrade, variant: 'primary', size: 'sm'),
      ]),
    );
  }
}

/* ── Progress bar ── */

class RpProgressBar extends StatelessWidget {
  const RpProgressBar({super.key, required this.value, this.tone = 'accent'});
  final double value;
  final String tone;

  Color _color(BuildContext context) {
    switch (tone) {
      case 'success': return AppTheme.success;
      case 'warning': return AppTheme.warning;
      case 'danger': return AppTheme.danger;
      default: return Theme.of(context).colorScheme.primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(99),
      child: LinearProgressIndicator(
        value: value.clamp(0.0, 1.0),
        backgroundColor: _color(context).withValues(alpha: 0.1),
        valueColor: AlwaysStoppedAnimation(_color(context)),
        minHeight: 6,
      ),
    );
  }
}

/* ── Quick action grid ── */

class QuickActionGrid extends StatelessWidget {
  const QuickActionGrid({super.key, required this.actions});
  final List<QuickAction> actions;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 8, runSpacing: 8,
      children: actions.map((a) => SizedBox(
        width: (MediaQuery.of(context).size.width - 48) / 4,
        child: GestureDetector(
          onTap: a.onTap,
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
            decoration: BoxDecoration(
              color: a.color.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(AppTheme.radiusXl),
              border: Border.all(color: a.color.withValues(alpha: 0.15)),
            ),
            child: Column(children: [
              Icon(a.icon, size: 22, color: a.color),
              const SizedBox(height: 6),
              Text(a.label, textAlign: TextAlign.center, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: a.color)),
            ]),
          ),
        ),
      )).toList(),
    );
  }
}

class QuickAction {
  const QuickAction({required this.icon, required this.label, required this.onTap, required this.color});
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color color;
}

/* ── Search bar ── */

class SearchBarWidget extends StatelessWidget {
  const SearchBarWidget({super.key, required this.controller, this.hint, this.onChanged, this.onClear});
  final TextEditingController controller;
  final String? hint;
  final ValueChanged<String>? onChanged;
  final VoidCallback? onClear;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return TextField(
      controller: controller,
      onChanged: onChanged,
      style: TextStyle(fontSize: AppTheme.fsLg, color: scheme.onSurface),
      decoration: InputDecoration(
        hintText: hint ?? 'Search...',
        prefixIcon: Icon(Icons.search_rounded, size: 20, color: scheme.onSurfaceVariant),
        suffixIcon: controller.text.isNotEmpty && onClear != null
            ? IconButton(icon: Icon(Icons.clear_rounded, size: 18), onPressed: onClear)
            : null,
        filled: true,
        fillColor: scheme.surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTheme.radiusMd),
          borderSide: BorderSide(color: scheme.outline.withValues(alpha: 0.4)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTheme.radiusMd),
          borderSide: BorderSide(color: scheme.outline.withValues(alpha: 0.4)),
        ),
      ),
    );
  }
}

/* ── Filter chips ── */

class FilterChips extends StatelessWidget {
  const FilterChips({super.key, required this.items, required this.selected, required this.onSelected});
  final List<String> items;
  final String selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
      child: Row(children: items.map((item) => Padding(
        padding: const EdgeInsets.only(right: 6),
        child: ChoiceChip(
          label: Text(item, style: TextStyle(fontSize: AppTheme.fsSm, fontWeight: FontWeight.w600)),
          selected: item == selected,
          onSelected: (_) => onSelected(item),
          selectedColor: Theme.of(context).colorScheme.primary.withValues(alpha: 0.15),
          backgroundColor: Theme.of(context).colorScheme.surface,
          side: BorderSide(color: Theme.of(context).colorScheme.outline.withValues(alpha: 0.3)),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99)),
          labelStyle: TextStyle(color: item == selected ? Theme.of(context).colorScheme.primary : null),
        ),
      )).toList()),
    );
  }
}

/* ── Amount display ── */

class AmountText extends StatelessWidget {
  const AmountText(this.amount, {super.key, this.style, this.currency = 'NPR'});
  final double amount;
  final TextStyle? style;
  final String currency;

  @override
  Widget build(BuildContext context) {
    final formatter = NumberFormat.currency(symbol: '$currency ', decimalDigits: 2, locale: 'en_US');
    return Text(formatter.format(amount), style: style ?? TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg));
  }

  static String format(double amount, {String currency = 'NPR'}) {
    final formatter = NumberFormat.currency(symbol: '$currency ', decimalDigits: 2, locale: 'en_US');
    return formatter.format(amount);
  }
}
