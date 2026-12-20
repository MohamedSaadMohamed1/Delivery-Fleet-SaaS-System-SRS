import 'package:asateel_driver_app/core/network/api_client.dart';
import 'package:asateel_driver_app/features/custody/cubit/custody_cubit.dart';
import 'package:asateel_driver_app/features/custody/models/fleet_policy_model.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Asateel ERP v2.0 — Motorcycle & Server-Driven UI Tests', () {
    test('Selecting MOTORCYCLE dynamically switches 4 inspection angles & enforces TGA safety items', () {
      SharedPreferences.setMockInitialValues({});
      final cubit = CustodyCubit(apiClient: ApiClient());

      cubit.updateVehicleInfo(
        vehicleId: 'MOTO-KITY-201',
        plate: '7104 م ط ر',
        model: 'هوندا CB150R توصيل 2025',
        vehicleType: 'MOTORCYCLE',
        powerSource: 'PETROL',
        specs: const {'engine_cc': 150},
      );

      var s = cubit.state.session;
      expect(s.isMotorcycle, isTrue);
      expect(s.overspeedLimitKmh, 80);
      expect(s.inspectionSides.length, 4);
      expect(s.inspectionSides[1].title.contains('الصندوق الحراري'), isTrue);
      expect(s.requiredSafetyItems.length, 4);
      expect(s.areSafetyItemsComplete, isFalse);

      // Even if all 4 photos & signature are done, missing TGA safety item keeps isInspectionComplete = false!
      final allCaptured = s.inspectionSides.map((e) => e.copyWith(isCaptured: true)).toList();
      final missingSafety = s.copyWith(inspectionSides: allCaptured, hasSignature: true);
      expect(missingSafety.isInspectionComplete, isFalse);

      // Check all 4 required TGA safety items
      for (final item in s.requiredSafetyItems) {
        cubit.toggleSafetyItem(item, true);
      }
      s = cubit.state.session;
      expect(s.areSafetyItemsComplete, isTrue);
      final completeSession = s.copyWith(inspectionSides: allCaptured, hasSignature: true);
      expect(completeSession.isInspectionComplete, isTrue);

      cubit.close();
    });

    test('Electric Motorcycle switches to SOC % mode & triggers low-battery alert below 15%', () {
      final cubit = CustodyCubit(apiClient: ApiClient());
      cubit.updateVehicleInfo(
        vehicleId: 'MOTO-KITY-202',
        plate: '7208 ك هـ ر',
        model: 'E-Moto Pro 2025',
        vehicleType: 'MOTORCYCLE',
        powerSource: 'ELECTRIC',
        specs: const {'battery_capacity_kwh': 4.8},
      );

      cubit.updateFuelPercentage(0.92);
      expect(cubit.state.session.isElectric, isTrue);
      expect(cubit.state.session.isLowBatteryElectric, isFalse);

      // Drop battery below 15% -> low battery alert MUST trigger!
      cubit.updateFuelPercentage(0.12);
      expect(cubit.state.session.isLowBatteryElectric, isTrue);

      cubit.close();
    });

    test('FleetPolicyModel caches and restores policies offline', () async {
      SharedPreferences.setMockInitialValues({});
      final moto = FleetPolicyModel.defaultFor('MOTORCYCLE');
      final car = FleetPolicyModel.defaultFor('CAR');
      await FleetPolicyModel.savePoliciesToCache([moto, car]);

      final restored = await FleetPolicyModel.loadPoliciesFromCache();
      expect(restored['MOTORCYCLE']?.overspeedLimitKmh, 80);
      expect(restored['CAR']?.overspeedLimitKmh, 120);
      expect(restored['MOTORCYCLE']?.dailyAllowanceSar, 25.0);
    });
  });
}
