import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_constants.dart';
import '../../../core/network/pagination_meta.dart';
import '../../incidents/models/deduction_plan_model.dart';
import '../models/wallet_model.dart';
import 'wallet_state.dart';

class WalletCubit extends Cubit<WalletState> {
  final ApiClient apiClient;
  String? _activeDriverId;
  PaginationMeta _meta = const PaginationMeta();
  List<DriverDeductionPlanModel> _deductionPlans = const [];
  static const int _pageSize = 12;

  WalletCubit({required this.apiClient}) : super(WalletInitial());

  Future<void> _fetchDeductionPlans() async {
    try {
      final res = await apiClient.get(ApiConstants.incidentsMyDeductions);
      if (res.statusCode == 200 && res.data is Map && res.data['deduction_plans'] is List) {
        _deductionPlans = (res.data['deduction_plans'] as List)
            .whereType<Map>()
            .map((e) => DriverDeductionPlanModel.fromJson(Map<String, dynamic>.from(e)))
            .toList();
      }
    } catch (_) {}
  }

  Future<void> loadWallet({
    required String driverId,
    double fallbackBaseSalary = 0.0,
    String fallbackIbanMasked = 'غير مسجل بعد',
    int page = 1,
    bool append = false,
  }) async {
    if (driverId.trim().isEmpty) return;
    _activeDriverId = driverId.trim();

    List<WalletPaystubModel> existingHistory = [];
    WalletPaystubModel? currentLatest;
    if (append && state is WalletLoaded) {
      final loaded = state as WalletLoaded;
      if (loaded.isLoadingMore || !loaded.hasMore) return;
      existingHistory = loaded.history;
      currentLatest = loaded.wallet;
      emit(WalletLoaded(
        loaded.wallet,
        history: existingHistory,
        deductionPlans: _deductionPlans,
        meta: loaded.meta,
        isLoadingMore: true,
      ));
    } else {
      emit(WalletLoading());
      await _fetchDeductionPlans();
    }

    try {
      final res = await apiClient.get(
        ApiConstants.payroll,
        queryParameters: {'page': page, 'limit': _pageSize},
      );
      if (res.statusCode == 200 && res.data is Map) {
        final data = Map<String, dynamic>.from(res.data);
        final meta = PaginationMeta.fromJson(
          data['meta'] is Map ? Map<String, dynamic>.from(data['meta']) : null,
        );
        _meta = meta;

        final rawStubs = (data['paystubs'] ?? data['items']) as List? ?? const [];
        final parsed = rawStubs
            .where((item) => item is Map && item['driver_id']?.toString() == _activeDriverId)
            .map((item) => WalletPaystubModel.fromJson(Map<String, dynamic>.from(item)))
            .toList();

        final combined = append ? [...existingHistory, ...parsed] : parsed;
        if (combined.isNotEmpty) {
          emit(WalletLoaded(
            currentLatest ?? combined.first,
            history: combined,
            deductionPlans: _deductionPlans,
            meta: meta,
            isLoadingMore: false,
          ));
          return;
        }
      }
    } catch (_) {
      if (append && currentLatest != null) {
        emit(WalletLoaded(
          currentLatest,
          history: existingHistory,
          deductionPlans: _deductionPlans,
          meta: _meta,
          isLoadingMore: false,
        ));
        return;
      }
    }

    emit(WalletLoaded(
      WalletPaystubModel.empty(
        baseSalary: fallbackBaseSalary,
        ibanMasked: fallbackIbanMasked,
      ),
      history: const [],
      deductionPlans: _deductionPlans,
      meta: const PaginationMeta(),
    ));
  }

  Future<bool> disputeIncidentLiability({
    required String incidentId,
    required String reason,
  }) async {
    try {
      final res = await apiClient.post(
        ApiConstants.incidentDispute(incidentId),
        data: {'dispute_reason': reason},
      );
      if (res.statusCode == 200 || res.statusCode == 201) {
        await refresh();
        return true;
      }
    } catch (_) {}
    return false;
  }

  Future<void> loadMore() async {
    final drv = _activeDriverId;
    if (drv == null || !_meta.hasNext) return;
    await loadWallet(driverId: drv, page: _meta.page + 1, append: true);
  }

  Future<void> refresh() async {
    final drv = _activeDriverId;
    if (drv == null) return;
    await loadWallet(driverId: drv, page: 1, append: false);
  }

  void reset() {
    _activeDriverId = null;
    _meta = const PaginationMeta();
    _deductionPlans = const [];
    emit(WalletInitial());
  }
}
