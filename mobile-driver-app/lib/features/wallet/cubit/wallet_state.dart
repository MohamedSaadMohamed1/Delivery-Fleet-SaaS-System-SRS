import 'package:equatable/equatable.dart';
import '../../../core/network/pagination_meta.dart';
import '../../incidents/models/deduction_plan_model.dart';
import '../models/wallet_model.dart';

abstract class WalletState extends Equatable {
  const WalletState();

  @override
  List<Object?> get props => [];
}

class WalletInitial extends WalletState {}

class WalletLoading extends WalletState {}

class WalletLoaded extends WalletState {
  final WalletPaystubModel wallet;
  final List<WalletPaystubModel> history;
  final List<DriverDeductionPlanModel> deductionPlans;
  final PaginationMeta meta;
  final bool isLoadingMore;

  const WalletLoaded(
    this.wallet, {
    this.history = const [],
    this.deductionPlans = const [],
    this.meta = const PaginationMeta(),
    this.isLoadingMore = false,
  });

  bool get hasMore => meta.hasNext;

  @override
  List<Object?> get props => [wallet, history, deductionPlans, meta, isLoadingMore];
}
