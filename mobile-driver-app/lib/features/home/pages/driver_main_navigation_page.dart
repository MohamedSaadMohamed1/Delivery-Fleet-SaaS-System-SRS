import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/theme/app_theme.dart';
import '../../custody/cubit/custody_cubit.dart';
import '../../custody/cubit/custody_state.dart';
import '../../custody/pages/custody_inspection_page.dart';
import '../../driver_profile/cubit/driver_cubit.dart';
import '../../driver_profile/cubit/driver_state.dart';
import '../../driver_profile/pages/driver_profile_page.dart';
import '../../incidents/pages/sos_incident_report_page.dart';
import '../../targets/pages/target_tracker_page.dart';
import '../../telemetry/cubit/telemetry_cubit.dart';
import '../../telemetry/cubit/telemetry_state.dart';
import '../../violations/cubit/violation_cubit.dart';
import '../../violations/cubit/violation_state.dart';
import '../../violations/pages/violations_dispute_page.dart';
import '../../wallet/pages/wallet_paystub_page.dart';
import 'driver_dashboard_page.dart';

class DriverMainNavigationPage extends StatefulWidget {
  const DriverMainNavigationPage({super.key});

  @override
  State<DriverMainNavigationPage> createState() => _DriverMainNavigationPageState();
}

class _DriverMainNavigationPageState extends State<DriverMainNavigationPage> {
  int _currentIndex = 0;

