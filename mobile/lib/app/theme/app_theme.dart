import 'package:flutter/material.dart';

class AppTheme {
  static const Color primary = Color(0xFF0FA871);
  static const Color primaryDark = Color(0xFF0B4635);
  static const Color brandGreen = Color(0xFF0B4635);
  static const Color brandOrange = Color(0xFFF17316);
  static const Color accent = Color(0xFFF17316);
  static const Color success = Color(0xFF10B981);
  static const Color warning = Color(0xFFF59E0B);
  static const Color danger = Color(0xFFEF4444);
  static const Color info = Color(0xFF3B82F6);
  static const Color whatsapp = Color(0xFF25D366);
  static const Color textPrimary = Color(0xFF171717);
  static const Color textSecondary = Color(0xFF737373);
  static const Color textMuted = Color(0xFFA3A3A3);
  static const Color border = Color(0xFFE5E5E5);
  static const Color borderSubtle = Color(0xFFF2F2F2);
  static const Color bgPrimary = Color(0xFFF7F7FA);
  static const Color bgCard = Color(0xFFFFFFFF);
  static const Color accentGlow = Color(0x1A0FA871);

  static const double radiusSm = 6;
  static const double radiusMd = 8;
  static const double radiusLg = 10;
  static const double radiusXl = 14;
  static const double radius2xl = 18;
  static const double radius3xl = 22;
  static const double radiusFull = 9999;

  static const double spXxs = 2;
  static const double spXs = 4;
  static const double spSm = 8;
  static const double spMd = 12;
  static const double spLg = 16;
  static const double spXl = 20;
  static const double sp2xl = 24;
  static const double sp3xl = 32;
  static const double sp4xl = 40;

  static ThemeData light() {
    final colorScheme = ColorScheme(
      brightness: Brightness.light,
      primary: primary,
      onPrimary: Colors.white,
      secondary: brandOrange,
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

    return _base(colorScheme).copyWith(
      scaffoldBackgroundColor: bgPrimary,
      colorScheme: colorScheme,
    );
  }

  static ThemeData dark() {
    const darkBg = Color(0xFF03140F);
    const darkCard = Color(0xFF0A221C);
    const darkText = Color(0xFFF5F5F5);

    final colorScheme = ColorScheme(
      brightness: Brightness.dark,
      primary: const Color(0xFF0FA871),
      onPrimary: Colors.white,
      secondary: brandOrange,
      onSecondary: Colors.white,
      error: danger,
      onError: Colors.white,
      surface: darkCard,
      onSurface: darkText,
      surfaceContainerHighest: const Color(0xFF1A3D2E),
      onSurfaceVariant: const Color(0xFF9CA3AF),
      outline: const Color(0xFF2D5E44),
      outlineVariant: const Color(0xFF1A3D2E),
    );

    return _base(colorScheme).copyWith(
      scaffoldBackgroundColor: darkBg,
      colorScheme: colorScheme,
    );
  }

  static ThemeData _base(ColorScheme colorScheme) {
    final isDark = colorScheme.brightness == Brightness.dark;

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      fontFamily: 'Inter',
      scaffoldBackgroundColor: bgPrimary,

      appBarTheme: AppBarTheme(
        centerTitle: false,
        elevation: 0,
        scrolledUnderElevation: 0,
        backgroundColor: Colors.transparent,
        foregroundColor: colorScheme.onSurface,
        titleTextStyle: TextStyle(
          color: colorScheme.onSurface,
          fontSize: 16,
          fontWeight: FontWeight.w800,
          letterSpacing: -0.3,
        ),
        toolbarTextStyle: TextStyle(
          color: colorScheme.onSurfaceVariant,
          fontSize: 10,
          fontWeight: FontWeight.w600,
        ),
      ),

      cardTheme: CardThemeData(
        elevation: 0,
        color: colorScheme.surface,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusXl),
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
          borderRadius: BorderRadius.circular(radiusXl),
          borderSide: BorderSide(color: colorScheme.outline.withValues(alpha: 0.4)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusXl),
          borderSide: BorderSide(color: colorScheme.outline.withValues(alpha: 0.4)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusXl),
          borderSide: BorderSide(color: primary, width: 1.5),
        ),
        labelStyle: TextStyle(
          color: colorScheme.onSurfaceVariant,
          fontWeight: FontWeight.w500,
          fontSize: 11,
          letterSpacing: 0.5,
        ),
        hintStyle: TextStyle(
          color: textMuted,
          fontSize: 14,
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: spLg,
          vertical: spSm,
        ),
      ),

      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(40),
          padding: const EdgeInsets.symmetric(horizontal: spXl),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusFull),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w600,
            fontSize: 14,
          ),
          backgroundColor: brandOrange,
          foregroundColor: Colors.white,
          shadowColor: brandOrange.withValues(alpha: 0.3),
          elevation: 0,
        ),
      ),

      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size.fromHeight(40),
          padding: const EdgeInsets.symmetric(horizontal: spLg),
          side: BorderSide(
            color: colorScheme.outline.withValues(alpha: 0.5),
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusFull),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w600,
            fontSize: 13,
          ),
          foregroundColor: colorScheme.onSurface,
        ),
      ),

      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusFull),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w600,
            fontSize: 13,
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
          fontSize: 10,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.2,
        ),
        unselectedLabelStyle: const TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}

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
