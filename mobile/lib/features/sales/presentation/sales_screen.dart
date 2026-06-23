import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../services/invoice_pdf_service.dart';
import '../../../services/share_service.dart';
import '../../../shared/models/rhino_models.dart';
import '../../../shared/widgets/api_detail_screen.dart';
import '../../../shared/widgets/mobile_record_editor.dart';
import '../../../shared/widgets/rp_widgets.dart';

class SalesScreen extends ConsumerWidget {
  const SalesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final sales = bootstrap?.sales ?? const [];
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return RpPage(
      title: tr(ref, 'sales'),
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, 0),
          sliver: SliverToBoxAdapter(
            child: _SalesSummaryBanner(
              helpText: tr(ref, 'easySaleHelp'),
              orderLabel: tr(ref, 'orders'),
              count: sales.length,
              colorScheme: colorScheme,
              isDark: isDark,
            ),
          ),
        ),
        if (sales.isEmpty)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spXl, AppTheme.spLg, 120),
            sliver: SliverToBoxAdapter(
              child: _EmptyState(
                icon: Icons.point_of_sale_outlined,
                message: tr(ref, 'emptySales'),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spXl, AppTheme.spLg, 120),
            sliver: SliverList.builder(
              itemCount: sales.length * 2 - 1,
              itemBuilder: (context, index) {
                if (index.isOdd) return const SizedBox(height: AppTheme.spMd);
                return _SaleCard(sale: sales[index ~/ 2]);
              },
            ),
          ),
      ],
    );
  }
}

class _SalesSummaryBanner extends StatelessWidget {
  const _SalesSummaryBanner({
    required this.helpText,
    required this.orderLabel,
    required this.count,
    required this.colorScheme,
    required this.isDark,
  });

  final String helpText;
  final String orderLabel;
  final int count;
  final ColorScheme colorScheme;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spXl, vertical: AppTheme.spLg + 2),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            colorScheme.primary.withValues(alpha: isDark ? 0.2 : 0.1),
            colorScheme.secondary.withValues(alpha: isDark ? 0.12 : 0.06),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(AppTheme.radius3xl),
        border: Border.all(
          color: colorScheme.primary.withValues(alpha: isDark ? 0.3 : 0.15),
        ),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(AppTheme.spSm + 2),
            decoration: BoxDecoration(
              color: colorScheme.primary.withValues(alpha: 0.15),
              shape: BoxShape.circle,
              border: Border.all(
                color: colorScheme.primary.withValues(alpha: 0.25),
                width: 1.5,
              ),
            ),
            child: Icon(
              Icons.receipt_long_rounded,
              color: colorScheme.primary,
              size: AppTheme.spXl,
            ),
          ),
          const SizedBox(width: AppTheme.spMd + 2),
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
                orderLabel,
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

class _SaleCard extends ConsumerWidget {
  const _SaleCard({required this.sale});

  final Sale sale;

