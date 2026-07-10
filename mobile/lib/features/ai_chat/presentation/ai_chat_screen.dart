import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/localization/app_strings.dart';
import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';
import '../../quick_add/presentation/scan_bill_screen.dart';

class AiChatScreen extends ConsumerStatefulWidget {
  const AiChatScreen({super.key});

  @override
  ConsumerState<AiChatScreen> createState() => _AiChatScreenState();
}

class _AiChatScreenState extends ConsumerState<AiChatScreen> {
  final _controller = TextEditingController();
  final _scrollController = ScrollController();
  final List<_ChatMessage> _messages = [];
  bool _loading = false;
  Map<String, dynamic>? _pendingCommand;

  @override
  void initState() {
    super.initState();
    _messages.add(
      _ChatMessage(
        text: AppStrings.tr(
          ref.read(appControllerProvider).language,
          'assistantWelcome',
        ),
        isUser: false,
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  bool _isCollecting(Map<String, dynamic>? command) {
    if (command == null) return false;
    final missingSlots = command['missingSlots'];
    return command['executionStatus'] == 'Collecting' ||
        (missingSlots is List && missingSlots.isNotEmpty);
  }

  bool _canConfirm(Map<String, dynamic>? command) {
    if (command == null) return false;
    return command['requiresConfirmation'] == true &&
        command['canExecute'] == true &&
        command['executionStatus'] != 'Executed';
  }

  Future<void> _sendMessage(String text) async {
    if (text.trim().isEmpty) return;
    final activeDraft = _isCollecting(_pendingCommand) ? _pendingCommand : null;
    setState(() {
      _messages.add(_ChatMessage(text: text, isUser: true));
      _loading = true;
      if (activeDraft == null) _pendingCommand = null;
    });
    _controller.clear();
    _scrollToBottom();

    try {
      final api = ref.read(apiClientProvider);
      final payload = <String, dynamic>{
        'transcript': text,
        'language': ref.read(appControllerProvider).language.code,
      };
      if (activeDraft != null) payload['draft'] = activeDraft;
      final response = await api.post('/assistant/command', data: payload);

      final assistantCommand =
          response['assistantCommand'] as Map<String, dynamic>?;
      if (assistantCommand == null) {
        throw Exception("Invalid response from assistant");
      }

      final language = ref.read(appControllerProvider).language;
      final reply = AppStrings.tr(
        language,
        assistantCommand['reply']?.toString() ?? 'I could not understand that.',
      );
      final holdCommand =
          _isCollecting(assistantCommand) || _canConfirm(assistantCommand);

      if (!mounted) return;
      setState(() {
        _messages.add(_ChatMessage(text: reply, isUser: false));
        _pendingCommand = holdCommand ? assistantCommand : null;
      });
      _handleRouteAction(assistantCommand);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _messages.add(
          _ChatMessage(text: "Error: ${e.toString()}", isUser: false),
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
      _scrollToBottom();
    }
  }

  void _handleRouteAction(Map<String, dynamic> assistantCommand) {
    final intent = assistantCommand['intent']?.toString() ?? '';
    if (intent != 'scan_bill') return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => const ScanBillScreen()),
      );
    });
  }

