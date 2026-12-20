import 'package:flutter_test/flutter_test.dart';
import 'package:asateel_driver_app/main.dart';
import 'package:asateel_driver_app/core/network/api_client.dart';
import 'package:asateel_driver_app/core/services/telemetry_service.dart';

void main() {
  testWidgets('Asateel driver app smoke test', (WidgetTester tester) async {
    final client = ApiClient();
    final telemetry = TelemetryService(apiClient: client);
    await tester.pumpWidget(AsateelDriverApp(apiClient: client, telemetryService: telemetry));
    expect(find.byType(AsateelDriverApp), findsOneWidget);
  });
}
