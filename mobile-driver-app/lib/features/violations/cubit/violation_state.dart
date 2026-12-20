import 'package:equatable/equatable.dart';
import '../../../core/network/pagination_meta.dart';
import '../models/violation_model.dart';

abstract class ViolationState extends Equatable {
  const ViolationState();

  @override
  List<Object?> get props => [];
}

class ViolationInitial extends ViolationState {}

class ViolationLoading extends ViolationState {}

class ViolationLoaded extends ViolationState {
  final List<DriverViolationModel> violations;
  final PaginationMeta meta;
  final bool isLoadingMore;

  const ViolationLoaded(
    this.violations, {
    this.meta = const PaginationMeta(),
    this.isLoadingMore = false,
  });

  bool get hasMore => meta.hasNext;

  @override
  List<Object?> get props => [violations, meta, isLoadingMore];
}

class DisputeSubmitting extends ViolationState {
  final List<DriverViolationModel> violations;

  const DisputeSubmitting(this.violations);

  @override
  List<Object?> get props => [violations];
}

class DisputeSubmittedSuccess extends ViolationState {
  final List<DriverViolationModel> violations;
  final String violationId;
  final PaginationMeta meta;

  const DisputeSubmittedSuccess({
    required this.violations,
    required this.violationId,
    this.meta = const PaginationMeta(),
  });

  @override
  List<Object?> get props => [violations, violationId, meta];
}

class ViolationError extends ViolationState {
  final String message;

  const ViolationError(this.message);

  @override
  List<Object?> get props => [message];
}
