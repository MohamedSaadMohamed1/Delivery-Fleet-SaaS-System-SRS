import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Encrypted token storage using Android EncryptedSharedPreferences & iOS Keychain,
/// with automatic graceful fallback to SharedPreferences on Web or unit tests.
class SecureStorageService {
  static const _accessTokenKey = 'asateel_secure_access_token';
  static const _refreshTokenKey = 'asateel_secure_refresh_token';
  static const _driverCacheKey = 'asateel_cached_driver_profile';

  final FlutterSecureStorage _secureStorage;

  SecureStorageService({FlutterSecureStorage? secureStorage})
      : _secureStorage = secureStorage ?? const FlutterSecureStorage();

  Future<void> saveTokens({
    required String accessToken,
    String? refreshToken,
  }) async {
    try {
      if (!kIsWeb) {
        await _secureStorage.write(key: _accessTokenKey, value: accessToken);
        if (refreshToken != null && refreshToken.isNotEmpty) {
          await _secureStorage.write(key: _refreshTokenKey, value: refreshToken);
        }
        return;
      }
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_accessTokenKey, accessToken);
    if (refreshToken != null && refreshToken.isNotEmpty) {
      await prefs.setString(_refreshTokenKey, refreshToken);
    }
  }

  Future<String?> readAccessToken() async {
    try {
      if (!kIsWeb) {
        final v = await _secureStorage.read(key: _accessTokenKey);
        if (v != null && v.isNotEmpty) return v;
      }
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_accessTokenKey) ?? prefs.getString('asateel_auth_token');
  }

  Future<String?> readRefreshToken() async {
    try {
      if (!kIsWeb) {
        final v = await _secureStorage.read(key: _refreshTokenKey);
        if (v != null && v.isNotEmpty) return v;
      }
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_refreshTokenKey);
  }

  Future<void> saveDriverCache(String driverJson) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_driverCacheKey, driverJson);
  }

  Future<String?> readDriverCache() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_driverCacheKey) ?? prefs.getString('asateel_auth_driver');
  }

  Future<void> clearAll() async {
    try {
      if (!kIsWeb) {
        await _secureStorage.delete(key: _accessTokenKey);
        await _secureStorage.delete(key: _refreshTokenKey);
      }
    } catch (_) {}
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_accessTokenKey);
      await prefs.remove(_refreshTokenKey);
      await prefs.remove(_driverCacheKey);
      await prefs.remove('asateel_auth_token');
      await prefs.remove('asateel_auth_driver');
    } catch (_) {}
  }
}