  Future<void> _confirmCommand() async {
    final cmd = _pendingCommand;
    if (cmd == null) return;
    setState(() {
      _loading = true;
      _pendingCommand = null;
    });
    _scrollToBottom();

    try {
      final api = ref.read(apiClientProvider);
      final response = await api.post('/assistant/command', data: {
        'transcript': cmd['transcript'],
        'language': ref.read(appControllerProvider).language.code,
        'confirm': true,
        'overrides': cmd['slots'],
      });

      final assistantCommand =
          response['assistantCommand'] as Map<String, dynamic>?;
      final language = ref.read(appControllerProvider).language;
      final reply = AppStrings.tr(
        language,
        assistantCommand?['reply']?.toString() ?? 'Command executed successfully.',
      );

      if (!mounted) return;
      setState(() {
        _messages.add(_ChatMessage(text: reply, isUser: false));
      });
      await ref.read(appControllerProvider.notifier).refreshBootstrap();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _messages.add(
          _ChatMessage(text: "Execution failed: ${e.toString()}", isUser: false),
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
      _scrollToBottom();
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final isDark = theme.brightness == Brightness.dark;

    final suggestions = [
      _Suggestion(
        label: tr(ref, 'assistantSuggestionRevenue'),
        command: 'What is my revenue today?',
      ),
      _Suggestion(
        label: tr(ref, 'assistantSuggestionExpense'),
        command: 'Add expense 1500 for rent',
      ),
      _Suggestion(
        label: tr(ref, 'assistantSuggestionStock'),
        command: 'Show low stock products',
      ),
      _Suggestion(
        label: tr(ref, 'assistantSuggestionBalance'),
        command: 'List customer balance',
      ),
    ];

    return RpPage(
      title: tr(ref, 'aiAssistant'),
      child: Column(
        children: [
          Expanded(
            child: ListView.builder(
              controller: _scrollController,
              padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg, vertical: AppTheme.spSm),
              itemCount: _messages.length + (_loading ? 1 : 0) + (_canConfirm(_pendingCommand) ? 1 : 0),
              itemBuilder: (context, index) {
                if (index < _messages.length) {
                  final msg = _messages[index];
                  return _ChatBubble(message: msg);
                }
                if (index == _messages.length && _loading) {
                  return const _ChatLoadingBubble();
                }
                final cmd = _pendingCommand;
                if (_canConfirm(cmd)) {
                  return _ConfirmationCard(
                    command: cmd!,
                    onConfirm: _confirmCommand,
                    onCancel: () {
                      setState(() {
                        _pendingCommand = null;
                        _messages.add(
                          _ChatMessage(text: tr(ref, 'operationCancelled'), isUser: false),
                        );
                      });
                      _scrollToBottom();
                    },
                  );
                }
                return const SizedBox.shrink();
              },
            ),
          ),
          if (_pendingCommand == null)
            SizedBox(
              height: 44,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: AppTheme.spLg),
                itemCount: suggestions.length,
                itemBuilder: (_, i) {
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ActionChip(
                      label: Text(
                        suggestions[i].label,
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: colorScheme.primary),
                      ),
                      onPressed: _loading ? null : () => _sendMessage(suggestions[i].command),
                      backgroundColor: colorScheme.primary.withValues(alpha: 0.05),
                      side: BorderSide(color: colorScheme.primary.withValues(alpha: 0.15)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                    ),
                  );
                },
              ),
            ),
          SafeArea(
            minimum: const EdgeInsets.only(bottom: AppTheme.spLg),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, 0),
              child: Row(
                children: [
                  Expanded(
                    child: Container(
                      decoration: BoxDecoration(
                        color: isDark ? Colors.black.withValues(alpha: 0.2) : Colors.grey.withValues(alpha: 0.06),
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(color: colorScheme.outlineVariant.withValues(alpha: 0.35)),
                      ),
                      child: Row(
                        children: [
                          const SizedBox(width: 14),
                          Expanded(
                            child: TextField(
                              controller: _controller,
                              enabled: !_loading && !_canConfirm(_pendingCommand),
                              decoration: InputDecoration(
                                hintText: tr(ref, 'assistantInputHint'),
                                border: InputBorder.none,
                                enabledBorder: InputBorder.none,
                                focusedBorder: InputBorder.none,
                                isDense: true,
                                contentPadding: const EdgeInsets.symmetric(vertical: 12),
                              ),
                              textInputAction: TextInputAction.send,
                              onSubmitted: _sendMessage,
                            ),
                          ),
                          const SizedBox(width: 12),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: LinearGradient(
                        colors: [colorScheme.primary, colorScheme.secondary],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: colorScheme.primary.withValues(alpha: 0.35),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: IconButton(
                      icon: const Icon(Icons.send_rounded, color: Colors.white, size: 18),
                      onPressed: _loading || _canConfirm(_pendingCommand)
                          ? null
                          : () => _sendMessage(_controller.text),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChatMessage {
  const _ChatMessage({required this.text, required this.isUser});
  final String text;
  final bool isUser;
}

class _Suggestion {
  const _Suggestion({required this.label, required this.command});
  final String label;
  final String command;
}

class _ChatBubble extends StatelessWidget {
  const _ChatBubble({required this.message});
  final _ChatMessage message;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final isDark = theme.brightness == Brightness.dark;

    final align = message.isUser ? CrossAxisAlignment.end : CrossAxisAlignment.start;
    final bubbleColor = message.isUser
        ? colorScheme.primary
        : (isDark ? const Color(0xFF23232E) : const Color(0xFFF3F4F6));
    final textColor = message.isUser ? Colors.white : (isDark ? Colors.white : Colors.black87);
    final radius = message.isUser
        ? const BorderRadius.only(
            topLeft: Radius.circular(20),
            topRight: Radius.circular(20),
            bottomLeft: Radius.circular(20),
            bottomRight: Radius.circular(4),
          )
        : const BorderRadius.only(
            topLeft: Radius.circular(20),
            topRight: Radius.circular(20),
            bottomLeft: Radius.circular(4),
            bottomRight: Radius.circular(20),
          );

    return Container(
      margin: const EdgeInsets.symmetric(vertical: 6),
      child: Column(
        crossAxisAlignment: align,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            constraints: BoxConstraints(
              maxWidth: MediaQuery.of(context).size.width * 0.75,
            ),
            decoration: BoxDecoration(
              color: bubbleColor,
              borderRadius: radius,
              border: message.isUser
                  ? null
                  : Border.all(
                      color: colorScheme.outlineVariant.withValues(alpha: isDark ? 0.15 : 0.4),
                      width: 1,
                    ),
            ),
            child: Text(
              message.text,
              style: TextStyle(color: textColor, fontSize: 14, height: 1.4),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChatLoadingBubble extends StatelessWidget {
  const _ChatLoadingBubble();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        margin: const EdgeInsets.symmetric(vertical: 6),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF23232E) : const Color(0xFFF3F4F6),
          borderRadius: const BorderRadius.only(
            topLeft: Radius.circular(20),
            topRight: Radius.circular(20),
            bottomLeft: Radius.circular(4),
            bottomRight: Radius.circular(20),
          ),
        ),
        child: const SizedBox(
          width: 16,
          height: 16,
          child: CircularProgressIndicator(strokeWidth: 2),
        ),
      ),
    );
  }
}

class _ConfirmationCard extends ConsumerWidget {
  const _ConfirmationCard({
    required this.command,
    required this.onConfirm,
    required this.onCancel,
  });

  final Map<String, dynamic> command;
  final VoidCallback onConfirm;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;

    final slots = Map<String, dynamic>.from(command['slots'] as Map? ?? {});
    final intent = command['intent']?.toString() ?? 'Record Action';

    String title = tr(ref, 'confirmAction');
    List<Widget> details = [];

    if (intent == 'add_expense') {
      title = tr(ref, 'confirmNewExpense');
      details = [
        _buildRow(context, tr(ref, 'category'), trValue(ref, slots['category']?.toString() ?? 'General')),
        _buildRow(context, tr(ref, 'amount'), money(num.tryParse(slots['amount']?.toString() ?? '') ?? 0)),
        _buildRow(context, tr(ref, 'vendor'), slots['vendor']?.toString() ?? 'Voice entry'),
        _buildRow(context, tr(ref, 'payment'), trValue(ref, slots['paymentMethod']?.toString() ?? 'Cash')),
      ];
    } else if (intent == 'add_customer') {
      title = tr(ref, 'confirmNewCustomer');
      details = [
        _buildRow(context, tr(ref, 'name'), slots['name']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'phone'), slots['phone']?.toString() ?? '-'),
      ];
    } else if (intent == 'add_supplier') {
      title = tr(ref, 'confirmNewSupplier');
      details = [
        _buildRow(context, tr(ref, 'name'), slots['name']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'phone'), slots['phone']?.toString() ?? '-'),
      ];
    } else if (intent == 'add_product') {
      title = tr(ref, 'confirmNewProduct');
      details = [
        _buildRow(context, tr(ref, 'name'), slots['name']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'unit'), slots['unit']?.toString() ?? 'pcs'),
        _buildRow(context, tr(ref, 'initialStock'), slots['stock']?.toString() ?? '0'),
      ];
    } else if (intent == 'record_sale') {
      title = tr(ref, 'Sales bill');
      details = [
        _buildRow(context, tr(ref, 'customerName'), slots['customerName']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'product'), slots['productName']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'quantity'), slots['quantity']?.toString() ?? '0'),
        _buildRow(context, tr(ref, 'price'), money(num.tryParse(slots['unitPrice']?.toString() ?? '') ?? 0)),
        _buildRow(context, tr(ref, 'payment'), trValue(ref, slots['paymentMethod']?.toString() ?? 'Cash')),
      ];
    } else if (intent == 'record_purchase') {
      title = tr(ref, 'Purchase bill');
      details = [
        _buildRow(context, tr(ref, 'supplier'), slots['supplierName']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'product'), slots['productName']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'quantity'), slots['quantity']?.toString() ?? '0'),
        _buildRow(context, tr(ref, 'price'), money(num.tryParse(slots['unitPrice']?.toString() ?? '') ?? 0)),
        _buildRow(context, tr(ref, 'payment'), trValue(ref, slots['paymentMethod']?.toString() ?? 'Cash')),
      ];
    } else if (intent == 'stock_movement') {
      title = tr(ref, 'Stock movement');
      details = [
        _buildRow(context, tr(ref, 'product'), slots['productName']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'quantity'), slots['quantity']?.toString() ?? '0'),
        _buildRow(context, tr(ref, 'Type'), slots['movementType']?.toString() ?? 'In'),
      ];
    } else if (intent == 'record_payment') {
      title = tr(ref, 'Payment');
      details = [
        _buildRow(context, tr(ref, 'party'), slots['partyName']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'amount'), money(num.tryParse(slots['amount']?.toString() ?? '') ?? 0)),
        _buildRow(context, tr(ref, 'payment'), trValue(ref, slots['paymentMethod']?.toString() ?? 'Cash')),
      ];
    } else if (intent == 'send_reminder') {
      title = tr(ref, 'Reminder');
      details = [
        _buildRow(context, tr(ref, 'party'), slots['partyName']?.toString() ?? '-'),
        _buildRow(context, tr(ref, 'message'), slots['message']?.toString() ?? '-'),
      ];
    } else {
      for (final entry in slots.entries) {
        details.add(_buildRow(context, entry.key, entry.value?.toString() ?? '-'));
      }
    }

    return Container(
      margin: const EdgeInsets.symmetric(vertical: 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: colorScheme.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: colorScheme.primary.withValues(alpha: 0.35), width: 1.5),
        boxShadow: [
          BoxShadow(
            color: colorScheme.primary.withValues(alpha: 0.08),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.assignment_turned_in_rounded, color: colorScheme.primary, size: 20),
              const SizedBox(width: 10),
              Text(title, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15)),
            ],
          ),
          const Divider(height: 20),
          ...details,
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: onCancel,
                  child: Text(tr(ref, 'cancel')),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton(
                  onPressed: onConfirm,
                  child: Text(tr(ref, 'confirmAndSave')),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildRow(BuildContext context, String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 13)),
          Text(value, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
        ],
      ),
    );
  }
}
