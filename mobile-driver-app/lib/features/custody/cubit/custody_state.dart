import 'package:equatable/equatable.dart';
import '../models/custody_session_model.dart';

abstract class CustodyState extends Equatable {
  final CustodySessionModel session;

  const CustodyState(this.session);

  @override
  List<Object?> get props => [session];
}

class CustodyInitial extends CustodyState {
  CustodyInitial() : super(CustodySessionModel.initial());
}

class CustodyUpdated extends CustodyState {
  const CustodyUpdated(super.session);
}

class CustodySubmitting extends CustodyState {
  const CustodySubmitting(super.session);
}

class CustodySubmissionSuccess extends CustodyState {
  final String referenceNumber;
  final String successMessage;
  final Map<String, dynamic>? handoverSummary;

  const CustodySubmissionSuccess({
    required CustodySessionModel session,
    required this.referenceNumber,
    required this.successMessage,
    this.handoverSummary,
  }) : super(session);

  @override
  List<Object?> get props => [session, referenceNumber, successMessage, handoverSummary];
}

class CustodySubmissionFailure extends CustodyState {
  final String error;

  const CustodySubmissionFailure({
    required CustodySessionModel session,
    required this.error,
  }) : super(session);

  @override
  List<Object?> get props => [session, error];
}
