import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'core/network/api_client.dart';
import 'core/services/app_version_service.dart';
import 'core/services/offline_queue_service.dart';
import 'core/services/secure_storage_service.dart';
import 'core/services/telemetry_service.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/cubit/auth_cubit.dart';
import 'features/auth/cubit/auth_state.dart';
import 'features/auth/pages/login_page.dart';
import 'features/custody/cubit/custody_cubit.dart';
import 'features/driver_profile/cubit/driver_cubit.dart';
import 'features/home/pages/driver_main_navigation_page.dart';
import 'features/targets/cubit/target_cubit.dart';
import 'features/telemetry/cubit/telemetry_cubit.dart';
import 'features/trips/cubit/trip_cubit.dart';
import 'features/violations/cubit/violation_cubit.dart';
import 'features/wallet/cubit/wallet_cubit.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final apiClient = ApiClient();
  final secureStorage = SecureStorageService();
  final offlineQueue = OfflineQueueService(apiClient: apiClient)..startMonitoring();
  final telemetryService = TelemetryService(apiClient: apiClient, offlineQueue: offlineQueue);
  final versionService = AppVersionService(apiClient: apiClient);

  runApp(
    AsateelDriverApp(
      apiClient: apiClient,
      secureStorage: secureStorage,
      offlineQueue: offlineQueue,
      telemetryService: telemetryService,
      versionService: versionService,
    ),
  );
}

class AsateelDriverApp extends StatelessWidget {
  final ApiClient apiClient;
  final SecureStorageService secureStorage;
  final OfflineQueueService offlineQueue;
  final TelemetryService telemetryService;
  final AppVersionService versionService;

  AsateelDriverApp({
    super.key,
    required this.apiClient,
    required this.telemetryService,
    SecureStorageService? secureStorage,
    OfflineQueueService? offlineQueue,
    AppVersionService? versionService,
  })  : secureStorage = secureStorage ?? SecureStorageService(),
        offlineQueue = offlineQueue ?? OfflineQueueService(apiClient: apiClient),
        versionService = versionService ?? AppVersionService(apiClient: apiClient);

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider<AuthCubit>(
          create: (_) => AuthCubit(apiClient: apiClient, secureStorage: secureStorage)..checkSession(),
        ),
        BlocProvider<DriverCubit>(
          create: (_) => DriverCubit(apiClient: apiClient),
        ),
        BlocProvider<TelemetryCubit>(
          create: (_) => TelemetryCubit(telemetryService: telemetryService),
        ),
        BlocProvider<CustodyCubit>(
          create: (_) => CustodyCubit(apiClient: apiClient),
        ),
        BlocProvider<TripCubit>(
          create: (ctx) {
            final cubit = TripCubit(apiClient: apiClient, offlineQueue: offlineQueue);
            cubit.onSpeedUpdated = (speed, lat, lng, area) {
              ctx.read<TelemetryCubit>().updateLiveTripSpeed(
                isOnTrip: speed > 0,
                speedKmh: speed,
                lat: lat,
                lng: lng,
                area: area,
              );
            };
            return cubit;
          },
        ),
        BlocProvider<TargetCubit>(
          create: (_) => TargetCubit(apiClient: apiClient),
        ),
        BlocProvider<WalletCubit>(
          create: (_) => WalletCubit(apiClient: apiClient),
        ),
        BlocProvider<ViolationCubit>(
          create: (_) => ViolationCubit(apiClient: apiClient),
        ),
      ],
      child: MaterialApp(
        title: 'أساطيل - تطبيق السائق الميداني',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        locale: const Locale('ar'),
        supportedLocales: const [
          Locale('ar'),
          Locale('en'),
        ],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        home: _AuthGate(
          offlineQueue: offlineQueue,
          versionService: versionService,
        ),
      ),
    );
  }
}

class _AuthGate extends StatefulWidget {
  final OfflineQueueService offlineQueue;
  final AppVersionService versionService;

  const _AuthGate({
    required this.offlineQueue,
    required this.versionService,
  });

