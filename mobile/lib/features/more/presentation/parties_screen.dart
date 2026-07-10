import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/state/app_controller.dart';
import '../../../app/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rp_widgets.dart';

class PartiesScreen extends ConsumerStatefulWidget {
  const PartiesScreen({super.key});

  @override
  ConsumerState<PartiesScreen> createState() => _PartiesScreenState();
}

class _PartiesScreenState extends ConsumerState<PartiesScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _searchCtrl = TextEditingController();
  String _searchQuery = '';
  void Function()? _searchListener;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _searchListener = () => setState(() => _searchQuery = _searchCtrl.text.trim().toLowerCase());
    _searchCtrl.addListener(_searchListener!);
  }

  @override
  void dispose() {
    _tabController.dispose();
    _searchCtrl.removeListener(_searchListener!);
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;

    if (bootstrap == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final customers = bootstrap.customers;
    final suppliers = bootstrap.suppliers;

    final filteredCustomers = customers.where((c) {
      if (_searchQuery.isEmpty) return true;
      final name = (c['name']?.toString() ?? '').toLowerCase();
      final phone = (c['phone']?.toString() ?? '').toLowerCase();
      return name.contains(_searchQuery) || phone.contains(_searchQuery);
    }).toList();

    final filteredSuppliers = suppliers.where((s) {
      if (_searchQuery.isEmpty) return true;
      final name = (s['name']?.toString() ?? '').toLowerCase();
      final phone = (s['phone']?.toString() ?? '').toLowerCase();
      return name.contains(_searchQuery) || phone.contains(_searchQuery);
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(tr(ref, 'parties')),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.read(appControllerProvider.notifier).refreshBootstrap(),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          tabs: [
            Tab(text: '${tr(ref, 'customers')} (${customers.length})'),
            Tab(text: '${tr(ref, 'suppliers')} (${suppliers.length})'),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddPartySheet(context),
        child: const Icon(Icons.person_add_alt_1_rounded),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spSm, AppTheme.spLg, 0),
            child: SearchBarWidget(
              controller: _searchCtrl,
              hint: tr(ref, 'searchByNameOrPhone'),
              onClear: () => _searchCtrl.clear(),
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: [
                _PartyList(
                  parties: filteredCustomers,
                  type: 'Customer',
                  emptyMessage: tr(ref, 'noCustomersFound'),
                ),
                _PartyList(
                  parties: filteredSuppliers,
                  type: 'Supplier',
                  emptyMessage: tr(ref, 'noSuppliersFound'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _showAddPartySheet(BuildContext context) {
    RpModal.show(
      context,
      title: tr(ref, 'addParty'),
      subtitle: tr(ref, 'choosePartyType'),
      children: [
        RpButton(
          label: tr(ref, 'customer'),
          expanded: true,
          icon: Icons.person_rounded,
          onPressed: () {
            Navigator.of(context).pop();
            _createParty('Customer');
          },
        ),
        const SizedBox(height: AppTheme.spMd),
        RpButton(
          label: tr(ref, 'supplier'),
          expanded: true,
          variant: 'secondary',
          icon: Icons.business_rounded,
          onPressed: () {
            Navigator.of(context).pop();
            _createParty('Supplier');
          },
        ),
      ],
    );
  }

  void _createParty(String type) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Adding new $type...'), behavior: SnackBarBehavior.floating),
    );
  }
}

class _PartyList extends ConsumerWidget {
  const _PartyList({required this.parties, required this.type, required this.emptyMessage});
  final List<Map<String, dynamic>> parties;
  final String type;
  final String emptyMessage;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (parties.isEmpty) {
      return EmptyState(
        icon: type == 'Customer' ? Icons.people_outline_rounded : Icons.business_outlined,
        title: emptyMessage,
        subtitle: tr(ref, 'addFirstParty'),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(AppTheme.spLg, 0, AppTheme.spLg, AppTheme.sp5xl),
      itemCount: parties.length,
      itemBuilder: (_, i) {
        final party = parties[i];
        final name = party['name']?.toString() ?? 'Unnamed';
        final phone = party['phone']?.toString() ?? '';
        final balance = double.tryParse(party['balance']?.toString() ?? '0') ?? 0;
        final scheme = Theme.of(context).colorScheme;

        final isPositive = balance > 0;
        final isNegative = balance < 0;
        final balanceColor = isNegative
            ? AppTheme.danger
            : isPositive
                ? AppTheme.success
                : scheme.onSurfaceVariant;
        final balanceLabel = isNegative
            ? 'To Pay'
            : isPositive
                ? 'To Receive'
                : 'Settled';

        return Padding(
          padding: const EdgeInsets.only(bottom: AppTheme.spMd),
          child: RpCard(
            onTap: () => _openDetail(context, party),
            child: Row(
              children: [
                Container(
                  width: 44, height: 44,
                  decoration: BoxDecoration(
                    color: scheme.primary.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                  ),
                  child: Center(
                    child: Text(
                      name.isNotEmpty ? name[0].toUpperCase() : '?',
                      style: TextStyle(fontWeight: FontWeight.w800, color: scheme.primary, fontSize: 18),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(name, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg)),
                          ),
                          StatusBadge(status: type),
                        ],
                      ),
                      if (phone.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 2),
                          child: Row(
                            children: [
                              Icon(Icons.phone_outlined, size: 12, color: scheme.onSurfaceVariant),
                              const SizedBox(width: 4),
                              Text(phone, style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(balanceLabel, style: TextStyle(fontSize: AppTheme.fsXs, fontWeight: FontWeight.w600, color: balanceColor.withValues(alpha: 0.7))),
                    const SizedBox(height: 2),
                    Text(money(balance.abs()), style: TextStyle(fontWeight: FontWeight.w900, fontSize: AppTheme.fsLg, color: balanceColor)),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _openDetail(BuildContext context, Map<String, dynamic> party) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => _PartyDetailScreen(party: party, type: type),
      ),
    );
  }
}

class _PartyDetailScreen extends ConsumerWidget {
  const _PartyDetailScreen({required this.party, required this.type});
  final Map<String, dynamic> party;
  final String type;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bootstrap = ref.watch(appControllerProvider).bootstrap;
    final name = party['name']?.toString() ?? 'Unnamed';
    final phone = party['phone']?.toString() ?? '';
    final email = party['email']?.toString() ?? '';
    final address = party['address']?.toString() ?? '';
    final balance = double.tryParse(party['balance']?.toString() ?? '0') ?? 0;

    final scheme = Theme.of(context).colorScheme;
    final ledger = (bootstrap?.partyLedger ?? const <Map<String, dynamic>>[])
        .where((e) => e['partyId']?.toString() == party['id']?.toString())
        .toList()
      ..sort((a, b) => (b['date']?.toString() ?? '').compareTo(a['date']?.toString() ?? ''));

    return Scaffold(
      appBar: AppBar(title: Text(name)),
      body: ListView(
        padding: const EdgeInsets.all(AppTheme.spLg),
        children: [
          RpPanel(
            header: RpPanelHeader(
              title: name,
              subtitle: type,
              icon: Icons.person_rounded,
              action: StatusBadge(status: balance > 0 ? 'Due' : balance < 0 ? 'Credit' : 'Settled'),
            ),
            child: Column(
              children: [
                if (phone.isNotEmpty) DetailRow(label: tr(ref, 'phone'), value: phone),
                if (email.isNotEmpty) DetailRow(label: tr(ref, 'email'), value: email),
                if (address.isNotEmpty) DetailRow(label: tr(ref, 'address'), value: address),
                DetailRow(
                  label: tr(ref, 'balance'),
                  value: money(balance.abs()),
                  valueWidget: Text(
                    money(balance.abs()),
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      fontSize: AppTheme.fsLg,
                      color: balance > 0 ? AppTheme.success : balance < 0 ? AppTheme.danger : scheme.onSurface,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          SectionHeader(title: tr(ref, 'transactionHistory'), subtitle: '${ledger.length} entries'),
          const SizedBox(height: 8),
          if (ledger.isEmpty)
            RpCard(
              child: EmptyState(icon: Icons.history_rounded, title: 'No transactions', subtitle: 'No transactions recorded for this party.'),
            )
          else
            ...ledger.map((entry) {
              final entryType = entry['type']?.toString() ?? 'Transaction';
              final amount = double.tryParse(entry['amount']?.toString() ?? '0') ?? 0;
              final date = entry['date']?.toString() ?? '';
              final note = entry['note']?.toString() ?? '';
              final direction = entry['direction']?.toString() ?? '';

              final isInflow = direction == 'Receivable' || entryType.contains('Sale') || entryType.contains('Payment Received');
              final entryColor = isInflow ? AppTheme.success : AppTheme.danger;

              return Padding(
                padding: const EdgeInsets.only(bottom: AppTheme.spSm),
                child: RpCard(
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: entryColor.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          isInflow ? Icons.arrow_downward_rounded : Icons.arrow_upward_rounded,
                          color: entryColor, size: 16,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(entryType, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: AppTheme.fsLg)),
                            if (note.isNotEmpty)
                              Text(note, style: TextStyle(fontSize: AppTheme.fsSm, color: scheme.onSurfaceVariant)),
                            Text(shortDate(date), style: TextStyle(fontSize: AppTheme.fsXs, color: scheme.onSurfaceVariant.withValues(alpha: 0.6))),
                          ],
                        ),
                      ),
                      Text(money(amount), style: TextStyle(fontWeight: FontWeight.w900, color: entryColor, fontSize: AppTheme.fsLg)),
                    ],
                  ),
                ),
              );
            }),
          const SizedBox(height: AppTheme.spLg),
          RpButton(
            label: tr(ref, 'recordSettlement'),
            expanded: true,
            icon: Icons.handshake_rounded,
            onPressed: () => _showSettlementSheet(context),
          ),
          const SizedBox(height: 40),
        ],
      ),
    );
  }

  void _showSettlementSheet(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _SettlementSheet(party: party, type: type),
    );
  }
}

class _SettlementSheet extends ConsumerStatefulWidget {
  const _SettlementSheet({required this.party, required this.type});
  final Map<String, dynamic> party;
  final String type;

  @override
  ConsumerState<_SettlementSheet> createState() => _SettlementSheetState();
}

class _SettlementSheetState extends ConsumerState<_SettlementSheet> {
  final _amountCtrl = TextEditingController();
  final _noteCtrl = TextEditingController();
  DateTime _date = DateTime.now();
  bool _saving = false;

  @override
  void dispose() {
    _amountCtrl.dispose();
    _noteCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Container(
      padding: EdgeInsets.fromLTRB(AppTheme.spLg, AppTheme.spLg, AppTheme.spLg, MediaQuery.of(context).viewInsets.bottom + AppTheme.sp2xl),
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radius3xl)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 40, height: 4,
              decoration: BoxDecoration(color: scheme.outlineVariant, borderRadius: BorderRadius.circular(2)),
            ),
          ),
          const SizedBox(height: 16),
          Text(tr(ref, 'recordSettlement'), style: TextStyle(fontWeight: FontWeight.w800, fontSize: AppTheme.fs3xl, color: scheme.onSurface)),
          const SizedBox(height: 4),
          Text(widget.party['name']?.toString() ?? '', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: AppTheme.fsSm)),
          const Divider(height: 24),
          RpField(
            label: tr(ref, 'amount'),
            child: TextField(
              controller: _amountCtrl,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: InputDecoration(hintText: 'Amount in NPR'),
            ),
          ),
          const SizedBox(height: AppTheme.spMd),
          RpField(
            label: tr(ref, 'date'),
            child: GestureDetector(
              onTap: _selectDate,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                decoration: BoxDecoration(
                  color: scheme.surface,
                  borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                  border: Border.all(color: scheme.outline.withValues(alpha: 0.4)),
                ),
                child: Row(
                  children: [
                    Icon(Icons.calendar_today_rounded, size: 16, color: scheme.onSurfaceVariant),
                    const SizedBox(width: 8),
                    Text(_date.toIso8601String().substring(0, 10)),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: AppTheme.spMd),
          RpField(
            label: tr(ref, 'note'),
            child: TextField(
              controller: _noteCtrl,
              maxLines: 2,
              decoration: InputDecoration(hintText: 'Optional note'),
            ),
          ),
          const SizedBox(height: AppTheme.spXl),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: Text(tr(ref, 'cancel')),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: FilledButton(
                  onPressed: _saving ? null : _submit,
                  child: _saving
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Text(tr(ref, 'save')),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _selectDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(2020),
      lastDate: DateTime(2030),
    );
    if (picked != null) setState(() => _date = picked);
  }

  Future<void> _submit() async {
    final amount = double.tryParse(_amountCtrl.text.trim()) ?? 0;
    if (amount <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enter a valid amount')));
      return;
    }

    setState(() => _saving = true);
    try {
      await ref.read(appControllerProvider.notifier).createRecord('party-ledger', {
        'partyId': widget.party['id']?.toString() ?? '',
        'direction': widget.type == 'Customer' ? 'Receivable' : 'Payable',
        'type': widget.type == 'Customer' ? 'Payment Received' : 'Payment Paid',
        'amount': amount,
        'date': _date.toIso8601String().substring(0, 10),
        'note': _noteCtrl.text.trim(),
      });
      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Settlement recorded')));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }
}
