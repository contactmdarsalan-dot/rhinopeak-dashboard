import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/localization/app_strings.dart';
import '../../app/state/app_controller.dart';
import '../../app/theme/app_theme.dart';

String tr(WidgetRef ref, String key) {
  return AppStrings.tr(ref.watch(appControllerProvider).language, key);
}

String trValue(WidgetRef ref, String value) {
  return AppStrings.trValue(ref.watch(appControllerProvider).language, value);
}

String trProductList(WidgetRef ref, String value) {
  final parts = value.split(',');
  return parts
      .map((part) {
        final trimmed = part.trim();
        final match = RegExp(
          r'^(.+?)\s+x\s+([0-9.,]+)\s*([A-Za-z]+)?$',
        ).firstMatch(trimmed);
        if (match == null) return trValue(ref, trimmed);

        final name = trValue(ref, match.group(1)!.trim());
        final quantity = match.group(2)!;
        final unit = (match.group(3) ?? '').trim();
        return unit.isEmpty
            ? '$name x $quantity'
            : '$name x $quantity ${trValue(ref, unit)}';
      })
      .join(', ');
}

String trRecordText(WidgetRef ref, String value) {
  final trimmed = value.trim();
  if (trimmed.isEmpty) return value;
  if (trimmed.contains(' x ')) return trProductList(ref, trimmed);

  final labelValueMatch = RegExp(r'^([A-Za-z ]+):\s*(.+)$').firstMatch(trimmed);
  if (labelValueMatch != null) {
    return '${trValue(ref, labelValueMatch.group(1)!.trim())}: '
        '${trRecordText(ref, labelValueMatch.group(2)!.trim())}';
  }

  final suffixMatch = RegExp(
    r'^(.+?)\s+(voucher|account)$',
    caseSensitive: false,
  ).firstMatch(trimmed);
  if (suffixMatch != null) {
    return '${trRecordText(ref, suffixMatch.group(1)!.trim())} '
        '${trValue(ref, suffixMatch.group(2)!.toLowerCase())}';
  }

  final countMatch = RegExp(r'^([0-9]+)\s+([A-Za-z ]+)$').firstMatch(trimmed);
  if (countMatch != null) {
    return '${countMatch.group(1)} ${trValue(ref, countMatch.group(2)!.trim())}';
  }

  if (trimmed.contains(' - ')) {
    return trimmed
        .split(' - ')
        .map((part) => trRecordText(ref, part))
        .join(' - ');
  }

  return trValue(ref, trimmed);
}

String trQuantity(WidgetRef ref, num value, String unit) {
  final rounded = value == value.roundToDouble()
      ? value.toInt().toString()
      : value.toStringAsFixed(2).replaceFirst(RegExp(r'\.?0+$'), '');
  return '$rounded ${trValue(ref, unit)}';
}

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
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      body: SafeArea(
        child: CustomScrollView(
          physics: const ClampingScrollPhysics(),
          slivers: [
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(
                  AppTheme.spLg,
                  AppTheme.spSm,
                  AppTheme.spLg,
                  AppTheme.spXs,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (subtitle != null)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 2),
                        child: Text(
                          subtitle!,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                            color: theme.colorScheme.onSurfaceVariant,
                            letterSpacing: 0.5,
                          ),
                        ),
                      ),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            title,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                            ),
                          ),
                        ),
                        if (action != null) action!,
                      ],
                    ),
                  ],
                ),
              ),
            ),
            if (slivers != null)
              ...slivers!
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(
                  AppTheme.spLg,
                  AppTheme.spSm,
                  AppTheme.spLg,
                  AppTheme.sp4xl,
                ),
                sliver: SliverToBoxAdapter(child: child!),
              ),
          ],
        ),
      ),
    );
  }
}

class RpCard extends StatelessWidget {
  const RpCard({required this.child, this.onTap, this.padding, super.key});

  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colorScheme = Theme.of(context).colorScheme;

    return Container(
      decoration: BoxDecoration(
        color: colorScheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(
          color: colorScheme.outline.withValues(alpha: isDark ? 0.2 : 0.5),
          width: 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.15 : 0.04),
            blurRadius: isDark ? 16 : 12,
            offset: Offset(0, isDark ? 6 : 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: onTap,
            splashColor: colorScheme.primary.withValues(alpha: 0.06),
            highlightColor: colorScheme.primary.withValues(alpha: 0.03),
            borderRadius: BorderRadius.circular(AppTheme.radiusXl),
            child: Padding(
              padding: padding ?? const EdgeInsets.all(AppTheme.spLg),
              child: child,
            ),
          ),
        ),
      ),
    );
  }
}

class RpTag extends StatelessWidget {
  const RpTag({
    required this.label,
    this.color,
    this.backgroundColor,
    super.key,
  });

  final String label;
  final Color? color;
  final Color? backgroundColor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final baseColor = color ?? scheme.primary;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      height: 20,
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spSm),
      decoration: BoxDecoration(
        color: backgroundColor ?? baseColor.withValues(alpha: isDark ? 0.15 : 0.1),
        borderRadius: BorderRadius.circular(AppTheme.radiusFull),
        border: Border.all(
          color: baseColor.withValues(alpha: isDark ? 0.3 : 0.15),
          width: 0.5,
        ),
      ),
      child: Center(
        child: Text(
          label,
          style: TextStyle(
            color: baseColor,
            fontSize: 10,
            fontWeight: FontWeight.w600,
            letterSpacing: 0.2,
          ),
        ),
      ),
    );
  }
}

class StatCard extends StatelessWidget {
  const StatCard({
    required this.label,
    required this.value,
    required this.icon,
    this.color,
    this.subtitle,
    super.key,
  });

  final String label;
  final String value;
  final IconData icon;
  final Color? color;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final primaryColor = color ?? scheme.primary;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(AppTheme.spLg),
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(
          color: scheme.outline.withValues(alpha: isDark ? 0.2 : 0.5),
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: primaryColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                ),
                child: Icon(icon, size: 16, color: primaryColor),
              ),
              const Spacer(),
              Container(
                width: 5,
                height: 5,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: primaryColor.withValues(alpha: 0.5),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spMd),
          Text(
            value,
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w700,
              height: 1,
              color: scheme.onSurface,
              letterSpacing: -0.5,
            ),
          ),
          const SizedBox(height: AppTheme.spXs),
          Text(
            label.toUpperCase(),
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.5,
              color: scheme.onSurfaceVariant.withValues(alpha: 0.8),
            ),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: AppTheme.spXs),
            Text(
              subtitle!,
              style: TextStyle(
                fontSize: 12,
                color: scheme.onSurfaceVariant.withValues(alpha: 0.6),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class ErrorBanner extends ConsumerWidget {
  const ErrorBanner({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final error = ref.watch(appControllerProvider).error;
    if (error == null) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;

    return Container(
      margin: const EdgeInsets.only(bottom: AppTheme.spLg),
      padding: const EdgeInsets.all(AppTheme.spLg),
      decoration: BoxDecoration(
        color: scheme.errorContainer.withValues(alpha: 0.8),
        borderRadius: BorderRadius.circular(AppTheme.radiusXl),
        border: Border.all(
          color: scheme.error.withValues(alpha: 0.3),
        ),
      ),
      child: Row(
        children: [
          Icon(Icons.error_outline, color: scheme.error, size: 18),
          const SizedBox(width: AppTheme.spMd),
          Expanded(
            child: Text(
              error,
              style: TextStyle(
                color: scheme.onErrorContainer,
                fontWeight: FontWeight.w600,
                fontSize: 13,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
