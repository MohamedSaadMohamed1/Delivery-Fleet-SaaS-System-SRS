import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/custom_card.dart';
import '../../auth/cubit/auth_cubit.dart';
import '../cubit/driver_cubit.dart';
import '../cubit/driver_state.dart';

class DriverProfilePage extends StatelessWidget {
  const DriverProfilePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text(
          'الملف التعريفي والوثائق',
          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
        centerTitle: true,
        backgroundColor: Colors.white,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_forward_ios_rounded, size: 18),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: BlocBuilder<DriverCubit, DriverState>(
        builder: (context, state) {
          final driver = (state is DriverLoaded) ? state.driver : null;

          return ListView(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            physics: const BouncingScrollPhysics(),
            children: [
              // Hero Profile Card
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
                    begin: Alignment.topRight,
                    end: Alignment.bottomLeft,
                  ),
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x29000000),
                      blurRadius: 18,
                      offset: Offset(0, 6),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    Row(
                      children: [
                        // Large Avatar
                        Container(
                          width: 60,
                          height: 60,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [AppColors.primaryBlue, AppColors.accentEmerald],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          padding: const EdgeInsets.all(2),
                          child: Container(
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(18),
                            ),
                            child: Center(
                              child: Text(
                                driver?.initials ?? 'س',
                                style: const TextStyle(
                                  color: AppColors.primaryBlue,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 20,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                driver?.name ?? 'جاري التحميل...',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Row(
                                children: [
                                  Text(
                                    'رقم السائق: ${driver?.id ?? "—"}',
                                    style: const TextStyle(
                                      color: Color(0xFF94A3B8),
                                      fontSize: 11.5,
                                      fontFamily: 'monospace',
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                    decoration: BoxDecoration(
                                      color: AppColors.accentEmerald.withAlpha(50),
                                      borderRadius: BorderRadius.circular(6),
                                      border: Border.all(color: AppColors.accentEmerald.withAlpha(90)),
                                    ),
                                    child: Text(
                                      driver?.tgaStatus == 'SUSPENDED' ? 'وثيقة منتهية' : 'متوافق TGA ✓',
                                      style: const TextStyle(
                                        color: AppColors.accentEmerald,
                                        fontSize: 10,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    const Divider(height: 1, color: Color(0xFF334155)),
                    const SizedBox(height: 14),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: [
                        _buildProfileStat(
                          title: 'الشركة / القطاع',
                          value: (driver?.companyName.isNotEmpty == true)
                              ? driver!.companyName
                              : (driver?.partnerName ?? '—'),
                        ),
                        Container(width: 1, height: 26, color: const Color(0xFF334155)),
                        _buildProfileStat(title: 'رقم الهوية', value: driver?.nationalId ?? '—'),
                        Container(width: 1, height: 26, color: const Color(0xFF334155)),
                        _buildProfileStat(
                          title: 'تقييم الأداء',
                          value: '★ ${(driver?.rating ?? 5.0).toStringAsFixed(1)}',
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // Official Documents & Compliance Status (TGA Standards — Real PostgreSQL Dates)
              const Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'الوثائق والتراخيص الرسمية',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5, color: AppColors.textPrimary),
                  ),
                  Text(
                    'بيانات قاعدة البيانات (FR-2.3)',
                    style: TextStyle(fontSize: 11, color: AppColors.textMuted, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
              const SizedBox(height: 10),

              CustomCard(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Column(
                  children: [
                    _buildDocumentTile(
                      title: 'الهوية الوطنية / الإقامة',
                      subtitle: (driver?.iqamaExpiryDate?.isNotEmpty == true)
                          ? 'تاريخ الانتهاء المسجّل: ${driver!.iqamaExpiryDate}'
                          : 'لم يتم تسجيل تاريخ انتهاء الإقامة في لوحة التحكم بعد',
                      badge: (driver?.iqamaExpiryDate?.isNotEmpty == true) ? 'مسجلة ✓' : 'غير محددة',
                      isWarning: driver?.iqamaExpiryDate == null || driver!.iqamaExpiryDate!.isEmpty,
                      icon: Icons.badge_rounded,
                    ),
                    const Divider(height: 1, indent: 16, endIndent: 16, color: AppColors.borderLight),
                    _buildDocumentTile(
                      title: 'رخصة القيادة',
                      subtitle: (driver?.licenseExpiryDate?.isNotEmpty == true)
                          ? 'تاريخ الانتهاء المسجّل: ${driver!.licenseExpiryDate}'
                          : 'لم يتم تسجيل تاريخ انتهاء الرخصة في لوحة التحكم بعد',
                      badge: (driver?.licenseExpiryDate?.isNotEmpty == true) ? 'مسجلة ✓' : 'غير محددة',
                      isWarning: driver?.licenseExpiryDate == null || driver!.licenseExpiryDate!.isEmpty,
                      icon: Icons.credit_card_rounded,
                    ),
                    const Divider(height: 1, indent: 16, endIndent: 16, color: AppColors.borderLight),
                    _buildDocumentTile(
                      title: 'بطاقة سائق مهني (TGA وصل)',
                      subtitle: (driver?.tgaCardNumber.isNotEmpty == true)
                          ? 'رقم البطاقة: ${driver!.tgaCardNumber}'
                          : 'مسجل ضمن كوادر الشركة',
                      badge: driver?.docStatus == 'EXPIRED' ? 'تحتاج تحديث' : 'نشطة ✓',
                      isWarning: driver?.docStatus == 'EXPIRED',
                      icon: Icons.verified_user_rounded,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // Assigned Vehicle Information Card
              const Text(
                'بيانات المركبة والعهدة الملحقة',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5, color: AppColors.textPrimary),
              ),
              const SizedBox(height: 10),

              CustomCard(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.directions_car_filled_rounded, color: AppColors.primaryBlue, size: 20),
                            SizedBox(width: 8),
                            Text(
                              'طراز المركبة المعتمدة',
                              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 12.5),
                            ),
                          ],
                        ),
                        Text(
                          driver?.hasActiveCustody == true && driver?.vehicleModel != null
                              ? driver!.vehicleModel!
                              : 'لا توجد عهدة نشطة (الذمة خالية)',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 12.5,
                            color: driver?.hasActiveCustody == true ? AppColors.textPrimary : AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.pin_rounded, color: AppColors.textMuted, size: 18),
                            SizedBox(width: 8),
                            Text('رقم لوحة المركبة', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                          ],
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: AppColors.borderLight),
                          ),
                          child: Text(
                            driver?.hasActiveCustody == true && driver?.vehiclePlate != null
                                ? driver!.vehiclePlate!
                                : 'غير مسندة',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, fontFamily: 'monospace'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.warehouse_rounded, color: AppColors.textMuted, size: 18),
                            SizedBox(width: 8),
                            Text('القطاع التشغيلي', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                          ],
                        ),
                        Text(
                          driver?.partnerName ?? 'أسطول خاص مباشر',
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // Bank & WPS Payout Account
              const Text(
                'الحساب البنكي وحماية الأجور (WPS)',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5, color: AppColors.textPrimary),
              ),
              const SizedBox(height: 10),

              CustomCard(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppColors.accentEmeraldLight,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(Icons.account_balance_rounded, color: AppColors.accentEmerald, size: 24),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            driver?.bankName ?? 'حساب التحويل البنكي (WPS)',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            driver?.ibanMasked ?? 'غير مسجل بعد',
                            style: const TextStyle(
                              fontSize: 12,
                              fontFamily: 'monospace',
                              color: AppColors.textMuted,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.accentEmeraldLight,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'WPS معتمد',
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.accentEmerald),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // Emergency & Dispatcher Support Hotline
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF2F2),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFFECACA)),
                ),
                child: Column(
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.headset_mic_rounded, color: Color(0xFFDC2626), size: 22),
                        SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'غرفة عمليات الأسطول المركزية 24/7',
                                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5, color: Color(0xFF991B1B)),
                              ),
                              Text(
                                'في حالات الحوادث، الأعطال الطارئة أو بلاغات التوصيل الميداني',
                                style: TextStyle(fontSize: 10.5, color: Color(0xFFB91C1C)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      height: 42,
                      child: ElevatedButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              backgroundColor: Color(0xFFDC2626),
                              content: Text('الاتصال بغرفة عمليات أساطيل الميدانية: 920000000'),
                            ),
                          );
                        },
                        icon: const Icon(Icons.phone_in_talk_rounded, size: 16),
                        label: const Text('اتصال فوري بمشرف الحركة (SOS)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFDC2626),
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          elevation: 0,
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      height: 42,
                      child: OutlinedButton.icon(
                        onPressed: () => _confirmLogout(context),
                        icon: const Icon(Icons.logout_rounded, size: 16, color: Color(0xFFDC2626)),
                        label: const Text(
                          'تسجيل الخروج من الحساب',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Color(0xFFDC2626)),
                        ),
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: Color(0xFFFCA5A5)),
                          backgroundColor: const Color(0xFFFEF2F2),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 30),
            ],
          );
        },
      ),
    );
  }

