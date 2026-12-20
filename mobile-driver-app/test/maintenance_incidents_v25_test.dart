import 'package:asateel_driver_app/features/incidents/models/deduction_plan_model.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('Asateel ERP v2.5 — Maintenance, SOS & Accident Deduction Models', () {
    test('DriverDeductionPlanModel parses active & dispute-frozen WPS installment plans accurately', () {
      final activePlan = DriverDeductionPlanModel.fromJson({
        'id': 'DED-KITY-01',
        'incident_id': 'INC-KITY-01',
        'total_amount_sar': 1500,
        'remaining_amount_sar': 1500,
        'monthly_installment_sar': 750,
        'installments_total': 2,
        'installments_paid': 0,
        'status': 'ACTIVE',
        'incident': {
          'id': 'INC-KITY-01',
          'najm_report_number': 'NAJM-2026-884120',
          'description': 'احتكاك بالصدام الأمامي',
          'driver_fault_pct': 100,
        },
      });
      expect(activePlan.isActive, isTrue);
      expect(activePlan.isPausedDispute, isFalse);
      expect(activePlan.monthlyInstallmentSar, 750);
      expect(activePlan.najmReportNumber, 'NAJM-2026-884120');

      final frozenPlan = DriverDeductionPlanModel.fromJson({
        'id': 'DED-KITY-02',
        'incident_id': 'INC-KITY-02',
        'total_amount_sar': 2000,
        'remaining_amount_sar': 2000,
        'monthly_installment_sar': 950,
        'status': 'PAUSED_DISPUTE',
        'incident': {'driver_fault_pct': 50, 'dispute_reason': 'مراجعة اللجنة'},
      });
      expect(frozenPlan.isPausedDispute, isTrue);
      expect(frozenPlan.isActive, isFalse);
    });
  });
}
