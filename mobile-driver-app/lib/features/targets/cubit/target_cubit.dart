import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_constants.dart';
import '../models/target_model.dart';
import 'target_state.dart';

class TargetCubit extends Cubit<TargetState> {
  final ApiClient apiClient;
  String? _activeDriverId;

  TargetCubit({required this.apiClient}) : super(TargetInitial());

  Future<void> loadTargets({required String driverId}) async {
    if (driverId.trim().isEmpty) return;
    _activeDriverId = driverId.trim();
    emit(TargetLoading());
    try {
      final res = await apiClient.get(
        ApiConstants.targetProgress,
        queryParameters: {'driver_id': _activeDriverId},
      );
      if (res.statusCode == 200 && res.data is Map) {
        final data = Map<String, dynamic>.from(res.data);
        if (data['success'] == true) {
          emit(TargetLoaded(TargetProgressModel.fromJson(data)));
          return;
        }
      }
    } catch (_) {}
    emit(TargetLoaded(TargetProgressModel.empty()));
  }

  Future<void> refresh() async {
    if (_activeDriverId != null) {
      await loadTargets(driverId: _activeDriverId!);
    }
  }

  void recordCompletedOrder() {
    if (state is TargetLoaded) {
      final current = (state as TargetLoaded).target;
      final newToday = current.todayCompletedOrders + 1;
      final newMonth = current.monthCompletedOrders + 1;

      final updatedTiers = current.tiers.map((t) {
        return TargetTierModel(
          title: t.title,
          requiredOrders: t.requiredOrders,
          bonusSar: t.bonusSar,
          isCompleted: newMonth >= t.requiredOrders,
        );
      }).toList();

      emit(TargetLoaded(current.copyWith(
        todayCompletedOrders: newToday,
        monthCompletedOrders: newMonth,
        tiers: updatedTiers,
      )));
    }
  }

  void reset() {
    _activeDriverId = null;
    emit(TargetInitial());
  }
}
