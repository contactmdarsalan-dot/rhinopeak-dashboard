import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class IntegrationsScreen extends ConsumerStatefulWidget {
  const IntegrationsScreen({super.key});

  @override
  ConsumerState<IntegrationsScreen> createState() => _IntegrationsScreenState();
}

class _IntegrationsScreenState extends ConsumerState<IntegrationsScreen> {
  final List<Map<String, dynamic>> _integrations = [
    {
      'name': 'eSewa',
      'category': 'Payments',
      'description': 'Accept instant payments from eSewa wallet and merchant gateway.',
      'icon': Icons.account_balance_wallet_rounded,
      'color': AppTheme.success,
      'connected': false,
    },
    {
      'name': 'Khalti',
      'category': 'Payments',
      'description': 'Enable Khalti digital wallet payments for your customers.',
      'icon': Icons.payments_rounded,
      'color': AppTheme.info,
      'connected': false,
    },
    {
      'name': 'WhatsApp',
      'category': 'Messaging',
      'description': 'Send invoices, receipts and reminders via WhatsApp Business.',
      'icon': Icons.chat_bubble_outline_rounded,
      'color': AppTheme.whatsapp,
      'connected': false,
    },
    {
      'name': 'Stripe',
      'category': 'Payments',
      'description': 'Process international credit card payments and subscriptions.',
      'icon': Icons.credit_card_rounded,
      'color': AppTheme.accentStrong,
      'connected': false,
    },
    {
      'name': 'Bank Feeds',
      'category': 'Banking',
      'description': 'Auto-sync bank transactions and reconcile accounts.',
      'icon': Icons.account_balance_rounded,
      'color': AppTheme.warning,
      'connected': false,
    },
    {
      'name': 'Google Drive',
      'category': 'Storage',
      'description': 'Backup invoices, reports and documents to Google Drive.',
      'icon': Icons.cloud_rounded,
      'color': AppTheme.info,
      'connected': false,
    },
    {
      'name': 'Dropbox',
      'category': 'Storage',
      'description': 'Sync and backup business files to Dropbox.',
      'icon': Icons.cloud_queue_rounded,
      'color': AppTheme.info.withValues(alpha: 0.8),
      'connected': false,
    },
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: Text(tr(ref, 'integrations'))),
      body: ListView.separated(
        padding: const EdgeInsets.all(AppTheme.spLg),
        itemCount: _integrations.length,
        separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spMd),
        itemBuilder: (_, i) {
          final item = _integrations[i];
          final connected = item['connected'] as bool;
          return RpCard(
            onTap: () => _configureIntegration(item),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: (item['color'] as Color).withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                      ),
                      child: Icon(item['icon'] as IconData, color: item['color'] as Color, size: 24),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                item['name'] as String,
                                style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(
                                  color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  (item['category'] as String).toUpperCase(),
                                  style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.bold, color: scheme.onSurfaceVariant),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            item['description'] as String,
                            style: TextStyle(fontSize: 12.5, color: scheme.onSurfaceVariant, height: 1.35),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                const Divider(height: 1),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      connected ? 'Connected' : 'Disconnected',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: connected ? AppTheme.success : scheme.onSurfaceVariant,
                      ),
                    ),
                    Switch(
                      value: connected,
                      activeColor: AppTheme.success,
                      onChanged: (val) {
                        setState(() => item['connected'] = val);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(val ? '${item['name']} connected' : '${item['name']} disconnected'),
                            behavior: SnackBarBehavior.floating,
                            duration: const Duration(seconds: 1),
                          ),
                        );
                      },
                    ),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  void _configureIntegration(Map<String, dynamic> item) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _IntegrationConfigSheet(integration: item),
    );
  }
}

class _IntegrationConfigSheet extends ConsumerStatefulWidget {
  const _IntegrationConfigSheet({required this.integration});
  final Map<String, dynamic> integration;

  @override
  ConsumerState<_IntegrationConfigSheet> createState() => _IntegrationConfigSheetState();
}

class _IntegrationConfigSheetState extends ConsumerState<_IntegrationConfigSheet> {
  final _apiKeyCtrl = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _apiKeyCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final name = widget.integration['name'] as String;
    final connected = widget.integration['connected'] as bool;

    return Container(
      height: MediaQuery.of(context).size.height * 0.55,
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
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: (widget.integration['color'] as Color).withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                  ),
                  child: Icon(widget.integration['icon'] as IconData, color: widget.integration['color'] as Color, size: 24),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(name, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
                      Text(
                        connected ? 'Connected' : 'Not connected',
                        style: TextStyle(fontSize: 12, color: connected ? AppTheme.success : scheme.onSurfaceVariant),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.close_rounded),
                  onPressed: () => Navigator.of(context).pop(),
                ),
              ],
            ),
          ),
          const Divider(height: 24),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(AppTheme.spLg),
              children: [
                RpField(
                  label: 'API Key',
                  child: TextField(
                    controller: _apiKeyCtrl,
                    decoration: InputDecoration(hintText: 'Enter $name API key'),
                  ),
                ),
                const SizedBox(height: AppTheme.spLg),
                RpField(
                  label: 'Webhook URL',
                  child: TextField(
                    decoration: InputDecoration(hintText: 'https://...'),
                  ),
                ),
                const SizedBox(height: AppTheme.spXl),
                RpButton(
                  label: connected ? 'Disconnect' : 'Connect',
                  expanded: true,
                  variant: connected ? 'danger' : 'primary',
                  loading: _saving,
                  onPressed: _saving ? null : () {
                    setState(() => _saving = true);
                    Future.delayed(const Duration(seconds: 1), () {
                      if (!mounted) return;
                      setState(() => _saving = false);
                      widget.integration['connected'] = !connected;
                      Navigator.of(context).pop();
                    });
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
