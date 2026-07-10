import 'package:flutter/material.dart';
import 'app_theme.dart';

/// Semantic color helpers matching web's CSS custom properties.
class AppColors {
  static Color badgeColor(BuildContext context, String? status, {String tone = 'neutral'}) {
    final scheme = Theme.of(context).colorScheme;
    switch (tone) {
      case 'success':
        return AppTheme.success;
      case 'warning':
        return AppTheme.warning;
      case 'danger':
        return AppTheme.danger;
      case 'info':
        return AppTheme.info;
      case 'accent':
        return AppTheme.accent;
      default:
        return scheme.onSurfaceVariant;
    }
  }

  static Color statusColor(String? status) {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'active':
      case 'parsed':
      case 'approved':
      case 'ready':
      case 'paid':
      case 'received':
      case 'in stock':
        return AppTheme.success;
      case 'pending':
      case 'draft':
      case 'needs review':
      case 'scheduled':
      case 'low stock':
        return AppTheme.warning;
      case 'cancelled':
      case 'rejected':
      case 'expired':
      case 'out of stock':
      case 'failed':
        return AppTheme.danger;
      case 'refunded':
      case 'returned':
        return AppTheme.info;
      default:
        return AppTheme.textMuted;
    }
  }

  static Color statusBgColor(String? status) {
    final c = statusColor(status);
    return c.withValues(alpha: 0.1);
  }
}
