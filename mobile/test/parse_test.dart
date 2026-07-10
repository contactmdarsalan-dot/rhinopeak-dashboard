import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:rhinokhata_mobile/shared/models/rhino_models.dart';

/// Minimal valid bootstrap payload for testing.
const _sampleBootstrapJson = '''
{
  "plan": "pro",
  "billingCycle": "monthly",
  "trialEndsAt": "2026-06-01",
  "activeBusinessId": "biz-test",
  "businesses": [],
  "teamMembers": [
    {
      "name": "Test User",
      "role": "Owner",
      "permissions": []
    }
  ],
  "roleDefinitions": [
    {
      "name": "Owner",
      "permissions": []
    }
  ],
  "settings": {
    "businessName": "Test Business",
    "currency": "NPR",
    "language": "en",
    "taxRate": 13,
    "invoicePrefix": "RP"
  },
  "sales": [],
  "parties": [],
  "partyLedger": [],
  "purchases": [],
  "products": [],
  "customers": [],
  "suppliers": [],
  "expenses": [],
  "expenseCategories": [],
  "creditLedger": [],
  "cashBankAccounts": [],
  "moneyMovements": [],
  "journalEntries": [],
  "documents": [],
  "billScans": [],
  "reminderTemplates": [],
  "reminderLogs": [],
  "syncOperations": [],
  "inventoryCategories": [],
  "inventoryMovements": [],
  "reports": [],
  "auditLogs": [],
  "billingHistory": [],
  "featureFlags": [],
  "supportTickets": []
}
''';

void main() {
  test('parses bootstrap JSON without error', () {
    final Map<String, dynamic> data = json.decode(_sampleBootstrapJson) as Map<String, dynamic>;
    final bootstrap = BootstrapData.fromJson(data);
    expect(bootstrap.plan, 'pro');
    expect(bootstrap.settings.businessName, 'Test Business');
    expect(bootstrap.settings.currency, 'NPR');
  });

  test('parses team member role and permissions', () {
    final Map<String, dynamic> data = json.decode(_sampleBootstrapJson) as Map<String, dynamic>;
    final bootstrap = BootstrapData.fromJson(data);
    expect(bootstrap.teamMembers, hasLength(1));
    expect(bootstrap.permissions, isEmpty);
  });

  test('calculates todayRevenue as zero when no sales', () {
    final Map<String, dynamic> data = json.decode(_sampleBootstrapJson) as Map<String, dynamic>;
    final bootstrap = BootstrapData.fromJson(data);
    expect(bootstrap.todayRevenue, 0);
    expect(bootstrap.monthlyRevenue, 0);
  });
}
