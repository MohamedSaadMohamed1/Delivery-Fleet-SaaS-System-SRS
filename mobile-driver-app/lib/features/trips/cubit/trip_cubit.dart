import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:geolocator/geolocator.dart';
import 'package:uuid/uuid.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_constants.dart';
import '../../../core/network/pagination_meta.dart';
import '../../../core/services/offline_queue_service.dart';
import '../models/trip_model.dart';
import 'trip_state.dart';

class TripCubit extends Cubit<TripState> {
  final ApiClient apiClient;
  final OfflineQueueService? offlineQueue;
  final Uuid _uuid = const Uuid();
  String? _activeDriverId;
  Timer? _tripDurationTimer;
  StreamSubscription<Position>? _positionSubscription;
  int _elapsedSeconds = 0;
  double _accumulatedDistanceMeters = 0.0;
  Position? _lastRecordedPosition;

  Function(double speedKmh, double lat, double lng, String area)? onSpeedUpdated;

  TripCubit({required this.apiClient, this.offlineQueue}) : super(TripInitial());

  /// Paginated trip history loader for driver shift audit
  Future<({List<TripModel> trips, PaginationMeta meta})> fetchTripHistory({
    int page = 1,
    int limit = 15,
  }) async {
    final driverId = _activeDriverId;
    if (driverId == null || driverId.isEmpty) {
      return (trips: <TripModel>[], meta: const PaginationMeta());
    }
    try {
      final res = await apiClient.get(
        ApiConstants.tripHistory(driverId),
        queryParameters: {'page': page, 'limit': limit},
      );
      if (res.statusCode == 200 && res.data is Map) {
        final data = Map<String, dynamic>.from(res.data);
        final meta = PaginationMeta.fromJson(
          data['meta'] is Map ? Map<String, dynamic>.from(data['meta']) : null,
        );
        final raw = (data['trips'] ?? data['items']) as List? ?? const [];
        final list = raw
            .whereType<Map>()
            .map((e) => TripModel.fromJson(Map<String, dynamic>.from(e)))
            .toList();
        return (trips: list, meta: meta);
      }
    } catch (_) {}
    return (trips: <TripModel>[], meta: const PaginationMeta());
  }

  Future<Position?> _determinePosition() async {
    try {
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) return null;
      }
      if (permission == LocationPermission.deniedForever) return null;

