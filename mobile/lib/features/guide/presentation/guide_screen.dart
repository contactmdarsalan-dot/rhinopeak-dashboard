import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class GuideScreen extends ConsumerStatefulWidget {
  const GuideScreen({super.key});

  @override
  ConsumerState<GuideScreen> createState() => _GuideScreenState();
}

class _GuideScreenState extends ConsumerState<GuideScreen> {
  final Set<int> _expandedSections = {};
  final Set<int> _expandedFaq = {};

  final List<_GuideSection> _sections = [
    _GuideSection(
      title: 'Getting Started',
      icon: Icons.rocket_launch_rounded,
      tips: [
        'Set up your business profile in Settings.',
        'Add your products and inventory categories.',
        'Record your first sale or purchase.',
        'Invite team members and assign roles.',
        'Configure payment gateways for billing.',
      ],
    ),
    _GuideSection(
      title: 'Sales',
      icon: Icons.shopping_cart_rounded,
      tips: [
        'Create sales invoices with product selection.',
        'Accept payments via cash, bank, or digital wallets.',
        'View sales history and daily revenue.',
        'Generate credit notes for returns.',
        'Send invoices via WhatsApp or email.',
      ],
    ),
    _GuideSection(
      title: 'Inventory',
      icon: Icons.inventory_2_rounded,
      tips: [
        'Add products with categories and units.',
        'Set reorder levels for low stock alerts.',
        'Track stock movements and adjustments.',
        'Scan barcodes for quick product lookup.',
        'View stock valuation and reports.',
      ],
    ),
    _GuideSection(
      title: 'Accounting',
      icon: Icons.account_balance_rounded,
      tips: [
        'Record expenses by category.',
        'Manage cash and bank accounts.',
        'Create journal entries for adjustments.',
        'Track credit and payment settlements.',
        'View profit and loss summaries.',
      ],
    ),
    _GuideSection(
      title: 'Reports',
      icon: Icons.bar_chart_rounded,
      tips: [
        'Access sales and purchase reports.',
        'View inventory valuation reports.',
        'Generate expense summaries.',
        'Analyze customer and supplier balances.',
        'Export reports as PDF or Excel.',
      ],
    ),
    _GuideSection(
      title: 'Settings',
      icon: Icons.settings_rounded,
      tips: [
        'Customize business information and tax rates.',
        'Set invoice numbering and payment defaults.',
        'Configure language and regional preferences.',
        'Manage team roles and permissions.',
        'Enable integrations with third-party services.',
      ],
    ),
  ];

  final List<_FaqItem> _faqs = [
    _FaqItem(question: 'How do I add a new product?', answer: 'Go to Inventory > Add Product. Fill in the product name, category, unit, price, and initial stock. Save to add it to your inventory.'),
    _FaqItem(question: 'How do I record a sale?', answer: 'Navigate to Sales and tap the + button. Select products, enter quantities, choose payment method, and confirm. The sale will reflect in your revenue.'),
    _FaqItem(question: 'How do I create an invoice?', answer: 'Sales are automatically invoiced. You can customize invoice prefixes, footers, and default payment terms in Settings > Invoice Settings.'),
    _FaqItem(question: 'How do I add a team member?', answer: 'Go to Team Management and tap the invite button. Enter their email and assign a role. They will receive an invitation to join your business.'),
    _FaqItem(question: 'How do I backup my data?', answer: 'Data is automatically synced to the cloud. You can also export reports manually from the Reports section or enable Google Drive/Dropbox integration.'),
    _FaqItem(question: 'How do I reset my password?', answer: 'On the login screen, tap "Forgot Password". Enter your email and follow the reset link sent to your inbox.'),
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(title: Text(tr(ref, 'userGuide'))),
      body: ListView(
        padding: const EdgeInsets.all(AppTheme.spLg),
        children: [
          SectionHeader(title: tr(ref, 'sections')),
          const SizedBox(height: 8),
          ...List.generate(_sections.length, (i) {
            final section = _sections[i];
            final expanded = _expandedSections.contains(i);
            return Padding(
              padding: const EdgeInsets.only(bottom: AppTheme.spMd),
              child: RpCard(
                onTap: () {
                  setState(() {
                    if (expanded) {
                      _expandedSections.remove(i);
                    } else {
                      _expandedSections.add(i);
                    }
                  });
                },
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: scheme.primary.withValues(alpha: isDark ? 0.12 : 0.08),
                            borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                          ),
                          child: Icon(section.icon, size: 18, color: scheme.primary),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Text(
                            section.title,
                            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg),
                          ),
                        ),
                        Icon(
                          expanded ? Icons.expand_less_rounded : Icons.expand_more_rounded,
                          color: scheme.onSurfaceVariant,
                        ),
                      ],
                    ),
                    if (expanded) ...[
                      const SizedBox(height: 12),
                      const Divider(height: 1),
                      const SizedBox(height: 8),
                      ...List.generate(section.tips.length, (j) {
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                margin: const EdgeInsets.only(top: 3),
                                width: 6, height: 6,
                                decoration: BoxDecoration(
                                  color: scheme.primary,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  section.tips[j],
                                  style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant, height: 1.4),
                                ),
                              ),
                            ],
                          ),
                        );
                      }),
                    ],
                  ],
                ),
              ),
            );
          }),
          const SizedBox(height: 24),
          SectionHeader(title: tr(ref, 'faq')),
          const SizedBox(height: 8),
          ...List.generate(_faqs.length, (i) {
            final faq = _faqs[i];
            final expanded = _expandedFaq.contains(i);
            return Padding(
              padding: const EdgeInsets.only(bottom: AppTheme.spSm),
              child: RpCard(
                onTap: () {
                  setState(() {
                    if (expanded) {
                      _expandedFaq.remove(i);
                    } else {
                      _expandedFaq.add(i);
                    }
                  });
                },
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            faq.question,
                            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg),
                          ),
                        ),
                        Icon(
                          expanded ? Icons.expand_less_rounded : Icons.expand_more_rounded,
                          color: scheme.onSurfaceVariant,
                        ),
                      ],
                    ),
                    if (expanded) ...[
                      const SizedBox(height: 8),
                      Text(
                        faq.answer,
                        style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant, height: 1.4),
                      ),
                    ],
                  ],
                ),
              ),
            );
          }),
          const SizedBox(height: 24),
          SectionHeader(title: tr(ref, 'support')),
          const SizedBox(height: 8),
          RpCard(
            child: Column(
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: AppTheme.info.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                      ),
                      child: const Icon(Icons.headset_mic_rounded, size: 18, color: AppTheme.info),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Need help?', style: TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg)),
                          Text(
                            'Contact our support team for assistance.',
                            style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppTheme.spLg),
                RpButton(
                  label: tr(ref, 'contactSupport'),
                  expanded: true,
                  icon: Icons.email_outlined,
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Opening support chat...'), behavior: SnackBarBehavior.floating),
                    );
                  },
                ),
                const SizedBox(height: AppTheme.spSm),
                RpButton(
                  label: tr(ref, 'viewDocumentation'),
                  variant: 'secondary',
                  expanded: true,
                  icon: Icons.menu_book_rounded,
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Opening documentation...'), behavior: SnackBarBehavior.floating),
                    );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 40),
        ],
      ),
    );
  }
}

class _GuideSection {
  final String title;
  final IconData icon;
  final List<String> tips;
  const _GuideSection({required this.title, required this.icon, required this.tips});
}

class _FaqItem {
  final String question;
  final String answer;
  const _FaqItem({required this.question, required this.answer});
}
