import 'package:equatable/equatable.dart';

class DriverDeductionPlanModel extends Equatable {
  final String id;
  final String incidentId;
  final double totalAmountSar;
  final double remainingAmountSar;
  final double monthlyInstallmentSar;
  final int installmentsTotal;
  final int installmentsPaid;
  final String status; // ACTIVE | PAUSED_DISPUTE | COMPLETED | WAIVED
  final String? najmReportNumber;
  final String description;
  final int driverFaultPct;
  final String? disputeReason;

  const DriverDeductionPlanModel({
    required this.id,
    required this.incidentId,
    required this.totalAmountSar,
    required this.remainingAmountSar,
    required this.monthlyInstallmentSar,
    required this.installmentsTotal,
    required this.installmentsPaid,
    required this.status,
    this.najmReportNumber,
    required this.description,
    this.driverFaultPct = 100,
    this.disputeReason,
  });

  factory DriverDeductionPlanModel.fromJson(Map<String, dynamic> json) {
    final inc = json['incident'] is Map
        ? Map<String, dynamic>.from(json['incident'])
        : const <String, dynamic>{};
    return DriverDeductionPlanModel(
      id: json['id']?.toString() ?? '',
      incidentId: json['incident_id']?.toString() ?? inc['id']?.toString() ?? '',
      totalAmountSar: double.tryParse(json['total_amount_sar']?.toString() ?? '0') ?? 0,
      remainingAmountSar: double.tryParse(json['remaining_amount_sar']?.toString() ?? '0') ?? 0,
      monthlyInstallmentSar: double.tryParse(json['monthly_installment_sar']?.toString() ?? '0') ?? 0,
      installmentsTotal: int.tryParse(json['installments_total']?.toString() ?? '1') ?? 1,
      installmentsPaid: int.tryParse(json['installments_paid']?.toString() ?? '0') ?? 0,
      status: (json['status']?.toString() ?? 'ACTIVE').toUpperCase(),
      najmReportNumber: inc['najm_report_number']?.toString(),
      description: inc['description']?.toString() ?? 'تكلفة إصلاح حادث مروري',
      driverFaultPct: int.tryParse(inc['driver_fault_pct']?.toString() ?? '100') ?? 100,
      disputeReason: inc['dispute_reason']?.toString(),
    );
  }

  bool get isPausedDispute => status == 'PAUSED_DISPUTE';
  bool get isActive => status == 'ACTIVE';

  @override
  List<Object?> get props => [
        id,
        incidentId,
        totalAmountSar,
        remainingAmountSar,
        monthlyInstallmentSar,
        installmentsTotal,
        installmentsPaid,
        status,
        najmReportNumber,
        description,
        driverFaultPct,
        disputeReason,
      ];
}
