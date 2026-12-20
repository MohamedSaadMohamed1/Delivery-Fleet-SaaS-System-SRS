import 'package:equatable/equatable.dart';

class WalletPaystubModel extends Equatable {
  final double netSalarySar;
  final double baseSalarySar;
  final double targetCommissionsSar;
  final double surgeAndDistanceBonusSar;
  final double trafficViolationsDeductionSar;
  final double vehicleInstallmentDeductionSar;
  final double otherDeductionsSar;
  final String bankName;
  final String ibanMasked;
  final bool isWpsCompliant;
  final bool hasGeneratedPaystub;
  final String payrollPeriod;

  const WalletPaystubModel({
    required this.netSalarySar,
    required this.baseSalarySar,
    required this.targetCommissionsSar,
    required this.surgeAndDistanceBonusSar,
    required this.trafficViolationsDeductionSar,
    required this.vehicleInstallmentDeductionSar,
    required this.otherDeductionsSar,
    required this.bankName,
    required this.ibanMasked,
    this.isWpsCompliant = false,
    this.hasGeneratedPaystub = false,
    required this.payrollPeriod,
  });

  double get totalAdditions =>
      baseSalarySar + targetCommissionsSar + surgeAndDistanceBonusSar;

  double get totalDeductions =>
      trafficViolationsDeductionSar +
      vehicleInstallmentDeductionSar +
      otherDeductionsSar;

  static String _maskIban(dynamic raw) {
    final s = raw?.toString().trim() ?? '';
    if (s.isEmpty) return 'غير مسجل بعد';
    if (s.length <= 6) return s;
    return '${s.substring(0, 4)}••••••••${s.substring(s.length - 4)}';
  }

  factory WalletPaystubModel.fromJson(Map<String, dynamic> json) {
    final status = (json['wps_status'] ?? json['status'] ?? '').toString().toUpperCase();
    final periodLabel = json['period']?.toString().isNotEmpty == true
        ? json['period'].toString()
        : (json['period_start'] != null
            ? '${json['period_start']} إلى ${json['period_end'] ?? ''}'
            : 'الفترة الحالية');

    return WalletPaystubModel(
      netSalarySar: double.tryParse(json['net_payout']?.toString() ?? '0') ?? 0.0,
      baseSalarySar: double.tryParse(json['base_salary']?.toString() ?? '0') ?? 0.0,
      targetCommissionsSar: double.tryParse(json['target_commissions']?.toString() ?? '0') ?? 0.0,
      surgeAndDistanceBonusSar: double.tryParse(json['distance_and_surge_allowances']?.toString() ?? '0') ?? 0.0,
      trafficViolationsDeductionSar: double.tryParse(json['traffic_violations_deduction']?.toString() ?? '0') ?? 0.0,
      vehicleInstallmentDeductionSar: double.tryParse(json['vehicle_lease_deduction']?.toString() ?? '0') ?? 0.0,
      otherDeductionsSar: (double.tryParse(json['advances_deduction']?.toString() ?? '0') ?? 0.0) +
          (double.tryParse(json['penalties_deduction']?.toString() ?? '0') ?? 0.0),
      bankName: (json['bank_name']?.toString().trim().isNotEmpty == true)
          ? json['bank_name'].toString()
          : 'التحويل البنكي (WPS)',
      ibanMasked: _maskIban(json['iban']),
      isWpsCompliant: status == 'READY' || status == 'READY_FOR_DISBURSEMENT' || status == 'PAID',
      hasGeneratedPaystub: true,
      payrollPeriod: periodLabel,
    );
  }

  static WalletPaystubModel empty({double baseSalary = 0.0, String ibanMasked = 'غير مسجل بعد'}) {
    return WalletPaystubModel(
      netSalarySar: baseSalary,
      baseSalarySar: baseSalary,
      targetCommissionsSar: 0.0,
      surgeAndDistanceBonusSar: 0.0,
      trafficViolationsDeductionSar: 0.0,
      vehicleInstallmentDeductionSar: 0.0,
      otherDeductionsSar: 0.0,
      bankName: 'التحويل البنكي (WPS)',
      ibanMasked: ibanMasked,
      isWpsCompliant: false,
      hasGeneratedPaystub: false,
      payrollPeriod: 'لم يُصدر مسير بعد',
    );
  }

  @override
  List<Object?> get props => [
        netSalarySar,
        baseSalarySar,
        targetCommissionsSar,
        surgeAndDistanceBonusSar,
        trafficViolationsDeductionSar,
        vehicleInstallmentDeductionSar,
        otherDeductionsSar,
        bankName,
        ibanMasked,
        isWpsCompliant,
        hasGeneratedPaystub,
        payrollPeriod,
      ];
}
