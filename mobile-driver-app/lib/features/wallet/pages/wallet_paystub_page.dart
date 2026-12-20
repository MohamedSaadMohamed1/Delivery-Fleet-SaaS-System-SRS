import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/custom_card.dart';
import '../../../core/widgets/paginated_footer.dart';
import '../../../core/widgets/status_badge.dart';
import '../cubit/wallet_cubit.dart';
import '../cubit/wallet_state.dart';

class WalletPaystubPage extends StatelessWidget {
  const WalletPaystubPage({super.key});

  @override
  Widget build(BuildContext context) {
    final currencyFormat = NumberFormat('#,##0.00', 'en_US');

    return BlocBuilder<WalletCubit, WalletState>(
      builder: (context, state) {
        if (state is WalletLoading) {
          return const Center(child: CircularProgressIndicator());
        }

        final loadedState = state is WalletLoaded ? state : null;
        final wallet = loadedState?.wallet;
        if (wallet == null || loadedState == null) return const SizedBox.shrink();

        return RefreshIndicator(
          onRefresh: () => context.read<WalletCubit>().refresh(),
          color: AppColors.primaryBlue,
          child: ListView(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
            children: [
            // Net Balance Hero Card (Fintech Bank Card Style)
            Container(
              padding: const EdgeInsets.all(22),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF047857), Color(0xFF059669), Color(0xFF10B981)],
                  begin: Alignment.topRight,
                  end: Alignment.bottomLeft,
                ),
                borderRadius: BorderRadius.circular(24),
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x33059669),
                    blurRadius: 20,
                    offset: Offset(0, 8),
                  ),
                ],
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
                              color: Colors.white.withAlpha(40),
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(Icons.account_balance_wallet_rounded, color: Colors.white, size: 20),
                          ),
                          const SizedBox(width: 10),
                          const Text(
                            'صافي الرصيد المستحق للصرف',
                            style: TextStyle(
                              color: Color(0xFFD1FAE5),
                              fontWeight: FontWeight.bold,
                              fontSize: 12.5,
                            ),
                          ),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.white.withAlpha(45),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          wallet.hasGeneratedPaystub
                              ? (wallet.isWpsCompliant ? 'WPS مطابق 100%' : 'قيد المراجعة')
                              : 'بانتظار إصدار المسير',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            fontSize: 11,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),

                  Row(
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(
                        currencyFormat.format(wallet.netSalarySar),
                        style: const TextStyle(
                          fontSize: 38,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                          fontFamily: 'monospace',
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Text(
                        'ريال سعودي',
                        style: TextStyle(
                          fontSize: 15,
                          color: Color(0xFFA7F3D0),
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),

                  // Bank details line
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: Colors.white.withAlpha(30),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Row(
                            children: [
                              const Icon(Icons.account_balance_rounded, size: 16, color: Colors.white),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  '${wallet.bankName} (${wallet.ibanMasked})',
                                  style: const TextStyle(fontSize: 12, color: Colors.white, fontWeight: FontWeight.w600),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.check_circle_rounded, size: 14, color: Color(0xFFD1FAE5)),
                            SizedBox(width: 4),
                            Text(
                              'موثق',
                              style: TextStyle(fontSize: 11, color: Colors.white, fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Paystub Breakdown (Double-Entry Transparent Formulation)
            CustomCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Expanded(
                        child: Text(
                          'تفاصيل معادلة الاستحقاق المالي (FR-5.3)',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5, color: AppColors.textPrimary),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 8),
                      StatusBadge(
                        label: wallet.payrollPeriod,
                        type: BadgeType.neutral,
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  _FinanceRow(
                    title: 'الراتب الأساسي الثابت',
                    amount: wallet.baseSalarySar,
                    isPositive: true,
                    icon: Icons.payments_rounded,
                    iconColor: AppColors.primaryBlue,
                    bgColor: AppColors.primaryBlueLight,
                  ),
                  _FinanceRow(
                    title: 'عمولات التارجت والطلبات',
                    amount: wallet.targetCommissionsSar,
                    isPositive: true,
                    icon: Icons.local_shipping_rounded,
                    iconColor: AppColors.accentEmerald,
                    bgColor: AppColors.accentEmeraldLight,
                  ),
                  _FinanceRow(
                    title: 'بدلات الذروة والمسافات الإضافية',
                    amount: wallet.surgeAndDistanceBonusSar,
                    isPositive: true,
                    icon: Icons.bolt_rounded,
                    iconColor: AppColors.accentAmber,
                    bgColor: AppColors.accentAmberLight,
                  ),

                  const Divider(color: AppColors.borderLight, height: 24),

                  _FinanceRow(
                    title: 'خصم مخالفات ساهر المرورية',
                    amount: wallet.trafficViolationsDeductionSar,
                    isPositive: false,
                    icon: Icons.warning_rounded,
                    iconColor: AppColors.accentRose,
                    bgColor: AppColors.accentRoseLight,
                  ),
                  _FinanceRow(
                    title: 'أقساط المركبة / سلف تشغيلية',
                    amount: wallet.vehicleInstallmentDeductionSar,
                    isPositive: false,
                    icon: Icons.money_off_rounded,
                    iconColor: AppColors.textMuted,
                    bgColor: const Color(0xFFF1F5F9),
                  ),

                  const Divider(color: AppColors.borderLight, height: 24),

                  // Net Summary Line
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      color: AppColors.accentEmeraldLight,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFA7F3D0)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'صافي التحويل البنكي الفعلي',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5, color: AppColors.textPrimary),
                        ),
                        Text(
                          '${currencyFormat.format(wallet.netSalarySar)} ر.س',
                          style: const TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 17,
                            color: AppColors.accentEmerald,
                            fontFamily: 'monospace',
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // SIF / WPS Compliance Note
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.primaryBlueLight,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFFBFDBFE)),
              ),
              child: const Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.verified_user_rounded, color: AppColors.primaryBlue, size: 22),
                  SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'نظام حماية الأجور (WPS SIF Export):',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5, color: AppColors.textPrimary),
                        ),
                        SizedBox(height: 3),
                        Text(
                          'يتم إصدار ملف صرف الرواتب متوافقاً مع ضوابط البنك المركزي السعودي (SAMA) ووزارة الموارد البشرية لضمان حقوق السائقين دون أي تأخير.',
                          style: TextStyle(fontSize: 11.5, color: AppColors.textSecondary, height: 1.45),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            if (loadedState.deductionPlans.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text(
                'أقساط إصلاح الحوادث المستقطعة (WPS — سقف 25% قانوني)',
                style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.bold, color: AppColors.textPrimary),
              ),
              const SizedBox(height: 8),
              ...loadedState.deductionPlans.map((plan) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: CustomCard(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'حادث #${plan.incidentId} (خطأ ${plan.driverFaultPct}%)',
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5),
                              ),
                              StatusBadge(
                                label: plan.isPausedDispute
                                    ? 'مجمّد للاعتراض'
                                    : (plan.isActive ? 'قسط نشط' : plan.status),
                                type: plan.isPausedDispute
                                    ? BadgeType.warning
                                    : (plan.isActive ? BadgeType.danger : BadgeType.success),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            plan.description,
                            style: const TextStyle(fontSize: 11.5, color: AppColors.textSecondary),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'القسط الشهري: ${currencyFormat.format(plan.monthlyInstallmentSar)} ر.س',
                                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold, color: AppColors.accentRose),
                              ),
                              Text(
                                'المتبقي: ${currencyFormat.format(plan.remainingAmountSar)} / ${currencyFormat.format(plan.totalAmountSar)} ر.س',
                                style: const TextStyle(fontSize: 11.5, fontFamily: 'monospace', fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                          if (plan.isActive) ...[
                            const SizedBox(height: 8),
                            SizedBox(
                              width: double.infinity,
                              child: OutlinedButton.icon(
                                onPressed: () async {
                                  final ok = await context.read<WalletCubit>().disputeIncidentLiability(
                                        incidentId: plan.incidentId,
                                        reason: 'طلب مراجعة نسبة الخطأ وتكلفة الإصلاح من لجنة الحوادث',
                                      );
                                  if (context.mounted && ok) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(
                                        backgroundColor: AppColors.primaryBlue,
                                        content: Text('تم رفع الاعتراض وتجميد قسط الحادث مؤقتاً لحين مراجعة اللجنة.'),
                                      ),
                                    );
                                  }
                                },
                                icon: const Icon(Icons.gavel_rounded, size: 15),
                                label: const Text('رفع اعتراض وتجميد القسط مؤقتاً', style: TextStyle(fontSize: 11.5)),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  )),
            ],
            if (loadedState.history.length > 1) ...[
              const SizedBox(height: 16),
              const Text(
                'سجل قسائم الرواتب السابقة (WPS)',
                style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.bold, color: AppColors.textPrimary),
              ),
              const SizedBox(height: 8),
              ...loadedState.history.skip(1).map((stub) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: CustomCard(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                stub.payrollPeriod,
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5),
                              ),
                              Text(
                                stub.ibanMasked,
                                style: const TextStyle(fontSize: 11, color: AppColors.textMuted, fontFamily: 'monospace'),
                              ),
                            ],
                          ),
                          Text(
                            '${currencyFormat.format(stub.netSalarySar)} ر.س',
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 14,
                              color: AppColors.accentEmerald,
                              fontFamily: 'monospace',
                            ),
                          ),
                        ],
                      ),
                    ),
                  )),
              PaginatedListFooter(
                isLoadingMore: loadedState.isLoadingMore,
                hasMore: loadedState.hasMore,
                totalCount: loadedState.meta.total > 0 ? loadedState.meta.total : loadedState.history.length,
                onLoadMore: () => context.read<WalletCubit>().loadMore(),
              ),
            ],
            const SizedBox(height: 30),
          ],
        ),
        );
      },
    );
  }
}

class _FinanceRow extends StatelessWidget {
  final String title;
  final double amount;
  final bool isPositive;
  final IconData icon;
  final Color iconColor;
  final Color bgColor;

  const _FinanceRow({
    required this.title,
    required this.amount,
    required this.isPositive,
    required this.icon,
    required this.iconColor,
    required this.bgColor,
  });

  @override
  Widget build(BuildContext context) {
    final currencyFormat = NumberFormat('#,##0.00', 'en_US');
    final amountColor = isPositive
        ? (amount > 0 ? AppColors.accentEmerald : AppColors.textPrimary)
        : (amount > 0 ? AppColors.accentRose : AppColors.textMuted);

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(7),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 16, color: iconColor),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              title,
              style: const TextStyle(fontSize: 13, color: AppColors.textPrimary, fontWeight: FontWeight.w500),
            ),
          ),
          Text(
            '${isPositive ? "+" : (amount > 0 ? "-" : "")}${currencyFormat.format(amount)} ر.س',
            style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 13.5,
              fontFamily: 'monospace',
              color: amountColor,
            ),
          ),
        ],
      ),
    );
  }
}
