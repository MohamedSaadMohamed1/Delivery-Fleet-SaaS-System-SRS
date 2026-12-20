import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';
import 'package:package_info_plus/package_info_plus.dart';
import '../network/api_client.dart';
import '../network/api_constants.dart';

class AppVersionCheckResult {
  final bool forceUpdateRequired;
  final bool maintenanceMode;
  final String currentVersion;
  final String latestVersion;
  final String message;
  final String storeUrl;

  const AppVersionCheckResult({
    this.forceUpdateRequired = false,
    this.maintenanceMode = false,
    this.currentVersion = '1.0.0',
    this.latestVersion = '1.0.0',
    this.message = '',
    this.storeUrl = '',
  });
}

class AppVersionService {
  final ApiClient apiClient;

  AppVersionService({required this.apiClient});

  static int compareSemVer(String a, String b) {
    final pa = a.split('+').first.split('.').map((s) => int.tryParse(s) ?? 0).toList();
    final pb = b.split('+').first.split('.').map((s) => int.tryParse(s) ?? 0).toList();
    for (int i = 0; i < 3; i++) {
      final va = i < pa.length ? pa[i] : 0;
      final vb = i < pb.length ? pb[i] : 0;
      if (va != vb) return va.compareTo(vb);
    }
    return 0;
  }

  Future<AppVersionCheckResult> checkForUpdates() async {
    try {
      String currentVersion = '1.0.0';
      try {
        final info = await PackageInfo.fromPlatform();
        if (info.version.isNotEmpty) currentVersion = info.version;
      } catch (_) {}

      final res = await apiClient.get(ApiConstants.appConfig);
      if (res.statusCode == 200 && res.data is Map) {
        final data = Map<String, dynamic>.from(res.data);
        final maintenance = data['maintenance_mode'] == true;
        final isIos = !kIsWeb && Platform.isIOS;
        final minVersion = (isIos
                ? data['min_ios_version']
                : data['min_android_version'])
            ?.toString() ??
            '1.0.0';
        final latestVersion = data['latest_version']?.toString() ?? minVersion;
        final storeUrl = (isIos
                ? data['store_url_ios']
                : data['store_url_android'])
            ?.toString() ??
            '';
        final forceUpdate = compareSemVer(currentVersion, minVersion) < 0;

        return AppVersionCheckResult(
          forceUpdateRequired: forceUpdate,
          maintenanceMode: maintenance,
          currentVersion: currentVersion,
          latestVersion: latestVersion,
          message: maintenance
              ? (data['maintenance_message']?.toString() ?? 'النظام في صيانة مجدولة حالياً.')
              : 'يتوفر إصدار جديد ($latestVersion) يحتوي على تحديثات أمان وأداء إلزامية.',
          storeUrl: storeUrl,
        );
      }
    } catch (_) {}
    return const AppVersionCheckResult();
  }
}
