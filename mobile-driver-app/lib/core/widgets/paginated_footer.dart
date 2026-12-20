import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

class PaginatedListFooter extends StatelessWidget {
  final bool isLoadingMore;
  final bool hasMore;
  final int totalCount;
  final VoidCallback onLoadMore;

  const PaginatedListFooter({
    super.key,
    required this.isLoadingMore,
    required this.hasMore,
    required this.totalCount,
    required this.onLoadMore,
  });

  @override
  Widget build(BuildContext context) {
    if (isLoadingMore) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 18),
        child: Center(
          child: SizedBox(
            width: 24,
            height: 24,
            child: CircularProgressIndicator(strokeWidth: 2.5, color: AppColors.primaryBlue),
          ),
        ),
      );
    }

    if (hasMore) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Center(
          child: OutlinedButton.icon(
            onPressed: onLoadMore,
            icon: const Icon(Icons.expand_more_rounded, size: 18),
            label: const Text('تحميل المزيد من السجلات'),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.primaryBlue,
              side: const BorderSide(color: AppColors.borderLight),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
          ),
        ),
      );
    }

    if (totalCount > 0) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Center(
          child: Text(
            'تم عرض جميع السجلات ($totalCount)',
            style: const TextStyle(fontSize: 11.5, color: AppColors.textMuted),
          ),
        ),
      );
    }

    return const SizedBox.shrink();
  }
}
