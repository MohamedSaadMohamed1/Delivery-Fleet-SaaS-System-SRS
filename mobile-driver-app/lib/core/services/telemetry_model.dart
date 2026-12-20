import 'package:equatable/equatable.dart';

class TelemetryModel extends Equatable {
  final int batteryLevel;
  final bool isCharging;
  final double latitude;
  final double longitude;
  final double speedKmh;
  final String networkType;
  final bool isOnline;
  final String currentArea;
  final DateTime lastUpdated;

  const TelemetryModel({
    required this.batteryLevel,
    required this.isCharging,
    required this.latitude,
    required this.longitude,
    required this.speedKmh,
    required this.networkType,
    required this.isOnline,
    required this.currentArea,
    required this.lastUpdated,
  });

  TelemetryModel copyWith({
    int? batteryLevel,
    bool? isCharging,
    double? latitude,
    double? longitude,
    double? speedKmh,
    String? networkType,
    bool? isOnline,
    String? currentArea,
    DateTime? lastUpdated,
  }) {
    return TelemetryModel(
      batteryLevel: batteryLevel ?? this.batteryLevel,
      isCharging: isCharging ?? this.isCharging,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      speedKmh: speedKmh ?? this.speedKmh,
      networkType: networkType ?? this.networkType,
      isOnline: isOnline ?? this.isOnline,
      currentArea: currentArea ?? this.currentArea,
      lastUpdated: lastUpdated ?? this.lastUpdated,
    );
  }

  Map<String, dynamic> toJson(String driverId) {
    return {
      'driver_id': driverId,
      'battery_level': batteryLevel,
      'is_charging': isCharging,
      'latitude': latitude,
      'longitude': longitude,
      'speed_kmh': speedKmh.round(),
      'network_type': networkType,
      'is_online': isOnline,
      'current_area': currentArea,
      'recorded_at': lastUpdated.toIso8601String(),
    };
  }

  static TelemetryModel initial() {
    return TelemetryModel(
      batteryLevel: 0,
      isCharging: false,
      latitude: 0.0,
      longitude: 0.0,
      speedKmh: 0.0,
      networkType: 'جاري القراءة',
      isOnline: false,
      currentArea: 'بانتظار قراءة GPS',
      lastUpdated: DateTime.now(),
    );
  }

  @override
  List<Object?> get props => [
        batteryLevel,
        isCharging,
        latitude,
        longitude,
        speedKmh,
        networkType,
        isOnline,
        currentArea,
        lastUpdated,
      ];
}
