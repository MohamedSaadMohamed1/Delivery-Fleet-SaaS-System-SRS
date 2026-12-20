import 'dart:convert';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import '../../../core/theme/app_theme.dart';

class DigitalSignaturePad extends StatefulWidget {
  final ValueChanged<bool> onSignatureChanged;
  final ValueChanged<String?>? onSignatureImageCaptured;

  const DigitalSignaturePad({
    super.key,
    required this.onSignatureChanged,
    this.onSignatureImageCaptured,
  });

  @override
  State<DigitalSignaturePad> createState() => _DigitalSignaturePadState();
}

class _DigitalSignaturePadState extends State<DigitalSignaturePad> {
  final GlobalKey _repaintKey = GlobalKey();
  final List<List<Offset>> _strokes = [];
  List<Offset> _currentStroke = [];

  void _clear() {
    setState(() {
      _strokes.clear();
      _currentStroke.clear();
    });
    widget.onSignatureChanged(false);
    widget.onSignatureImageCaptured?.call(null);
  }

  Future<void> _exportSignaturePng() async {
    if (_strokes.isEmpty || widget.onSignatureImageCaptured == null) return;
    try {
      final boundary =
          _repaintKey.currentContext?.findRenderObject() as RenderRepaintBoundary?;
      if (boundary == null) return;
      final ui.Image image = await boundary.toImage(pixelRatio: 2.0);
      final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
      if (byteData == null) return;
      final bytes = byteData.buffer.asUint8List();
      final dataUrl = 'data:image/png;base64,${base64Encode(bytes)}';
      widget.onSignatureImageCaptured?.call(dataUrl);
    } catch (_) {
      // Non-fatal fallback
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Row(
              children: [
                Icon(Icons.draw_rounded, size: 18, color: AppColors.primaryBlue),
                SizedBox(width: 6),
                Text(
                  'التوقيع الإلكتروني وإقرار الحيازة القانونية',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.bold,
                    color: AppColors.textPrimary,
                  ),
                ),
              ],
            ),
            if (_strokes.isNotEmpty)
              TextButton.icon(
                onPressed: _clear,
                icon: const Icon(Icons.refresh_rounded, size: 14, color: AppColors.primaryBlue),
                label: const Text(
                  'مسح',
                  style: TextStyle(
                    fontSize: 11.5,
                    color: AppColors.primaryBlue,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                style: TextButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                ),
              ),
          ],
        ),
        const SizedBox(height: 8),
        Container(
          height: 110,
          decoration: BoxDecoration(
            color: const Color(0xFFFAFAFA),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: _strokes.isNotEmpty
                  ? AppColors.primaryBlue
                  : AppColors.borderLight,
              width: 1.2,
            ),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: Stack(
              children: [
                if (_strokes.isEmpty)
                  Center(
                    child: Text(
                      'مرر إصبعك هنا للتوقيع والموافقة على استلام العهدة',
                      style: TextStyle(
                        color: AppColors.textMuted.withAlpha(200),
                        fontSize: 12,
                      ),
                    ),
                  ),
                RepaintBoundary(
                  key: _repaintKey,
                  child: Container(
                    color: Colors.transparent,
                    child: GestureDetector(
                      onPanStart: (details) {
                        setState(() {
                          _currentStroke = [details.localPosition];
                          _strokes.add(_currentStroke);
                        });
                        widget.onSignatureChanged(true);
                      },
                      onPanUpdate: (details) {
                        setState(() {
                          _currentStroke.add(details.localPosition);
                        });
                      },
                      onPanEnd: (_) {
                        setState(() {});
                        _exportSignaturePng();
                      },
                      child: CustomPaint(
                        painter: _SignaturePainter(strokes: _strokes),
                        size: Size.infinite,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 6),
        const Text(
          'بتوقيعك أعلاه، تقر بحيازة المركبة وتتحمل مسؤولية أي مخالفات مرورية تقع خلال فترة الوردية (يُحفظ التوقيع كصورة PNG موثقة في S3).',
          style: TextStyle(
            fontSize: 10.5,
            color: AppColors.textMuted,
            height: 1.4,
          ),
        ),
      ],
    );
  }
}

class _SignaturePainter extends CustomPainter {
  final List<List<Offset>> strokes;

  _SignaturePainter({required this.strokes});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFF1E40AF)
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 2.8
      ..style = PaintingStyle.stroke;

    for (final stroke in strokes) {
      if (stroke.length < 2) continue;
      final path = Path();
      path.moveTo(stroke.first.dx, stroke.first.dy);
      for (int i = 1; i < stroke.length; i++) {
        path.lineTo(stroke[i].dx, stroke[i].dy);
      }
      canvas.drawPath(path, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _SignaturePainter oldDelegate) => true;
}