  @override
  State<_AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends State<_AuthGate> {
  String? _hydratedDriverId;
  AppVersionCheckResult? _versionBlock;

  @override
  void initState() {
    super.initState();
    _checkAppVersion();
  }

  Future<void> _checkAppVersion() async {
    final res = await widget.versionService.checkForUpdates();
    if (!mounted) return;
    if (res.forceUpdateRequired || res.maintenanceMode) {
      setState(() => _versionBlock = res);
    }
  }

  void _syncDriverData(BuildContext context, String driverId) {
    if (driverId.isEmpty || _hydratedDriverId == driverId) return;
    _hydratedDriverId = driverId;
    context.read<DriverCubit>().loadDriverProfile(driverId: driverId);
    context.read<CustodyCubit>().fetchActiveCustody(driverId: driverId);
    context.read<TripCubit>().checkActiveTrip(driverId: driverId);
    context.read<TargetCubit>().loadTargets(driverId: driverId);
    context.read<WalletCubit>().loadWallet(driverId: driverId);
    context.read<ViolationCubit>().loadViolations(driverId: driverId);
    context.read<TelemetryCubit>().startForDriver(driverId);
    widget.offlineQueue.flushAll();
  }

  void _resetAllData(BuildContext context) {
    _hydratedDriverId = null;
    context.read<TelemetryCubit>().stop();
    context.read<DriverCubit>().reset();
    context.read<CustodyCubit>().reset();
    context.read<TripCubit>().reset();
    context.read<TargetCubit>().reset();
    context.read<WalletCubit>().reset();
    context.read<ViolationCubit>().reset();
  }

  @override
  Widget build(BuildContext context) {
    if (_versionBlock != null) {
      final blk = _versionBlock!;
      return Scaffold(
        backgroundColor: const Color(0xFF0F172A),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  blk.maintenanceMode ? Icons.engineering_rounded : Icons.system_update_rounded,
                  size: 64,
                  color: Colors.amberAccent,
                ),
                const SizedBox(height: 18),
                Text(
                  blk.maintenanceMode ? 'صيانة مجدولة للنظام' : 'تحديث إجباري مطلوب',
                  style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 10),
                Text(
                  blk.message,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: Colors.white70, fontSize: 13.5, height: 1.6),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return BlocConsumer<AuthCubit, AuthState>(
      listener: (context, state) {
        if (state is Authenticated) {
          _syncDriverData(context, state.driver.id);
        } else if (state is Unauthenticated) {
          _resetAllData(context);
        }
      },
      builder: (context, state) {
        if (state is Authenticated) {
          if (_hydratedDriverId != state.driver.id) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) _syncDriverData(context, state.driver.id);
            });
          }
          return StreamBuilder<bool>(
            stream: widget.offlineQueue.offlineStream,
            initialData: widget.offlineQueue.isOffline,
            builder: (context, snap) {
              final isOffline = snap.data == true;
              return Column(
                children: [
                  if (isOffline)
                    Material(
                      color: AppColors.accentAmber,
                      child: SafeArea(
                        bottom: false,
                        child: Container(
                          width: double.infinity,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          child: const Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.cloud_off_rounded, size: 15, color: Colors.white),
                              SizedBox(width: 6),
                              Text(
                                'لا يوجد اتصال بالإنترنت — يتم حفظ التتبع والرحلات للمزامنة التلقائية',
                                style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  const Expanded(child: DriverMainNavigationPage()),
                ],
              );
            },
          );
        }
        if (state is AuthLoading && state.message == 'جاري التحقق من الجلسة...') {
          return const Scaffold(
            backgroundColor: Color(0xFF0F172A),
            body: Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  CircularProgressIndicator(color: Colors.white),
                  SizedBox(height: 16),
                  Text(
                    'أساطيل.. جاري فتح الجلسة',
                    style: TextStyle(color: Colors.white, fontSize: 14),
                  ),
                ],
              ),
            ),
          );
        }
        return const LoginPage();
      },
    );
  }
}
