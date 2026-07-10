import 'package:flutter/material.dart';

class AppTheme {
  /* ── Brand colors (tailwind v4 @theme) ── */
  static const Color brandGreen50 = Color(0xFFF0FDF4);
  static const Color brandGreen100 = Color(0xFFDCFCE7);
  static const Color brandGreen500 = Color(0xFF0B4635);
  static const Color brandGreen600 = Color(0xFF083528);
  static const Color brandGreen900 = Color(0xFF03140F);
  static const Color brandOrange50 = Color(0xFFFFF7ED);
  static const Color brandOrange500 = Color(0xFFF17316);
  static const Color brandOrange600 = Color(0xFFD85C0B);

  /* ── Semantic tokens (from CSS vars) ── */
  static const Color primary = Color(0xFF0FA871);
  static const Color accent = Color(0xFF0FA871);
  static const Color accentContrast = Color(0xFFFBFCFE);
  static const Color accentGlow = Color(0x1A0FA871);
  static const Color accentStrong = Color(0xFF078F5E);
  static const Color accentCyan = Color(0xFF06B6D4);
  static const Color success = Color(0xFF10B981);
  static const Color warning = Color(0xFFF59E0B);
  static const Color danger = Color(0xFFEF4444);
  static const Color dangerBg = Color(0xFFFEE2E2);
  static const Color dangerText = Color(0xFF991B1B);
  static const Color info = Color(0xFF3B82F6);

  /* ── Light theme surface tokens ── */
  static const Color bgPrimary = Color(0xFFF5F5F7);
  static const Color bgSecondary = Color(0xFFFFFFFF);
  static const Color bgCard = Color(0xFFFFFFFF);
  static const Color bgCardHover = Color(0xFFF2F2F5);
  static const Color bgGlass = Color(0xBFFFFFFF);
  static const Color border = Color(0xFFE5E5EA);
  static const Color borderSubtle = Color(0xFFF0F0F2);
  static const Color textPrimary = Color(0xFF1C1C1E);
  static const Color textSecondary = Color(0xFF6B7280);
  static const Color textMuted = Color(0xFF9CA3AF);

  /* ── Additional web-compatible colors ── */
  static const Color whatsapp = Color(0xFF25D366);
  static const Color whatsappForeground = Color(0xFFFFFFFF);

  /* ── Spacing (mirrors web's sp tokens) ── */
  static const double spXxs = 2;
  static const double spXs = 4;
  static const double spSm = 8;
  static const double spMd = 12;
  static const double spLg = 16;
  static const double spXl = 20;
  static const double sp2xl = 24;
  static const double sp3xl = 32;
  static const double sp4xl = 40;
  static const double sp5xl = 48;

  /* ── Border radius (mirrors web's br tokens) ── */
  static const double radiusSm = 6;
  static const double radiusMd = 8;
  static const double radiusLg = 10;
  static const double radiusXl = 12;
  static const double radius2xl = 14;
  static const double radius3xl = 16;
  static const double radiusFull = 9999;

  /* ── Font sizes (mirrors web's fs tokens) ── */
  static const double fsXxs = 10;
  static const double fsXs = 11;
  static const double fsSm = 12;
  static const double fsMd = 13;
  static const double fsLg = 14;
  static const double fsXl = 15;
  static const double fs2xl = 16;
  static const double fs3xl = 18;
  static const double fs4xl = 20;
  static const double fs5xl = 24;

  /* ── Shadows ── */
  static List<BoxShadow> softShadow(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return [
      BoxShadow(
        color: isDark
            ? Colors.black.withValues(alpha: 0.3)
            : const Color(0xFF636366).withValues(alpha: 0.08),
        blurRadius: 12,
        offset: const Offset(0, 4),
      ),
    ];
  }

  static List<BoxShadow> popoverShadow(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return [
      BoxShadow(
        color: isDark
            ? Colors.black.withValues(alpha: 0.5)
            : const Color(0xFF48484A).withValues(alpha: 0.12),
        blurRadius: 24,
        offset: const Offset(0, 12),
      ),
    ];
  }

  /* ── Control sizing (matches web defaults) ── */
  static const double controlMinHeight = 40;
  static const double controlPaddingX = spLg;
  static const double controlPaddingY = spSm;

  /* ── Grid templates (from web) ── */
  static const double kpiMinWidth = 220;
  static const double statTileMinWidth = 180;
  static const double formFieldMinWidth = 170;
  static const double sidePanelWidth = 320;

  /* ── Panel defaults ── */
  static const double panelBorderRadius = radiusXl;
  static const double panelPadding = spLg;

  /* ── Animation durations ── */
  static const Duration animFast = Duration(milliseconds: 150);
  static const Duration animNormal = Duration(milliseconds: 250);
  static const Duration animSlow = Duration(milliseconds: 350);

  /* ── Theme constructors ── */
  static ThemeData light() => _buildTheme(Brightness.light);

  static ThemeData dark() => _buildTheme(Brightness.dark);

