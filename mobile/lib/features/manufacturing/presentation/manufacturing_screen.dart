import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

import 'work_centers_screen.dart';
import 'boms_screen.dart';
import 'routings_screen.dart';
import 'work_orders_screen.dart';
import 'batch_records_screen.dart';
import 'mrp_screen.dart';
import 'oee_kpi_screen.dart';
import 'qms_screen.dart';
import 'iso_compliance_screen.dart';
import 'grns_screen.dart';
import 'gdns_screen.dart';
import 'standard_cost_cards_screen.dart';
import 'ird_compliance_screen.dart';
import 'approval_workflow_screen.dart';
import 'costing_engine_screen.dart';

class ManufacturingScreen extends ConsumerWidget {
  const ManufacturingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;
    final actions = [
      QuickAction(
        icon: Icons.precision_manufacturing_rounded,
        label: 'Work Centers',
        color: scheme.primary,
        onTap: () => _push(context, const WorkCentersScreen()),
      ),
      QuickAction(
        icon: Icons.list_alt_rounded,
        label: 'BOMs',
        color: const Color(0xFF10B981),
        onTap: () => _push(context, const BomsScreen()),
      ),
      QuickAction(
        icon: Icons.route_rounded,
        label: 'Routings',
        color: const Color(0xFF3B82F6),
        onTap: () => _push(context, const RoutingsScreen()),
      ),
      QuickAction(
        icon: Icons.assignment_rounded,
        label: 'Work Orders',
        color: Color(0xFFF59E0B),
        onTap: () => _push(context, const WorkOrdersScreen()),
      ),
      QuickAction(
        icon: Icons.batch_prediction_rounded,
        label: 'Batch Records',
        color: const Color(0xFF8B5CF6),
        onTap: () => _push(context, const BatchRecordsScreen()),
      ),
      QuickAction(
        icon: Icons.inventory_rounded,
        label: 'MRP',
        color: const Color(0xFFEC4899),
        onTap: () => _push(context, const MrpScreen()),
      ),
      QuickAction(
        icon: Icons.speed_rounded,
        label: 'OEE & KPI',
        color: const Color(0xFF14B8A6),
        onTap: () => _push(context, const OeeKpiScreen()),
      ),
      QuickAction(
        icon: Icons.verified_rounded,
        label: 'QMS',
        color: const Color(0xFF0FA871),
        onTap: () => _push(context, const QmsScreen()),
      ),
      QuickAction(
        icon: Icons.assignment_turned_in_rounded,
        label: 'ISO Compliance',
        color: const Color(0xFF6366F1),
        onTap: () => _push(context, const IsoComplianceScreen()),
      ),
      QuickAction(
        icon: Icons.inventory_2_rounded,
        label: 'GRNs',
        color: const Color(0xFF0EA5E9),
        onTap: () => _push(context, const GrnsScreen()),
      ),
      QuickAction(
        icon: Icons.outbound_rounded,
        label: 'GDNs',
        color: const Color(0xFFD946EF),
        onTap: () => _push(context, const GdnsScreen()),
      ),
      QuickAction(
        icon: Icons.credit_card_rounded,
        label: 'Cost Cards',
        color: const Color(0xFFF97316),
        onTap: () => _push(context, const StandardCostCardsScreen()),
      ),
      QuickAction(
        icon: Icons.gavel_rounded,
        label: 'IRD Compliance',
        color: const Color(0xFF84CC16),
        onTap: () => _push(context, const IrdComplianceScreen()),
      ),
      QuickAction(
        icon: Icons.approval_rounded,
        label: 'Approval Workflow',
        color: const Color(0xFF06B6D4),
        onTap: () => _push(context, const ApprovalWorkflowScreen()),
      ),
      QuickAction(
        icon: Icons.calculate_rounded,
        label: 'Costing Engine',
        color: const Color(0xFFA855F7),
        onTap: () => _push(context, const CostingEngineScreen()),
      ),
    ];

    return RpPage(
      title: 'Manufacturing',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(height: AppTheme.spSm),
          Text(
            'Production Management Hub',
            style: TextStyle(
              fontSize: AppTheme.fsSm,
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          QuickActionGrid(actions: actions),
        ],
      ),
    );
  }

  void _push(BuildContext context, Widget page) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => page));
  }
}
