import 'package:equatable/equatable.dart';
import '../../../core/services/telemetry_model.dart';

abstract class TelemetryState extends Equatable {
  final TelemetryModel telemetry;

  const TelemetryState(this.telemetry);

  @override
  List<Object?> get props => [telemetry];
}

class TelemetryInitial extends TelemetryState {
  TelemetryInitial() : super(TelemetryModel.initial());
}

class TelemetryActive extends TelemetryState {
  const TelemetryActive(super.telemetry);
}