  static ThemeData _buildTheme(Brightness brightness) {
    final isDark = brightness == Brightness.dark;
    final ColorScheme colorScheme;

    if (isDark) {
      colorScheme = ColorScheme.dark(
        primary: primary,
        onPrimary: Colors.white,
        secondary: brandOrange500,
        onSecondary: Colors.white,
        error: danger,
        onError: Colors.white,
        surface: const Color(0xFF0A221C),
        onSurface: const Color(0xFFF5F5F5),
        surfaceContainerHighest: const Color(0xFF1A3D2E),
        onSurfaceVariant: const Color(0xFF9CA3AF),
        outline: const Color(0xFF2D5E44),
        outlineVariant: const Color(0xFF1A3D2E),
      );
    } else {
      colorScheme = ColorScheme.light(
        primary: primary,
        onPrimary: Colors.white,
        secondary: brandOrange500,
        onSecondary: Colors.white,
        error: danger,
        onError: Colors.white,
        surface: bgCard,
        onSurface: textPrimary,
        surfaceContainerHighest: borderSubtle,
        onSurfaceVariant: textSecondary,
        outline: border,
        outlineVariant: borderSubtle,
      );
    }

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      fontFamily: 'Inter',
      scaffoldBackgroundColor: isDark ? brandGreen900 : bgPrimary,

      appBarTheme: AppBarTheme(
        centerTitle: false,
        elevation: 0,
        scrolledUnderElevation: 0,
        backgroundColor: Colors.transparent,
        foregroundColor: colorScheme.onSurface,
        titleTextStyle: TextStyle(
          color: colorScheme.onSurface,
          fontSize: fs2xl,
          fontWeight: FontWeight.w800,
          letterSpacing: -0.3,
        ),
        toolbarTextStyle: TextStyle(
          color: colorScheme.onSurfaceVariant,
          fontSize: fsXxs,
          fontWeight: FontWeight.w600,
        ),
      ),

      cardTheme: CardThemeData(
        elevation: 0,
        color: colorScheme.surface,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(panelBorderRadius),
          side: BorderSide(
            color: colorScheme.outline.withValues(alpha: isDark ? 0.2 : 0.5),
            width: 1,
          ),
        ),
        surfaceTintColor: Colors.transparent,
        shadowColor: Colors.black.withValues(alpha: 0.04),
      ),

      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: isDark
            ? const Color(0xFF0A221C)
            : borderSubtle.withValues(alpha: 0.5),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusMd),
          borderSide: BorderSide(color: colorScheme.outline.withValues(alpha: 0.4)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusMd),
          borderSide: BorderSide(color: colorScheme.outline.withValues(alpha: 0.4)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusMd),
          borderSide: BorderSide(color: primary, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusMd),
          borderSide: BorderSide(color: danger, width: 1.5),
        ),
        labelStyle: TextStyle(
          color: colorScheme.onSurfaceVariant,
          fontWeight: FontWeight.w500,
          fontSize: fsXs,
          letterSpacing: 0.5,
        ),
        hintStyle: TextStyle(
          color: textMuted,
          fontSize: fsLg,
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: controlPaddingX,
          vertical: controlPaddingY,
        ),
      ),

      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(controlMinHeight),
          padding: const EdgeInsets.symmetric(horizontal: spXl),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusMd),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w600,
            fontSize: fsLg,
          ),
          backgroundColor: primary,
          foregroundColor: Colors.white,
        ),
      ),

      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size.fromHeight(controlMinHeight),
          padding: const EdgeInsets.symmetric(horizontal: spLg),
          side: BorderSide(
            color: colorScheme.outline.withValues(alpha: 0.5),
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusMd),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w600,
            fontSize: fsMd,
          ),
          foregroundColor: colorScheme.onSurface,
        ),
      ),

      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusMd),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w600,
            fontSize: fsMd,
          ),
        ),
      ),

      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusLg),
        ),
      ),

      dividerTheme: DividerThemeData(
        color: colorScheme.outline.withValues(alpha: 0.3),
        thickness: 1,
        space: 0,
      ),

      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: Colors.transparent,
        elevation: 0,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: primary,
        unselectedItemColor: textMuted,
        selectedLabelStyle: const TextStyle(
          fontSize: fsXxs,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.2,
        ),
        unselectedLabelStyle: const TextStyle(
          fontSize: fsXxs,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.2,
        ),
      ),

      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: primary,
        foregroundColor: Colors.white,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radius2xl),
        ),
      ),

      checkboxTheme: CheckboxThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusSm),
        ),
      ),

      chipTheme: ChipThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusFull),
        ),
      ),

      dialogTheme: DialogThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radius3xl),
        ),
      ),

      bottomSheetTheme: const BottomSheetThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(radius3xl)),
        ),
      ),
    );
  }
}

/* ── Helpers ── */

extension RpSpacing on double {
  EdgeInsets get all => EdgeInsets.all(this);
  EdgeInsets get horiz => EdgeInsets.symmetric(horizontal: this);
  EdgeInsets get vert => EdgeInsets.symmetric(vertical: this);
  EdgeInsets get left => EdgeInsets.only(left: this);
  EdgeInsets get right => EdgeInsets.only(right: this);
  EdgeInsets get top => EdgeInsets.only(top: this);
  EdgeInsets get bottom => EdgeInsets.only(bottom: this);
  BorderRadius get rounded => BorderRadius.circular(this);
}

extension RpColor on Color {
  Color get glow => withValues(alpha: 0.12);
  Color get soft => withValues(alpha: 0.08);
  Color get border => withValues(alpha: 0.3);
}