      return await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 5),
        ),
      );
    } catch (_) {
      try {
        return await Geolocator.getLastKnownPosition();
      } catch (_) {
        return null;
      }
    }
  }

  Future<void> checkActiveTrip({required String driverId}) async {
    if (driverId.trim().isEmpty) return;
    _activeDriverId = driverId.trim();
    try {
      final res = await apiClient.get(ApiConstants.tripActive(_activeDriverId!));
      if (res.statusCode == 200 && res.data is Map) {
        final hasActive = res.data['has_active_trip'] == true;
        if (hasActive && res.data['trip'] != null) {
          final trip = TripModel.fromJson(Map<String, dynamic>.from(res.data['trip']));
          if (trip.status == TripStatus.inProgress) {
            _startLiveRouteRecorder(trip);
            return;
          } else if (trip.status == TripStatus.accepted) {
            emit(TripAcceptedState(trip));
            return;
          }
        }
      }
    } catch (_) {}
    emit(const TripIdle());
  }

  Future<void> acceptTrip() async {
    final driverId = _activeDriverId;
    if (driverId == null || driverId.isEmpty) {
      emit(const TripError('يرجى تسجيل الدخول أولاً.'));
      return;
    }

    emit(const TripLoading(message: 'جاري استقبال الرحلة وتحديد موقعك الفعلي عبر الـ GPS...'));

    final pos = await _determinePosition();
    final double lat = pos?.latitude ?? 24.7136;
    final double lng = pos?.longitude ?? 46.6753;
    final String startArea = pos != null
        ? 'الموقع الحالي (${lat.toStringAsFixed(4)}, ${lng.toStringAsFixed(4)})'
        : 'موقع الاستقبال الميداني';

    try {
      final res = await apiClient.post(
        ApiConstants.tripAccept,
        data: {
          'driver_id': driverId,
          'start_latitude': lat,
          'start_longitude': lng,
          'start_area': startArea,
        },
      );

      if (res.data is Map && res.data['trip'] != null) {
        final trip = TripModel.fromJson(Map<String, dynamic>.from(res.data['trip']));
        emit(TripAcceptedState(trip));
        return;
      }
      emit(const TripError('تعذر تسجيل الرحلة في الخادم'));
    } catch (e) {
      if (e is DioException && e.response?.data is Map) {
        final serverMsg = e.response?.data['message'];
        if (serverMsg != null) {
          emit(TripError(serverMsg is List ? serverMsg.join(' — ') : serverMsg.toString()));
          return;
        }
      }
      emit(const TripError('تعذر استقبال الرحلة، يرجى التحقق من الاتصال بالخادم'));
    }
  }

  Future<void> startTrip() async {
    if (state is! TripAcceptedState) return;
    final currentTrip = (state as TripAcceptedState).trip;

    emit(const TripLoading(message: 'جاري بدء الرحلة وتشغيل تتبع الـ GPS الفعلي...'));

    final pos = await _determinePosition();
    final double startLat = pos?.latitude ?? currentTrip.startLat;
    final double startLng = pos?.longitude ?? currentTrip.startLng;
    final double currentSpeed = (pos != null && pos.speed > 0.5) ? (pos.speed * 3.6) : 0.0;
    final String area = pos != null
        ? 'نقطة الانطلاق: (${startLat.toStringAsFixed(4)}, ${startLng.toStringAsFixed(4)})'
        : currentTrip.startArea;

    try {
      final res = await apiClient.post(
        ApiConstants.tripStart(currentTrip.id),
        data: {
          'latitude': startLat,
          'longitude': startLng,
          'area': area,
          'speed_kmh': currentSpeed,
        },
      );

      if (res.data is Map && res.data['trip'] != null) {
        final activeTrip = TripModel.fromJson(Map<String, dynamic>.from(res.data['trip']));
        _startLiveRouteRecorder(activeTrip);
        return;
      }
      emit(const TripError('تعذر بدء الرحلة على الخادم'));
    } catch (e) {
      String msg = 'تعذر بدء الرحلة على الخادم، تحقق من الاتصال';
      if (e is DioException && e.response?.data is Map && e.response?.data['message'] != null) {
        msg = e.response!.data['message'].toString();
      }
      emit(TripError(msg));
    }
  }

  void _startLiveRouteRecorder(TripModel trip) {
    _cleanupTracking();
    _elapsedSeconds = 0;
    _accumulatedDistanceMeters = trip.distanceKm * 1000.0;
    _lastRecordedPosition = null;

    final initialTrip = trip.copyWith(
      speedKmh: 0.0,
      distanceKm: double.parse((_accumulatedDistanceMeters / 1000.0).toStringAsFixed(2)),
    );

    emit(TripInProgressState(trip: initialTrip, elapsedSeconds: _elapsedSeconds));
    onSpeedUpdated?.call(0.0, initialTrip.currentLat, initialTrip.currentLng, initialTrip.currentArea);

    _tripDurationTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      _elapsedSeconds++;
      if (!isClosed && state is TripInProgressState) {
        final currentTripState = (state as TripInProgressState).trip;
        emit(TripInProgressState(
          trip: currentTripState,
          elapsedSeconds: _elapsedSeconds,
        ));
      }
    });

    try {
      const locationSettings = LocationSettings(
        accuracy: LocationAccuracy.bestForNavigation,
        distanceFilter: 2,
      );

      _positionSubscription = Geolocator.getPositionStream(
        locationSettings: locationSettings,
      ).listen((Position pos) async {
        final double curLat = pos.latitude;
        final double curLng = pos.longitude;
        final double realSpeedKmh = pos.speed > 0.5
            ? double.parse((pos.speed * 3.6).toStringAsFixed(1))
            : 0.0;

        double deltaMeters = 0.0;
        if (_lastRecordedPosition != null) {
          deltaMeters = Geolocator.distanceBetween(
            _lastRecordedPosition!.latitude,
            _lastRecordedPosition!.longitude,
            curLat,
            curLng,
          );
        }

        if (deltaMeters >= 2.0) {
          _accumulatedDistanceMeters += deltaMeters;
          _lastRecordedPosition = pos;
        } else {
          _lastRecordedPosition ??= pos;
        }

        final double currentDistanceKm =
            double.parse((_accumulatedDistanceMeters / 1000.0).toStringAsFixed(2));
        final String currentArea =
            'الموقع الفعلي: (${curLat.toStringAsFixed(4)}, ${curLng.toStringAsFixed(4)})';

        onSpeedUpdated?.call(realSpeedKmh, curLat, curLng, currentArea);

        if (!isClosed && state is TripInProgressState) {
          final existingTrip = (state as TripInProgressState).trip;
          List<Map<String, dynamic>> updatedPoints = existingTrip.routePoints;

          if (deltaMeters >= 5.0 || realSpeedKmh > 3.0) {
            updatedPoints = List<Map<String, dynamic>>.from(existingTrip.routePoints)
              ..add({
                'timestamp': DateTime.now().toIso8601String(),
                'latitude': curLat,
                'longitude': curLng,
                'speed_kmh': realSpeedKmh,
                'area': currentArea,
              });

            try {
              await apiClient.post(
                ApiConstants.tripWaypoint(existingTrip.id),
                data: {
                  'latitude': curLat,
                  'longitude': curLng,
                  'speed_kmh': realSpeedKmh,
                  'area': currentArea,
                },
              );
            } catch (_) {}
          }

          final updatedTrip = existingTrip.copyWith(
            currentLat: curLat,
            currentLng: curLng,
            currentArea: currentArea,
            speedKmh: realSpeedKmh,
            distanceKm: currentDistanceKm,
            waypointsCount: updatedPoints.length,
            routePoints: updatedPoints,
          );

          emit(TripInProgressState(
            trip: updatedTrip,
            elapsedSeconds: _elapsedSeconds,
          ));
        }
      });
    } catch (_) {}
  }

  Future<void> endTrip({Function(int todayTrips)? onCompleted}) async {
    _cleanupTracking();

    if (state is! TripInProgressState) return;
    final currentTrip = (state as TripInProgressState).trip;

    emit(const TripLoading(message: 'جاري إنهاء الرحلة وحفظ المسار الفعلي في قاعدة البيانات...'));

    final pos = await _determinePosition();
    final double endLat = pos?.latitude ?? currentTrip.currentLat;
    final double endLng = pos?.longitude ?? currentTrip.currentLng;
    final String endArea = 'نقطة الوصول: (${endLat.toStringAsFixed(4)}, ${endLng.toStringAsFixed(4)})';

    onSpeedUpdated?.call(0.0, endLat, endLng, 'متوقف - انتهت الرحلة');

    final endPayload = {
      'end_latitude': endLat,
      'end_longitude': endLng,
      'end_area': endArea,
      'distance_km': currentTrip.distanceKm,
    };
    final idemKey = 'end-trip-${currentTrip.id}-${_uuid.v4().substring(0, 8)}';

    try {
      final res = await apiClient.post(
        ApiConstants.tripEnd(currentTrip.id),
        data: endPayload,
        idempotencyKey: idemKey,
      );

      final finalTrip = (res.data is Map && res.data['trip'] != null)
          ? TripModel.fromJson(Map<String, dynamic>.from(res.data['trip']))
          : currentTrip.copyWith(status: TripStatus.completed, endedAt: DateTime.now(), endArea: endArea);

      final todayTrips = (res.data is Map && res.data['today_trips'] != null)
          ? int.tryParse(res.data['today_trips'].toString()) ?? 1
          : 1;

      onCompleted?.call(todayTrips);
      emit(TripCompletedState(trip: finalTrip, totalTodayTrips: todayTrips));
    } catch (e) {
      if (e is DioException &&
          (e.type == DioExceptionType.connectionError ||
              e.type == DioExceptionType.connectionTimeout) &&
          offlineQueue != null) {
        await offlineQueue!.enqueueMutation(
          endpoint: ApiConstants.tripEnd(currentTrip.id),
          payload: endPayload,
          idempotencyKey: idemKey,
        );
        final queuedTrip = currentTrip.copyWith(
          status: TripStatus.completed,
          endedAt: DateTime.now(),
          endArea: '$endArea (محفوظ للمزامنة التلقائية)',
        );
        emit(TripCompletedState(trip: queuedTrip, totalTodayTrips: 1));
        return;
      }
      String msg = 'تعذر حفظ إنهاء الرحلة في الخادم، يرجى المحاولة مجدداً';
      if (e is DioException && e.response?.data is Map && e.response?.data['message'] != null) {
        msg = e.response!.data['message'].toString();
      }
      emit(TripError(msg));
    }
  }

  void _cleanupTracking() {
    _tripDurationTimer?.cancel();
    _tripDurationTimer = null;
    _positionSubscription?.cancel();
    _positionSubscription = null;
    _lastRecordedPosition = null;
  }

  void resetToIdle() {
    _cleanupTracking();
    emit(const TripIdle());
  }

  void reset() {
    _cleanupTracking();
    _activeDriverId = null;
    emit(TripInitial());
  }

  @override
  Future<void> close() {
    _cleanupTracking();
    return super.close();
  }
}
