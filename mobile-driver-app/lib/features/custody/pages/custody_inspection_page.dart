import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:image_picker/image_picker.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/custom_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../cubit/custody_cubit.dart';
import '../cubit/custody_state.dart';
import '../models/custody_session_model.dart';
import '../widgets/digital_signature_pad.dart';
import '../widgets/inspection_side_card.dart';
import '../../driver_profile/cubit/driver_cubit.dart';

class CustodyInspectionPage extends StatelessWidget {
  const CustodyInspectionPage({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<CustodyCubit, CustodyState>(
      listener: (context, state) {
        if (state is CustodySubmissionSuccess) {
          if (state.session.sessionType == CustodySessionType.checkoutShiftStart) {
            context.read<DriverCubit>().updateCustodyStatus(
              hasActive: true,
              plate: state.session.vehiclePlate,
              model: state.session.vehicleModel,
            );
          } else {
            context.read<DriverCubit>().updateCustodyStatus(hasActive: false);
          }

          if (state.handoverSummary != null) {
            _showHandoverSummaryDialog(
              context,
              state.handoverSummary!,
              state.referenceNumber,
            );
          } else {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                backgroundColor: AppColors.accentEmerald,
                behavior: SnackBarBehavior.floating,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                content: Row(
                  children: [
                    const Icon(Icons.verified_rounded, color: Colors.white),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        '${state.successMessage}\nرقم المحضر: ${state.referenceNumber}',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                      ),
                    ),
                  ],
                ),
              ),
            );
          }
        } else if (state is CustodySubmissionFailure) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              backgroundColor: AppColors.accentRose,
              behavior: SnackBarBehavior.floating,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              content: Text(
                state.error,
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
            ),
          );
        }
      },
      builder: (context, state) {
        final session = state.session;
        final cubit = context.read<CustodyCubit>();
        final hasActive = session.hasActiveCustody;
        final hasVehicleSelected = hasActive || session.vehiclePlate.trim().isNotEmpty;

        return ListView(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          physics: const BouncingScrollPhysics(),
          children: [
            // Top Custody Status Banner
            if (hasActive)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFFCD34D), width: 1.5),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.warning_amber_rounded, color: Color(0xFFB45309), size: 28),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'لديك عهدة مركبة نشطة حالياً (إلزامية التسليم)',
                            style: TextStyle(
                              color: Color(0xFF92400E),
                              fontWeight: FontWeight.bold,
                              fontSize: 12.5,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'المركبة الحالية (${session.vehiclePlate}) مسجلة بعهدتك. لا يمكنك استلام مركبة جديدة حتى تسلم هذه المركبة أولاً.',
                            style: const TextStyle(
                              color: Color(0xFF78350F),
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              )
            else
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: AppColors.accentEmeraldLight,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.check_circle_rounded, color: AppColors.accentEmerald, size: 24),
                    SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'الذمة خالية — جاهز لاستلام مركبة جديدة',
                            style: TextStyle(
                              color: AppColors.accentEmerald,
                              fontWeight: FontWeight.bold,
                              fontSize: 12.5,
                            ),
                          ),
                          Text(
                            'اختر إحدى المركبات المسجلة والمتاحة في أسطول شركتك لبدء الوردية',
                            style: TextStyle(
                              color: Color(0xFF065F46),
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 16),

            // Mode Selector: Check-out vs Check-in
            Container(
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: AppColors.surfaceElevated,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.borderLight),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: _SegmentedModeButton(
                      title: 'استلام بداية الوردية',
                      subtitle: 'Check-out',
                      isSelected: session.sessionType == CustodySessionType.checkoutShiftStart,
                      onTap: () {
                        if (hasActive) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              backgroundColor: AppColors.accentRose,
                              behavior: SnackBarBehavior.floating,
                              content: Text(
                                'لا يمكن استلام عهدة جديدة! يوجد لديك عهدة نشطة للمركبة (${session.vehiclePlate}). يجب إتمام تسليمها أولاً.',
                                style: const TextStyle(fontWeight: FontWeight.bold),
                              ),
                            ),
                          );
                          return;
                        }
                        cubit.setSessionType(CustodySessionType.checkoutShiftStart);
                      },
                    ),
                  ),
                  const SizedBox(width: 4),
                  Expanded(
                    child: _SegmentedModeButton(
                      title: 'تسليم نهاية الوردية',
                      subtitle: 'Check-in',
                      isSelected: session.sessionType == CustodySessionType.checkinShiftEnd,
                      onTap: () => cubit.setSessionType(CustodySessionType.checkinShiftEnd),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Vehicle Information Card (Dynamic & Editable)
            CustomCard(
              padding: const EdgeInsets.all(16),
              child: hasActive || session.vehiclePlate.trim().isNotEmpty
                  ? Row(
                      children: [
                        Container(
                          width: 52,
                          height: 52,
                          decoration: BoxDecoration(
                            color: hasActive ? const Color(0xFFFEF3C7) : AppColors.primaryBlueLight,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: hasActive ? const Color(0xFFFCD34D) : const Color(0xFFBFDBFE),
                            ),
                          ),
                          child: Icon(
                            Icons.directions_car_filled_rounded,
                            color: hasActive ? const Color(0xFFB45309) : AppColors.primaryBlue,
                            size: 28,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                session.vehicleModel.isNotEmpty ? session.vehicleModel : 'مركبة محددة للاستلام',
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5, color: AppColors.textPrimary),
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: AppColors.surfaceElevated,
                                      borderRadius: BorderRadius.circular(6),
                                      border: Border.all(color: AppColors.borderLight),
                                    ),
                                    child: Text(
                                      session.vehiclePlate,
                                      style: const TextStyle(
                                        color: AppColors.textPrimary,
                                        fontWeight: FontWeight.bold,
                                        fontFamily: 'monospace',
                                        fontSize: 12,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  StatusBadge(
                                    label: hasActive ? 'عهدة جارية للتسليم' : 'محددة للاستلام',
                                    type: hasActive ? BadgeType.warning : BadgeType.info,
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        // Vehicle Edit Button (Active only when checking out new vehicle)
                        if (!hasActive && session.sessionType == CustodySessionType.checkoutShiftStart)
                          ElevatedButton.icon(
                            onPressed: () => _showVehicleSelectorSheet(context, cubit, session),
                            icon: const Icon(Icons.edit_rounded, size: 14),
                            label: const Text('تغيير'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.primaryBlueLight,
                              foregroundColor: AppColors.primaryBlue,
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              textStyle: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold),
                            ),
                          ),
                      ],
                    )
                  : Row(
                      children: [
                        Container(
                          width: 52,
                          height: 52,
                          decoration: BoxDecoration(
                            color: const Color(0xFFF1F5F9),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: const Color(0xFFCBD5E1)),
                          ),
                          child: const Icon(
                            Icons.car_rental_outlined,
                            color: Color(0xFF64748B),
                            size: 28,
                          ),
                        ),
                        const SizedBox(width: 14),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'لم يتم اختيار مركبة بعد',
                                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                              ),
                              SizedBox(height: 2),
                              Text(
                                'اختر أو أدخل رقم اللوحة والموديل لبدء فحص الاستلام',
                                style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                              ),
                            ],
                          ),
                        ),
                        ElevatedButton.icon(
                          onPressed: () => _showVehicleSelectorSheet(context, cubit, session),
                          icon: const Icon(Icons.add_circle_outline_rounded, size: 16),
                          label: const Text('اختيار مركبة'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.primaryBlue,
                            foregroundColor: Colors.white,
                            elevation: 1,
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            textStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                          ),
                        ),
                      ],
                    ),
            ),
            if (!hasVehicleSelected) ...[
              const SizedBox(height: 16),
              CustomCard(
                padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 20),
                child: Column(
                  children: [
                    Container(
                      width: 64,
                      height: 64,
                      decoration: const BoxDecoration(
                        color: AppColors.primaryBlueLight,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.car_rental_rounded, color: AppColors.primaryBlue, size: 34),
                    ),
                    const SizedBox(height: 16),
                    const Text(
                      'الخطوة الأولى: تحديد المركبة لبدء الاستلام',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppColors.textPrimary),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'أنت لا تحمل عهدة حالياً. اضغط على زر (اختيار مركبة) أعلاه لتحديد السيارة التي ترغب باستلامها أولاً، وسيتم فتح خانات تسجيل الوقود، قراءة العداد، وفحص الـ 4 جهات فوراً.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: AppColors.textMuted, height: 1.5),
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton.icon(
                        onPressed: () => _showVehicleSelectorSheet(context, cubit, session),
                        icon: const Icon(Icons.add_circle_outline_rounded, size: 18),
                        label: const Text('اختيار مركبة مسجلة من الأسطول', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.primaryBlue,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          elevation: 1,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ] else ...[
              const SizedBox(height: 16),

              // Odometer & Fuel Gauges (Interactive)
              Row(
                children: [
                  // Odometer (Clickable to edit)
                  Expanded(
                    child: InkWell(
                      onTap: () => _showOdometerDialog(context, cubit, session.odometerKm),
                      borderRadius: BorderRadius.circular(16),
                      child: CustomCard(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  children: [
                                    Icon(Icons.speed_rounded, size: 16, color: AppColors.primaryBlue),
                                    SizedBox(width: 6),
                                    Text(
                                      'قراءة العداد',
                                      style: TextStyle(fontSize: 11.5, color: AppColors.textSecondary, fontWeight: FontWeight.w600),
                                    ),
                                  ],
                                ),
                                Icon(Icons.edit_note_rounded, size: 16, color: AppColors.primaryBlue),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Text(
                                  session.odometerKm > 0 ? '${session.odometerKm}' : '---',
                                  style: const TextStyle(
                                    fontSize: 22,
                                    fontWeight: FontWeight.bold,
                                    fontFamily: 'monospace',
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                                const SizedBox(width: 4),
                                const Text('KM', style: TextStyle(fontSize: 11, color: AppColors.textMuted, fontWeight: FontWeight.bold)),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              session.odometerKm > 0 ? 'اضغط للتعديل' : 'انقر لتسجيل العداد',
                              style: const TextStyle(fontSize: 9.5, color: AppColors.primaryBlue, fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),

                  // Fuel / Electric Battery SOC Level (Quick Selector)
                  Expanded(
                    child: InkWell(
                      onTap: () => _showFuelSelectorSheet(context, cubit, session.fuelPercentage),
                      borderRadius: BorderRadius.circular(16),
                      child: CustomCard(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  children: [
                                    Icon(
                                      session.isElectric
                                          ? Icons.battery_charging_full_rounded
                                          : Icons.local_gas_station_rounded,
                                      size: 16,
                                      color: session.isLowBatteryElectric
                                          ? AppColors.accentRose
                                          : AppColors.accentEmerald,
                                    ),
                                    const SizedBox(width: 6),
                                    Text(
                                      session.isElectric ? 'شحن البطارية' : 'الوقود',
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        color: AppColors.textSecondary,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ],
                                ),
                                Text(
                                  session.fuelPercentage > 0 ? '${(session.fuelPercentage * 100).round()}%' : '---',
                                  style: TextStyle(
                                    fontWeight: FontWeight.bold,
                                    color: session.isLowBatteryElectric
                                        ? AppColors.accentRose
                                        : AppColors.accentEmerald,
                                    fontSize: 13,
                                    fontFamily: 'monospace',
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(6),
                              child: LinearProgressIndicator(
                                value: session.fuelPercentage.clamp(0.0, 1.0),
                                backgroundColor: const Color(0xFFE2E8F0),
                                valueColor: AlwaysStoppedAnimation(
                                  session.isLowBatteryElectric
                                      ? AppColors.accentRose
                                      : AppColors.accentEmerald,
                                ),
                                minHeight: 8,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              session.isLowBatteryElectric
                                  ? 'شحن منخفض (<15%)!'
                                  : (session.fuelPercentage > 0 ? 'اضغط للتعديل' : 'انقر لتحديد النسبة'),
                              style: TextStyle(
                                fontSize: 9.5,
                                color: session.isLowBatteryElectric
                                    ? AppColors.accentRose
                                    : AppColors.accentEmerald,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              if (session.isLowBatteryElectric) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFFCA5A5), width: 1.5),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.battery_alert_rounded, color: Color(0xFFDC2626), size: 22),
                      SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'تنبيه دراجة كهربائية: مستوى شحن البطارية أقل من 15%! يرجى التوجه لأقرب محطة شحن أو استبدال بطارية معتمدة فوراً.',
                          style: TextStyle(fontSize: 11.5, color: Color(0xFF991B1B), fontWeight: FontWeight.bold, height: 1.4),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 16),

              // Live Shift Telemetry Delta (When returning custody)
              if (session.sessionType == CustodySessionType.checkinShiftEnd && session.initialOdometerKm > 0)
                Container(
                  margin: const EdgeInsets.only(bottom: 16),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFFEFF6FF), Color(0xFFF0FDF4)],
                      begin: Alignment.topRight,
                      end: Alignment.bottomLeft,
                    ),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFBFDBFE)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Expanded(
                            child: Row(
                              children: [
                                Icon(Icons.analytics_rounded, color: AppColors.primaryBlue, size: 18),
                                SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    'حساب استهلاك العهدة الفعلي (مقارنة بالاستلام)',
                                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppColors.textPrimary),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: AppColors.primaryBlueLight,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: const Text('احتساب مباشر', style: TextStyle(fontSize: 10, color: AppColors.primaryBlue, fontWeight: FontWeight.bold)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text('المسافة المقطوعة بالعهدة', style: TextStyle(fontSize: 10.5, color: AppColors.textSecondary, fontWeight: FontWeight.w600)),
                                  const SizedBox(height: 4),
                                  Row(
                                    children: [
                                      Text(
                                        '${session.distanceTraveledKm}',
                                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.primaryBlue, fontFamily: 'monospace'),
                                      ),
                                      const SizedBox(width: 4),
                                      const Text('كم', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppColors.textMuted)),
                                    ],
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    'من ${session.initialOdometerKm} إلى ${session.odometerKm}',
                                    style: const TextStyle(fontSize: 9, color: AppColors.textMuted),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text('نسبة الوقود المستهلكة', style: TextStyle(fontSize: 10.5, color: AppColors.textSecondary, fontWeight: FontWeight.w600)),
                                  const SizedBox(height: 4),
                                  Row(
                                    children: [
                                      Text(
                                        '${(session.fuelConsumedPercentage * 100).round()}%',
                                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.accentEmerald, fontFamily: 'monospace'),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    'من ${(session.initialFuelPercentage * 100).round()}% إلى ${(session.fuelPercentage * 100).round()}%',
                                    style: const TextStyle(fontSize: 9, color: AppColors.textMuted),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

              // 4-Sided Camera Inspection Section
              CustomCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Expanded(
                          child: Row(
                            children: [
                              Icon(Icons.photo_library_rounded, color: AppColors.primaryBlue, size: 18),
                              SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  'التقاط صور حية للمركبة (4 جهات)',
                                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.textPrimary),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 6),
                        StatusBadge(
                          label: '${session.completedPhotosCount} / 4 مكتمل',
                          type: session.completedPhotosCount == 4 ? BadgeType.success : BadgeType.warning,
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    GridView.count(
                      crossAxisCount: 2,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 1.25,
                      children: session.inspectionSides.map((side) {
                        return InspectionSideCard(
                          side: side,
                          onCapture: () => _showPhotoOptions(context, cubit, side.id),
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Server-Driven TGA Safety Checklist & Thermal Box Equipment Selector (v2.0)
              if (session.sessionType == CustodySessionType.checkoutShiftStart &&
                  session.requiredSafetyItems.isNotEmpty) ...[
                CustomCard(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            session.isMotorcycle ? Icons.two_wheeler_rounded : Icons.verified_user_rounded,
                            color: AppColors.primaryBlue,
                            size: 18,
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              session.isMotorcycle
                                  ? 'بوابة سلامة الدراجات النارية (TGA — إلزامية)'
                                  : 'بنود السلامة التشغيلية (وفق سياسة الشركة)',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 12.5,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                            decoration: BoxDecoration(
                              color: session.areSafetyItemsComplete
                                  ? AppColors.accentEmeraldLight
                                  : const Color(0xFFFEF3C7),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              'حد السرعة ${session.overspeedLimitKmh} كم/س',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                                color: session.areSafetyItemsComplete
                                    ? AppColors.accentEmerald
                                    : const Color(0xFFB45309),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      ...session.requiredSafetyItems.map((item) {
                        final isChecked = session.safetyChecklist[item] == true;
                        return CheckboxListTile(
                          value: isChecked,
                          onChanged: (v) => cubit.toggleSafetyItem(item, v == true),
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          activeColor: AppColors.accentEmerald,
                          title: Text(
                            item,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: isChecked ? AppColors.textPrimary : AppColors.textSecondary,
                            ),
                          ),
                        );
                      }),
                      if (session.isMotorcycle) ...[
                        const Divider(height: 16),
                        InkWell(
                          onTap: () => _showEquipmentSelectorSheet(context, cubit, session),
                          borderRadius: BorderRadius.circular(12),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            decoration: BoxDecoration(
                              color: AppColors.surfaceElevated,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: AppColors.borderLight),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  children: [
                                    const Icon(Icons.inventory_2_rounded, size: 16, color: AppColors.primaryBlue),
                                    const SizedBox(width: 8),
                                    Text(
                                      session.equipmentSerial != null
                                          ? 'الصندوق الحراري: ${session.equipmentSerial}'
                                          : 'ربط صندوق حراري معقّم (اختياري / عهدة مستقلة)',
                                      style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold),
                                    ),
                                  ],
                                ),
                                const Icon(Icons.chevron_left_rounded, size: 18, color: AppColors.textMuted),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],

              // Digital Signature
              CustomCard(
                child: DigitalSignaturePad(
                  onSignatureChanged: (hasSigned) => cubit.setSignatureState(hasSigned),
                  onSignatureImageCaptured: (pngBase64) => cubit.setSignatureImage(pngBase64),
                ),
              ),
              const SizedBox(height: 20),

              // Dynamic Action Button (Checks in or checks out)
              SizedBox(
                width: double.infinity,
                height: 54,
                child: ElevatedButton(
                  onPressed: state is CustodySubmitting
                      ? null
                      : () => cubit.submitCustodySession(),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: session.isInspectionComplete
                        ? (session.sessionType == CustodySessionType.checkinShiftEnd
                            ? AppColors.primaryBlue
                            : AppColors.accentEmerald)
                        : const Color(0xFFCBD5E1),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    elevation: session.isInspectionComplete ? 4 : 0,
                  ),
                  child: state is CustodySubmitting
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
                        )
                      : Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              session.isInspectionComplete ? Icons.verified_rounded : Icons.lock_rounded,
                              size: 20,
                            ),
                            const SizedBox(width: 8),
                            Text(
                              session.isInspectionComplete
                                  ? (session.sessionType == CustodySessionType.checkinShiftEnd
                                      ? 'اعتماد تسليم وإخلاء طرف المركبة (${session.vehiclePlate})'
                                      : 'اعتماد استلام المركبة (${session.vehiclePlate}) وتوثيقها بعهدتي')
                                  : 'أكمل تصوير 4 جهات والتوقيع (${session.completedPhotosCount}/4)',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                            ),
                          ],
                        ),
                ),
              ),
            ],
            const SizedBox(height: 30),
          ],
        );
      },
    );
  }

  void _showEquipmentSelectorSheet(
    BuildContext context,
    CustodyCubit cubit,
    CustodySessionModel session,
  ) async {
    final items = await cubit.fetchAvailableEquipment();
    if (!context.mounted) return;
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'اختيار صندوق حراري / معدة معقّمة (FleetEquipment)',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
            ),
            const SizedBox(height: 12),
            if (items.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 16),
                child: Text(
                  'لا توجد صناديق معقّمة متاحة حالياً.',
                  style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                ),
              )
            else
              ...items.map((eq) => ListTile(
                    leading: const Icon(Icons.inventory_2_rounded, color: AppColors.accentEmerald),
                    title: Text('${eq['serial_number']} (${eq['equipment_type']})'),
                    subtitle: const Text('معقّم ومعتمد • جاهز للتسليم', style: TextStyle(fontSize: 11)),
                    trailing: session.equipmentId == eq['id']
                        ? const Icon(Icons.check_circle_rounded, color: AppColors.primaryBlue)
                        : null,
                    onTap: () {
                      cubit.selectEquipment(
                        equipmentId: eq['id']?.toString(),
                        serialNumber: eq['serial_number']?.toString(),
                      );
                      Navigator.of(ctx).pop();
                    },
                  )),
          ],
        ),
      ),
    );
  }

  void _showVehicleSelectorSheet(BuildContext context, CustodyCubit cubit, CustodySessionModel session) async {
    // Fetch ONLY real registered & available vehicles belonging to this company from PostgreSQL
    List<Map<String, dynamic>> availableFleet = [];
    try {
      availableFleet = await cubit.fetchAvailableVehicles();
    } catch (_) {}

    if (!context.mounted) return;

    Map<String, dynamic>? selectedVehicle;
    for (final v in availableFleet) {
      if (v['id'] == session.vehicleId || v['plate'] == session.vehiclePlate) {
        selectedVehicle = v;
        break;
      }
    }
    selectedVehicle ??= availableFleet.isNotEmpty ? availableFleet.first : null;
    String? localError;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          return Padding(
            padding: EdgeInsets.only(
              left: 20,
              right: 20,
              top: 20,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + 24,
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 44,
                      height: 4,
                      decoration: BoxDecoration(
                        color: Colors.grey.shade300,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Row(
                    children: [
                      Icon(Icons.directions_car_rounded, color: AppColors.primaryBlue),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'اختيار مركبة مسجلة من أسطول شركتك',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'وفق سياسة النظام: تُعرض فقط المركبات المسجلة فعلياً في قاعدة بيانات شركتك والمتاحة للاستلام.',
                    style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                  ),
                  const SizedBox(height: 16),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'المركبات المتاحة حالياً بالأسطول:',
                        style: TextStyle(fontSize: 12, color: AppColors.textPrimary, fontWeight: FontWeight.bold),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: availableFleet.isNotEmpty ? AppColors.accentEmeraldLight : const Color(0xFFFEF2F2),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '${availableFleet.length} مركبة متاحة',
                          style: TextStyle(
                            fontSize: 11,
                            color: availableFleet.isNotEmpty ? AppColors.accentEmerald : const Color(0xFFDC2626),
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  if (availableFleet.isNotEmpty)
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: availableFleet.map((item) {
                        final isSelected = selectedVehicle?['id'] == item['id'];
                        return InkWell(
                          onTap: () {
                            setSheetState(() {
                              selectedVehicle = item;
                              localError = null;
                            });
                          },
                          borderRadius: BorderRadius.circular(12),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            decoration: BoxDecoration(
                              color: isSelected ? AppColors.primaryBlueLight : AppColors.surfaceElevated,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: isSelected ? AppColors.primaryBlue : AppColors.borderLight,
                                width: isSelected ? 1.8 : 1.0,
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  isSelected
                                      ? Icons.check_circle_rounded
                                      : ((item['vehicle_type']?.toString() == 'MOTORCYCLE')
                                          ? Icons.two_wheeler_rounded
                                          : Icons.directions_car_filled_outlined),
                                  size: 16,
                                  color: isSelected ? AppColors.primaryBlue : AppColors.textMuted,
                                ),
                                const SizedBox(width: 8),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          '${item['plate']}',
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.bold,
                                            fontFamily: 'monospace',
                                            color: isSelected ? AppColors.primaryBlue : AppColors.textPrimary,
                                          ),
                                        ),
                                        if (item['vehicle_type']?.toString() == 'MOTORCYCLE') ...[
                                          const SizedBox(width: 5),
                                          Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                                            decoration: BoxDecoration(
                                              color: item['power_source'] == 'ELECTRIC'
                                                  ? AppColors.accentEmeraldLight
                                                  : const Color(0xFFEDE9FE),
                                              borderRadius: BorderRadius.circular(5),
                                            ),
                                            child: Text(
                                              item['power_source'] == 'ELECTRIC' ? 'كهربائية ⚡' : 'دراجة 🏍️',
                                              style: TextStyle(
                                                fontSize: 9,
                                                fontWeight: FontWeight.bold,
                                                color: item['power_source'] == 'ELECTRIC'
                                                    ? AppColors.accentEmerald
                                                    : const Color(0xFF6D28D9),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                    Text(
                                      '${item['model']}',
                                      style: const TextStyle(
                                        fontSize: 10.5,
                                        color: AppColors.textSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    )
                  else
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEF2F2),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFFECACA)),
                      ),
                      child: const Column(
                        children: [
                          Icon(Icons.no_crash_outlined, color: Color(0xFFDC2626), size: 32),
                          SizedBox(height: 8),
                          Text(
                            'لا توجد مركبات متاحة مسجلة في شركتك حالياً',
                            textAlign: TextAlign.center,
                            style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF991B1B)),
                          ),
                          SizedBox(height: 4),
                          Text(
                            'يرجى الطلب من مدير التشغيل تسجيل مركبة في شاشة «سجل المركبات» بلوحة التحكم، أو التأكد من إخلاء طرف المركبات قيد الاستخدام.',
                            textAlign: TextAlign.center,
                            style: TextStyle(fontSize: 11, color: Color(0xFFB91C1C), height: 1.45),
                          ),
                        ],
                      ),
                    ),

                  if (localError != null) ...[
                    const SizedBox(height: 12),
                    Text(
                      localError!,
                      style: const TextStyle(color: Color(0xFFDC2626), fontSize: 11.5, fontWeight: FontWeight.bold),
                    ),
                  ],

                  const SizedBox(height: 20),

                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton(
                      onPressed: availableFleet.isEmpty
                          ? () => Navigator.of(ctx).pop()
                          : () {
                              if (selectedVehicle == null) {
                                setSheetState(() {
                                  localError = 'يرجى اختيار مركبة من القائمة المتاحة.';
                                });
                                return;
                              }

                              final vId = selectedVehicle!['id']?.toString() ?? '';
                              final p = selectedVehicle!['plate']?.toString() ?? '';
                              final m = selectedVehicle!['model']?.toString() ?? '';
                              final vType = selectedVehicle!['vehicle_type']?.toString() ?? 'CAR';
                              final pSource = selectedVehicle!['power_source']?.toString() ?? 'PETROL';
                              final specs = selectedVehicle!['specs'] is Map
                                  ? Map<String, dynamic>.from(selectedVehicle!['specs'])
                                  : const <String, dynamic>{};
                              final odo = selectedVehicle!['odometer'];
                              final fuel = selectedVehicle!['fuel'];

                              cubit.updateVehicleInfo(
                                vehicleId: vId,
                                plate: p,
                                model: m,
                                vehicleType: vType,
                                powerSource: pSource,
                                specs: specs,
                              );
                              if (odo is int && odo > 0) {
                                cubit.updateOdometer(odo);
                              }
                              if (fuel is double) {
                                cubit.updateFuelPercentage(fuel);
                              }
                              Navigator.of(ctx).pop();

                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  backgroundColor: AppColors.accentEmerald,
                                  content: Row(
                                    children: [
                                      const Icon(Icons.check_circle_rounded, color: Colors.white, size: 20),
                                      const SizedBox(width: 8),
                                      Expanded(child: Text('تم اختيار المركبة المسجلة: $m ($p)')),
                                    ],
                                  ),
                                ),
                              );
                            },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: availableFleet.isEmpty ? const Color(0xFF64748B) : AppColors.primaryBlue,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: Text(
                        availableFleet.isEmpty ? 'إغلاق' : 'اعتماد المركبة المختارة للاستلام',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  void _showHandoverSummaryDialog(
    BuildContext context,
    Map<String, dynamic> summary,
    String refNo,
  ) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: const Row(
          children: [
            Icon(Icons.verified_rounded, color: AppColors.accentEmerald, size: 28),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'ملخص تسليم وإخلاء طرف العهدة',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
              ),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.surfaceElevated,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.borderLight),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('المسافة المقطوعة بالعهدة:', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                      Text('${summary['distance_traveled_km'] ?? 0} كم', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppColors.primaryBlue, fontFamily: 'monospace')),
                    ],
                  ),
                  const Divider(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('إجمالي استهلاك الوقود:', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                      Text('${summary['fuel_consumed_pct'] ?? 0}%', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppColors.accentEmerald, fontFamily: 'monospace')),
                    ],
                  ),
                  const Divider(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('عداد التسليم النهائي:', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                      Text('${summary['end_odometer'] ?? 0} كم', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, fontFamily: 'monospace')),
                    ],
                  ),
                  const Divider(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('رقم محضر الإخلاء:', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                      Text(refNo, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, fontFamily: 'monospace', color: AppColors.textPrimary)),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            const Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.check_circle_outline_rounded, size: 16, color: AppColors.accentEmerald),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'تم توثيق إخلاء الطرف بقاعدة بيانات أساطيل، وتحديث حالة المركبة كمتاحة في مستودع الأسطول.',
                    style: TextStyle(fontSize: 11, color: Color(0xFF065F46), height: 1.4),
                  ),
                ),
              ],
            ),
          ],
        ),
        actions: [
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () => Navigator.pop(ctx),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryBlue,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
              child: const Text('تم، العودة للرئيسية', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            ),
          ),
        ],
      ),
    );
  }

  void _showOdometerDialog(BuildContext context, CustodyCubit cubit, int currentKm) {
    final odoCtrl = TextEditingController(text: currentKm.toString());
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Row(
          children: [
            Icon(Icons.speed_rounded, color: AppColors.primaryBlue),
            SizedBox(width: 8),
            Text('تعديل قراءة العداد (كم)', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
          ],
        ),
        content: TextField(
          controller: odoCtrl,
          keyboardType: TextInputType.number,
          autofocus: true,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, fontFamily: 'monospace'),
          decoration: InputDecoration(
            suffixText: 'KM',
            filled: true,
            fillColor: AppColors.surfaceElevated,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('إلغاء'),
          ),
          ElevatedButton(
            onPressed: () {
              final val = int.tryParse(odoCtrl.text.trim());
              if (val != null && val > 0) {
                cubit.updateOdometer(val);
              }
              Navigator.pop(ctx);
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primaryBlue,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: const Text('حفظ'),
          ),
        ],
      ),
    );
  }

  void _showFuelSelectorSheet(BuildContext context, CustodyCubit cubit, double currentRatio) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Row(
                children: [
                  Icon(Icons.local_gas_station_rounded, color: AppColors.accentEmerald),
                  SizedBox(width: 8),
                  Text('تحديد مستوى وقود المركبة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                ],
              ),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [0.25, 0.50, 0.75, 1.0].map((ratio) {
                  final pct = (ratio * 100).round();
                  final isSelected = (currentRatio * 100).round() == pct;
                  return InkWell(
                    onTap: () {
                      cubit.updateFuelPercentage(ratio);
                      Navigator.pop(ctx);
                    },
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      decoration: BoxDecoration(
                        color: isSelected ? AppColors.accentEmeraldLight : AppColors.surfaceElevated,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: isSelected ? AppColors.accentEmerald : AppColors.borderLight,
                          width: 1.5,
                        ),
                      ),
                      child: Text(
                        '$pct%',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: isSelected ? AppColors.accentEmerald : AppColors.textPrimary,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }

  void _showPhotoOptions(BuildContext context, CustodyCubit cubit, String sideId) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 44,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'توثيق صورة الفحص الميداني',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'اختر وسيلة التقاط صورة جهة المركبة لرفعها فوراً لخادم أساطيل',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: AppColors.textMuted),
              ),
              const SizedBox(height: 20),
              ListTile(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                tileColor: AppColors.primaryBlueLight.withAlpha(80),
                leading: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: const BoxDecoration(
                    color: AppColors.primaryBlue,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.camera_alt_rounded, color: Colors.white, size: 20),
                ),
                title: const Text(
                  'التقاط بالكاميرا الحية',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
                ),
                subtitle: const Text(
                  'تصوير حي مباشر لجهة المركبة في الميدان',
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  cubit.pickAndUploadSidePhoto(sideId, ImageSource.camera);
                },
              ),
              const SizedBox(height: 10),
              ListTile(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                tileColor: AppColors.accentEmeraldLight.withAlpha(80),
                leading: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: const BoxDecoration(
                    color: AppColors.accentEmerald,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.photo_library_rounded, color: Colors.white, size: 20),
                ),
                title: const Text(
                  'اختيار من ألبوم الصور',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
                ),
                subtitle: const Text(
                  'تحديد صورة مسجلة مسبقاً من الاستوديو',
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  cubit.pickAndUploadSidePhoto(sideId, ImageSource.gallery);
                },
              ),
              const SizedBox(height: 10),
            ],
          ),
        ),
      ),
    );
  }
}

class _SegmentedModeButton extends StatelessWidget {
  final String title;
  final String subtitle;
  final bool isSelected;
  final VoidCallback onTap;

  const _SegmentedModeButton({
    required this.title,
    required this.subtitle,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
          boxShadow: isSelected
              ? const [
                  BoxShadow(
                    color: Color(0x0F000000),
                    blurRadius: 8,
                    offset: Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: Column(
          children: [
            Text(
              title,
              style: TextStyle(
                color: isSelected ? AppColors.primaryBlue : AppColors.textSecondary,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w600,
                fontSize: 12,
              ),
            ),
            Text(
              subtitle,
              style: TextStyle(
                color: isSelected ? AppColors.primaryBlue : AppColors.textMuted,
                fontSize: 10,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
