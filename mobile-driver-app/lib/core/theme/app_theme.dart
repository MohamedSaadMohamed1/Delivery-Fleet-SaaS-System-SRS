import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppColors {
  // Ultra-Clean Modern Light Palette
  static const Color background = Color(0xFFF8FAFC);      // Slate 50
  static const Color surface = Color(0xFFFFFFFF);         // Pure White
  static const Color surfaceCard = Color(0xFFFFFFFF);     // Pure White
  static const Color surfaceElevated = Color(0xFFF1F5F9); // Slate 100
  static const Color surfaceSubtle = Color(0xFFF8FAFC);

  // Vibrant Accents
  static const Color primaryBlue = Color(0xFF2563EB);      // Electric Royal Blue
  static const Color primaryBlueDark = Color(0xFF1D4ED8);
  static const Color primaryBlueLight = Color(0xFFEFF6FF); // Blue 50
  
  static const Color accentEmerald = Color(0xFF059669);    // Mint Emerald
  static const Color accentEmeraldLight = Color(0xFFECFDF5);
  
  static const Color accentViolet = Color(0xFF7C3AED);     // Modern Fintech Purple
  static const Color accentVioletLight = Color(0xFFF5F3FF);

  static const Color accentAmber = Color(0xFFD97706);      // Warm Amber
  static const Color accentAmberLight = Color(0xFFFFFBEB);

  static const Color accentRose = Color(0xFFE11D48);       // Coral Rose
  static const Color accentRoseLight = Color(0xFFFFF1F2);
  static const Color accentRed = Color(0xFFDC2626);        // Red
  static const Color accentRedLight = Color(0xFFFEF2F2);

  // Borders & Dividers
  static const Color borderLight = Color(0xFFE2E8F0);      // Slate 200
  static const Color border = Color(0xFFE2E8F0);
  static const Color borderSubtle = Color(0xFFF1F5F9);     // Slate 100
  static const Color borderActive = Color(0xFFBFDBFE);     // Blue 200

  // High-Readability Typography
  static const Color textPrimary = Color(0xFF0F172A);      // Slate 900
  static const Color textSecondary = Color(0xFF475569);    // Slate 600
  static const Color textMuted = Color(0xFF94A3B8);        // Slate 400

  // Soft Layered Box Shadows (Apple / Stripe style)
  static const List<BoxShadow> softShadow = [
    BoxShadow(
      color: Color(0x0A0F172A),
      blurRadius: 16,
      offset: Offset(0, 4),
    ),
    BoxShadow(
      color: Color(0x050F172A),
      blurRadius: 4,
      offset: Offset(0, 1),
    ),
  ];

  static const List<BoxShadow> primaryGlow = [
    BoxShadow(
      color: Color(0x332563EB),
      blurRadius: 18,
      offset: Offset(0, 6),
    ),
  ];

  static const List<BoxShadow> emeraldGlow = [
    BoxShadow(
      color: Color(0x2E059669),
      blurRadius: 18,
      offset: Offset(0, 6),
    ),
  ];
}

class AppTheme {
  static ThemeData get lightTheme {
    final baseTextTheme = GoogleFonts.cairoTextTheme(ThemeData.light().textTheme);

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: AppColors.background,
      primaryColor: AppColors.primaryBlue,
      colorScheme: const ColorScheme.light(
        primary: AppColors.primaryBlue,
        secondary: AppColors.accentEmerald,
        surface: AppColors.surface,
        error: AppColors.accentRose,
      ),
      textTheme: baseTextTheme.apply(
        bodyColor: AppColors.textPrimary,
        displayColor: AppColors.textPrimary,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.surface,
        elevation: 0,
        centerTitle: false,
        scrolledUnderElevation: 0,
        iconTheme: IconThemeData(color: AppColors.textPrimary),
      ),
      cardTheme: CardThemeData(
        color: AppColors.surfaceCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.borderLight, width: 1),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primaryBlue,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          textStyle: GoogleFonts.cairo(
            fontWeight: FontWeight.bold,
            fontSize: 14,
          ),
        ),
      ),
    );
  }
}
