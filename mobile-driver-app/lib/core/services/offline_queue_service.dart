import 'dart:async';
import 'dart:convert';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';
import '../network/api_client.dart';
import '../network/api_constants.dart';

class QueuedOfflineOperation {
  final String idempotencyKey;
  final String endpoint;
  final Map<String, dynamic> payload;
  final DateTime queuedAt;

  QueuedOfflineOperation({
    required this.idempotencyKey,
    required this.endpoint,
    required this.payload,
    required this.queuedAt,
  });

  Map<String, dynamic> toJson() => {
        'idempotency_key': idempotencyKey,
        'endpoint': endpoint,
        'payload': payload,
        'queued_at': queuedAt.toIso8601String(),
      };

  factory QueuedOfflineOperation.fromJson(Map<String, dynamic> json) {
    return QueuedOfflineOperation(
      idempotencyKey: json['idempotency_key']?.toString() ?? '',
      endpoint: json['endpoint']?.toString() ?? '',
      payload: Map<String, dynamic>.from(json['payload'] ?? const {}),
      queuedAt: DateTime.tryParse(json['queued_at']?.toString() ?? '') ?? DateTime.now(),
    );
  }
}

/// Durable Offline Queue for GPS points & critical field mutations (e.g. endTrip).
/// Auto-flushes queued items with Idempotency-Key when connectivity is restored.
class OfflineQueueService {
  static const _kTelemetryQueueKey = 'asateel_offline_telemetry_points';
  static const _kMutationQueueKey = 'asateel_offline_mutations';
  static const int _maxTelemetryBuffer = 200;

  final ApiClient apiClient;
  final Connectivity _connectivity = Connectivity();
  final Uuid _uuid = const Uuid();

  StreamSubscription<List<ConnectivityResult>>? _connSub;
  bool _isFlushing = false;
  bool _isOffline = false;
  final StreamController<bool> _offlineStatusCtrl = StreamController<bool>.broadcast();

  OfflineQueueService({required this.apiClient});

  bool get isOffline => _isOffline;
  Stream<bool> get offlineStream => _offlineStatusCtrl.stream;

  void startMonitoring() {
    _connSub?.cancel();
    _connSub = _connectivity.onConnectivityChanged.listen((results) {
      final nowOffline = results.isEmpty || results.every((r) => r == ConnectivityResult.none);
      if (nowOffline != _isOffline) {
        _isOffline = nowOffline;
        _offlineStatusCtrl.add(_isOffline);
      }
      if (!nowOffline) {
        flushAll();
      }
    });
  }

  Future<void> enqueueTelemetryPoint(Map<String, dynamic> point) async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_kTelemetryQueueKey);
    final List<dynamic> list = raw != null ? (jsonDecode(raw) as List<dynamic>) : [];
    list.add(point);
    if (list.length > _maxTelemetryBuffer) {
      list.removeRange(0, list.length - _maxTelemetryBuffer);
    }
    await prefs.setString(_kTelemetryQueueKey, jsonEncode(list));
  }

  Future<void> enqueueMutation({
    required String endpoint,
    required Map<String, dynamic> payload,
    String? idempotencyKey,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_kMutationQueueKey);
    final List<dynamic> list = raw != null ? (jsonDecode(raw) as List<dynamic>) : [];
    final op = QueuedOfflineOperation(
      idempotencyKey: idempotencyKey ?? _uuid.v4(),
      endpoint: endpoint,
      payload: payload,
      queuedAt: DateTime.now(),
    );
    list.add(op.toJson());
    await prefs.setString(_kMutationQueueKey, jsonEncode(list));
  }

  Future<int> pendingCount() async {
    final prefs = await SharedPreferences.getInstance();
    final tRaw = prefs.getString(_kTelemetryQueueKey);
    final mRaw = prefs.getString(_kMutationQueueKey);
    final tLen = tRaw != null ? (jsonDecode(tRaw) as List).length : 0;
    final mLen = mRaw != null ? (jsonDecode(mRaw) as List).length : 0;
    return tLen + mLen;
  }

  Future<void> flushAll() async {
    if (_isFlushing || apiClient.authToken == null) return;
    _isFlushing = true;
    try {
      final prefs = await SharedPreferences.getInstance();

      // 1. Flush buffered GPS waypoints in one batch POST
      final tRaw = prefs.getString(_kTelemetryQueueKey);
      if (tRaw != null) {
        final points = (jsonDecode(tRaw) as List<dynamic>)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
        if (points.isNotEmpty) {
          try {
            await apiClient.post(
              ApiConstants.telemetryBatch,
              data: {'points': points},
            );
            await prefs.remove(_kTelemetryQueueKey);
          } catch (_) {
            // Keep buffered for next reconnect
          }
        }
      }

      // 2. Flush queued critical mutations with their original Idempotency-Key
      final mRaw = prefs.getString(_kMutationQueueKey);
      if (mRaw != null) {
        final ops = (jsonDecode(mRaw) as List<dynamic>)
            .whereType<Map>()
            .map((e) => QueuedOfflineOperation.fromJson(Map<String, dynamic>.from(e)))
            .toList();
        final remaining = <Map<String, dynamic>>[];
        for (final op in ops) {
          try {
            await apiClient.post(
              op.endpoint,
              data: op.payload,
              idempotencyKey: op.idempotencyKey,
            );
          } catch (_) {
            remaining.add(op.toJson());
          }
        }
        if (remaining.isEmpty) {
          await prefs.remove(_kMutationQueueKey);
        } else {
          await prefs.setString(_kMutationQueueKey, jsonEncode(remaining));
        }
      }
    } finally {
      _isFlushing = false;
    }
  }

  void dispose() {
    _connSub?.cancel();
    _offlineStatusCtrl.close();
  }
}
