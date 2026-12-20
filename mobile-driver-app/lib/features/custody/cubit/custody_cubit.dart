import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:image_picker/image_picker.dart';
import 'package:uuid/uuid.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_constants.dart';
import '../models/custody_session_model.dart';
import '../models/fleet_policy_model.dart';
import 'custody_state.dart';

class CustodyCubit extends Cubit<CustodyState> {
  final ApiClient apiClient;
  final ImagePicker _picker = ImagePicker();
  final Uuid _uuid = const Uuid();
  String? _activeDriverId;
  String? _signatureBase64;
  Map<String, FleetPolicyModel> _policies = {
    'CAR': FleetPolicyModel.defaultFor('CAR'),
    'MOTORCYCLE': FleetPolicyModel.defaultFor('MOTORCYCLE'),
  };

  CustodyCubit({required this.apiClient}) : super(CustodyInitial());

  FleetPolicyModel policyFor(String vehicleType) {
    final key = vehicleType.toUpperCase();
    return _policies[key] ?? FleetPolicyModel.defaultFor(key);
  }

  /// Syncs Server-Driven Fleet Policies from PostgreSQL/Redis with offline cache fallback
  Future<void> loadFleetPolicies() async {
    _policies = await FleetPolicyModel.loadPoliciesFromCache();
    try {
      final res = await apiClient.get(ApiConstants.fleetPolicies);
      if (res.statusCode == 200 && res.data is Map && res.data['policies'] is List) {
        final list = (res.data['policies'] as List)
            .whereType<Map>()
            .map((e) => FleetPolicyModel.fromJson(Map<String, dynamic>.from(e)))
            .toList();
        if (list.isNotEmpty) {
          _policies = {for (final p in list) p.vehicleType: p};
          await FleetPolicyModel.savePoliciesToCache(list);
          final curPolicy = policyFor(state.session.effectiveVehicleType);
          emit(CustodyUpdated(state.session.copyWith(activePolicy: curPolicy)));
        }
      }
    } catch (_) {
      // Offline mode: keeps cached policies smoothly
    }
  }

