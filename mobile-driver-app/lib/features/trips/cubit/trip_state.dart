import 'package:equatable/equatable.dart';
import '../models/trip_model.dart';

abstract class TripState extends Equatable {
  const TripState();

  @override
  List<Object?> get props => [];
}

class TripInitial extends TripState {}

class TripLoading extends TripState {
  final String message;
  const TripLoading({this.message = 'جاري التحميل...'});

  @override
  List<Object?> get props => [message];
}

class TripIdle extends TripState {
  final int completedTripsCount;
  const TripIdle({this.completedTripsCount = 0});

  @override
  List<Object?> get props => [completedTripsCount];
}

class TripAcceptedState extends TripState {
  final TripModel trip;
  const TripAcceptedState(this.trip);

  @override
  List<Object?> get props => [trip];
}

class TripInProgressState extends TripState {
  final TripModel trip;
  final int elapsedSeconds;
  const TripInProgressState({
    required this.trip,
    this.elapsedSeconds = 0,
  });

  @override
  List<Object?> get props => [trip, elapsedSeconds];
}

class TripCompletedState extends TripState {
  final TripModel trip;
  final int totalTodayTrips;
  const TripCompletedState({
    required this.trip,
    required this.totalTodayTrips,
  });

  @override
  List<Object?> get props => [trip, totalTodayTrips];
}

class TripError extends TripState {
  final String errorMessage;
  const TripError(this.errorMessage);

  @override
  List<Object?> get props => [errorMessage];
}
