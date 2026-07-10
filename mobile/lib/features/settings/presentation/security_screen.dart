import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class SecurityScreen extends ConsumerStatefulWidget {
  const SecurityScreen({super.key});

  @override
  ConsumerState<SecurityScreen> createState() => _SecurityScreenState();
}

class _SecurityScreenState extends ConsumerState<SecurityScreen> {
  final _currentPwdCtrl = TextEditingController();
  final _newPwdCtrl = TextEditingController();
  final _confirmPwdCtrl = TextEditingController();
  bool _showCurrent = false;
  bool _showNew = false;
  bool _showConfirm = false;
  bool _saving = false;

  @override
  void dispose() {
    _currentPwdCtrl.dispose();
    _newPwdCtrl.dispose();
    _confirmPwdCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final sessions = (bootstrap?.auditLogs ?? const <Map<String, dynamic>>[])
        .where((l) => (l['action']?.toString() ?? '').toLowerCase().contains('login'))
        .toList();
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: Text(tr(ref, 'security'))),
      body: ListView(
        padding: const EdgeInsets.all(AppTheme.spLg),
        children: [
          SectionHeader(title: tr(ref, 'changePassword')),
          const SizedBox(height: 8),
          RpPanel(
            child: Column(
              children: [
                RpField(
                  label: tr(ref, 'currentPassword'),
                  child: TextField(
                    controller: _currentPwdCtrl,
                    obscureText: !_showCurrent,
                    decoration: InputDecoration(
                      hintText: 'Enter current password',
                      suffixIcon: IconButton(
                        icon: Icon(_showCurrent ? Icons.visibility_off_rounded : Icons.visibility_rounded, size: 18),
                        onPressed: () => setState(() => _showCurrent = !_showCurrent),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'newPassword'),
                  child: TextField(
                    controller: _newPwdCtrl,
                    obscureText: !_showNew,
                    decoration: InputDecoration(
                      hintText: 'Enter new password',
                      suffixIcon: IconButton(
                        icon: Icon(_showNew ? Icons.visibility_off_rounded : Icons.visibility_rounded, size: 18),
                        onPressed: () => setState(() => _showNew = !_showNew),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: AppTheme.spMd),
                RpField(
                  label: tr(ref, 'confirmPassword'),
                  child: TextField(
                    controller: _confirmPwdCtrl,
                    obscureText: !_showConfirm,
                    decoration: InputDecoration(
                      hintText: 'Confirm new password',
                      suffixIcon: IconButton(
                        icon: Icon(_showConfirm ? Icons.visibility_off_rounded : Icons.visibility_rounded, size: 18),
                        onPressed: () => setState(() => _showConfirm = !_showConfirm),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: AppTheme.spLg),
                RpButton(
                  label: tr(ref, 'save'),
                  expanded: true,
                  loading: _saving,
                  onPressed: _saving ? null : _changePassword,
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          SectionHeader(title: tr(ref, 'activeSessions'), subtitle: '${sessions.length} sessions'),
          const SizedBox(height: 8),
          if (sessions.isEmpty)
            EmptyState(icon: Icons.devices_rounded, title: 'No active sessions', subtitle: 'No login history found.')
          else
            ...sessions.map((s) => Padding(
              padding: const EdgeInsets.only(bottom: AppTheme.spMd),
              child: RpCard(
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: AppTheme.info.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                      ),
                      child: const Icon(Icons.devices_rounded, size: 18, color: AppTheme.info),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            s['device']?.toString() ?? s['userAgent']?.toString() ?? 'Unknown device',
                            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg),
                          ),
                          if (s['ipAddress']?.toString() != null)
                            Text(
                              s['ipAddress'].toString(),
                              style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant),
                            ),
                          Text(
                            shortDate(s['createdAt']?.toString() ?? s['date']?.toString() ?? ''),
                            style: TextStyle(fontSize: AppTheme.fsXs, color: scheme.onSurfaceVariant.withValues(alpha: 0.7)),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: () => _revokeSession(s),
                      style: TextButton.styleFrom(foregroundColor: AppTheme.danger),
                      child: Text(tr(ref, 'revoke')),
                    ),
                  ],
                ),
              ),
            )),
          const SizedBox(height: 24),
          SectionHeader(title: 'Two-Factor Authentication'),
          const SizedBox(height: 8),
          RpCard(
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppTheme.warning.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                  ),
                  child: const Icon(Icons.security_rounded, size: 18, color: AppTheme.warning),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('2FA Authentication', style: TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg)),
                      Text(
                        'Coming soon. Enhance your account security with two-factor authentication.',
                        style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          SectionHeader(title: 'API Keys'),
          const SizedBox(height: 8),
          if ((bootstrap?.featureFlags ?? const []).any((f) => (f['key']?.toString() ?? '') == 'api_keys'))
            RpCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppTheme.accent.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                        ),
                        child: const Icon(Icons.vpn_key_rounded, size: 18, color: AppTheme.accent),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('API Keys', style: TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg)),
                            Text(
                              'Manage API keys for third-party integrations.',
                              style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppTheme.spMd),
                  RpButton(label: 'Generate New Key', variant: 'secondary', expanded: true, onPressed: () {}),
                ],
              ),
            )
          else
            RpCard(
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: scheme.onSurfaceVariant.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                    ),
                    child: Icon(Icons.vpn_key_rounded, size: 18, color: scheme.onSurfaceVariant),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('API Keys', style: TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg, color: scheme.onSurfaceVariant)),
                        Text(
                          'Upgrade to Pro to access API keys.',
                          style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant.withValues(alpha: 0.7)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 40),
        ],
      ),
    );
  }

  Future<void> _changePassword() async {
    final current = _currentPwdCtrl.text.trim();
    final newPwd = _newPwdCtrl.text.trim();
    final confirm = _confirmPwdCtrl.text.trim();

    if (current.isEmpty || newPwd.isEmpty || confirm.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('All fields are required')));
      return;
    }
    if (newPwd != confirm) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Passwords do not match')));
      return;
    }
    if (newPwd.length < 6) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Password must be at least 6 characters')));
      return;
    }

    setState(() => _saving = true);
    try {
      await ref.read(appControllerProvider.notifier).updateRecord('auth', 'password', {
        'currentPassword': current,
        'newPassword': newPwd,
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Password changed successfully')));
        _currentPwdCtrl.clear();
        _newPwdCtrl.clear();
        _confirmPwdCtrl.clear();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _revokeSession(Map<String, dynamic> session) async {
    final confirmed = await ConfirmDialog.show(
      context,
      title: 'Revoke session?',
      message: 'This will log out this device.',
      danger: true,
    );
    if (confirmed != true) return;
    final id = session['id']?.toString() ?? '';
    if (id.isNotEmpty) {
      await ref.read(appControllerProvider.notifier).deleteRecord('sessions', id);
    }
  }
}