  late final List<Widget> _pages = [
    DriverDashboardPage(
      onNavigateToCustody: () => setState(() => _currentIndex = 1),
      onNavigateToTargets: () => setState(() => _currentIndex = 2),
      onNavigateToWallet: () => setState(() => _currentIndex = 3),
    ),
    const CustodyInspectionPage(),
    const TargetTrackerPage(),
    const WalletPaystubPage(),
    const ViolationsDisputePage(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(180),
        child: BlocBuilder<DriverCubit, DriverState>(
          builder: (context, state) {
            final driver = (state is DriverLoaded) ? state.driver : null;
            final isOnline = driver?.isOnline ?? true;

            return Container(
              decoration: const BoxDecoration(
                color: AppColors.surface,
                border: Border(bottom: BorderSide(color: AppColors.borderLight, width: 1)),
                boxShadow: AppColors.softShadow,
              ),
              padding: EdgeInsets.only(
                top: MediaQuery.of(context).padding.top + 8,
                left: 16,
                right: 16,
                bottom: 12,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Top Profile & Status Bar
                  Row(
                    children: [
                      // Avatar with gradient border (Clickable to view Profile)
                      InkWell(
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => const DriverProfilePage()),
                          );
                        },
                        borderRadius: BorderRadius.circular(16),
                        child: Container(
                          width: 46,
                          height: 46,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [AppColors.primaryBlue, AppColors.accentEmerald],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(16),
                          ),
                          padding: const EdgeInsets.all(2),
                          child: Container(
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Center(
                              child: Text(
                                driver?.initials ?? 'س',
                                style: const TextStyle(
                                  color: AppColors.primaryBlue,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 16,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),

                      // Name & Tags
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    driver?.name ?? 'جاري تحميل البيانات...',
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 15,
                                      color: AppColors.textPrimary,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: AppColors.primaryBlueLight,
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: Text(
                                    driver?.id ?? '—',
                                    style: const TextStyle(
                                      color: AppColors.primaryBlue,
                                      fontSize: 10.5,
                                      fontFamily: 'monospace',
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    (driver?.companyName.isNotEmpty == true)
                                        ? '${driver!.companyName} • ${driver.partnerName}'
                                        : (driver?.partnerName ?? 'أسطول خاص مباشر'),
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 11.5, color: AppColors.textSecondary),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                const Text('•', style: TextStyle(color: AppColors.textMuted)),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                                  decoration: BoxDecoration(
                                    color: driver?.tgaStatus == 'SUSPENDED'
                                        ? AppColors.accentRoseLight
                                        : AppColors.accentEmeraldLight,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  child: Text(
                                    driver?.tgaStatus == 'SUSPENDED' ? 'وثيقة منتهية' : 'متوافق TGA',
                                    style: TextStyle(
                                      fontSize: 10,
                                      color: driver?.tgaStatus == 'SUSPENDED'
                                          ? AppColors.accentRose
                                          : AppColors.accentEmerald,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),

                      // Duty Status Switcher Button (Smooth pill with pulse dot)
                      InkWell(
                        onTap: () => context.read<DriverCubit>().toggleDutyStatus(),
                        borderRadius: BorderRadius.circular(20),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: isOnline ? AppColors.accentEmeraldLight : AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: isOnline ? const Color(0xFFA7F3D0) : AppColors.borderLight,
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 8,
                                height: 8,
                                decoration: BoxDecoration(
                                  color: isOnline ? AppColors.accentEmerald : AppColors.textMuted,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                isOnline ? 'متصل للطلبات' : 'غير متصل',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.bold,
                                  color: isOnline ? AppColors.accentEmerald : AppColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),

                  // Active Vehicle Pill Bar (Dynamic Custody State)
                  BlocBuilder<CustodyCubit, CustodyState>(
                    builder: (context, custodyState) {
                      final custodySession = custodyState.session;
                      final hasActiveVehicle = (custodySession.hasActiveCustody &&
                              custodySession.activeVehiclePlate != null &&
                              custodySession.activeVehiclePlate!.isNotEmpty) ||
                          (driver != null &&
                              driver.hasActiveCustody &&
                              driver.vehiclePlate != null &&
                              driver.vehiclePlate!.isNotEmpty);

                      final activePlate = custodySession.hasActiveCustody
                          ? (custodySession.activeVehiclePlate ?? driver?.vehiclePlate ?? '')
                          : (driver?.vehiclePlate ?? '');

                      final activeModel = custodySession.hasActiveCustody
                          ? (custodySession.activeVehicleModel ?? driver?.vehicleModel ?? 'مركبة معتمدة')
                          : (driver?.vehicleModel ?? 'مركبة معتمدة');

                      return Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                        decoration: BoxDecoration(
                          color: hasActiveVehicle ? AppColors.surfaceSubtle : const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: hasActiveVehicle ? AppColors.borderLight : const Color(0xFFE2E8F0),
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  hasActiveVehicle
                                      ? (custodySession.isMotorcycle
                                          ? Icons.two_wheeler_rounded
                                          : Icons.directions_car_rounded)
                                      : Icons.car_rental_outlined,
                                  size: 16,
                                  color: hasActiveVehicle ? AppColors.primaryBlue : AppColors.textMuted,
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  hasActiveVehicle ? 'المركبة الحالية:' : 'العهدة الحالية:',
                                  style: const TextStyle(fontSize: 11.5, color: AppColors.textSecondary),
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  hasActiveVehicle
                                      ? activeModel
                                      : 'لا توجد مركبة مستلمة (الذمة خالية)',
                                  style: TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 11.5,
                                    color: hasActiveVehicle ? AppColors.textPrimary : const Color(0xFF64748B),
                                  ),
                                ),
                              ],
                            ),
                            if (hasActiveVehicle)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(6),
                                  border: Border.all(color: AppColors.borderLight),
                                  boxShadow: const [
                                    BoxShadow(
                                      color: Color(0x08000000),
                                      blurRadius: 4,
                                      offset: Offset(0, 1),
                                    ),
                                  ],
                                ),
                                child: Text(
                                  activePlate,
                                  style: const TextStyle(
                                    color: AppColors.textPrimary,
                                    fontWeight: FontWeight.bold,
                                    fontSize: 11,
                                    fontFamily: 'monospace',
                                  ),
                                ),
                              )
                            else
                              InkWell(
                                onTap: () => setState(() => _currentIndex = 1),
                                borderRadius: BorderRadius.circular(6),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: AppColors.primaryBlueLight,
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: const Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(Icons.add_circle_outline_rounded, size: 12, color: AppColors.primaryBlue),
                                      SizedBox(width: 4),
                                      Text(
                                        'استلام عهدة',
                                        style: TextStyle(
                                          color: AppColors.primaryBlue,
                                          fontWeight: FontWeight.bold,
                                          fontSize: 10.5,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                          ],
                        ),
                      );
                    },
                  ),

                  // Live Phone Battery & GPS Telemetry HUD Strip + Dynamic Overspeed Guard (v2.0)
                  BlocBuilder<CustodyCubit, CustodyState>(
                    builder: (context, custodyState) {
                      final speedLimit = custodyState.session.overspeedLimitKmh;
                      return BlocBuilder<TelemetryCubit, TelemetryState>(
                        builder: (context, telemState) {
                          final t = telemState.telemetry;
                          final isOverspeed = t.speedKmh > speedLimit;
                          if (isOverspeed) {
                            HapticFeedback.heavyImpact();
                            SystemSound.play(SystemSoundType.alert);
                          }
                          final isLow = t.batteryLevel < 20;
                          final battColor = isLow
                              ? AppColors.accentRose
                              : (t.batteryLevel < 50 ? AppColors.accentAmber : AppColors.accentEmerald);
                          final battIcon = t.isCharging
                              ? Icons.battery_charging_full_rounded
                              : (isLow ? Icons.battery_alert_rounded : Icons.battery_std_rounded);

                          return Container(
                            margin: const EdgeInsets.only(top: 8),
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: isOverspeed ? const Color(0xFF991B1B) : AppColors.surfaceElevated,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: isOverspeed ? const Color(0xFFDC2626) : AppColors.borderLight,
                              ),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                if (isOverspeed)
                                  Expanded(
                                    child: Row(
                                      children: [
                                        const Icon(Icons.warning_rounded, size: 16, color: Colors.amberAccent),
                                        const SizedBox(width: 6),
                                        Expanded(
                                          child: Text(
                                            'تحذير تجاوز السرعة! ${t.speedKmh.round()} كم/س (الحد الأقصى $speedLimit كم/س)',
                                            style: const TextStyle(
                                              fontSize: 11,
                                              fontWeight: FontWeight.w900,
                                              color: Colors.white,
                                            ),
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      ],
                                    ),
                                  )
                                else ...[
                                  Row(
                                    children: [
                                      Icon(battIcon, size: 15, color: battColor),
                                      const SizedBox(width: 4),
                                      Text(
                                        '${t.batteryLevel}%${t.isCharging ? " ⚡" : ""}',
                                        style: TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.bold,
                                          fontFamily: 'monospace',
                                          color: battColor,
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      Container(width: 1, height: 10, color: AppColors.borderLight),
                                      const SizedBox(width: 8),
                                      const Icon(Icons.network_cell_rounded, size: 14, color: AppColors.primaryBlue),
                                      const SizedBox(width: 4),
                                      Text(
                                        t.networkType,
                                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppColors.primaryBlue),
                                      ),
                                    ],
                                  ),
                                  Row(
                                    children: [
                                      const Icon(Icons.speed_rounded, size: 14, color: AppColors.textSecondary),
                                      const SizedBox(width: 4),
                                      Text(
                                        '${t.speedKmh.round()}/$speedLimit كم/س',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.bold,
                                          fontFamily: 'monospace',
                                          color: AppColors.textPrimary,
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      Container(
                                        width: 6,
                                        height: 6,
                                        decoration: const BoxDecoration(
                                          color: AppColors.accentEmerald,
                                          shape: BoxShape.circle,
                                        ),
                                      ),
                                      const SizedBox(width: 4),
                                      const Text(
                                        'بث الرادار حي',
                                        style: TextStyle(
                                          fontSize: 10,
                                          color: AppColors.accentEmerald,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ],
                            ),
                          );
                        },
                      );
                    },
                  ),
                ],
              ),
            );
          },
        ),
      ),
      body: SafeArea(
        top: false,
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 250),
          child: _pages[_currentIndex],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'asateel_sos_fab',
        onPressed: () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const SosIncidentReportPage()),
          );
        },
        backgroundColor: const Color(0xFFDC2626),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.sos_rounded, size: 20),
        label: const Text('طوارئ / حادث', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold)),
      ),
      bottomNavigationBar: BlocBuilder<ViolationCubit, ViolationState>(
        builder: (context, vioState) {
          int vioCount = 0;
          if (vioState is ViolationLoaded) vioCount = vioState.violations.length;
          if (vioState is DisputeSubmittedSuccess) vioCount = vioState.violations.length;

          return Container(
            decoration: const BoxDecoration(
              color: AppColors.surface,
              border: Border(top: BorderSide(color: AppColors.borderLight, width: 1)),
              boxShadow: [
                BoxShadow(
                  color: Color(0x0A0F172A),
                  blurRadius: 16,
                  offset: Offset(0, -4),
                ),
              ],
            ),
            child: NavigationBar(
              selectedIndex: _currentIndex,
              onDestinationSelected: (idx) => setState(() => _currentIndex = idx),
              backgroundColor: AppColors.surface,
              indicatorColor: AppColors.primaryBlueLight,
              elevation: 0,
              labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
              destinations: [
                const NavigationDestination(
                  icon: Icon(Icons.home_outlined, color: AppColors.textMuted),
                  selectedIcon: Icon(Icons.home_rounded, color: AppColors.primaryBlue),
                  label: 'الرئيسية',
                ),
                const NavigationDestination(
                  icon: Icon(Icons.fact_check_outlined, color: AppColors.textMuted),
                  selectedIcon: Icon(Icons.fact_check_rounded, color: AppColors.primaryBlue),
                  label: 'العهدة',
                ),
                const NavigationDestination(
                  icon: Icon(Icons.trending_up_rounded, color: AppColors.textMuted),
                  selectedIcon: Icon(Icons.trending_up_rounded, color: AppColors.primaryBlue),
                  label: 'التارجت',
                ),
                const NavigationDestination(
                  icon: Icon(Icons.account_balance_wallet_outlined, color: AppColors.textMuted),
                  selectedIcon: Icon(Icons.account_balance_wallet_rounded, color: AppColors.primaryBlue),
                  label: 'المحفظة',
                ),
                NavigationDestination(
                  icon: vioCount > 0
                      ? Badge(
                          label: Text('$vioCount'),
                          backgroundColor: AppColors.accentRose,
                          child: const Icon(Icons.warning_amber_rounded, color: AppColors.textMuted),
                        )
                      : const Icon(Icons.warning_amber_rounded, color: AppColors.textMuted),
                  selectedIcon: vioCount > 0
                      ? Badge(
                          label: Text('$vioCount'),
                          backgroundColor: AppColors.accentRose,
                          child: const Icon(Icons.warning_rounded, color: AppColors.accentRose),
                        )
                      : const Icon(Icons.warning_rounded, color: AppColors.primaryBlue),
                  label: 'المخالفات',
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
