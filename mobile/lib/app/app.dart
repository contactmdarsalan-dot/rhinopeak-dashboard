import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../features/auth/presentation/onboarding_screen.dart';
import '../features/home/presentation/app_shell.dart';
import '../services/deep_link_service.dart';
import '../services/push_notification_service.dart';
import 'localization/app_strings.dart';
import 'state/app_controller.dart';
import 'theme/app_theme.dart';

class RhinoKhataMobileApp extends ConsumerStatefulWidget {
  const RhinoKhataMobileApp({super.key});

  @override
  ConsumerState<RhinoKhataMobileApp> createState() => _RhinoKhataMobileAppState();
}

class _RhinoKhataMobileAppState extends ConsumerState<RhinoKhataMobileApp> {
  @override
  void initState() {
    super.initState();
    Future.microtask(
      () async {
        try {
          await deepLinkService.initialize();
        } catch (e) {
          debugPrint('DEEP LINK INIT ERROR: $e');
        }
        try {
          await pushNotificationService.initialize();
        } catch (e) {
          debugPrint('PUSH NOTIFICATION INIT ERROR: $e');
        }
        await ref.read(appControllerProvider.notifier).initialize();
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(appControllerProvider);
    final locale = state.language == AppLanguage.ne
        ? const Locale('ne')
        : const Locale('en');

    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'RhinoKhata Business',
      locale: locale,
      supportedLocales: const [Locale('en'), Locale('ne')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ],
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.system,
      // Auth gate: show boot screen while initializing, then route to
      // AppShell if authenticated or OnboardingScreen if not.
      home: state.initializing
          ? const _BootScreen()
          : state.authenticated
              ? const AppShell()
              : const OnboardingScreen(),
    );
  }
}

class _BootScreen extends StatefulWidget {
  const _BootScreen();

  @override
  State<_BootScreen> createState() => _BootScreenState();
}

class _BootScreenState extends State<_BootScreen>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _scaleAnimation;
  late Animation<double> _opacityAnimation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat(reverse: true);

    _scaleAnimation = Tween<double>(begin: 0.90, end: 1.05).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
    _opacityAnimation = Tween<double>(begin: 0.6, end: 1.0).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0F101A),
      body: Stack(
        children: [
          // Background mesh glow orbs
          Positioned(
            top: -100,
            left: -100,
            child: Container(
              width: 300,
              height: 300,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0xFF0A6E46).withValues(alpha: 0.12),
              ),
            ),
          ),
          Positioned(
            bottom: -150,
            right: -100,
            child: Container(
              width: 350,
              height: 350,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0xFFFFA733).withValues(alpha: 0.08),
              ),
            ),
          ),
          Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                AnimatedBuilder(
                  animation: _controller,
                  builder: (context, child) {
                    return Transform.scale(
                      scale: _scaleAnimation.value,
                      child: Opacity(
                        opacity: _opacityAnimation.value,
                        child: child,
                      ),
                    );
                  },
                  child: Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0A6E46).withValues(alpha: 0.15),
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: const Color(0xFF0A6E46).withValues(alpha: 0.35),
                        width: 2,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF0A6E46).withValues(alpha: 0.2),
                          blurRadius: 30,
                          spreadRadius: 5,
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.terrain_rounded,
                      color: Color(0xFF0FA871),
                      size: 68,
                    ),
                  ),
                ),
                const SizedBox(height: 28),
                const Text(
                  'RHINOKHATA',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 26,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 8,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Business Intelligence Platform',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.5),
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 1.5,
                  ),
                ),
                const SizedBox(height: 80),
                const SizedBox.square(
                  dimension: 28,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    valueColor:
                        AlwaysStoppedAnimation<Color>(Color(0xFFFFA733)),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
