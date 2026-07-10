import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class IsoComplianceScreen extends ConsumerWidget {
  const IsoComplianceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;

    final standards = [
      {'name': 'ISO 9001:2015', 'title': 'Quality Management', 'status': 'Compliant', 'lastAudit': '2024-10-15'},
      {'name': 'ISO 14001:2015', 'title': 'Environmental Management', 'status': 'In Progress', 'lastAudit': '2024-09-20'},
      {'name': 'ISO 45001:2018', 'title': 'Occupational Health & Safety', 'status': 'Compliant', 'lastAudit': '2024-11-01'},
      {'name': 'ISO 22000:2018', 'title': 'Food Safety Management', 'status': 'Not Started', 'lastAudit': '-'},
      {'name': 'ISO 13485:2016', 'title': 'Medical Devices QMS', 'status': 'Compliant', 'lastAudit': '2024-08-10'},
    ];

    final audits = [
      {'standard': 'ISO 9001:2015', 'date': '2025-01-15', 'auditor': 'External - TUV Rheinland'},
      {'standard': 'ISO 14001:2015', 'date': '2025-02-20', 'auditor': 'Internal - EHS Team'},
      {'standard': 'ISO 45001:2018', 'date': '2025-03-10', 'auditor': 'Internal - Safety Team'},
    ];

    final documents = [
      {'name': 'Quality Manual', 'version': 'v4.2', 'status': 'Approved'},
      {'name': 'SOP - Assembly Line', 'version': 'v3.1', 'status': 'Approved'},
      {'name': 'SOP - Quality Inspection', 'version': 'v2.0', 'status': 'Draft'},
      {'name': 'Calibration Records', 'version': 'v1.5', 'status': 'Approved'},
    ];

    return RpPage(
      title: 'ISO Compliance',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionHeader(title: 'Standards & Compliance'),
          const SizedBox(height: AppTheme.spSm),
          ...standards.map((s) => Padding(
            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
            child: RpCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              s['name'] as String,
                              style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14),
                            ),
                            Text(
                              s['title'] as String,
                              style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant),
                            ),
                          ],
                        ),
                      ),
                      StatusBadge(status: s['status'] as String),
                    ],
                  ),
                  const SizedBox(height: AppTheme.spSm),
                  Text(
                    'Last Audit: ${s['lastAudit']}',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant),
                  ),
                ],
              ),
            ),
          )),
          const SizedBox(height: AppTheme.spMd),
          SectionHeader(title: 'Audit Schedule'),
          const SizedBox(height: AppTheme.spSm),
          ...audits.map((a) => Padding(
            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
            child: RpCard(
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFF6366F1).withValues(alpha: 0.08),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.calendar_month_rounded, size: 18, color: const Color(0xFF6366F1)),
                  ),
                  const SizedBox(width: AppTheme.spMd),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(a['standard'] as String, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                        Text(a['auditor'] as String, style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
                      ],
                    ),
                  ),
                  Text(a['date'] as String, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: scheme.primary)),
                ],
              ),
            ),
          )),
          const SizedBox(height: AppTheme.spMd),
          SectionHeader(title: 'Document Control'),
          const SizedBox(height: AppTheme.spSm),
          ...documents.map((d) => Padding(
            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
            child: RpCard(
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: scheme.primary.withValues(alpha: 0.08),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.description_outlined, size: 18, color: scheme.primary),
                  ),
                  const SizedBox(width: AppTheme.spMd),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(d['name'] as String, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                        Text(d['version'] as String, style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
                      ],
                    ),
                  ),
                  StatusBadge(status: d['status'] as String),
                ],
              ),
            ),
          )),
        ],
      ),
    );
  }
}
