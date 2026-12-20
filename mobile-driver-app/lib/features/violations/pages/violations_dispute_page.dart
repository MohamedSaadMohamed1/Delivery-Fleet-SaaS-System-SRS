import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/custom_card.dart';
import '../../../core/widgets/paginated_footer.dart';
import '../../../core/widgets/status_badge.dart';
import '../cubit/violation_cubit.dart';
import '../cubit/violation_state.dart';
import '../models/violation_model.dart';

class ViolationsDisputePage extends StatefulWidget {
  const ViolationsDisputePage({super.key});

  @override
  State<ViolationsDisputePage> createState() => _ViolationsDisputePageState();
}

class _ViolationsDisputePageState extends State<ViolationsDisputePage> {
  final Map<String, TextEditingController> _controllers = {};
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
  }

  void _onScroll() {
    if (!_scrollController.hasClients) return;
    final max = _scrollController.position.maxScrollExtent;
    if (max > 0 && _scrollController.offset >= max * 0.80) {
      context.read<ViolationCubit>().loadMore();
    }
  }

  @override
  void dispose() {
    _scrollController.dispose();
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  TextEditingController _getController(String id) {
    return _controllers.putIfAbsent(id, () => TextEditingController());
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<ViolationCubit, ViolationState>(
      listener: (context, state) {
        if (state is DisputeSubmittedSuccess) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              backgroundColor: AppColors.primaryBlue,
              behavior: SnackBarBehavior.floating,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              content: const Row(
                children: [
                  Icon(Icons.gavel_rounded, color: Colors.white),
                  SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'تم رفع طلب الاعتراض الإداري وتوثيقه في لوحة التحكم وتجميد استقطاع المخالفة.',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ),
          );
        } else if (state is ViolationError) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              backgroundColor: AppColors.accentRose,
              behavior: SnackBarBehavior.floating,
              content: Text(state.message),
            ),
          );
        }
      },
      builder: (context, state) {
        if (state is ViolationLoading) {
          return const Center(child: CircularProgressIndicator());
        }

        List<DriverViolationModel> violations = [];
        if (state is ViolationLoaded) {
          violations = state.violations;
        } else if (state is DisputeSubmitting) {
          violations = state.violations;
        } else if (state is DisputeSubmittedSuccess) {
          violations = state.violations;
        }

        return RefreshIndicator(
          onRefresh: () => context.read<ViolationCubit>().refresh(),
          color: AppColors.primaryBlue,
          child: ListView(
            controller: _scrollController,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
            children: [
            // Efaa Saher Integration Notice Banner (Pastel Rose / Shield)
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.accentRoseLight,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFFFECDD3)),
              ),
              child: const Row(
                children: [
                  Icon(Icons.shield_rounded, color: AppColors.accentRose, size: 26),
                  SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'مطابقة ذكية مع المنصة الوطنية للمخالفات (إيفاء وساهر)',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5, color: AppColors.textPrimary),
                        ),
                        SizedBox(height: 2),
                        Text(
                          'تُربط المخالفة برقم العهدة بالدقيقة والثانية. يمكنك تقديم اعتراض مسبّب لحماية راتبك.',
                          style: TextStyle(fontSize: 11, color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Clean Empty State when driver has zero violations in PostgreSQL
            if (violations.isEmpty)
              CustomCard(
                padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 20),
                child: const Column(
                  children: [
                    Icon(Icons.verified_rounded, color: AppColors.accentEmerald, size: 48),
                    SizedBox(height: 12),
                    Text(
                      'سجل مخالفات نظيف 100%',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppColors.textPrimary),
                    ),
                    SizedBox(height: 6),
                    Text(
                      'لا توجد أي مخالفات مرورية مسجلة عليك في قاعدة بيانات الشركة حالياً.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                    ),
                  ],
                ),
              ),

            // Violations Cards
            ...violations.map((vio) {
              final isFrozen = vio.isFrozenDueToDispute;
              final isAccepted = vio.disputeStatus == DisputeStatus.accepted;
              final controller = _getController(vio.id);

              return Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: CustomCard(
                  borderColor: isFrozen
                      ? const Color(0xFFFDE68A)
                      : (isAccepted ? const Color(0xFFA7F3D0) : const Color(0xFFFECDD3)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Header
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: AppColors.accentRoseLight,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: const Color(0xFFFECDD3)),
                                  ),
                                  child: Text(
                                    '#${vio.violationNumber}',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 11,
                                      fontFamily: 'monospace',
                                      color: AppColors.accentRose,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: StatusBadge(
                                    label: 'عهدة #${vio.custodyInspectionRef}',
                                    type: BadgeType.neutral,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          StatusBadge(
                            label: isAccepted
                                ? 'تم قبول الاعتراض'
                                : (isFrozen ? 'مجمّد للتدقيق' : 'مستحق الخصم'),
                            type: isAccepted
                                ? BadgeType.success
                                : (isFrozen ? BadgeType.warning : BadgeType.danger),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),

                      // Title
                      Text(
                        vio.title,
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.bold,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),

                      // Metadata Rows
                      _MetaRow(icon: Icons.access_time_filled_rounded, text: vio.datetimeString),
                      const SizedBox(height: 4),
                      _MetaRow(icon: Icons.location_on_rounded, text: vio.location),
                      const SizedBox(height: 12),

                      // Amount & Status
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'قيمة المخالفة:',
                            style: TextStyle(fontSize: 12.5, color: AppColors.textSecondary, fontWeight: FontWeight.w600),
                          ),
                          Text(
                            '${vio.amountSar.round()} ر.س',
                            style: const TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w900,
                              fontFamily: 'monospace',
                              color: AppColors.accentRose,
                            ),
                          ),
                        ],
                      ),

                      // Dispute Section
                      const Divider(color: AppColors.borderLight, height: 24),

                      if (isAccepted) ...[
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.accentEmeraldLight,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: const Color(0xFFA7F3D0)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.check_circle_rounded, color: AppColors.accentEmerald, size: 20),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  'تم قبول اعتراضك وإلغاء الخصم من الراتب: "${vio.disputeReason ?? ''}"',
                                  style: const TextStyle(fontSize: 11.5, color: AppColors.textPrimary, fontWeight: FontWeight.w500),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ] else if (isFrozen) ...[
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.accentAmberLight,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: const Color(0xFFFDE68A)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.hourglass_top_rounded, color: AppColors.accentAmber, size: 20),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  'تم رفع الاعتراض: "${vio.disputeReason ?? ''}" (تم تعليق الاستقطاع).',
                                  style: const TextStyle(fontSize: 11.5, color: AppColors.textPrimary, fontWeight: FontWeight.w500),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ] else ...[
                        const Text(
                          'تقديم اعتراض إداري مسبب (FR-6.5):',
                          style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold, color: AppColors.textPrimary),
                        ),
                        const SizedBox(height: 6),
                        TextField(
                          controller: controller,
                          maxLines: 2,
                          style: const TextStyle(fontSize: 12.5, color: AppColors.textPrimary),
                          decoration: InputDecoration(
                            hintText: 'اكتب سبب الاعتراض ليتم مراجعته ومطابقته مع حساسات المركبة...',
                            hintStyle: const TextStyle(fontSize: 11.5, color: AppColors.textMuted),
                            filled: true,
                            fillColor: AppColors.surfaceSubtle,
                            contentPadding: const EdgeInsets.all(12),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppColors.borderLight),
                            ),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppColors.borderLight),
                            ),
                            focusedBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppColors.primaryBlue),
                            ),
                          ),
                        ),
                        const SizedBox(height: 10),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: state is DisputeSubmitting
                                ? null
                                : () {
                                    final reason = controller.text.trim();
                                    if (reason.isEmpty) {
                                      ScaffoldMessenger.of(context).showSnackBar(
                                        const SnackBar(
                                          content: Text('الرجاء كتابة سبب الاعتراض أولاً.'),
                                          backgroundColor: AppColors.accentRose,
                                        ),
                                      );
                                      return;
                                    }
                                    context.read<ViolationCubit>().submitDispute(
                                          violationId: vio.id,
                                          reason: reason,
                                        );
                                  },
                            icon: const Icon(Icons.gavel_rounded, size: 18),
                            label: const Text('رفع الاعتراض وتجميد الخصم مؤقتاً'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.accentAmber,
                              foregroundColor: Colors.white,
                              elevation: 1,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            }),
            if (state is ViolationLoaded)
              PaginatedListFooter(
                isLoadingMore: state.isLoadingMore,
                hasMore: state.hasMore,
                totalCount: state.meta.total > 0 ? state.meta.total : violations.length,
                onLoadMore: () => context.read<ViolationCubit>().loadMore(),
              ),
            const SizedBox(height: 30),
          ],
        ),
        );
      },
    );
  }
}

class _MetaRow extends StatelessWidget {
  final IconData icon;
  final String text;

  const _MetaRow({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 15, color: AppColors.textMuted),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
          ),
        ),
      ],
    );
  }
}