  /// Fetches whether the logged-in driver currently holds an active custody vehicle in PostgreSQL
  Future<void> fetchActiveCustody({required String driverId}) async {
    if (driverId.trim().isEmpty) return;
    _activeDriverId = driverId.trim();
    await loadFleetPolicies();
    try {
      final response = await apiClient.get(ApiConstants.custodyActive(_activeDriverId!));
      final data = response.data;
      if (data is Map && (data['success'] == true || data.containsKey('has_active_custody'))) {
        final hasActive = data['has_active_custody'] == true;
        final vehicleId = data['vehicle_id']?.toString();
        final vehicleType = (data['vehicle_type']?.toString() ?? 'CAR').toUpperCase();
        final powerSource = (data['power_source']?.toString() ?? 'PETROL').toUpperCase();
        final specs = data['specs'] is Map ? Map<String, dynamic>.from(data['specs']) : const <String, dynamic>{};
        final plate = data['plate_number']?.toString();
        final model = data['vehicle_model']?.toString();
        final equipId = data['equipment_id']?.toString();
        final checkoutOdo = data['checkout_odometer'] != null
            ? int.tryParse(data['checkout_odometer'].toString()) ?? 0
            : 0;
        final checkoutFuel = data['checkout_fuel_pct'] != null
            ? (double.tryParse(data['checkout_fuel_pct'].toString()) ?? 100.0) / 100.0
            : 0.0;

        if (hasActive && plate != null && plate.isNotEmpty) {
          final activePolicy = policyFor(vehicleType);
          final bool isTransitioning =
              state.session.sessionType == CustodySessionType.checkoutShiftStart ||
              !state.session.hasActiveCustody ||
              state.session.activeVehiclePlate != plate ||
              state.session.completedPhotosCount > 0;

          emit(CustodyUpdated(state.session.copyWith(
            hasActiveCustody: true,
            activeVehicleId: vehicleId,
            activeVehiclePlate: plate,
            activeVehicleModel: model ?? 'مركبة مسجلة',
            activeVehicleType: vehicleType,
            activePowerSource: powerSource,
            vehicleId: vehicleId,
            vehiclePlate: plate,
            vehicleModel: model ?? 'مركبة مسجلة',
            vehicleType: vehicleType,
            powerSource: powerSource,
            vehicleSpecs: specs,
            equipmentId: equipId,
            activePolicy: activePolicy,
            initialOdometerKm: checkoutOdo,
            initialFuelPercentage: checkoutFuel,
            odometerKm: checkoutOdo > 0 ? checkoutOdo : state.session.odometerKm,
            fuelPercentage: checkoutFuel,
            sessionType: CustodySessionType.checkinShiftEnd,
            inspectionSides: isTransitioning
                ? CustodySessionModel.sidesFromPolicy(activePolicy, vehicleType: vehicleType)
                : state.session.inspectionSides,
            hasSignature: isTransitioning ? false : state.session.hasSignature,
          )));
        } else {
          final carPolicy = policyFor('CAR');
          emit(CustodyUpdated(state.session.copyWith(
            hasActiveCustody: false,
            clearActiveVehicle: true,
            vehiclePlate: '',
            vehicleModel: '',
            activePolicy: carPolicy,
            safetyChecklist: const {},
            odometerKm: 0,
            fuelPercentage: 0.0,
            initialOdometerKm: 0,
            initialFuelPercentage: 0.0,
            sessionType: CustodySessionType.checkoutShiftStart,
            inspectionSides: CustodySessionModel.sidesFromPolicy(carPolicy),
            hasSignature: false,
          )));
        }
      }
    } catch (_) {
      // Keep clean state without inventing fake vehicles
    }
  }

  /// Queries ONLY real registered & available vehicles allowed by the driver's valid licenses
  Future<List<Map<String, dynamic>>> fetchAvailableVehicles({
    String? search,
    String? vehicleType,
    int page = 1,
    int limit = 30,
  }) async {
    try {
      final response = await apiClient.get(
        ApiConstants.vehiclesAvailable,
        queryParameters: {
          'page': page,
          'limit': limit,
          if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
          if (vehicleType != null && vehicleType.trim().isNotEmpty && vehicleType != 'ALL')
            'vehicle_type': vehicleType.trim().toUpperCase(),
        },
      );
      final data = response.data;
      if (data is Map && data['vehicles'] is List) {
        return (data['vehicles'] as List).map<Map<String, dynamic>>((v) => {
          'id': v['id']?.toString() ?? '',
          'plate': v['plate_number']?.toString() ?? '',
          'model': (v['model_name'] ?? v['model'] ?? '').toString(),
          'vehicle_type': (v['vehicle_type']?.toString() ?? 'CAR').toUpperCase(),
          'power_source': (v['power_source']?.toString() ?? 'PETROL').toUpperCase(),
          'specs': v['specs'] is Map ? Map<String, dynamic>.from(v['specs']) : const <String, dynamic>{},
          'odometer': int.tryParse((v['current_odometer'] ?? v['odometer_km'] ?? '0').toString()) ?? 0,
          'fuel': (double.tryParse((v['fuel_level_pct'] ?? '100').toString()) ?? 100.0) / 100.0,
        }).toList();
      }
    } catch (_) {}
    return [];
  }

  /// Queries available & hygiene-verified thermal boxes / equipment for motorcycle/fleet checkout
  Future<List<Map<String, dynamic>>> fetchAvailableEquipment() async {
    try {
      final res = await apiClient.get(
        ApiConstants.fleetEquipment,
        queryParameters: {'status': 'AVAILABLE', 'hygiene_verified': 'true', 'limit': 30},
      );
      if (res.statusCode == 200 && res.data is Map && res.data['equipment'] is List) {
        return (res.data['equipment'] as List)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
      }
    } catch (_) {}
    return [];
  }

