import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class ApprovalWorkflowScreen extends ConsumerStatefulWidget {
  const ApprovalWorkflowScreen({super.key});

  @override
  ConsumerState<ApprovalWorkflowScreen> createState() => _ApprovalWorkflowScreenState();
}

class _ApprovalWorkflowScreenState extends ConsumerState<ApprovalWorkflowScreen> {
  final _pendingApprovals = [
    {'docType': 'Purchase Order', 'docId': 'PO-2024-045', 'submittedBy': 'Ram Sharma', 'date': '2024-12-10'},
    {'docType': 'Work Order', 'docId': 'WO-2024-006', 'submittedBy': 'Sita KC', 'date': '2024-12-09'},
    {'docType': 'GRN', 'docId': 'GRN-2024-005', 'submittedBy': 'Hari BK', 'date': '2024-12-08'},
    {'docType': 'Cost Card', 'docId': 'CC-2024-012', 'submittedBy': 'Gita Rai', 'date': '2024-12-07'},
    {'docType': 'BOM Revision', 'docId': 'BOM-003-REV2', 'submittedBy': 'Ram Sharma', 'date': '2024-12-06'},
  ];

  final _approvalHistory = [
    {'docType': 'Purchase Order', 'docId': 'PO-2024-040', 'action': 'Approved', 'by': 'Admin', 'date': '2024-12-05'},
    {'docType': 'Work Order', 'docId': 'WO-2024-003', 'action': 'Rejected', 'by': 'Admin', 'date': '2024-12-04'},
    {'docType': 'GRN', 'docId': 'GRN-2024-002', 'action': 'Approved', 'by': 'Admin', 'date': '2024-12-03'},
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      body: RpPage(
        title: 'Approval Workflow',
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, AppTheme.spMd),
            sliver: SliverToBoxAdapter(
              child: Row(
                children: [
                  Expanded(
                    child: StatTile(
                      label: 'Pending',
                      value: '${_pendingApprovals.length}',
                      tone: 'warning',
                    ),
                  ),
                  const SizedBox(width: AppTheme.spSm),
                  Expanded(
                    child: StatTile(
                      label: 'Approved (MTD)',
                      value: '${_approvalHistory.where((a) => a['action'] == 'Approved').length}',
                      tone: 'success',
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, AppTheme.spSm),
              child: SectionHeader(title: 'Pending Approvals'),
            ),
          ),
          if (_pendingApprovals.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                icon: Icons.approval_outlined,
                title: 'No Pending Approvals',
                subtitle: 'All caught up!',
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, AppTheme.spLg),
              sliver: SliverList.builder(
                itemCount: _pendingApprovals.length,
                itemBuilder: (_, i) {
                  final a = _pendingApprovals[i];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                    child: RpCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF06B6D4).withValues(alpha: 0.08),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(Icons.approval_rounded, size: 18, color: const Color(0xFF06B6D4)),
                              ),
                              const SizedBox(width: AppTheme.spMd),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text('${a['docType']} - ${a['docId']}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                                    Text('by ${a['submittedBy']} on ${a['date']}', style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: AppTheme.spMd),
                          Row(
                            children: [
                              Expanded(
                                child: RpButton(
                                  label: 'Approve',
                                  icon: Icons.check_circle_outline_rounded,
                                  variant: 'primary',
                                  size: 'sm',
                                  onPressed: () {
                                    setState(() => _pendingApprovals.removeAt(i));
                                  },
                                ),
                              ),
                              const SizedBox(width: AppTheme.spSm),
                              Expanded(
                                child: RpButton(
                                  label: 'Reject',
                                  icon: Icons.cancel_outlined,
                                  variant: 'danger',
                                  size: 'sm',
                                  onPressed: () {
                                    setState(() => _pendingApprovals.removeAt(i));
                                  },
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, AppTheme.spSm),
              child: SectionHeader(title: 'Approval History'),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, AppTheme.sp4xl),
            sliver: SliverList.builder(
              itemCount: _approvalHistory.length,
              itemBuilder: (_, i) {
                final h = _approvalHistory[i];
                final isApproved = h['action'] == 'Approved';
                return Padding(
                  padding: const EdgeInsets.only(bottom: AppTheme.spMd),
                  child: RpCard(
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: (isApproved ? AppTheme.success : AppTheme.danger).withValues(alpha: 0.08),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            isApproved ? Icons.check_circle_rounded : Icons.cancel_rounded,
                            size: 18,
                            color: isApproved ? AppTheme.success : AppTheme.danger,
                          ),
                        ),
                        const SizedBox(width: AppTheme.spMd),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${h['docType']} - ${h['docId']}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                              Text('${h['action']} by ${h['by']} on ${h['date']}', style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                        StatusBadge(status: h['action'] as String),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
