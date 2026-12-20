import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_constants.dart';
import '../models/driver_model.dart';
import 'driver_state.dart';

class DriverCubit extends Cubit<DriverState> {
  final ApiClient apiClient;
  String? _currentDriverId;

  DriverCubit({required this.apiClient}) : super(DriverInitial());

  String? get currentDriverId => _currentDriverId;

  Future<void> loadDriverProfile({required String driverId}) async {
    if (driverId.trim().isEmpty) return;
    _currentDriverId = driverId.trim();
    emit(DriverLoading());
    try {
      final res = await apiClient.get('${ApiConstants.drivers}/$_currentDriverId');
      if (res.statusCode == 200 && res.data != null) {
        final driverData = (res.data is Map && res.data['driver'] != null)
            ? res.data['driver']
            : res.data;
        final driver = DriverModel.fromJson(Map<String, dynamic>.from(driverData));
        emit(DriverLoaded(driver));
        return;
      }
      emit(const DriverError('تعذر تحميل ملف السائق من الخادم'));
    } catch (e) {
      emit(DriverError('خطأ في جلب بيانات السائق: $e'));
    }
  }

  void updateCustodyStatus({required bool hasActive, String? plate, String? model}) {
    if (state is DriverLoaded) {
      final current = (state as DriverLoaded).driver;
      emit(DriverLoaded(current.copyWith(
        hasActiveCustody: hasActive,
        vehiclePlate: hasActive ? plate : null,
        vehicleModel: hasActive ? model : null,
        clearVehicle: !hasActive,
      )));
    }
  }

  /// Syncs online/offline duty status directly to PostgreSQL backend & Dashboard Telemetry
  Future<void> toggleDutyStatus() async {
    if (state is! DriverLoaded) return;
    final current = (state as DriverLoaded).driver;
    final newOnline = !current.isOnline;

    // Optimistic UI update
    emit(DriverLoaded(current.copyWith(isOnline: newOnline)));

    try {
      await apiClient.post(
        '/api/telemetry/heartbeat',
        data: {
          'driver_id': current.id,
          'is_online': newOnline,
        },
      );
      await apiClient.put(
        '${ApiConstants.drivers}/${current.id}',
        data: {
          'status': newOnline ? 'ACTIVE' : 'OFFLINE',
          'status_label': newOnline ? 'متصل للطلبات' : 'غير متصل',
          'extra_data': {'telemetry_online': newOnline},
        },
      );
    } catch (_) {
      // Revert if backend update fails
      if (!isClosed) {
        emit(DriverLoaded(current));
      }
    }
  }

  void reset() {
    _currentDriverId = null;
    emit(DriverInitial());
  }
}