  void setSessionType(CustodySessionType type) {
    if (type == CustodySessionType.checkoutShiftStart && state.session.hasActiveCustody) {
      emit(CustodySubmissionFailure(
        session: state.session,
        error: 'لا يمكنك استلام عهدة جديدة! يجب تسليم العهدة الحالية للمركبة (${state.session.activeVehiclePlate}) أولاً.',
      ));
      return;
    }
    if (type == CustodySessionType.checkinShiftEnd && !state.session.hasActiveCustody) {
      emit(CustodySubmissionFailure(
        session: state.session,
        error: 'لا توجد عهدة مركبة نشطة عليك لتسليمها حالياً.',
      ));
      return;
    }
    if (type != state.session.sessionType) {
      final pol = policyFor(state.session.effectiveVehicleType);
      emit(CustodyUpdated(state.session.copyWith(
        sessionType: type,
        activePolicy: pol,
        inspectionSides: CustodySessionModel.sidesFromPolicy(pol, vehicleType: state.session.effectiveVehicleType),
        hasSignature: false,
      )));
      return;
    }
    emit(CustodyUpdated(state.session.copyWith(sessionType: type)));
  }

  /// Server-Driven Vehicle Selection: automatically swaps inspection angles & TGA safety items!
  void updateVehicleInfo({
    required String vehicleId,
    required String plate,
    required String model,
    String vehicleType = 'CAR',
    String powerSource = 'PETROL',
    Map<String, dynamic> specs = const {},
  }) {
    final vType = vehicleType.toUpperCase();
    final pSource = powerSource.toUpperCase();
    final pol = policyFor(vType);
    final initialSafety = <String, bool>{
      for (final item in pol.requiredSafetyItems) item: false,
    };

    emit(CustodyUpdated(state.session.copyWith(
      vehicleId: vehicleId,
      vehiclePlate: plate,
      vehicleModel: model,
      vehicleType: vType,
      powerSource: pSource,
      vehicleSpecs: specs,
      activePolicy: pol,
      safetyChecklist: initialSafety,
      inspectionSides: CustodySessionModel.sidesFromPolicy(pol, vehicleType: vType),
      hasSignature: false,
      clearEquipment: true,
    )));
  }

  void toggleSafetyItem(String item, bool checked) {
    final nextMap = Map<String, bool>.from(state.session.safetyChecklist);
    nextMap[item] = checked;
    emit(CustodyUpdated(state.session.copyWith(safetyChecklist: nextMap)));
  }

  void selectEquipment({String? equipmentId, String? serialNumber}) {
    emit(CustodyUpdated(state.session.copyWith(
      equipmentId: equipmentId,
      equipmentSerial: serialNumber,
      clearEquipment: equipmentId == null || equipmentId.isEmpty,
    )));
  }

  void updateOdometer(int km) {
    emit(CustodyUpdated(state.session.copyWith(odometerKm: km)));
  }

  void updateFuelPercentage(double ratio) {
    emit(CustodyUpdated(state.session.copyWith(fuelPercentage: ratio)));
  }

