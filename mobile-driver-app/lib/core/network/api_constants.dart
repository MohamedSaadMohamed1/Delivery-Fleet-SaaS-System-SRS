import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';

class ApiConstants {
  /// Optional compile-time override:
  /// flutter run --dart-define=API_BASE_URL=https://app.asateel.sa
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: '');

  /// Automatically targets Docker Production Gateway (:8088):
  /// Android emulator -> http://10.0.2.2:8088
  /// Web / iOS Simulator / Desktop -> http://localhost:8088
  static String get baseUrl {
    if (_envBaseUrl.isNotEmpty) {
      return _envBaseUrl;
    }
    if (kIsWeb) {
      return 'http://localhost:8088';
    }
    try {
      if (Platform.isAndroid) {
        return 'http://10.0.2.2:8088';
      }
    } catch (_) {}
    return 'http://localhost:8088';
  }

  static const Duration connectTimeout = Duration(seconds: 12);
  static const Duration receiveTimeout = Duration(seconds: 15);

  // Auth & Security Endpoints
  static const String driverLogin = '/api/driver/auth/login';
  static const String driverRegister = '/api/driver/auth/register';
  static const String driverSendOtp = '/api/driver/auth/send-otp';
  static const String driverVerifyOtp = '/api/driver/auth/verify-otp';
  static const String driverRefresh = '/api/driver/auth/refresh';
  static const String driverLogout = '/api/driver/auth/logout';
  static const String driverDeviceToken = '/api/driver/device-token';
  static const String driverMe = '/api/driver/auth/me';

  // System & Storage Endpoints
  static const String appConfig = '/api/system/app-config';
  static const String storagePresignUpload = '/api/storage/presign-upload';

  // Fleet, Custody, Violations & Payroll Endpoints
  static const String drivers = '/api/drivers';
  static const String custodyUpload = '/api/custody/upload';
  static const String custodyCheckout = '/api/custody/checkout';
  static const String custodyCheckin = '/api/custody/checkin';
  static const String custodySessions = '/api/custody';
  static String custodyActive(String driverId) => '/api/custody/active/$driverId';
  static const String vehiclesAvailable = '/api/vehicles/available';
  static const String fleetPolicies = '/api/fleet-policies';
  static const String fleetEquipment = '/api/fleet-equipment';
  static const String incidentsReport = '/api/incidents/report';
  static const String incidentsMyDeductions = '/api/incidents/my-deductions';
  static String incidentDispute(String id) => '/api/incidents/$id/dispute';
  static const String violations = '/api/violations';
  static const String violationsDispute = '/api/violations/dispute';
  static const String payroll = '/api/payroll';
  static const String targetProgress = '/api/drivers/targets';

  // Telemetry & Trips
  static const String telemetryBatch = '/api/telemetry/batch';
  static const String tripAccept = '/api/trips/accept';
  static String tripStart(String id) => '/api/trips/$id/start';
  static String tripWaypoint(String id) => '/api/trips/$id/waypoint';
  static String tripEnd(String id) => '/api/trips/$id/end';
  static String tripActive(String driverId) => '/api/trips/active/$driverId';
  static String tripHistory(String driverId) => '/api/trips/driver/$driverId';
}
