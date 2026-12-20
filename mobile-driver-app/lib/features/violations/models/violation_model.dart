import 'package:equatable/equatable.dart';

enum DisputeStatus {
  none,
  pendingReview,
  accepted,
  rejected,
}

class DriverViolationModel extends Equatable {
  final String id;
  final String violationNumber;
  final String title;
  final String location;
  final String datetimeString;
  final double amountSar;
  final String custodyInspectionRef;
  final DisputeStatus disputeStatus;
  final String? disputeReason;

  const DriverViolationModel({
    required this.id,
    required this.violationNumber,
    required this.title,
    required this.location,
    required this.datetimeString,
    required this.amountSar,
    required this.custodyInspectionRef,
    this.disputeStatus = DisputeStatus.none,
    this.disputeReason,
  });

  bool get isFrozenDueToDispute =>
      disputeStatus == DisputeStatus.pendingReview;

  DriverViolationModel copyWith({
    String? id,
    String? violationNumber,
    String? title,
    String? location,
    String? datetimeString,
    double? amountSar,
    String? custodyInspectionRef,
    DisputeStatus? disputeStatus,
    String? disputeReason,
  }) {
    return DriverViolationModel(
      id: id ?? this.id,
      violationNumber: violationNumber ?? this.violationNumber,
      title: title ?? this.title,
      location: location ?? this.location,
      datetimeString: datetimeString ?? this.datetimeString,
      amountSar: amountSar ?? this.amountSar,
      custodyInspectionRef: custodyInspectionRef ?? this.custodyInspectionRef,
      disputeStatus: disputeStatus ?? this.disputeStatus,
      disputeReason: disputeReason ?? this.disputeReason,
    );
  }

  factory DriverViolationModel.fromJson(Map<String, dynamic> json) {
    DisputeStatus status = DisputeStatus.none;
    final rawStatus = (json['status'] ?? '').toString().toUpperCase();
    final rStatus = (json['reconciliation_status'] ?? '').toString().toUpperCase();
    final dReason = json['dispute_reason']?.toString();

    if (rawStatus == 'RESOLVED' || rStatus == 'ACCEPTED') {
      status = DisputeStatus.accepted;
    } else if (rawStatus == 'DISPUTED' ||
        rStatus == 'DISPUTED_BY_DRIVER' ||
        (dReason != null && dReason.isNotEmpty)) {
      status = DisputeStatus.pendingReview;
    }

    return DriverViolationModel(
      id: json['id']?.toString() ?? '',
      violationNumber: json['violation_number']?.toString() ?? json['id']?.toString() ?? '—',
      title: json['description']?.toString() ?? json['title']?.toString() ?? 'مخالفة مرورية',
      location: json['location']?.toString() ?? 'غير محدد',
      datetimeString: json['violation_time']?.toString() ?? json['created_at']?.toString() ?? '',
      amountSar: double.tryParse(json['amount_sar']?.toString() ?? '0') ?? 0.0,
      custodyInspectionRef: json['matched_custody_log_id']?.toString() ?? '—',
      disputeStatus: status,
      disputeReason: dReason,
    );
  }

  @override
  List<Object?> get props => [
        id,
        violationNumber,
        title,
        location,
        datetimeString,
        amountSar,
        custodyInspectionRef,
        disputeStatus,
        disputeReason,
      ];
}
