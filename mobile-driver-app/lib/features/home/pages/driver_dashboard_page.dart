import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/custom_card.dart';
import '../../custody/cubit/custody_cubit.dart';
import '../../custody/cubit/custody_state.dart';
import '../../driver_profile/cubit/driver_cubit.dart';
import '../../driver_profile/cubit/driver_state.dart';
import '../../driver_profile/pages/driver_profile_page.dart';
import '../../targets/cubit/target_cubit.dart';
import '../../targets/cubit/target_state.dart';
import '../../trips/cubit/trip_cubit.dart';
import '../../trips/cubit/trip_state.dart';
import '../../trips/models/trip_model.dart';

class DriverDashboardPage extends StatelessWidget {
  final VoidCallback onNavigateToCustody;
  final VoidCallback onNavigateToTargets;
  final VoidCallback onNavigateToWallet;

  const DriverDashboardPage({
    super.key,
    required this.onNavigateToCustody,
    required this.onNavigateToTargets,
    required this.onNavigateToWallet,
  });

  String _formatElapsed(int sec) {
    final m = (sec ~/ 60).toString().padLeft(2, '0');
    final s = (sec % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<DriverCubit, DriverState>(
      builder: (context, driverState) {
        return BlocBuilder<CustodyCubit, CustodyState>(
          builder: (context, custodyState) {
            final isCustodyComplete = custodyState.session.isInspectionComplete;

            return BlocBuilder<TargetCubit, TargetState>(
              builder: (context, targetState) {
                final driver = (driverState is DriverLoaded) ? driverState.driver : null;
                final todayTripsCount = (targetState is TargetLoaded)
                    ? targetState.target.todayCompletedOrders
                    : (driver?.todayOrders ?? 0);
                final remainingToday = (targetState is TargetLoaded)
                    ? targetState.target.remainingForToday
                    : 0;
                final slaRateText = '${(driver?.slaRate ?? 100.0).toStringAsFixed(1)}%';

                return ListView(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  physics: const BouncingScrollPhysics(),
                  children: [
                    // Redlock Guard Card (Active / Safe)
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: isCustodyComplete
                            ? AppColors.accentEmeraldLight
                            : AppColors.accentAmberLight,
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                          color: isCustodyComplete
                              ? const Color(0xFFA7F3D0)
                              : const Color(0xFFFDE68A),
                        ),
                      ),
                      child: Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: isCustodyComplete
                                  ? AppColors.accentEmerald
                                  : AppColors.accentAmber,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              isCustodyComplete
                                  ? Icons.verified_user_rounded
                                  : Icons.lock_clock_rounded,
                              color: Colors.white,
                              size: 18,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  isCustodyComplete
                                      ? 'محضر العهدة موثق بالكامل - الوردية نشطة'
                                      : 'قفل الوردية الرقمي نشط (Redlock FR-3.2)',
                                  style: TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 12.5,
                                    color: isCustodyComplete
                                        ? AppColors.accentEmerald
                                        : const Color(0xFF92400E),
                                  ),
                                ),
                                Text(
                                  isCustodyComplete
                                      ? 'تم توثيق الصور الأربعة والعداد (${custodyState.session.odometerKm} كم)'
                                      : 'أكمل تصوير الأربع جهات والتوقيع الإلكتروني لتفعيل كامل الصلاحيات',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: isCustodyComplete
                                        ? const Color(0xFF065F46)
                                        : const Color(0xFF78350F),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          if (!isCustodyComplete)
                            TextButton(
                              onPressed: onNavigateToCustody,
                              style: TextButton.styleFrom(
                                backgroundColor: AppColors.accentAmber,
                                foregroundColor: Colors.white,
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              ),
                              child: const Text('فحص الآن', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Active Custody Vehicle & Fuel/KM Summary Card
                    if (custodyState.session.hasActiveCustody)
                      Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceElevated,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: AppColors.borderLight),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.all(8),
                                      decoration: BoxDecoration(
                                        color: AppColors.primaryBlueLight,
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      child: const Icon(Icons.directions_car_rounded, color: AppColors.primaryBlue, size: 20),
                                    ),
                                    const SizedBox(width: 10),
                                    Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          custodyState.session.vehicleModel.isNotEmpty
                                              ? custodyState.session.vehicleModel
                                              : 'المركبة المسلمة بالعهدة',
                                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.textPrimary),
                                        ),
                                        Text(
                                          custodyState.session.vehiclePlate,
                                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, fontFamily: 'monospace', color: AppColors.textSecondary),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                                TextButton.icon(
                                  onPressed: onNavigateToCustody,
                                  icon: const Icon(Icons.assignment_return_rounded, size: 14),
                                  label: const Text('تسليم العهدة'),
                                  style: TextButton.styleFrom(
                                    backgroundColor: const Color(0xFFFEF3C7),
                                    foregroundColor: const Color(0xFFB45309),
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                    textStyle: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                                  ),
                                ),
                              ],
                            ),
                            const Divider(height: 20),
                            Row(
                              children: [
                                Expanded(
                                  child: Row(
                                    children: [
                                      const Icon(Icons.speed_rounded, size: 18, color: AppColors.primaryBlue),
                                      const SizedBox(width: 8),
                                      Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          const Text('العداد الحالي', style: TextStyle(fontSize: 10, color: AppColors.textMuted)),
                                          Text(
                                            '${custodyState.session.odometerKm} كم',
                                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, fontFamily: 'monospace', color: AppColors.textPrimary),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                Expanded(
                                  child: Row(
                                    children: [
                                      const Icon(Icons.local_gas_station_rounded, size: 18, color: AppColors.accentEmerald),
                                      const SizedBox(width: 8),
                                      Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          const Text('مستوى الوقود', style: TextStyle(fontSize: 10, color: AppColors.textMuted)),
                                          Text(
                                            '${(custodyState.session.fuelPercentage * 100).round()}%',
                                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, fontFamily: 'monospace', color: AppColors.textPrimary),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      )
                    else
                      Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.car_rental_rounded, color: AppColors.textMuted, size: 24),
                            const SizedBox(width: 12),
                            const Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'الذمة خالية من العهدة حالياً',
                                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppColors.textPrimary),
                                  ),
                                  Text(
                                    'لا توجد سيارة بعهدتك، استلم مركبة لبدء العمل',
                                    style: TextStyle(fontSize: 10.5, color: AppColors.textMuted),
                                  ),
                                ],
                              ),
                            ),
                            ElevatedButton(
                              onPressed: onNavigateToCustody,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppColors.primaryBlue,
                                foregroundColor: Colors.white,
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              ),
                              child: const Text('استلام عهدة', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                            ),
                          ],
                        ),
                      ),

                    // Today's Performance KPI Strip (2 Columns: رحلات اليوم ونسبة الالتزام)
                    Row(
                      children: [
                        _buildKpiCard(
                          title: 'رحلات اليوم',
                          value: '$todayTripsCount',
                          unit: 'رحلة',
                          icon: Icons.alt_route_rounded,
                          color: AppColors.primaryBlue,
                          bgColor: AppColors.primaryBlueLight,
                          onTap: onNavigateToTargets,
                        ),
                        const SizedBox(width: 12),
                        _buildKpiCard(
                          title: 'نسبة الالتزام',
                          value: slaRateText,
                          unit: 'ممتاز',
                          icon: Icons.military_tech_rounded,
                          color: AppColors.accentViolet,
                          bgColor: AppColors.accentVioletLight,
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(builder: (_) => const DriverProfilePage()),
                            );
                          },
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    // TRIP EXECUTION & ROUTE RECORDING CARD
                    BlocConsumer<TripCubit, TripState>(
                      listener: (context, tripState) {
                        if (tripState is TripError) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              backgroundColor: AppColors.accentRose,
                              content: Text(tripState.errorMessage),
                            ),
                          );
                        }
                      },
                      builder: (context, tripState) {
                        if (tripState is TripLoading) {
                          return CustomCard(
                            padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 16),
                            child: Column(
                              children: [
                                const SizedBox(
                                  width: 32,
                                  height: 32,
                                  child: CircularProgressIndicator(strokeWidth: 3),
                                ),
                                const SizedBox(height: 14),
                                Text(
                                  tripState.message,
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                                ),
                              ],
                            ),
                          );
                        }

                        if (tripState is TripAcceptedState) {
                          return _buildTripAcceptedCard(context, tripState.trip);
                        }

                        if (tripState is TripInProgressState) {
                          return _buildTripInProgressCard(context, tripState.trip, tripState.elapsedSeconds);
                        }

                        if (tripState is TripCompletedState) {
                          return _buildTripCompletedCard(context, tripState.trip, tripState.totalTodayTrips);
                        }

                        // Default TripIdle state
                        return _buildTripIdleCard(context, custodyState.session.hasActiveCustody);
                      },
                    ),

                    const SizedBox(height: 16),

                    // Quick Navigation Hub
                    const Text(
                      'الخدمات التشغيلية السريعة',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5, color: AppColors.textPrimary),
                    ),
                    const SizedBox(height: 10),

                    GridView.count(
                      crossAxisCount: 2,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 1.6,
                      children: [
                        _buildShortcutCard(
                          title: 'فحص العهدة',
                          subtitle: 'تسليم واستلام + عداد',
                          icon: Icons.car_rental_rounded,
                          color: AppColors.primaryBlue,
                          bgColor: AppColors.primaryBlueLight,
                          onTap: onNavigateToCustody,
                        ),
                        _buildShortcutCard(
                          title: 'مستهدف الرحلات',
                          subtitle: remainingToday > 0
                              ? 'متبقي $remainingToday رحلات للتارجت'
                              : 'عرض التارجت والحوافز',
                          icon: Icons.stars_rounded,
                          color: AppColors.accentAmber,
                          bgColor: AppColors.accentAmberLight,
                          onTap: onNavigateToTargets,
                        ),
                        _buildShortcutCard(
                          title: 'محفظة الأرباح',
                          subtitle: 'مسير حماية الأجور WPS',
                          icon: Icons.account_balance_wallet_rounded,
                          color: AppColors.accentEmerald,
                          bgColor: AppColors.accentEmeraldLight,
                          onTap: onNavigateToWallet,
                        ),
                        _buildShortcutCard(
                          title: 'الملف والوثائق',
                          subtitle: 'تراخيص TGA والبيانات',
                          icon: Icons.badge_rounded,
                          color: AppColors.accentViolet,
                          bgColor: AppColors.accentVioletLight,
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(builder: (_) => const DriverProfilePage()),
                            );
                          },
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                  ],
                );
              },
            );
          },
        );
      },
    );
  }

  // 1. Idle Card (Ready to receive trip)
  Widget _buildTripIdleCard(BuildContext context, bool hasCustody) {
    return CustomCard(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.primaryBlueLight,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Icon(Icons.near_me_rounded, color: AppColors.primaryBlue, size: 26),
              ),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'نظام إدارة الرحلات الميدانية',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5, color: AppColors.textPrimary),
                    ),
                    SizedBox(height: 2),
                    Text(
                      'أنت متصل بالشبكة وجاهز لاستقبال رحلة جديدة',
                      style: TextStyle(fontSize: 11.5, color: AppColors.textMuted),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: hasCustody ? AppColors.accentEmeraldLight : const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.circle, size: 8, color: hasCustody ? AppColors.accentEmerald : const Color(0xFFB45309)),
                    const SizedBox(width: 5),
                    Text(
                      hasCustody ? 'جاهز' : 'بانتظار العهدة',
                      style: TextStyle(
                        color: hasCustody ? AppColors.accentEmerald : const Color(0xFFB45309),
                        fontWeight: FontWeight.bold,
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            height: 50,
            child: ElevatedButton(
              onPressed: () {
                if (!hasCustody) {
                  showDialog(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                      title: const Row(
                        children: [
                          Icon(Icons.shield_outlined, color: AppColors.accentRose, size: 26),
                          SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'قفل الوردية الميداني (Redlock FR-3.2)',
                              style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                            ),
                          ),
                        ],
                      ),
                      content: const Text(
                        'لا يمكنك استقبال أو تنفيذ أي رحلات جديدة بدون استلام وتوثيق عهدة مركبة معتمدة أولاً وتصوير جهاتها الأربعة.\n\nيرجى التوجه لشاشة فحص العهدة لاستلام مركبتك.',
                        style: TextStyle(fontSize: 12, height: 1.5, color: AppColors.textSecondary),
                      ),
                      actions: [
                        TextButton(
                          onPressed: () => Navigator.pop(ctx),
                          child: const Text('إلغاء'),
                        ),
                        ElevatedButton.icon(
                          onPressed: () {
                            Navigator.pop(ctx);
                            onNavigateToCustody();
                          },
                          icon: const Icon(Icons.car_rental_rounded, size: 16),
                          label: const Text('استلام عهدة الآن', style: TextStyle(fontWeight: FontWeight.bold)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.primaryBlue,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                        ),
                      ],
                    ),
                  );
                  return;
                }
                context.read<TripCubit>().acceptTrip();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: hasCustody ? AppColors.primaryBlue : const Color(0xFF64748B),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                elevation: 2,
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.hail_rounded, size: 22),
                  SizedBox(width: 10),
                  Text(
                    'استقبال رحلة',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // 2. Trip Accepted Card (Waiting to start)
  Widget _buildTripAcceptedCard(BuildContext context, TripModel trip) {
    return CustomCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: AppColors.primaryBlueLight,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.explore_rounded, color: AppColors.primaryBlue, size: 20),
                  ),
                  const SizedBox(width: 10),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'رحلة مسندة #${trip.id}',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                      ),
                      const Text(
                        'تم استقبال الرحلة بنجاح • جاهز للانطلاق',
                        style: TextStyle(fontSize: 11, color: AppColors.accentEmerald, fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.accentEmeraldLight,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '+${trip.fareSar.toStringAsFixed(2)} ر.س',
                  style: const TextStyle(
                    color: AppColors.accentEmerald,
                    fontWeight: FontWeight.bold,
                    fontSize: 12,
                    fontFamily: 'monospace',
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          const Divider(height: 1, color: AppColors.borderLight),
          const SizedBox(height: 14),

          // Start point info
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppColors.borderLight),
            ),
            child: Row(
              children: [
                const Icon(Icons.my_location_rounded, size: 18, color: AppColors.primaryBlue),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'نقطة انطلاق الرحلة',
                        style: TextStyle(fontSize: 10.5, color: AppColors.textMuted, fontWeight: FontWeight.bold),
                      ),
                      Text(
                        trip.startArea,
                        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: AppColors.textPrimary),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: AppColors.primaryBlueLight,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Text('جاهز', style: TextStyle(fontSize: 11, color: AppColors.primaryBlue, fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Action Button: بداية رحلة
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: () {
                context.read<TripCubit>().startTrip();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF2563EB),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                elevation: 2,
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.play_arrow_rounded, size: 24),
                  SizedBox(width: 8),
                  Text(
                    'بداية رحلة',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // 3. Trip In Progress Card (Recording movement route)
  Widget _buildTripInProgressCard(BuildContext context, TripModel trip, int elapsedSeconds) {
    return CustomCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 12,
                    height: 12,
                    decoration: const BoxDecoration(
                      color: Color(0xFFDC2626),
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'رحلة نشطة #${trip.id}',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                      ),
                      const Text(
                        'جاري تسجيل خط السير والتحركات اللحظية في الداتابيز...',
                        style: TextStyle(fontSize: 10.5, color: Color(0xFFDC2626), fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.accentEmeraldLight,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '+${trip.fareSar.toStringAsFixed(2)} ر.س',
                  style: const TextStyle(
                    color: AppColors.accentEmerald,
                    fontWeight: FontWeight.bold,
                    fontSize: 12,
                    fontFamily: 'monospace',
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          const Divider(height: 1, color: AppColors.borderLight),
          const SizedBox(height: 14),

          // Route Trajectory Display (Start -> Current)
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppColors.borderLight),
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    const Icon(Icons.trip_origin_rounded, size: 16, color: AppColors.primaryBlue),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'نقطة الانطلاق: ${trip.startArea}',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
                Padding(
                  padding: const EdgeInsets.only(right: 7),
                  child: Align(
                    alignment: Alignment.centerRight,
                    child: Container(
                      width: 2,
                      height: 16,
                      color: AppColors.accentEmerald.withAlpha(120),
                    ),
                  ),
                ),
                Row(
                  children: [
                    const Icon(Icons.navigation_rounded, size: 16, color: AppColors.accentEmerald),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'الموقع اللحظي: ${trip.currentArea}',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppColors.accentEmerald),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Live Metrics: Distance, Saved Points in DB, Duration
          Row(
            children: [
              Expanded(
                child: _buildMetricTile(
                  label: 'المسافة المقطوعة',
                  value: '${trip.distanceKm.toStringAsFixed(1)} كم',
                  icon: Icons.speed_rounded,
                  color: AppColors.primaryBlue,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _buildMetricTile(
                  label: 'نقاط المسار المحفوظة',
                  value: '${trip.waypointsCount} نقطة',
                  icon: Icons.route_rounded,
                  color: AppColors.accentViolet,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _buildMetricTile(
                  label: 'مدة التحرك',
                  value: _formatElapsed(elapsedSeconds),
                  icon: Icons.timer_rounded,
                  color: AppColors.accentAmber,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // Action Button: انتهاء الرحلة
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: () {
                final driverId = context.read<DriverCubit>().currentDriverId;
                context.read<TripCubit>().endTrip(
                  onCompleted: (todayTrips) {
                    context.read<TargetCubit>().recordCompletedOrder();
                    if (driverId != null && driverId.isNotEmpty) {
                      context.read<TargetCubit>().loadTargets(driverId: driverId);
                      context.read<DriverCubit>().loadDriverProfile(driverId: driverId);
                    }
                  },
                );
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.accentEmerald,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                elevation: 2,
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.check_circle_rounded, size: 20),
                  SizedBox(width: 8),
                  Text(
                    'انتهاء الرحلة',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // 4. Trip Completed Card
  Widget _buildTripCompletedCard(BuildContext context, TripModel trip, int totalTodayTrips) {
    return CustomCard(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: const BoxDecoration(
              color: AppColors.accentEmeraldLight,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.task_alt_rounded, color: AppColors.accentEmerald, size: 36),
          ),
          const SizedBox(height: 12),
          Text(
            'تم إنهاء الرحلة #${trip.id} بنجاح!',
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
          ),
          const SizedBox(height: 4),
          Text(
            'تم حفظ كامل مسار التحركات (${trip.waypointsCount} نقطة تتبع مسجلة ومحفوظة بالداتابيز)',
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
          ),
          const SizedBox(height: 14),

          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                Column(
                  children: [
                    const Text('المسافة الإجمالية', style: TextStyle(fontSize: 11, color: AppColors.textMuted)),
                    Text('${trip.distanceKm.toStringAsFixed(1)} كم', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.primaryBlue)),
                  ],
                ),
                Container(width: 1, height: 28, color: AppColors.borderLight),
                Column(
                  children: [
                    const Text('أتعاب الرحلة', style: TextStyle(fontSize: 11, color: AppColors.textMuted)),
                    Text('+${trip.fareSar.toStringAsFixed(2)} ر.س', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.accentEmerald)),
                  ],
                ),
                Container(width: 1, height: 28, color: AppColors.borderLight),
                Column(
                  children: [
                    const Text('رحلات اليوم', style: TextStyle(fontSize: 11, color: AppColors.textMuted)),
                    Text('$totalTodayTrips رحلة', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.accentViolet)),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: () {
                context.read<TripCubit>().resetToIdle();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryBlue,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.add_road_rounded, size: 20),
                  SizedBox(width: 8),
                  Text('استقبال رحلة جديدة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricTile({
    required String label,
    required String value,
    required IconData icon,
    required Color color,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 13, color: color),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 9.5, color: AppColors.textMuted),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 12,
              fontFamily: 'monospace',
              color: color,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildKpiCard({
    required String title,
    required String value,
    required String unit,
    required IconData icon,
    required Color color,
    required Color bgColor,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.borderLight),
            boxShadow: AppColors.softShadow,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: bgColor,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: color, size: 16),
              ),
              const SizedBox(height: 8),
              Row(
                crossAxisAlignment: CrossAxisAlignment.baseline,
                textBaseline: TextBaseline.alphabetic,
                children: [
                  Text(
                    value,
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      fontFamily: 'monospace',
                      color: color,
                    ),
                  ),
                  const SizedBox(width: 3),
                  Text(
                    unit,
                    style: const TextStyle(fontSize: 10, color: AppColors.textMuted, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 10.5, color: AppColors.textSecondary, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildShortcutCard({
    required String title,
    required String subtitle,
    required IconData icon,
    required Color color,
    required Color bgColor,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.borderLight),
          boxShadow: AppColors.softShadow,
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: bgColor,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppColors.textPrimary),
                  ),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 10, color: AppColors.textMuted),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
