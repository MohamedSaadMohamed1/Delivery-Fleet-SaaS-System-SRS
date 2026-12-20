import 'package:dio/dio.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_constants.dart';
import '../../../core/services/secure_storage_service.dart';
import '../models/auth_driver_model.dart';
import 'auth_state.dart';

class AuthCubit extends Cubit<AuthState> {
  final ApiClient apiClient;
  final SecureStorageService secureStorage;

  AuthCubit({
    required this.apiClient,
    SecureStorageService? secureStorage,
  })  : secureStorage = secureStorage ?? SecureStorageService(),
        super(const AuthInitial()) {
    apiClient.onTokensRefreshed = (access, refresh) async {
      await this.secureStorage.saveTokens(accessToken: access, refreshToken: refresh);
    };
    apiClient.onSessionExpired = () {
      _forceExpireSession();
    };
  }

  Future<void> _forceExpireSession() async {
    await _clearSession();
    if (!isClosed && state is Authenticated) {
      emit(const Unauthenticated(message: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً'));
    }
  }

  String _extractError(dynamic e, String fallback) {
    if (e is DioException) {
      final serverMsg = e.response?.data is Map ? e.response?.data['message'] : null;
      if (serverMsg != null) {
        return serverMsg is List ? serverMsg.join(' — ') : serverMsg.toString();
      }
      if (e.type == DioExceptionType.connectionTimeout ||
          e.type == DioExceptionType.connectionError) {
        return 'تعذر الاتصال بخادم أساطيل (${ApiConstants.baseUrl}). تأكد من تشغيل الخادم.';
      }
    }
    return fallback;
  }

  /// Check persisted encrypted session on app launch & validate/refresh live against backend
  Future<void> checkSession() async {
    emit(const AuthLoading(message: 'جاري التحقق من الجلسة...'));
    try {
      final accessToken = await secureStorage.readAccessToken();
      final refreshToken = await secureStorage.readRefreshToken();

      if (accessToken != null && accessToken.isNotEmpty) {
        apiClient.setTokens(accessToken: accessToken, refreshToken: refreshToken);
        try {
          final res = await apiClient.get(ApiConstants.driverMe);
          final data = res.data;
          final driverJson = (data is Map && data['driver'] is Map)
              ? Map<String, dynamic>.from(data['driver'])
              : null;
          if (driverJson != null && (driverJson['id']?.toString().isNotEmpty ?? false)) {
            final driver = AuthDriverModel.fromJson(driverJson);
            final activeAccess = apiClient.authToken ?? accessToken;
            final activeRefresh = apiClient.refreshToken ?? refreshToken;
            await _saveSession(activeAccess, activeRefresh, driver);
            emit(Authenticated(driver: driver, token: activeAccess));
            return;
          }
        } on DioException catch (e) {
          if (e.response?.statusCode == 401 || e.response?.statusCode == 404) {
            await _clearSession();
            emit(const Unauthenticated());
            return;
          }
          // Network offline: fall back to cached real driver profile
          final cachedJson = await secureStorage.readDriverCache();
          if (cachedJson != null && cachedJson.isNotEmpty) {
            final driver = AuthDriverModel.fromJsonString(cachedJson);
            if (driver.id.isNotEmpty) {
              emit(Authenticated(driver: driver, token: accessToken));
              return;
            }
          }
        }
      }
      await _clearSession();
      emit(const Unauthenticated());
    } catch (_) {
      await _clearSession();
      emit(const Unauthenticated());
    }
  }

  /// Login with Phone / National ID / Driver Code (+ Password when required)
  Future<void> login({
    required String identifier,
    String? password,
  }) async {
    emit(const AuthLoading(message: 'جاري التحقق من حساب السائق...'));
    try {
      final response = await apiClient.post(
        ApiConstants.driverLogin,
        data: {
          'identifier': identifier.trim(),
          if (password != null && password.isNotEmpty) 'password': password,
        },
      );

      final data = response.data;
      if (data is Map &&
          data['success'] == true &&
          (data['access_token'] != null || data['token'] != null) &&
          data['driver'] != null) {
        final accessToken = (data['access_token'] ?? data['token']).toString();
        final refreshToken = data['refresh_token']?.toString();
        final driver = AuthDriverModel.fromJson(Map<String, dynamic>.from(data['driver']));

        apiClient.setTokens(accessToken: accessToken, refreshToken: refreshToken);
        await _saveSession(accessToken, refreshToken, driver);
        emit(Authenticated(driver: driver, token: accessToken));
      } else {
        emit(AuthErrorState(data?['message']?.toString() ?? 'فشل تسجيل الدخول'));
      }
    } catch (e) {
      emit(AuthErrorState(_extractError(e, 'فشل تسجيل الدخول، تحقق من بيانات السائق المسجّل')));
    }
  }

  /// Register New Driver bound to a real company via Company Code (Tenant ID)
  Future<void> register({
    required String companyCode,
    required String fullName,
    required String phone,
    required String nationalId,
    required String city,
    String? password,
  }) async {
    emit(const AuthLoading(message: 'جاري التحقق من كود الشركة وإنشاء الحساب...'));
    try {
      final response = await apiClient.post(
        ApiConstants.driverRegister,
        data: {
          'company_code': companyCode.trim(),
          'full_name': fullName.trim(),
          'phone': phone.trim(),
          'national_id_iqama': nationalId.trim(),
          'city': city,
          if (password?.isNotEmpty == true) 'password': password,
        },
      );

      final data = response.data;
      if (data is Map && data['success'] == true) {
        final accessToken = (data['access_token'] ?? data['token']).toString();
        final refreshToken = data['refresh_token']?.toString();
        final driver = AuthDriverModel.fromJson(Map<String, dynamic>.from(data['driver']));

        apiClient.setTokens(accessToken: accessToken, refreshToken: refreshToken);
        await _saveSession(accessToken, refreshToken, driver);
        emit(Authenticated(driver: driver, token: accessToken));
      } else {
        emit(AuthErrorState(data?['message']?.toString() ?? 'تعذر إتمام التسجيل'));
      }
    } catch (e) {
      emit(AuthErrorState(_extractError(e, 'يرجى تسجيل حساب السائق أولاً من لوحة تحكم الشركة')));
    }
  }

  /// Send OTP to Phone (Redis + SMS Gateway)
  Future<void> sendOtp({
    required String phone,
    String purpose = 'login',
  }) async {
    emit(const AuthLoading(message: 'جاري إرسال رمز التحقق...'));
    try {
      final response = await apiClient.post(
        ApiConstants.driverSendOtp,
        data: {'phone': phone.trim()},
      );

      final data = response.data;
      if (data is Map && data['success'] == true) {
        emit(AuthOtpSentState(phone: phone, demoOtp: '', purpose: purpose));
      } else {
        emit(AuthErrorState(data?['message']?.toString() ?? 'فشل إرسال الرمز'));
      }
    } catch (e) {
      emit(AuthErrorState(_extractError(e, 'فشل إرسال رمز التحقق')));
    }
  }

  /// Verify OTP and log in with rotatable refresh token
  Future<void> verifyOtp({
    required String phone,
    required String code,
  }) async {
    emit(const AuthLoading(message: 'جاري التحقق من الرمز...'));
    try {
      final response = await apiClient.post(
        ApiConstants.driverVerifyOtp,
        data: {
          'identifier': phone.trim(),
          'phone': phone.trim(),
          'code': code.trim(),
        },
      );

      final data = response.data;
      if (data is Map && data['success'] == true) {
        final accessToken = (data['access_token'] ?? data['token']).toString();
        final refreshToken = data['refresh_token']?.toString();
        final driver = AuthDriverModel.fromJson(Map<String, dynamic>.from(data['driver']));

        apiClient.setTokens(accessToken: accessToken, refreshToken: refreshToken);
        await _saveSession(accessToken, refreshToken, driver);
        emit(Authenticated(driver: driver, token: accessToken));
      } else {
        emit(AuthErrorState(data?['message']?.toString() ?? 'رمز التحقق غير صحيح'));
      }
    } catch (e) {
      emit(AuthErrorState(_extractError(e, 'رمز التحقق غير صحيح، يرجى المحاولة مجدداً')));
    }
  }

  /// Logout, revoke refresh token on backend, and wipe secure storage
  Future<void> logout() async {
    final refTok = apiClient.refreshToken ?? await secureStorage.readRefreshToken();
    try {
      if (apiClient.authToken != null) {
        final payload = <String, dynamic>{};
        if (refTok != null && refTok.isNotEmpty) {
          payload['refresh_token'] = refTok;
        }
        await apiClient.post(
          ApiConstants.driverLogout,
          data: payload,
        );
      }
    } catch (_) {}
    await _clearSession();
    emit(const Unauthenticated(message: 'تم تسجيل الخروج بنجاح'));
  }

  Future<void> _saveSession(
    String accessToken,
    String? refreshToken,
    AuthDriverModel driver,
  ) async {
    await secureStorage.saveTokens(accessToken: accessToken, refreshToken: refreshToken);
    await secureStorage.saveDriverCache(driver.toJsonString());
  }

  Future<void> _clearSession() async {
    apiClient.setTokens(accessToken: null, refreshToken: null);
    await secureStorage.clearAll();
  }
}
