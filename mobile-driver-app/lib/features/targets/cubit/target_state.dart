import 'package:equatable/equatable.dart';
import '../models/target_model.dart';

abstract class TargetState extends Equatable {
  const TargetState();

  @override
  List<Object?> get props => [];
}

class TargetInitial extends TargetState {}

class TargetLoading extends TargetState {}

class TargetLoaded extends TargetState {
  final TargetProgressModel target;

  const TargetLoaded(this.target);

  @override
  List<Object?> get props => [target];
}
