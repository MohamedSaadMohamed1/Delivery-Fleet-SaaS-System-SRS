import 'package:dio/dio.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:uuid/uuid.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_constants.dart';
import '../../../core/network/pagination_meta.dart';
import '../models/violation_model.dart';
import 'violation_state.dart';

class ViolationCubit extends Cubit<ViolationState> {
  final ApiClient apiClient;
  final Uuid _uuid = const Uuid();
  String? _activeDriverId;
  PaginationMeta _meta = const PaginationMeta();
  static const int _pageSize = 15;

  ViolationCubit({required this.apiClient}) : super(ViolationInitial());

  Future<void> loadViolations({
    required String driverId,
    int page = 1,
    bool append = false,
  }) async {
    if (driverId.trim().isEmpty) return;
    _activeDriverId = driverId.trim();

    List<DriverViolationModel> existing = [];
    if (append && state is ViolationLoaded) {
      final loaded = state as ViolationLoaded;
      if (loaded.isLoadingMore || !loaded.hasMore) return;
      existing = loaded.violations;
      emit(ViolationLoaded(existing, meta: loaded.meta, isLoadingMore: true));
    } else {
      emit(ViolationLoading());
    }

    try {
      final res = await apiClient.get(
        ApiConstants.violations,
        queryParameters: {'page': page, 'limit': _pageSize},
      );
      if (res.statusCode == 200 && res.data is Map) {
        final data = Map<String, dynamic>.from(res.data);
        final meta = PaginationMeta.fromJson(
          data['meta'] is Map ? Map<String, dynamic>.from(data['meta']) : null,
        );
        _meta = meta;
        final rawList = (data['violations'] ?? data['items']) as List? ?? const [];
        final parsed = rawList
            .where((v) =>
                v is Map &&
                (v['driver_id']?.toString() == _activeDriverId ||
                    v['matched_driver_id']?.toString() == _activeDriverId))
            .map<DriverViolationModel>(
                (v) => DriverViolationModel.fromJson(Map<String, dynamic>.from(v)))
            .toList();

        final combined = append ? [...existing, ...parsed] : parsed;
        emit(ViolationLoaded(combined, meta: meta, isLoadingMore: false));
        return;
      }
    } catch (_) {
      if (append) {
        emit(ViolationLoaded(existing, meta: _meta, isLoadingMore: false));
        return;
      }
    }
    emit(const ViolationLoaded([]));
  }

  Future<void> loadMore() async {
    final drv = _activeDriverId;
    if (drv == null || !_meta.hasNext) return;
    await loadViolations(driverId: drv, page: _meta.page + 1, append: true);
  }

  Future<void> refresh() async {
    final drv = _activeDriverId;
    if (drv == null) return;
    await loadViolations(driverId: drv, page: 1, append: false);
  }

  Future<void> submitDispute({
    required String violationId,
    required String reason,
  }) async {
    List<DriverViolationModel> currentList = [];
    if (state is ViolationLoaded) {
      currentList = (state as ViolationLoaded).violations;
    } else if (state is DisputeSubmittedSuccess) {
      currentList = (state as DisputeSubmittedSuccess).violations;
    }

    emit(DisputeSubmitting(currentList));

    try {
      await apiClient.post(
        ApiConstants.violationsDispute,
        idempotencyKey: 'dispute-$violationId-${_uuid.v4().substring(0, 8)}',
        data: {
          'violation_id': violationId,
          'dispute_reason': reason,
          'reason': reason,
          'submitted_at': DateTime.now().toIso8601String(),
        },
      );

      final updated = currentList.map((v) {
        if (v.id == violationId) {
          return v.copyWith(
            disputeStatus: DisputeStatus.pendingReview,
            disputeReason: reason,
          );
        }
        return v;
      }).toList();

      emit(DisputeSubmittedSuccess(
        violations: updated,
        violationId: violationId,
        meta: _meta,
      ));
    } catch (e) {
      String msg = 'تعذر رفع الاعتراض إلى الخادم، يرجى المحاولة لاحقاً.';
      if (e is DioException && e.response?.data is Map && e.response?.data['message'] != null) {
        msg = e.response!.data['message'].toString();
      }
      emit(ViolationError(msg));
      emit(ViolationLoaded(currentList, meta: _meta));
    }
  }

  void reset() {
    _activeDriverId = null;
    _meta = const PaginationMeta();
    emit(ViolationInitial());
  }
}
