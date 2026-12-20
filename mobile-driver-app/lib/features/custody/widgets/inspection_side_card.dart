import 'package:flutter/material.dart';
import '../../../core/network/api_constants.dart';
import '../../../core/theme/app_theme.dart';
import '../models/custody_session_model.dart';

class InspectionSideCard extends StatelessWidget {
  final CustodyInspectionSide side;
  final VoidCallback onCapture;

  const InspectionSideCard({
    super.key,
    required this.side,
    required this.onCapture,
  });

  String _resolveImageUrl(String path) {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    return '${ApiConstants.baseUrl}$path';
  }

  @override
  Widget build(BuildContext context) {
    final isDone = side.isCaptured;
    final isUploading = side.isUploading;
    final hasImage = isDone && side.imagePath != null && side.imagePath!.isNotEmpty;

    return InkWell(
      onTap: isUploading ? null : onCapture,
      borderRadius: BorderRadius.circular(20),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: isDone ? AppColors.accentEmeraldLight : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isUploading
                ? AppColors.primaryBlue
                : (isDone ? AppColors.accentEmerald : AppColors.borderLight),
            width: isDone || isUploading ? 1.8 : 1.0,
          ),
          boxShadow: isDone
              ? const [
                  BoxShadow(
                    color: Color(0x1F059669),
                    blurRadius: 12,
                    offset: Offset(0, 4),
                  ),
                ]
              : AppColors.softShadow,
        ),
        child: isUploading
            ? const Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: 26,
                      height: 26,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        color: AppColors.primaryBlue,
                      ),
                    ),
                    SizedBox(height: 8),
                    Text(
                      'جارٍ الرفع للباك إند...',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: AppColors.primaryBlue,
                      ),
                    ),
                  ],
                ),
              )
            : Stack(
                fit: StackFit.expand,
                children: [
                  // Background Thumbnail if available
                  if (hasImage && !side.imagePath!.contains('mock_'))
                    Opacity(
                      opacity: 0.18,
                      child: Image.network(
                        _resolveImageUrl(side.imagePath!),
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) => const SizedBox(),
                      ),
                    ),

                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(9),
                          decoration: BoxDecoration(
                            color: isDone ? Colors.white : AppColors.primaryBlueLight,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: isDone
                                  ? const Color(0xFFA7F3D0)
                                  : const Color(0xFFBFDBFE),
                              width: 1,
                            ),
                          ),
                          child: Icon(
                            isDone ? Icons.check_circle_rounded : Icons.photo_camera_rounded,
                            color: isDone ? AppColors.accentEmerald : AppColors.primaryBlue,
                            size: 24,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          side.title,
                          textAlign: TextAlign.center,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: isDone ? AppColors.accentEmerald : AppColors.textPrimary,
                            fontWeight: FontWeight.bold,
                            fontSize: 12.5,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          isDone ? 'تم الرفع والتسجيل' : 'اضغط للتصوير',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: isDone ? AppColors.accentEmerald : AppColors.textMuted,
                            fontSize: 10.5,
                            fontWeight: isDone ? FontWeight.bold : FontWeight.normal,
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Top badge indicator
                  if (isDone)
                    Positioned(
                      top: 6,
                      left: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.accentEmerald,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Text(
                          'مرفوعة ✓',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 9,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
      ),
    );
  }
}