  Future<File> _generatePdf(WidgetRef ref) async {
    final bootstrap = ref.read(appControllerProvider).bootstrap;
    final service = InvoicePdfService();
    final file = await service.generateInvoice(
      sale: sale,
      businessName: bootstrap?.settings.businessName ?? 'RhinoPeak',
      currency: bootstrap?.settings.currency ?? 'NPR',
      invoicePrefix: bootstrap?.settings.invoicePrefix ?? 'RP',
    );
    return file;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return RpCard(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => ApiDetailScreen(
              title: trValue(ref, sale.customer),
              entity: 'sales',
              id: sale.id,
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
                  Icons.person_outline_rounded,
                  size: AppTheme.spLg,
                  color: colorScheme.primary,
                ),
              ),
              const SizedBox(width: AppTheme.spMd),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      trValue(ref, sale.customer),
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: AppTheme.spXs - 1),
                    Text(
                      trProductList(ref, sale.products),
                      style: TextStyle(
                        fontSize: 12.5,
                        color: colorScheme.onSurfaceVariant.withValues(
                          alpha: 0.8,
                        ),
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppTheme.spSm + 2),
              Text(
                money(sale.amount),
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  color: colorScheme.primary,
                  letterSpacing: 0,
                ),
              ),
              PopupMenuButton<String>(
                tooltip: 'Actions',
                onSelected: (value) {
                  if (value == 'edit') {
                    showMobileRecordEditor(
                      context,
                      ref,
                      entity: 'sales',
                      title: trValue(ref, sale.customer),
                      initial: _saleRecord(sale),
                    );
                  }
                  if (value == 'delete') {
                    _confirmDeleteSale(context, ref, sale);
                  }
                  if (value == 'pdf') {
                    _generatePdf(ref).then((file) {
                      final shareService = ShareService();
                      shareService.openPdfFile(file);
                    });
                  }
                  if (value == 'share') {
                    _generatePdf(ref).then((file) {
                      final shareService = ShareService();
                      shareService.sharePdf(file);
                    });
                  }
                  if (value == 'whatsapp') {
                    _generatePdf(ref).then((file) {
                      final shareService = ShareService();
                      shareService.shareOnWhatsApp(file);
                    });
                  }
                },
                itemBuilder: (_) => [
                  const PopupMenuItem(
                    value: 'pdf',
                    child: Row(
                      children: [
                        Icon(Icons.picture_as_pdf_outlined, size: 18),
                        SizedBox(width: AppTheme.spSm + 2),
                        Text('Download PDF'),
                      ],
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'share',
                    child: Row(
                      children: [
                        Icon(Icons.share_outlined, size: 18),
                        SizedBox(width: AppTheme.spSm + 2),
                        Text('Share'),
                      ],
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'whatsapp',
                    child: Row(
                      children: [
                        Icon(Icons.chat_outlined, size: 18),
                        SizedBox(width: AppTheme.spSm + 2),
                        Text('WhatsApp'),
                      ],
                    ),
                  ),
                  const PopupMenuDivider(),
                  const PopupMenuItem(
                    value: 'edit',
                    child: Row(
                      children: [
                        Icon(Icons.edit_outlined, size: 18),
                        SizedBox(width: AppTheme.spSm + 2),
                        Text('Edit'),
                      ],
                    ),
                  ),
                  const PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        Icon(Icons.delete_outline, size: 18),
                        SizedBox(width: AppTheme.spSm + 2),
                        Text('Delete'),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spMd),
          Wrap(
            spacing: AppTheme.spSm,
            runSpacing: AppTheme.spXs + 2,
            children: [
              _StatusTag(
                label: trValue(ref, sale.payment),
                type: _TagType.payment,
              ),
              _StatusTag(
                label: trValue(ref, sale.status),
                type: sale.status == 'Completed'
                    ? _TagType.success
                    : _TagType.danger,
              ),
              _StatusTag(label: shortDate(sale.date), type: _TagType.muted),
            ],
          ),
        ],
      ),
    );
  }
}

enum _TagType { payment, success, danger, muted }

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
      case _TagType.payment:
        baseColor = colorScheme.primary;
      case _TagType.success:
        baseColor = AppTheme.success;
      case _TagType.danger:
        baseColor = AppTheme.danger;
      case _TagType.muted:
        baseColor = colorScheme.onSurfaceVariant;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spSm + 2, vertical: 5),
      decoration: BoxDecoration(
        color: baseColor.withValues(alpha: isDark ? 0.12 : 0.08),
        borderRadius: BorderRadius.circular(AppTheme.radiusFull),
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
      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: AppTheme.sp2xl),
      decoration: BoxDecoration(
        color: colorScheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radius3xl),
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
            padding: const EdgeInsets.all(AppTheme.spLg + 2),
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
          const SizedBox(height: AppTheme.spLg),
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

Map<String, dynamic> _saleRecord(Sale sale) {
  return {
    'id': sale.id,
    'customer': sale.customer,
    'products': sale.products,
    'amount': sale.amount,
    'payment': sale.payment,
    'status': sale.status,
    'date': sale.date,
  };
}

Future<void> _confirmDeleteSale(
  BuildContext context,
  WidgetRef ref,
  Sale sale,
) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Delete sale?'),
      content: Text(
        '${tr(ref, 'deleteRecordBody')}\n\n${trValue(ref, sale.customer)}',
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
  await ref.read(appControllerProvider.notifier).deleteRecord('sales', sale.id);
}
