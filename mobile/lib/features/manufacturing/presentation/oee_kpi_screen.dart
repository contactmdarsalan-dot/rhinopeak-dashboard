import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';

class OeeKpiScreen extends ConsumerWidget {
  const OeeKpiScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scheme = Theme.of(context).colorScheme;

    final oeeValue = 0.78;
    final availability = 0.85;
    final performance = 0.92;
    final quality = 0.92;

    final downtimes = [
      {'reason': 'Machine breakdown', 'duration': '45 min', 'area': 'Assembly Line 1'},
      {'reason': 'Material shortage', 'duration': '30 min', 'area': 'Packaging Station'},
      {'reason': 'Changeover', 'duration': '20 min', 'area': 'CNC Machine Bay'},
      {'reason': 'Quality rework', 'duration': '25 min', 'area': 'Quality Check'},
    ];

    return RpPage(
      title: 'OEE & KPI Dashboard',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 160, height: 160,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: scheme.primary, width: 6),
              ),
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '${(oeeValue * 100).toInt()}%',
                      style: TextStyle(
                        fontSize: 36,
                        fontWeight: FontWeight.w900,
                        color: scheme.primary,
                      ),
                    ),
                    Text(
                      'OEE',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: AppTheme.spLg),
          Row(
            children: [
              Expanded(child: StatTile(label: 'Availability', value: '${(availability * 100).toInt()}%', tone: 'success')),
              const SizedBox(width: AppTheme.spSm),
              Expanded(child: StatTile(label: 'Performance', value: '${(performance * 100).toInt()}%', tone: 'info')),
              const SizedBox(width: AppTheme.spSm),
              Expanded(child: StatTile(label: 'Quality', value: '${(quality * 100).toInt()}%', tone: 'accent')),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          Row(
            children: [
              Expanded(
                child: RpPanel(
                  height: 80,
                  header: RpPanelHeader(title: 'Availability', icon: Icons.schedule_rounded),
                  child: RpProgressBar(value: availability, tone: 'success'),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spMd),
          Row(
            children: [
              Expanded(
                child: RpPanel(
                  height: 80,
                  header: RpPanelHeader(title: 'Performance', icon: Icons.speed_rounded),
                  child: RpProgressBar(value: performance, tone: 'info'),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spMd),
          Row(
            children: [
              Expanded(
                child: RpPanel(
                  height: 80,
                  header: RpPanelHeader(title: 'Quality', icon: Icons.verified_rounded),
                  child: RpProgressBar(value: quality, tone: 'accent'),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppTheme.spLg),
          SectionHeader(title: 'Downtime Entries'),
          const SizedBox(height: AppTheme.spSm),
          ...downtimes.map((d) => Padding(
            padding: const EdgeInsets.only(bottom: AppTheme.spMd),
            child: RpCard(
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: AppTheme.danger.withValues(alpha: 0.08),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.error_outline_rounded, size: 18, color: AppTheme.danger),
                  ),
                  const SizedBox(width: AppTheme.spMd),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(d['reason'] as String, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                        Text(d['area'] as String, style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
                      ],
                    ),
                  ),
                  Text(
                    d['duration'] as String,
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: AppTheme.danger),
                  ),
                ],
              ),
            ),
          )),
        ],
      ),
    );
  }
}
