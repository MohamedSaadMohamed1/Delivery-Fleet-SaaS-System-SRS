import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'api_constants.dart';

class ApiClient {
  late final Dio dio;
  late final Dio _refreshDio;
  String? _authToken;
  String? _refreshToken;
  bool _isRefreshing = false;

  Future<void> Function(String accessToken, String refreshToken)? onTokensRefreshed;
  VoidCallback? onSessionExpired;

  ApiClient() {
    final baseOptions = BaseOptions(
      baseUrl: ApiConstants.baseUrl,
      connectTimeout: ApiConstants.connectTimeout,
      receiveTimeout: ApiConstants.receiveTimeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Client-App': 'Asateel-Driver-Flutter',
      },
    );

    dio = Dio(baseOptions);
    _refreshDio = Dio(baseOptions);

    dio.interceptors.add(
      QueuedInterceptorsWrapper(
        onRequest: (options, handler) {
          if (_authToken != null && _authToken!.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $_authToken';
          } else {
            options.headers.remove('Authorization');
          }
          handler.next(options);
        },
        onError: (err, handler) async {
          final status = err.response?.statusCode;
          final path = err.requestOptions.path;
          final alreadyRetried = err.requestOptions.extra['_retried'] == true;
          final isAuthRoute = path.contains('/driver/auth/login') ||
              path.contains('/driver/auth/refresh') ||
              path.contains('/driver/auth/verify-otp') ||
              path.contains('/driver/auth/register');

          if (status == 401 && !alreadyRetried && !isAuthRoute) {
            final refreshed = await tryRefreshSession();
            if (refreshed && _authToken != null) {
              try {
                final retryOpts = err.requestOptions;
                retryOpts.extra['_retried'] = true;
                retryOpts.headers['Authorization'] = 'Bearer $_authToken';
                final retryRes = await dio.fetch(retryOpts);
                return handler.resolve(retryRes);
              } catch (_) {
                // Fall through to error
              }
            }
            onSessionExpired?.call();
          }
          handler.next(err);
        },
      ),
    );

    if (kDebugMode) {
      dio.interceptors.add(
        LogInterceptor(
          requestHeader: false,
          requestBody: false,
          responseHeader: false,
          responseBody: false,
          logPrint: (obj) => debugPrint('[API] $obj'),
        ),
      );
    }
  }

  String? get authToken => _authToken;
  String? get refreshToken => _refreshToken;

  void setAuthToken(String? token) {
    _authToken = (token != null && token.trim().isNotEmpty) ? token.trim() : null;
  }

  void setTokens({String? accessToken, String? refreshToken}) {
    setAuthToken(accessToken);
    _refreshToken =
        (refreshToken != null && refreshToken.trim().isNotEmpty) ? refreshToken.trim() : null;
  }

  Future<bool> tryRefreshSession() async {
    if (_isRefreshing) return false;
    final refTok = _refreshToken;
    if (refTok == null || refTok.isEmpty) return false;

    _isRefreshing = true;
    try {
      final res = await _refreshDio.post(
        ApiConstants.driverRefresh,
        data: {'refresh_token': refTok},
      );
      if (res.statusCode == 200 && res.data is Map && res.data['success'] == true) {
        final newAccess = (res.data['access_token'] ?? res.data['token'])?.toString() ?? '';
        final newRefresh = res.data['refresh_token']?.toString() ?? refTok;
        if (newAccess.isNotEmpty) {
          setTokens(accessToken: newAccess, refreshToken: newRefresh);
          if (onTokensRefreshed != null) {
            await onTokensRefreshed!(newAccess, newRefresh);
          }
          return true;
        }
      }
    } catch (_) {
      // Refresh failed or revoked
    } finally {
      _isRefreshing = false;
    }
    return false;
  }

  Future<Response> get(String path, {Map<String, dynamic>? queryParameters}) async {
    return dio.get(path, queryParameters: queryParameters);
  }

  Future<Response> post(
    String path, {
    dynamic data,
    String? idempotencyKey,
  }) async {
    return dio.post(
      path,
      data: data,
      options: idempotencyKey != null && idempotencyKey.isNotEmpty
          ? Options(headers: {'Idempotency-Key': idempotencyKey})
          : null,
    );
  }

  Future<Response> put(
    String path, {
    dynamic data,
    String? idempotencyKey,
  }) async {
    return dio.put(
      path,
      data: data,
      options: idempotencyKey != null && idempotencyKey.isNotEmpty
          ? Options(headers: {'Idempotency-Key': idempotencyKey})
          : null,
    );
  }

  Future<Response> putRawBytes(
    String fullUrl, {
    required List<int> bytes,
    required String contentType,
  }) async {
    return _refreshDio.put(
      fullUrl,
      data: Stream.fromIterable([bytes]),
      options: Options(
        headers: {
          'Content-Type': contentType,
          'Content-Length': bytes.length,
        },
      ),
    );
  }
}
