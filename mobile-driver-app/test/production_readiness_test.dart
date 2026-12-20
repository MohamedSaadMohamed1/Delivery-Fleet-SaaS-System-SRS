import 'package:asateel_driver_app/core/network/api_client.dart';
import 'package:asateel_driver_app/core/network/pagination_meta.dart';
import 'package:asateel_driver_app/core/services/app_version_service.dart';
import 'package:asateel_driver_app/core/services/offline_queue_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Production Readiness — Core Services', () {
    test('PaginationMeta parses backend meta envelope accurately', () {
      final meta = PaginationMeta.fromJson({
        'page': 2,
        'limit': 20,
        'total': 55,
        'totalPages': 3,
        'hasNext': true,
        'hasPrev': true,
        'nextCursor': '9912',
      });
      expect(meta.page, 2);
      expect(meta.limit, 20);
      expect(meta.total, 55);
      expect(meta.totalPages, 3);
      expect(meta.hasNext, isTrue);
      expect(meta.hasPrev, isTrue);
      expect(meta.nextCursor, '9912');
    });

    test('AppVersionService compares semantic versions accurately for Force Update', () {
      expect(AppVersionService.compareSemVer('1.0.0', '1.0.0'), 0);
      expect(AppVersionService.compareSemVer('1.0.0', '1.2.0'), lessThan(0));
      expect(AppVersionService.compareSemVer('2.1.0+42', '2.0.9'), greaterThan(0));
      expect(AppVersionService.compareSemVer('1.9.9', '2.0.0'), lessThan(0));
    });

    test('OfflineQueueService persists telemetry points and idempotent mutations locally', () async {
      SharedPreferences.setMockInitialValues({});
      final queue = OfflineQueueService(apiClient: ApiClient());

      expect(await queue.pendingCount(), 0);
      await queue.enqueueTelemetryPoint({'lat': 24.7136, 'lng': 46.6753, 'speed_kmh': 42});
      await queue.enqueueMutation(
        endpoint: '/api/trips/TRP-1/end',
        payload: {'distance_km': 8.5},
        idempotencyKey: 'idem-trip-1',
      );
      expect(await queue.pendingCount(), 2);
      queue.dispose();
    });

    test('ApiClient manages access and refresh tokens cleanly', () {
      final client = ApiClient();
      expect(client.authToken, isNull);
      client.setTokens(accessToken: 'acc-123', refreshToken: 'ref-456');
      expect(client.authToken, 'acc-123');
      expect(client.refreshToken, 'ref-456');
      client.setTokens(accessToken: null, refreshToken: null);
      expect(client.authToken, isNull);
      expect(client.refreshToken, isNull);
    });
  });
}
