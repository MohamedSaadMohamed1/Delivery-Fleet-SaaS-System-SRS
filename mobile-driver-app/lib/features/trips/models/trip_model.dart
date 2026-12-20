import 'package:equatable/equatable.dart';

enum TripStatus {
  idle,
  accepted,
  inProgress,
  completed,
}

class TripModel extends Equatable {
  final String id;
  final TripStatus status;
  final DateTime? acceptedAt;
  final DateTime? startedAt;
  final DateTime? endedAt;
  final String startArea;
  final String currentArea;
  final String? endArea;
  final double startLat;
  final double startLng;
  final double currentLat;
  final double currentLng;
  final double distanceKm;
  final double speedKmh;
  final int waypointsCount;
  final double fareSar;
  final List<Map<String, dynamic>> routePoints;

  const TripModel({
    required this.id,
    required this.status,
    this.acceptedAt,
    this.startedAt,
    this.endedAt,
    this.startArea = 'نقطة الانطلاق المحددة',
    this.currentArea = 'الموقع الفعلي للجهاز',
    this.endArea,
    this.startLat = 24.774265,
    this.startLng = 46.738586,
    this.currentLat = 24.774265,
    this.currentLng = 46.738586,
    this.distanceKm = 0.0,
    this.speedKmh = 0.0,
    this.waypointsCount = 1,
    this.fareSar = 25.0,
    this.routePoints = const [],
  });

  TripModel copyWith({
    String? id,
    TripStatus? status,
    DateTime? acceptedAt,
    DateTime? startedAt,
    DateTime? endedAt,
    String? startArea,
    String? currentArea,
    String? endArea,
    double? startLat,
    double? startLng,
    double? currentLat,
    double? currentLng,
    double? distanceKm,
    double? speedKmh,
    int? waypointsCount,
    double? fareSar,
    List<Map<String, dynamic>>? routePoints,
  }) {
    return TripModel(
      id: id ?? this.id,
      status: status ?? this.status,
      acceptedAt: acceptedAt ?? this.acceptedAt,
      startedAt: startedAt ?? this.startedAt,
      endedAt: endedAt ?? this.endedAt,
      startArea: startArea ?? this.startArea,
      currentArea: currentArea ?? this.currentArea,
      endArea: endArea ?? this.endArea,
      startLat: startLat ?? this.startLat,
      startLng: startLng ?? this.startLng,
      currentLat: currentLat ?? this.currentLat,
      currentLng: currentLng ?? this.currentLng,
      distanceKm: distanceKm ?? this.distanceKm,
      speedKmh: speedKmh ?? this.speedKmh,
      waypointsCount: waypointsCount ?? this.waypointsCount,
      fareSar: fareSar ?? this.fareSar,
      routePoints: routePoints ?? this.routePoints,
    );
  }

  static double _toDouble(dynamic val, [double fallback = 0.0]) {
    if (val == null) return fallback;
    if (val is num) return val.toDouble();
    return double.tryParse(val.toString()) ?? fallback;
  }

  factory TripModel.fromJson(Map<String, dynamic> json) {
    TripStatus st = TripStatus.idle;
    final rawStatus = json['status']?.toString().toUpperCase() ?? '';
    if (rawStatus == 'ACCEPTED') {
      st = TripStatus.accepted;
    } else if (rawStatus == 'IN_PROGRESS') {
      st = TripStatus.inProgress;
    } else if (rawStatus == 'COMPLETED') {
      st = TripStatus.completed;
    }

    final points = (json['route_points'] as List?)
            ?.map((e) => Map<String, dynamic>.from(e))
            .toList() ??
        [];

    final startLt = _toDouble(json['start_latitude'], 24.774265);
    final startLg = _toDouble(json['start_longitude'], 46.738586);

    return TripModel(
      id: json['id'] ?? '',
      status: st,
      acceptedAt: json['accepted_at'] != null ? DateTime.tryParse(json['accepted_at']) : null,
      startedAt: json['started_at'] != null ? DateTime.tryParse(json['started_at']) : null,
      endedAt: json['ended_at'] != null ? DateTime.tryParse(json['ended_at']) : null,
      startArea: json['start_area'] ?? 'نقطة الانطلاق',
      currentArea: json['current_area'] ?? (points.isNotEmpty ? points.last['area'] ?? 'الموقع الحالي' : 'الموقع الحالي'),
      endArea: json['end_area'],
      startLat: startLt,
      startLng: startLg,
      currentLat: points.isNotEmpty
          ? _toDouble(points.last['latitude'], startLt)
          : startLt,
      currentLng: points.isNotEmpty
          ? _toDouble(points.last['longitude'], startLg)
          : startLg,
      distanceKm: _toDouble(json['distance_km'], 0.0),
      waypointsCount: points.isNotEmpty ? points.length : 1,
      fareSar: _toDouble(json['fare_sar'], 25.0),
      routePoints: points,
    );
  }

  @override
  List<Object?> get props => [
        id,
        status,
        acceptedAt,
        startedAt,
        endedAt,
        startArea,
        currentArea,
        endArea,
        startLat,
        startLng,
        currentLat,
        currentLng,
        distanceKm,
        waypointsCount,
        fareSar,
        routePoints.length,
      ];
}
