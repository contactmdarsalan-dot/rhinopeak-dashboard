import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class MrpScreen extends ConsumerWidget {
  const MrpScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;

    final materialRequirements = [
      {'material': 'Paper Roll A4', 'required': '5,000 sheets', 'available': '2,000 sheets', 'shortage': '3,000 sheets'},
      {'material': 'Plastic Granules', 'required': '200 kg', 'available': '150 kg', 'shortage': '50 kg'},
      {'material': 'Cotton Fabric', 'required': '500 m', 'available': '500 m', 'shortage': '0 m'},
      {'material': 'Adhesive Glue', 'required': '50 L', 'available': '20 L', 'shortage': '30 L'},
    ];

    final suggestedPOs = [
      {'supplier': 'PaperCo Ltd', 'material': 'Paper Roll A4', 'qty': '3,000 sheets', 'eta': '2024-12-20'},
      {'supplier': 'PlastiSupply Inc', 'material': 'Plastic Granules', 'qty': '50 kg', 'eta': '2024-12-18'},
      {'supplier': 'ChemCorp', 'material': 'Adhesive Glue', 'qty': '30 L', 'eta': '2024-12-22'},
    ];

    return RpPage(
      title: 'MRP Dashboard',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: StatTile(
                  label: 'Materials',
                  value: '${materialRequirements.length}',
                  tone: 'info',
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: StatTile(
                  label: 'Shortages',
                  value: '${materialRequirements.where((m) => m['shortage'] != '0 m').length}',
                  tone: 'danger',
                ),
              ),
              const SizedBox(width: AppTheme.spSm),
              Expanded(
                child: StatTile(
                  label: 'Open POs',
                  value: '${suggestedPOs.length}',
                  tone: 'warning',
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'Material Requirements'),
          const SizedBox(height: AppTheme.spSm),
          ...materialRequirements.map((m) => Padding(
            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
            child: RpCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          m['material'] as String,
                          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14),
                        ),
                      ),
                      if (m['shortage'] != '0 m')
                        StatusBadge(status: 'Shortage')
                      else
                        StatusBadge(status: 'Sufficient'),
                    ],
                  ),
                  const SizedBox(height: AppTheme.spSm),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHighest.withValues(alpha: 0.4),
                      borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                    ),
                    child: Row(
                      children: [
                        _miniStat('Required', m['required'] as String, scheme),
                        const Spacer(),
                        _miniStat('Available', m['available'] as String, scheme),
                        const Spacer(),
                        _miniStat('Shortage', m['shortage'] as String, scheme, danger: m['shortage'] != '0 m'),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          )),
          const SizedBox(height: AppTheme.spMd),
          SectionHeader(title: 'Suggested Purchase Orders'),
          const SizedBox(height: AppTheme.spSm),
          ...suggestedPOs.map((po) => Padding(
            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
            child: RpCard(
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEC4899).withValues(alpha: 0.08),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.shopping_cart_outlined, size: 18, color: const Color(0xFFEC4899)),
                  ),
                  const SizedBox(width: AppTheme.spMd),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(po['material'] as String, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                        Text('${po['supplier']} - ${po['qty']}', style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
                      ],
                    ),
                  ),
                  Text('ETA: ${po['eta']}', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: scheme.primary)),
                ],
              ),
            ),
          )),
          const SizedBox(height: AppTheme.spMd),
          SectionHeader(title: 'Product Demand Forecast'),
          const SizedBox(height: AppTheme.spSm),
          RpCard(
            child: Column(
              children: [
                DetailRow(label: 'Premium Notebook A5', value: '2,500 units (Next 30d)'),
                const Divider(height: 1),
                DetailRow(label: 'Eco Water Bottle', value: '1,200 units (Next 30d)'),
                const Divider(height: 1),
                DetailRow(label: 'Canvas Tote Bag', value: '800 units (Next 30d)'),
                const Divider(height: 1),
                DetailRow(label: 'Desk Organizer', value: '600 units (Next 30d)'),
                const Divider(height: 1),
                DetailRow(label: 'Wireless Charger', value: '3,000 units (Next 30d)'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _miniStat(String label, String value, ColorScheme scheme, {bool danger = false}) {
    return Column(
      children: [
        Text(value, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: danger ? AppTheme.danger : scheme.onSurface)),
        Text(label, style: TextStyle(fontSize: 9, color: scheme.onSurfaceVariant)),
      ],
    );
  }
}
