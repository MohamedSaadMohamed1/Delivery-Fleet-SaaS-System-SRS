import 'package:equatable/equatable.dart';
import '../models/driver_model.dart';

abstract class DriverState extends Equatable {
  const DriverState();

  @override
  List<Object?> get props => [];
}

class DriverInitial extends DriverState {}

class DriverLoading extends DriverState {}

class DriverLoaded extends DriverState {
  final DriverModel driver;

  const DriverLoaded(this.driver);

  @override
  List<Object?> get props => [driver];
}

class DriverError extends DriverState {
  final String message;

  const DriverError(this.message);

  @override
  List<Object?> get props => [message];
}
