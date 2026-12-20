import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

enum BadgeType { success, warning, danger, info, neutral, purple }

class StatusBadge extends StatelessWidget {
  final String label;
  final BadgeType type;
  final IconData? icon;

  const StatusBadge({
    super.key,
    required this.label,
    this.type = BadgeType.neutral,
    this.icon,
  });

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    Color border;

    switch (type) {
      case BadgeType.success:
        bg = AppColors.accentEmeraldLight;
        fg = AppColors.accentEmerald;
        border = const Color(0xFFA7F3D0); // Emerald 200
        break;
      case BadgeType.warning:
        bg = AppColors.accentAmberLight;
        fg = AppColors.accentAmber;
        border = const Color(0xFFFDE68A); // Amber 200
        break;
      case BadgeType.danger:
        bg = AppColors.accentRoseLight;
        fg = AppColors.accentRose;
        border = const Color(0xFFFECDD3); // Rose 200
        break;
      case BadgeType.info:
        bg = AppColors.primaryBlueLight;
        fg = AppColors.primaryBlue;
        border = const Color(0xFFBFDBFE); // Blue 200
        break;
      case BadgeType.purple:
        bg = AppColors.accentVioletLight;
        fg = AppColors.accentViolet;
        border = const Color(0xFFDDD6FE); // Violet 200
        break;
      case BadgeType.neutral:
        bg = const Color(0xFFF1F5F9);
        fg = const Color(0xFF475569);
        border = const Color(0xFFE2E8F0);
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: border, width: 1),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: fg),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              color: fg,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}
