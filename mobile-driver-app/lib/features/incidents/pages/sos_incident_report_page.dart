import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/custom_card.dart';
import '../../custody/cubit/custody_cubit.dart';
import '../../wallet/cubit/wallet_cubit.dart';

class SosIncidentReportPage extends StatefulWidget {
  const SosIncidentReportPage({super.key});

  @override
  State<SosIncidentReportPage> createState() => _SosIncidentReportPageState();
}

class _SosIncidentReportPageState extends State<SosIncidentReportPage> {
  String _incidentType = 'EMERGENCY_BREAKDOWN';
  String _breakdownType = 'ثقب إطار / عطل حركة';
  final _descCtrl = TextEditingController();
  final _najmCtrl = TextEditingController();
  final List<String> _photosBase64 = [];
  bool _submitting = false;

  @override
  void dispose() {
    _descCtrl.dispose();
    _najmCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto() async {
    if (_photosBase64.length >= 4) return;
    try {
      final picker = ImagePicker();
      final file = await picker.pickImage(source: ImageSource.camera, maxWidth: 1200, imageQuality: 75);
      if (file == null) return;
      final bytes = await file.readAsBytes();
      final ext = file.name.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
      setState(() {
        _photosBase64.add('data:image/$ext;base64,${base64Encode(bytes)}');
      });
    } catch (_) {}
  }

  Future<void> _submit() async {
    if (_descCtrl.text.trim().length < 5) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(backgroundColor: AppColors.accentRose, content: Text('يرجى كتابة وصف واضح للعطل أو الحادث')),
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      double? lat;
      double? lng;
      try {
        final pos = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 4)),
        );
        lat = pos.latitude;
        lng = pos.longitude;
      } catch (_) {}

      if (!mounted) return;
      final custodyCubit = context.read<CustodyCubit>();
      final session = custodyCubit.state.session;

      final payload = <String, dynamic>{
        'incident_type': _incidentType,
        'breakdown_type': _incidentType == 'EMERGENCY_BREAKDOWN' ? _breakdownType : null,
        'vehicle_id': session.activeVehicleId ?? session.vehicleId,
        'description': _descCtrl.text.trim(),
        'photos_base64': _photosBase64,
      };
      if (_incidentType == 'ACCIDENT' && _najmCtrl.text.trim().isNotEmpty) {
        payload['najm_report_number'] = _najmCtrl.text.trim();
      }
      if (lat != null) payload['latitude'] = lat;
      if (lng != null) payload['longitude'] = lng;

      final res = await custodyCubit.apiClient.post(
        '/api/incidents/report',
        data: payload,
      );

      if (!mounted) return;
      final incId = res.data?['incident']?['id']?.toString() ?? 'SOS';
      context.read<WalletCubit>().refresh();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppColors.accentEmerald,
          content: Text('تم إرسال البلاغ العاجل (#$incId) لغرفة العمليات بنجاح وسيتم التواصل معك فوراً.'),
        ),
      );
      Navigator.of(context).pop();
    } catch (e) {
      String msg = 'تعذر إرسال البلاغ، تأكد من وجود مركبة في عهدتك واتصالك بالإنترنت.';
      if (e is DioException && e.response?.data is Map && e.response?.data['message'] != null) {
        msg = e.response!.data['message'].toString();
      }
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.accentRose, content: Text(msg)),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isAccident = _incidentType == 'ACCIDENT';
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('بلاغ طوارئ على الطريق (SOS / حادث)', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
        backgroundColor: const Color(0xFF991B1B),
        foregroundColor: Colors.white,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Expanded(
                child: ChoiceChip(
                  label: const Text('🚨 عطل طارئ SOS'),
                  selected: !isAccident,
                  onSelected: (_) => setState(() => _incidentType = 'EMERGENCY_BREAKDOWN'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: ChoiceChip(
                  label: const Text('💥 حادث مروري'),
                  selected: isAccident,
                  onSelected: (_) => setState(() => _incidentType = 'ACCIDENT'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          CustomCard(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (!isAccident) ...[
                  const Text('نوع العطل:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    initialValue: _breakdownType,
                    items: const [
                      DropdownMenuItem(value: 'ثقب إطار / عطل حركة', child: Text('ثقب إطار / عطل حركة')),
                      DropdownMenuItem(value: 'عطل محرك / توقف مفاجئ', child: Text('عطل محرك / توقف مفاجئ')),
                      DropdownMenuItem(value: 'نفاد بطارية / كهرباء', child: Text('نفاد بطارية / كهرباء')),
                      DropdownMenuItem(value: 'عطل فرامل / سلامة', child: Text('عطل فرامل / سلامة')),
                    ],
                    onChanged: (v) => setState(() => _breakdownType = v ?? _breakdownType),
                    decoration: const InputDecoration(border: OutlineInputBorder()),
                  ),
                  const SizedBox(height: 12),
                ] else ...[
                  const Text('رقم بلاغ نجم / المرور:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _najmCtrl,
                    decoration: const InputDecoration(
                      hintText: 'مثال: NAJM-2026-991024',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                const Text('وصف الحالة وموقع التوقف:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5)),
                const SizedBox(height: 6),
                TextField(
                  controller: _descCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText: 'اكتب تفاصيل العطل أو الحادث بدقة ليتم إرسال السطحة أو المركبة البديلة...',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 14),
                OutlinedButton.icon(
                  onPressed: _pickPhoto,
                  icon: const Icon(Icons.camera_alt_rounded),
                  label: Text('إرفاق صورة توثيقية (${_photosBase64.length}/4)'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          SizedBox(
            height: 50,
            child: ElevatedButton.icon(
              onPressed: _submitting ? null : _submit,
              icon: _submitting
                  ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.sos_rounded),
              label: Text(isAccident ? 'إرسال بلاغ الحادث وتجميد المركبة' : 'إرسال نداء عطل طارئ SOS'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFDC2626),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
