import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rhinokhata_mobile/app/localization/app_strings.dart';
import 'package:rhinokhata_mobile/app/state/app_controller.dart';
import 'package:rhinokhata_mobile/app/theme/app_theme.dart';
import 'package:rhinokhata_mobile/features/dashboard/presentation/dashboard_screen.dart';
import 'package:rhinokhata_mobile/shared/widgets/rp_widgets.dart';

Widget createTestApp(Widget child) {
  return ProviderScope(
    overrides: [
      appControllerProvider.overrideWith((ref) => throw UnimplementedError('not used')),
    ],
    child: MaterialApp(
      theme: AppTheme.light(),
      home: child,
    ),
  );
}

void main() {
  test('returns Nepali strings for mobile navigation', () {
    expect(AppStrings.tr(AppLanguage.ne, 'dashboard'), 'ड्यासबोर्ड');
    expect(AppStrings.tr(AppLanguage.ne, 'quickAdd'), 'छिटो थप्नुहोस्');
  });

  test('falls back to English for unknown locale keys', () {
    expect(AppStrings.tr(AppLanguage.en, 'appName'), 'RhinoKhata Business');
    expect(AppStrings.tr(AppLanguage.en, 'missing-key'), 'missing-key');
  });

  group('widget tests', () {
    testWidgets('DashboardScreen renders without error', (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            appControllerProvider.overrideWith((ref) => throw UnimplementedError('not used')),
          ],
          child: const MaterialApp(
            home: DashboardScreen(),
          ),
        ),
      );
      await tester.pump();
      expect(find.byType(DashboardScreen), findsOneWidget);
    });

    testWidgets('RpPage renders title correctly', (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          child: MaterialApp(
            theme: AppTheme.light(),
            home: Scaffold(
              body: SizedBox(
                child: Builder(
                  builder: (context) => ProviderScope(
                    child: RpPage(
                      title: 'Test Title',
                      child: const Text('Test Body'),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      expect(find.text('Test Title'), findsOneWidget);
    });

    testWidgets('RpCard renders child correctly', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.light(),
          home: Scaffold(
            body: RpCard(
              child: const Text('Card Child'),
            ),
          ),
        ),
      );
      await tester.pump();
      expect(find.text('Card Child'), findsOneWidget);
    });
  });
}
