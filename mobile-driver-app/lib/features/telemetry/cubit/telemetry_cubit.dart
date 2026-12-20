import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/services/telemetry_service.dart';
import 'telemetry_state.dart';

class TelemetryCubit extends Cubit<TelemetryState> {
  final TelemetryService telemetryService;
  String? _activeDriverId;

  TelemetryCubit({required this.telemetryService}) : super(TelemetryInitial());

  void startForDriver(String driverId) {
    if (driverId.trim().isEmpty) return;
    _activeDriverId = driverId.trim();
    telemetryService.startHeartbeatLoop(
      driverId: _activeDriverId!,
      onUpdate: (updatedTelemetry) {
        if (!isClosed) emit(TelemetryActive(updatedTelemetry));
      },
    );
  }

  void stop() {
    _activeDriverId = null;
    telemetryService.stopHeartbeatLoop();
    emit(TelemetryInitial());
  }

  void refreshNow() async {
    final t = await telemetryService.captureTelemetry();
    if (!isClosed) emit(TelemetryActive(t));
  }

  void updateLiveTripSpeed({
    required bool isOnTrip,
    required double speedKmh,
    double? lat,
    double? lng,
    String? area,
  }) {
    telemetryService.updateTripMovement(
      isOnTrip: isOnTrip,
      speedKmh: speedKmh,
      lat: lat,
      lng: lng,
      area: area,
    );
    if (!isClosed) emit(TelemetryActive(telemetryService.currentTelemetry));
  }

  @override
  Future<void> close() {
    telemetryService.stopHeartbeatLoop();
    return super.close();
  }
}