  void _confirmLogout(BuildContext context) {
    showDialog(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.logout_rounded, color: Color(0xFFDC2626), size: 22),
            SizedBox(width: 8),
            Text('تسجيل الخروج', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ],
        ),
        content: const Text(
          'هل أنت متأكد من رغبتك في تسجيل الخروج من تطبيق أساطيل الميداني؟',
          style: TextStyle(fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(),
            child: const Text('إلغاء', style: TextStyle(color: AppColors.textSecondary)),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.of(dialogCtx).pop();
              context.read<AuthCubit>().logout();
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
              foregroundColor: Colors.white,
              elevation: 0,
            ),
            child: const Text('تأكيد الخروج'),
          ),
        ],
      ),
    );
  }

  Widget _buildProfileStat({required String title, required String value}) {
    return Column(
      children: [
        Text(
          value,
          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12),
        ),
        const SizedBox(height: 2),
        Text(
          title,
          style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10.5),
        ),
      ],
    );
  }

  Widget _buildDocumentTile({
    required String title,
    required String subtitle,
    required String badge,
    required bool isWarning,
    required IconData icon,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: isWarning ? AppColors.accentAmberLight : AppColors.primaryBlueLight,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              icon,
              size: 20,
              color: isWarning ? AppColors.accentAmber : AppColors.primaryBlue,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5),
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: const TextStyle(fontSize: 10.5, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: isWarning ? AppColors.accentAmberLight : AppColors.accentEmeraldLight,
              borderRadius: BorderRadius.circular(6),
              border: Border.all(
                color: isWarning ? const Color(0xFFFDE68A) : const Color(0xFFA7F3D0),
              ),
            ),
            child: Text(
              badge,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.bold,
                color: isWarning ? AppColors.accentAmber : AppColors.accentEmerald,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
