import 'dart:async';
import 'package:battery_plus/battery_plus.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:geolocator/geolocator.dart';
import '../network/api_client.dart';
import '../network/api_constants.dart';
import 'offline_queue_service.dart';
import 'telemetry_model.dart';

class TelemetryService {
  final ApiClient apiClient;
  final OfflineQueueService? offlineQueue;
  final Battery _battery = Battery();
  final Connectivity _connectivity = Connectivity();

  Timer? _heartbeatTimer;
  TelemetryModel _currentTelemetry = TelemetryModel.initial();
  Function(TelemetryModel)? _onUpdateCallback;

  bool _isOnTrip = false;
  double _activeTripSpeed = 0.0;
  String _activeTripArea = 'الرياض - متوقف';

  TelemetryService({required this.apiClient, this.offlineQueue});

  TelemetryModel get currentTelemetry => _currentTelemetry;

  void updateTripMovement({
    required bool isOnTrip,
    required double speedKmh,
    double? lat,
    double? lng,
    String? area,
  }) {
    _isOnTrip = isOnTrip;
    _activeTripSpeed = speedKmh;
    if (area != null) _activeTripArea = area;

    _currentTelemetry = _currentTelemetry.copyWith(
      speedKmh: speedKmh,
      latitude: lat ?? _currentTelemetry.latitude,
      longitude: lng ?? _currentTelemetry.longitude,
      currentArea: area ?? (isOnTrip ? _activeTripArea : 'الرياض - متوقف'),
      lastUpdated: DateTime.now(),
    );

    _onUpdateCallback?.call(_currentTelemetry);
  }

  Future<TelemetryModel> captureTelemetry({bool isOnlineDuty = true}) async {
    int batteryLvl = _currentTelemetry.batteryLevel;
    bool isCharging = _currentTelemetry.isCharging;
    String netType = _currentTelemetry.networkType;
    double lat = _currentTelemetry.latitude;
    double lng = _currentTelemetry.longitude;
    double speed = _isOnTrip ? _activeTripSpeed : 0.0;

    try {
      batteryLvl = await _battery.batteryLevel;
      final state = await _battery.batteryState;
      isCharging = state == BatteryState.charging || state == BatteryState.full;
    } catch (_) {}

    try {
      final connResults = await _connectivity.checkConnectivity();
      if (connResults.contains(ConnectivityResult.wifi)) {
        netType = 'Wi-Fi';
      } else if (connResults.contains(ConnectivityResult.mobile)) {
        netType = 'بيانات الجوال';
      } else if (connResults.contains(ConnectivityResult.none)) {
        netType = 'غير متصل';
      }
    } catch (_) {}

    try {
      final permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.always ||
          permission == LocationPermission.whileInUse) {
        final pos = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(accuracy: LocationAccuracy.high),
        );
        lat = pos.latitude;
        lng = pos.longitude;
        if (pos.speed > 0) {
          speed = (pos.speed * 3.6).clamp(0.0, 140.0);
        }
      }
    } catch (_) {
      lat = _currentTelemetry.latitude;
      lng = _currentTelemetry.longitude;
      if (!_isOnTrip) speed = 0.0;
    }

    _currentTelemetry = TelemetryModel(
      batteryLevel: batteryLvl,
      isCharging: isCharging,
      latitude: lat,
      longitude: lng,
      speedKmh: speed,
      networkType: netType,
      isOnline: isOnlineDuty,
      currentArea: _isOnTrip ? _activeTripArea : 'الرياض - متوقف',
      lastUpdated: DateTime.now(),
    );

    return _currentTelemetry;
  }

  void startHeartbeatLoop({
    required String driverId,
    Duration interval = const Duration(seconds: 15),
    Function(TelemetryModel)? onUpdate,
  }) {
    if (driverId.trim().isEmpty) return;
    _heartbeatTimer?.cancel();
    _onUpdateCallback = onUpdate;

    captureTelemetry().then((t) {
      _sendUnifiedTelemetry(driverId, t);
      _onUpdateCallback?.call(t);
    });

    _heartbeatTimer = Timer.periodic(interval, (_) async {
      final t = await captureTelemetry();
      await _sendUnifiedTelemetry(driverId, t);
      onUpdate?.call(t);
    });
  }

  /// Unified batched telemetry endpoint (replaces 2 separate HTTP requests per tick)
  /// with automatic offline buffering & flush on reconnect.
  Future<void> _sendUnifiedTelemetry(String driverId, TelemetryModel telemetry) async {
    final point = {
      ...telemetry.toJson(driverId),
      'timestamp': telemetry.lastUpdated.toIso8601String(),
      'street_or_area': telemetry.currentArea,
    };

    try {
      await apiClient.post(
        ApiConstants.telemetryBatch,
        data: {
          'driver_id': driverId,
          'points': [point],
        },
      );
      await offlineQueue?.flushAll();
    } catch (_) {
      // Network unavailable -> persist point for automatic sync when back online
      await offlineQueue?.enqueueTelemetryPoint(point);
    }
  }

  void stopHeartbeatLoop() {
    _heartbeatTimer?.cancel();
  }
}
