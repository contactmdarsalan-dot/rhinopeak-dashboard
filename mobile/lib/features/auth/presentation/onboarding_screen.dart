import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app/theme/app_theme.dart';
import '../../../shared/widgets/rp_widgets.dart';
import 'auth_screen.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingPage {
  const _OnboardingPage({
    required this.titleKey,
    required this.subtitleKey,
    required this.icon,
    required this.color,
  });

  final String titleKey;
  final String subtitleKey;
  final IconData icon;
  final Color color;
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  late final PageController _pageController;
  int _currentPage = 0;

  static const _pages = <_OnboardingPage>[
    _OnboardingPage(
      titleKey: 'onboardingTitle1',
      subtitleKey: 'onboardingSubtitle1',
      icon: Icons.business_center_rounded,
      color: Color(0xFF0A6E46),
    ),
    _OnboardingPage(
      titleKey: 'onboardingTitle2',
      subtitleKey: 'onboardingSubtitle2',
      icon: Icons.document_scanner_rounded,
      color: Color(0xFF0FA871),
    ),
    _OnboardingPage(
      titleKey: 'onboardingTitle3',
      subtitleKey: 'onboardingSubtitle3',
      icon: Icons.sensors_rounded,
      color: Color(0xFFFFA733),
    ),
  ];

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    // Force light theme so text is always dark-on-white,
    // regardless of the system's dark mode setting.
    return Theme(
      data: AppTheme.light(),
      child: Scaffold(
        backgroundColor: Colors.white,
        body: SafeArea(
        child: Column(
          children: [
            // Top-right Skip button
            Align(
              alignment: Alignment.topRight,
              child: Padding(
                padding: const EdgeInsets.only(right: 16, top: 8),
                child: TextButton(
                  onPressed: () => _finishOnboarding(),
                  child: Text(
                    tr(ref, 'onboardingSkip'),
                    style: TextStyle(
                      color: colorScheme.onSurfaceVariant,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
            ),
            // Page View
            Expanded(
              child: PageView.builder(
                controller: _pageController,
                itemCount: _pages.length,
                onPageChanged: (index) {
                  setState(() => _currentPage = index);
                },
                itemBuilder: (context, index) {
                  final page = _pages[index];
                  return _OnboardingPageContent(page: page);
                },
              ),
            ),
            // Bottom navigation
            Padding(
              padding: const EdgeInsets.fromLTRB(32, 16, 32, 32),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // Page indicator dots
                  Row(
                    children: List.generate(
                      _pages.length,
                      (index) => Container(
                        margin: const EdgeInsets.only(right: 6),
                        width: _currentPage == index ? 24 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: _currentPage == index
                              ? colorScheme.primary
                              : colorScheme.outlineVariant,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    ),
                  ),
                  // Next / Get Started button
                  FilledButton(
                    onPressed: () {
                      if (_currentPage == _pages.length - 1) {
                        _finishOnboarding();
                      } else {
                        _pageController.nextPage(
                          duration: const Duration(milliseconds: 300),
                          curve: Curves.easeInOut,
                        );
                      }
                    },
                    style: FilledButton.styleFrom(
                      backgroundColor: colorScheme.primary,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 24,
                        vertical: 16,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    child: Text(
                      _currentPage == _pages.length - 1
                          ? tr(ref, 'getStarted')
                          : tr(ref, 'next'),
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
      ),
    );
  }

  void _finishOnboarding() {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => const AuthScreen()),
    );
  }
}

/// Extracted page content widget using a typed [_OnboardingPage] model
/// so [Color.withValues] and [IconData] are accessed via known types.
class _OnboardingPageContent extends ConsumerWidget {
  const _OnboardingPageContent({required this.page});

  final _OnboardingPage page;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 32),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          // Icon circle
          Container(
            padding: const EdgeInsets.all(32),
            decoration: BoxDecoration(
              color: page.color.withValues(alpha: 0.08),
              shape: BoxShape.circle,
              border: Border.all(
                color: page.color.withValues(alpha: 0.18),
                width: 2,
              ),
            ),
            child: Icon(
              page.icon,
              size: 84,
              color: page.color,
            ),
          ),
          const SizedBox(height: 48),
          // Title
          Text(
            tr(ref, page.titleKey),
            style: TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.w900,
              color: colorScheme.onSurface,
              letterSpacing: -0.5,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 16),
          // Subtitle
          Text(
            tr(ref, page.subtitleKey),
            style: TextStyle(
              fontSize: 14.5,
              color: colorScheme.onSurfaceVariant,
              height: 1.45,
              fontWeight: FontWeight.w500,
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }
}