  /// Picks real photo from camera or gallery and uploads to MinIO S3 (Presigned PUT / validated Base64)
  Future<void> pickAndUploadSidePhoto(String sideId, ImageSource source) async {
    try {
      final XFile? pickedFile = await _picker.pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 80,
      );

      if (pickedFile == null) return;

      final uploadingSides = state.session.inspectionSides.map((s) {
        return s.id == sideId ? s.copyWith(isUploading: true) : s;
      }).toList();
      emit(CustodyUpdated(state.session.copyWith(inspectionSides: uploadingSides)));

      final bytes = await pickedFile.readAsBytes();
      final isPng = pickedFile.name.toLowerCase().endsWith('.png');
      final contentType = isPng ? 'image/png' : 'image/jpeg';

      String uploadedKey = '';
      String uploadedUrl = '';

      if (!kIsWeb) {
        try {
          final presignRes = await apiClient.post(
            ApiConstants.storagePresignUpload,
            data: {
              'folder': 'custody-photos',
              'entity_id': _activeDriverId ?? 'driver',
              'kind': sideId,
              'content_type': contentType,
            },
          );
          final presignUrl = presignRes.data?['upload_url']?.toString() ?? '';
          final presignKey = presignRes.data?['key']?.toString() ?? '';
          if (presignUrl.isNotEmpty && presignKey.isNotEmpty) {
            await apiClient.putRawBytes(presignUrl, bytes: bytes, contentType: contentType);
            uploadedKey = presignKey;
          }
        } catch (_) {}
      }

      if (uploadedKey.isEmpty) {
        final ext = isPng ? 'png' : 'jpeg';
        final dataUrl = 'data:image/$ext;base64,${base64Encode(bytes)}';
        final response = await apiClient.post(
          ApiConstants.custodyUpload,
          data: {
            'side': sideId,
            'driver_id': _activeDriverId ?? '',
            'vehicle_id': state.session.vehicleId ?? '',
            'image_base64': dataUrl,
          },
        );
        uploadedKey = response.data?['key']?.toString() ?? '';
        uploadedUrl = response.data?['url']?.toString() ?? '';
      }

      if (uploadedUrl.isEmpty && uploadedKey.isEmpty) {
        throw Exception('لم يرجع الخادم رابط الصورة المرفوعة');
      }

      final updatedSides = state.session.inspectionSides.map((s) {
        if (s.id == sideId) {
          return s.copyWith(
            isCaptured: true,
            isUploading: false,
            capturedAt: DateTime.now(),
            imagePath: pickedFile.path,
            uploadedUrl: uploadedKey.isNotEmpty ? uploadedKey : uploadedUrl,
          );
        }
        return s;
      }).toList();

      emit(CustodyUpdated(state.session.copyWith(inspectionSides: updatedSides)));
    } catch (e) {
      final resetSides = state.session.inspectionSides.map((s) {
        return s.id == sideId ? s.copyWith(isUploading: false) : s;
      }).toList();
      String msg = 'فشل رفع صورة الفحص إلى الخادم، يرجى المحاولة مرة أخرى.';
      if (e is DioException && e.response?.data is Map && e.response?.data['message'] != null) {
        msg = e.response!.data['message'].toString();
      }
      emit(CustodySubmissionFailure(
        session: state.session.copyWith(inspectionSides: resetSides),
        error: msg,
      ));
    }
  }

  void captureSidePhoto(String sideId) {
    pickAndUploadSidePhoto(sideId, ImageSource.camera);
  }

  void setSignatureState(bool hasSigned) {
    if (!hasSigned) _signatureBase64 = null;
    emit(CustodyUpdated(state.session.copyWith(hasSignature: hasSigned)));
  }

  void setSignatureImage(String? base64Png) {
    _signatureBase64 = base64Png;
  }

  Future<void> submitCustodySession() async {
    final session = state.session;
    final driverId = _activeDriverId;

    if (driverId == null || driverId.isEmpty) {
      emit(CustodySubmissionFailure(
        session: session,
        error: 'يرجى تسجيل الدخول بحساب السائق أولاً.',
      ));
      return;
    }

    if (session.sessionType == CustodySessionType.checkoutShiftStart &&
        (session.vehiclePlate.trim().isEmpty || (session.vehicleId?.isEmpty ?? true))) {
      emit(CustodySubmissionFailure(
        session: session,
        error: 'يرجى اختيار مركبة مسجلة ومتاحة من أسطول شركتك أولاً.',
      ));
      return;
    }

    if (session.sessionType == CustodySessionType.checkinShiftEnd &&
        session.initialOdometerKm > 0 &&
        session.odometerKm < session.initialOdometerKm) {
      emit(CustodySubmissionFailure(
        session: session,
        error: 'قراءة عداد التسليم (${session.odometerKm} كم) لا يمكن أن تكون أقل من قراءة عداد الاستلام (${session.initialOdometerKm} كم)!',
      ));
      return;
    }

    if (!session.areSafetyItemsComplete) {
      emit(CustodySubmissionFailure(
        session: session,
        error: 'يجب تأكيد جميع بنود السلامة الإلزامية (TGA) المطلوبة لنوع المركبة قبل الاستلام.',
      ));
      return;
    }

    if (!session.isInspectionComplete) {
      emit(CustodySubmissionFailure(
        session: session,
        error: 'يجب استكمال تصوير الأربع جوانب والتوقيع الإلكتروني وبنود السلامة أولاً.',
      ));
      return;
    }

    emit(CustodySubmitting(session));

    try {
      final endpoint = session.sessionType == CustodySessionType.checkoutShiftStart
          ? ApiConstants.custodyCheckout
          : ApiConstants.custodyCheckin;

      final photosMap = <String, String?>{};
      for (final side in session.inspectionSides) {
        photosMap[side.id] = side.uploadedUrl ?? side.imagePath;
      }

      final payload = {
        'driver_id': driverId,
        'vehicle_id': session.vehicleId,
        'vehicle_type': session.vehicleType,
        'vehicle_plate': session.vehiclePlate,
        'vehicle_model': session.vehicleModel,
        if (session.equipmentId != null && session.equipmentId!.isNotEmpty)
          'equipment_id': session.equipmentId,
        'safety_checklist': session.safetyChecklist,
        'odometer_km': session.odometerKm,
        'fuel_level_percent': (session.fuelPercentage * 100).round(),
        'photos_count': session.completedPhotosCount,
        'photos': photosMap,
        if (_signatureBase64 != null && _signatureBase64!.isNotEmpty)
          'signature_base64': _signatureBase64,
        'signed_timestamp': DateTime.now().toIso8601String(),
        'session_mode': session.sessionType.name,
      };

      final response = await apiClient.post(
        endpoint,
        data: payload,
        idempotencyKey: 'custody-${session.sessionType.name}-${_uuid.v4()}',
      );
      _signatureBase64 = null;

      final refNo = response.data?['reference_no']?.toString() ??
          response.data?['custody']?['id']?.toString() ??
          'CST-SYNC';

      final summary = response.data?['summary'] is Map
          ? Map<String, dynamic>.from(response.data['summary'])
          : null;

      final successMsg = response.data?['message']?.toString() ??
          (session.sessionType == CustodySessionType.checkoutShiftStart
              ? 'تم استلام المركبة (${session.vehiclePlate}) وتوثيقها بعهدتك في قاعدة البيانات بنجاح!'
              : 'تم تسليم المركبة وإخلاء طرفك وتحديث حالتها في النظام كمتاحة بنجاح!');

      emit(CustodySubmissionSuccess(
        session: session.copyWith(
          isSubmitted: true,
          submissionId: refNo,
          handoverSummary: summary,
        ),
        referenceNumber: refNo,
        successMessage: successMsg,
        handoverSummary: summary,
      ));

      await fetchActiveCustody(driverId: driverId);
    } catch (e) {
      String errorMsg = 'تعذر اعتماد المحضر في الخادم، يرجى مراجعة البيانات والاتصال.';
      if (e is DioException && e.response?.data is Map) {
        final serverMsg = e.response?.data['message'];
        if (serverMsg != null) {
          errorMsg = serverMsg is List ? serverMsg.join(' — ') : serverMsg.toString();
        }
      }
      emit(CustodySubmissionFailure(
        session: session,
        error: errorMsg,
      ));
    }
  }

  void reset() {
    _activeDriverId = null;
    _signatureBase64 = null;
    emit(CustodyInitial());
  }
}
